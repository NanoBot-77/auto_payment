import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import asyncHandler from "../utils/asyncHandler";
import Invoice from "../models/invoice.model";
import CompanySettings from "../models/companySettings.model";
import ApiResponse from "../utils/ApiResponse";
import ErrorResponse from "../utils/errorResponse";
import {
  determineTaxType,
  calculateDocumentTotals,
  validatePlaceOfSupply,
  getCompanyGstRegistration,
} from "../services/gst/gstService";
import {
  getMerchantId,
  getOrCreateMerchantSettings,
} from "./companySettings.controller";
import {
  buildCompanySnapshot,
  generateInvoiceNumber,
} from "./quotation.controller";

class InvoiceController {
  static getAll = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const {
        search,
        status,
        customerType,
        page = "1",
        limit = "10",
      } = req.query;

      const query: any = { isDeleted: false };
      if (search) {
        query.$or = [
          { invoiceNumber: { $regex: search as string, $options: "i" } },
          { customerName: { $regex: search as string, $options: "i" } },
          { quotationNumber: { $regex: search as string, $options: "i" } },
        ];
      }
      if (status) query.status = status;
      if (customerType) query.customerType = customerType;

      const pageNum = Math.max(1, parseInt(page as string));
      const limitNum = Math.min(100, Math.max(1, parseInt(limit as string)));
      const skip = (pageNum - 1) * limitNum;

      const [invoices, total] = await Promise.all([
        Invoice.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limitNum),
        Invoice.countDocuments(query),
      ]);

      res.status(200).json(
        new ApiResponse(200, {
          invoices,
          pagination: {
            total,
            page: pageNum,
            limit: limitNum,
            pages: Math.ceil(total / limitNum),
          },
        })
      );
    }
  );

  static getOne = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { invoiceId } = req.params;
      const invoice = await Invoice.findOne({
        _id: invoiceId,
        isDeleted: false,
      });
      if (!invoice) {
        return next(new ErrorResponse("Invoice not found", 404));
      }
      res.status(200).json(new ApiResponse(200, invoice));
    }
  );

  static create = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const {
        customerName,
        customerType = "B2C",
        placeOfSupply,
        lineItems: rawItems = [],
        status = "Draft",
        ...rest
      } = req.body;

      if (!customerName?.trim()) {
        return next(new ErrorResponse("Customer name is required", 400));
      }
      if (!placeOfSupply?.trim()) {
        return next(new ErrorResponse("Place of supply is required", 400));
      }

      const merchantId = getMerchantId(req);
      const settings = await getOrCreateMerchantSettings(merchantId);
      const gstReg = getCompanyGstRegistration(settings);

      const taxInfo = determineTaxType(gstReg.registeredState, placeOfSupply.trim());
      const posValidation = validatePlaceOfSupply(placeOfSupply.trim());

      const { lineItems, totals } = calculateDocumentTotals(
        rawItems,
        taxInfo.isInterState
      );

      const invoiceNumber = await generateInvoiceNumber(settings._id);
      const companySnapshot = buildCompanySnapshot(settings);

      const invoice = await Invoice.create({
        invoiceNumber,
        customerName: customerName.trim(),
        customerType,
        placeOfSupply: placeOfSupply.trim(),
        placeOfSupplyCode: posValidation.stateCode,
        isInterState: taxInfo.isInterState,
        lineItems,
        status,
        companySnapshot,
        amountPaid: 0,
        amountDue: totals.grandTotal,
        ...totals,
        termsAndConditions: rest.termsAndConditions || settings.termsAndConditions,
        ...rest,
      });

      res
        .status(201)
        .json(new ApiResponse(201, invoice, "Invoice created successfully"));
    }
  );

  static update = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { invoiceId } = req.params;
      const invoice = await Invoice.findOne({
        _id: invoiceId,
        isDeleted: false,
      });
      if (!invoice) {
        return next(new ErrorResponse("Invoice not found", 404));
      }

      const { lineItems: rawItems, placeOfSupply, ...rest } = req.body;
      delete rest._id;
      delete rest.createdAt;
      delete rest.updatedAt;
      delete rest.__v;
      delete rest.invoiceNumber;
      delete rest.payments;
      delete rest.amountPaid;

      const merchantId = getMerchantId(req);
      const settings = await getOrCreateMerchantSettings(merchantId);
      const gstReg = getCompanyGstRegistration(settings);

      const resolvedPlace = (placeOfSupply || invoice.placeOfSupply || "Tamil Nadu").trim();
      const taxInfo = determineTaxType(gstReg.registeredState, resolvedPlace);
      const posValidation = validatePlaceOfSupply(resolvedPlace);

      let lineItems = invoice.lineItems;
      let totals: any = {};
      if (rawItems !== undefined) {
        const result = calculateDocumentTotals(rawItems, taxInfo.isInterState);
        lineItems = result.lineItems;
        totals = result.totals;
      }

      const grandTotal = totals.grandTotal !== undefined ? totals.grandTotal : invoice.grandTotal;
      const amountPaid = invoice.amountPaid || 0;
      const newAmountDue = Math.max(0, Math.round((grandTotal - amountPaid) * 100) / 100);

      // Status adjustment
      let status = rest.status || invoice.status;
      if (newAmountDue <= 0.01 && amountPaid > 0) {
        status = "Paid";
      } else if (amountPaid > 0) {
        status = "Partially Paid";
      }

      const updated = await Invoice.findByIdAndUpdate(
        invoiceId,
        {
          $set: {
            ...rest,
            placeOfSupply: resolvedPlace,
            placeOfSupplyCode: posValidation.stateCode,
            isInterState: taxInfo.isInterState,
            lineItems,
            ...totals,
            amountDue: newAmountDue,
            status,
          },
        },
        { new: true }
      );

      res
        .status(200)
        .json(new ApiResponse(200, updated, "Invoice updated successfully"));
    }
  );

  static delete = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { invoiceId } = req.params;
      const invoice = await Invoice.findOneAndUpdate(
        { _id: invoiceId, isDeleted: false },
        { $set: { isDeleted: true } },
        { new: true }
      );
      if (!invoice) {
        return next(new ErrorResponse("Invoice not found", 404));
      }
      res
        .status(200)
        .json(new ApiResponse(200, {}, "Invoice deleted successfully"));
    }
  );

  static bulkDelete = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { ids } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return next(new ErrorResponse("No invoice IDs provided", 400));
      }
      const validIds = ids.filter(id => mongoose.isValidObjectId(id));
      await Invoice.updateMany(
        { _id: { $in: validIds }, isDeleted: false },
        { $set: { isDeleted: true } }
      );
      res
        .status(200)
        .json(
          new ApiResponse(
            200,
            { count: ids.length },
            `${ids.length} invoices deleted successfully`
          )
        );
    }
  );

  static cancel = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { invoiceId } = req.params;
      const { cancelReason } = req.body;

      const invoice = await Invoice.findOne({
        _id: invoiceId,
        isDeleted: false,
      });
      if (!invoice) {
        return next(new ErrorResponse("Invoice not found", 404));
      }
      if (invoice.status === "Cancelled") {
        return next(new ErrorResponse("Invoice is already cancelled", 409));
      }
      if (invoice.status === "Paid") {
        return next(
          new ErrorResponse("Cannot cancel a fully paid invoice", 409)
        );
      }

      invoice.status = "Cancelled";
      invoice.cancelledAt = new Date();
      invoice.cancelReason = cancelReason || "Cancelled by user";
      await invoice.save();

      res
        .status(200)
        .json(new ApiResponse(200, invoice, "Invoice cancelled successfully"));
    }
  );

  static recordPayment = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { invoiceId } = req.params;
      const { paymentDate, amount, method, reference, notes } = req.body;

      if (!amount || !method || !paymentDate) {
        return next(
          new ErrorResponse("Payment date, amount and method are required", 400)
        );
      }

      const invoice = await Invoice.findOne({
        _id: invoiceId,
        isDeleted: false,
      });
      if (!invoice) {
        return next(new ErrorResponse("Invoice not found", 404));
      }
      if (invoice.status === "Cancelled") {
        return next(
          new ErrorResponse("Cannot record payment on a cancelled invoice", 409)
        );
      }
      if (invoice.status === "Paid") {
        return next(new ErrorResponse("Invoice is already fully paid", 409));
      }

      const payAmt = Math.round(parseFloat(amount) * 100) / 100;
      if (payAmt <= 0) {
        return next(new ErrorResponse("Payment amount must be positive", 400));
      }
      if (payAmt > invoice.amountDue + 0.01) {
        return next(
          new ErrorResponse(
            `Payment amount (₹${payAmt}) exceeds outstanding amount (₹${invoice.amountDue})`,
            400
          )
        );
      }

      const newPayment = {
        paymentDate: new Date(paymentDate),
        amount: payAmt,
        method,
        reference: reference || "",
        notes: notes || "",
        recordedAt: new Date(),
      };

      const newAmountPaid = Math.round(((invoice.amountPaid || 0) + payAmt) * 100) / 100;
      let newAmountDue = Math.max(
        0,
        Math.round((invoice.grandTotal - newAmountPaid) * 100) / 100
      );

      let newStatus: "Draft" | "Issued" | "Partially Paid" | "Paid" | "Overdue" | "Cancelled" = invoice.status;
      if (newAmountDue <= 0.01) {
        newStatus = "Paid";
        newAmountDue = 0;
      } else if (newAmountPaid > 0) {
        newStatus = "Partially Paid";
      }

      const updatedInvoice = await Invoice.findByIdAndUpdate(
        invoiceId,
        {
          $push: { payments: newPayment },
          $set: {
            amountPaid: newAmountPaid,
            amountDue: newAmountDue,
            status: newStatus,
          },
        },
        { new: true }
      );

      res
        .status(200)
        .json(new ApiResponse(200, updatedInvoice, "Payment recorded successfully"));
    }
  );

  static getPayments = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { invoiceId } = req.params;
      const invoice = await Invoice.findOne({
        _id: invoiceId,
        isDeleted: false,
      }).select("payments invoiceNumber amountPaid amountDue grandTotal status");
      if (!invoice) {
        return next(new ErrorResponse("Invoice not found", 404));
      }
      res.status(200).json(new ApiResponse(200, invoice));
    }
  );
}

export default InvoiceController;
