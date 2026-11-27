import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import asyncHandler from "../utils/asyncHandler";
import CompanySettings from "../models/companySettings.model";
import Quotation from "../models/quotation.model";
import Invoice from "../models/invoice.model";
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

/** Helper to generate atomic quotation number */
async function generateQuotationNumber(settingsId: any): Promise<string> {
  const updatedSettings = await CompanySettings.findByIdAndUpdate(
    settingsId,
    { $inc: { quotationCounter: 1 } },
    { new: true }
  );
  const prefix = (updatedSettings?.quotationPrefix || "QT-").replace(/-+$/, "");
  return `${prefix}-${updatedSettings?.quotationCounter || 1}`;
}

/** Helper to generate atomic invoice number */
async function generateInvoiceNumber(settingsId: any): Promise<string> {
  const updatedSettings = await CompanySettings.findByIdAndUpdate(
    settingsId,
    { $inc: { invoiceCounter: 1 } },
    { new: true }
  );
  const prefix = (updatedSettings?.invoicePrefix || "INV-").replace(/-+$/, "");
  return `${prefix}-${updatedSettings?.invoiceCounter || 1}`;
}

/** Helper to create company snapshot */
export function buildCompanySnapshot(settings: any) {
  return {
    companyName: settings.companyName,
    businessType: settings.businessType,
    gstin: settings.gstin,
    pan: settings.pan,
    registeredState: settings.registeredState,
    stateCode: settings.stateCode,
    address: settings.address,
    city: settings.city,
    state: settings.state || settings.registeredState,
    pincode: settings.pincode,
    country: settings.country || "India",
    phone: settings.phone,
    email: settings.email,
    website: settings.website,
    logoUrl: settings.logoUrl || settings.companyLogo,
    signatureUrl: settings.signatureUrl,
    authorizedPerson: settings.authorizedPerson,
    invoiceFooter: settings.invoiceFooter,
    termsAndConditions: settings.termsAndConditions,
    bankDetails: settings.bankDetails,
  };
}

// ─── Controller ─────────────────────────────────────────────────────────────
class QuotationController {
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
          { quotationNumber: { $regex: search as string, $options: "i" } },
          { customerName: { $regex: search as string, $options: "i" } },
          { projectName: { $regex: search as string, $options: "i" } },
        ];
      }
      if (status) query.status = status;
      if (customerType) query.customerType = customerType;

      const pageNum = Math.max(1, parseInt(page as string));
      const limitNum = Math.min(100, Math.max(1, parseInt(limit as string)));
      const skip = (pageNum - 1) * limitNum;

      const [quotations, total] = await Promise.all([
        Quotation.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limitNum),
        Quotation.countDocuments(query),
      ]);

      res.status(200).json(
        new ApiResponse(200, {
          quotations,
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
      const { quotationId } = req.params;
      const quotation = await Quotation.findOne({
        _id: quotationId,
        isDeleted: false,
      });
      if (!quotation) {
        return next(new ErrorResponse("Quotation not found", 404));
      }
      res.status(200).json(new ApiResponse(200, quotation));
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

      // Determine tax type dynamically using gstService
      const taxInfo = determineTaxType(gstReg.registeredState, placeOfSupply.trim());
      const posValidation = validatePlaceOfSupply(placeOfSupply.trim());

      const { lineItems, totals } = calculateDocumentTotals(
        rawItems,
        taxInfo.isInterState
      );

      const quotationNumber = await generateQuotationNumber(settings._id);
      const companySnapshot = buildCompanySnapshot(settings);

      const quotation = await Quotation.create({
        quotationNumber,
        customerName: customerName.trim(),
        customerType,
        placeOfSupply: placeOfSupply.trim(),
        placeOfSupplyCode: posValidation.stateCode,
        isInterState: taxInfo.isInterState,
        lineItems,
        status,
        companySnapshot,
        ...totals,
        termsAndConditions: rest.termsAndConditions || settings.termsAndConditions,
        ...rest,
      });

      res
        .status(201)
        .json(new ApiResponse(201, quotation, "Quotation created successfully"));
    }
  );

  static update = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { quotationId } = req.params;
      const quotation = await Quotation.findOne({
        _id: quotationId,
        isDeleted: false,
      });
      if (!quotation) {
        return next(new ErrorResponse("Quotation not found", 404));
      }

      const { lineItems: rawItems, placeOfSupply, ...rest } = req.body;

      delete rest._id;
      delete rest.createdAt;
      delete rest.updatedAt;
      delete rest.__v;
      delete rest.quotationNumber;

      const merchantId = getMerchantId(req);
      const settings = await getOrCreateMerchantSettings(merchantId);
      const gstReg = getCompanyGstRegistration(settings);

      const resolvedPlace = (placeOfSupply || quotation.placeOfSupply || "Tamil Nadu").trim();
      const taxInfo = determineTaxType(gstReg.registeredState, resolvedPlace);
      const posValidation = validatePlaceOfSupply(resolvedPlace);

      let lineItems = quotation.lineItems;
      let totals: any = {};
      if (rawItems !== undefined) {
        const result = calculateDocumentTotals(rawItems, taxInfo.isInterState);
        lineItems = result.lineItems;
        totals = result.totals;
      }

      const updated = await Quotation.findByIdAndUpdate(
        quotationId,
        {
          $set: {
            ...rest,
            placeOfSupply: resolvedPlace,
            placeOfSupplyCode: posValidation.stateCode,
            isInterState: taxInfo.isInterState,
            lineItems,
            ...totals,
          },
        },
        { new: true }
      );

      res
        .status(200)
        .json(new ApiResponse(200, updated, "Quotation updated successfully"));
    }
  );

  static delete = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { quotationId } = req.params;
      const quotation = await Quotation.findOneAndUpdate(
        { _id: quotationId, isDeleted: false },
        { $set: { isDeleted: true } },
        { new: true }
      );
      if (!quotation) {
        return next(new ErrorResponse("Quotation not found", 404));
      }
      res
        .status(200)
        .json(new ApiResponse(200, {}, "Quotation deleted successfully"));
    }
  );

  static bulkDelete = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { ids } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return next(new ErrorResponse("No quotation IDs provided", 400));
      }
      const validIds = ids.filter(id => mongoose.isValidObjectId(id));
      await Quotation.updateMany(
        { _id: { $in: validIds }, isDeleted: false },
        { $set: { isDeleted: true } }
      );
      res
        .status(200)
        .json(
          new ApiResponse(
            200,
            { count: ids.length },
            `${ids.length} quotations deleted successfully`
          )
        );
    }
  );

  static convertToInvoice = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { quotationId } = req.params;
      const quotation = await Quotation.findOne({
        _id: quotationId,
        isDeleted: false,
      });
      if (!quotation) {
        return next(new ErrorResponse("Quotation not found", 404));
      }
      if (quotation.convertedToInvoice) {
        return next(
          new ErrorResponse("This quotation has already been converted to an invoice", 409)
        );
      }
      if (quotation.status === "Rejected") {
        return next(
          new ErrorResponse("Cannot convert a rejected quotation to an invoice", 409)
        );
      }

      const merchantId = getMerchantId(req);
      const settings = await getOrCreateMerchantSettings(merchantId);
      const invoiceNumber = await generateInvoiceNumber(settings._id);

      // Preserve company snapshot from quotation, or use current settings if missing
      const companySnapshot = quotation.companySnapshot || buildCompanySnapshot(settings);

      const invoice = await Invoice.create({
        invoiceNumber,
        invoiceDate: new Date(),
        status: "Issued",
        quotationId: quotation._id,
        quotationNumber: quotation.quotationNumber,
        customerType: quotation.customerType,
        customerId: quotation.customerId,
        customerName: quotation.customerName,
        customerPhone: quotation.customerPhone,
        customerEmail: quotation.customerEmail,
        gstin: quotation.gstin,
        placeOfSupply: quotation.placeOfSupply,
        placeOfSupplyCode: quotation.placeOfSupplyCode,
        isInterState: quotation.isInterState,
        siteAddress: quotation.siteAddress,
        billingAddress: quotation.billingAddress,
        billingSameAsSite: quotation.billingSameAsSite,
        lineItems: quotation.lineItems,
        companySnapshot,
        subtotal: quotation.subtotal,
        totalDiscount: quotation.totalDiscount,
        taxableValue: quotation.taxableValue,
        cgstTotal: quotation.cgstTotal,
        sgstTotal: quotation.sgstTotal,
        igstTotal: quotation.igstTotal,
        gstTotal: quotation.gstTotal,
        roundOff: quotation.roundOff,
        grandTotal: quotation.grandTotal,
        amountPaid: 0,
        amountDue: quotation.grandTotal,
        notes: quotation.notes,
        termsAndConditions: quotation.termsAndConditions,
      });

      // Mark quotation as converted
      quotation.convertedToInvoice = true;
      quotation.invoiceId = invoice._id as any;
      quotation.status = "Converted";
      await quotation.save();

      res
        .status(201)
        .json(
          new ApiResponse(201, { invoice, quotation }, "Quotation converted to invoice successfully")
        );
    }
  );
}

export { generateInvoiceNumber };
export default QuotationController;
