import { Request, Response, NextFunction } from "express";
import asyncHandler from "../utils/asyncHandler";
import CompanySettings from "../models/companySettings.model";
import ApiResponse from "../utils/ApiResponse";
import ErrorResponse from "../utils/errorResponse";
import {
  validateGstin,
  validateGstinStateMatch,
  validatePlaceOfSupply,
} from "../services/gst/gstService";
import { findStateByCode, findStateByName } from "../services/gst/stateMaster";
import { uploadFileToAzure } from "../utils/uploadFile";
import path from "path";

// ─── Tenant Isolation Helper ─────────────────────────────────────────────────
export function getMerchantId(req: Request): string {
  const headerMerchant = req.header("x-merchant-id");
  const queryMerchant = req.query.merchantId as string;
  const bodyMerchant = req.body?.merchantId;
  return (headerMerchant || queryMerchant || bodyMerchant || "MID-984210-IN").trim();
}

export function checkSuperAdmin(req: Request): boolean {
  const role = req.header("x-user-role") || (req as any).user?.role;
  if (role && role !== "Super Admin") {
    return false;
  }
  return true;
}

export async function getOrCreateMerchantSettings(merchantId: string) {
  let settings = await CompanySettings.findOne({ merchantId });
  if (!settings) {
    settings = await CompanySettings.create({
      merchantId,
      companyName: "Auto Payment Corp",
      registeredState: "Tamil Nadu",
      stateCode: "33",
      state: "Tamil Nadu",
      country: "India",
      gstApplicable: true,
      defaultGstRate: 18,
      quotationPrefix: "QT-",
      invoicePrefix: "INV-",
      currency: "INR (₹)",
      paymentTerms: 30,
      invoiceCounter: 0,
      quotationCounter: 0,
    });
  }
  return settings;
}

// ─── Company Settings Controller ─────────────────────────────────────────────
class CompanySettingsController {
  /**
   * GET /company-settings
   * Fetches settings for the authenticated merchant
   */
  static getSettings = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const merchantId = getMerchantId(req);
      const settings = await getOrCreateMerchantSettings(merchantId);
      res.status(200).json(new ApiResponse(200, settings, "Company settings retrieved"));
    }
  );

  /**
   * POST /company-settings or PUT /company-settings
   * Updates company settings with validation and tenant isolation
   */
  static updateSettings = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      if (!checkSuperAdmin(req)) {
        return next(new ErrorResponse("Only Super Admin can update company settings", 403));
      }

      const merchantId = getMerchantId(req);
      const updateData = { ...req.body };

      // Prevent overwriting internal fields
      delete updateData._id;
      delete updateData.createdAt;
      delete updateData.updatedAt;
      delete updateData.__v;
      delete updateData.invoiceCounter;
      delete updateData.quotationCounter;

      // Always enforce the merchantId from tenant isolation
      updateData.merchantId = merchantId;

      // ─── Input Validation ──────────────────────────────────────────────────
      if (updateData.companyName !== undefined && !updateData.companyName.trim()) {
        return next(new ErrorResponse("Company name cannot be empty", 400));
      }

      // Validate registered state
      const regState = updateData.registeredState || updateData.state;
      if (regState) {
        const stateEntry = findStateByName(regState);
        if (stateEntry) {
          updateData.registeredState = stateEntry.name;
          updateData.state = stateEntry.name;
          if (!updateData.stateCode) {
            updateData.stateCode = stateEntry.code;
          }
        }
      }

      // Validate state code
      if (updateData.stateCode) {
        const stateFromCode = findStateByCode(updateData.stateCode);
        if (!stateFromCode) {
          return next(
            new ErrorResponse(`Invalid state code '${updateData.stateCode}'`, 400)
          );
        }
        if (regState) {
          const stateFromReg = findStateByName(regState);
          if (stateFromReg && stateFromReg.code !== updateData.stateCode) {
            return next(
              new ErrorResponse(
                `State code '${updateData.stateCode}' does not match registered state '${regState}' (${stateFromReg.code})`,
                400
              )
            );
          }
        }
      }

      // Validate GSTIN if provided
      if (updateData.gstin && updateData.gstin.trim()) {
        const gstin = updateData.gstin.trim().toUpperCase();
        const gstinValidation = validateGstin(gstin);
        if (!gstinValidation.valid) {
          return next(new ErrorResponse(gstinValidation.error || "Invalid GSTIN", 400));
        }

        // Validate state match
        const targetState = updateData.registeredState || regState || "Tamil Nadu";
        const stateMatch = validateGstinStateMatch(gstin, targetState);
        if (!stateMatch.valid) {
          return next(new ErrorResponse(stateMatch.error || "GSTIN state mismatch", 400));
        }
        updateData.gstin = gstin;
      }

      // Sync bankDetails to legacy fields
      if (updateData.bankDetails) {
        updateData.bankName = updateData.bankDetails.bankName || updateData.bankName;
        updateData.accountNumber = updateData.bankDetails.accountNumber || updateData.accountNumber;
        updateData.ifscCode = updateData.bankDetails.ifscCode || updateData.ifscCode;
        updateData.upiId = updateData.bankDetails.upiId || updateData.upiId;
      }

      let settings = await CompanySettings.findOne({ merchantId });
      if (!settings) {
        settings = await CompanySettings.create(updateData);
      } else {
        settings = await CompanySettings.findOneAndUpdate(
          { merchantId },
          { $set: updateData },
          { new: true, runValidators: true }
        );
      }

      res
        .status(200)
        .json(new ApiResponse(200, settings, "Company settings updated successfully"));
    }
  );

  /**
   * POST /company-settings/logo
   * Uploads and sets company logo in Azure Blob Storage
   */
  static uploadLogo = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      if (!checkSuperAdmin(req)) {
        return next(new ErrorResponse("Only Super Admin can update company logo", 403));
      }

      if (!req.file) {
        return next(new ErrorResponse("No image file provided", 400));
      }

      const allowedMimes = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"];
      if (!allowedMimes.includes(req.file.mimetype)) {
        return next(
          new ErrorResponse(
            "Invalid file format. Only JPEG, PNG, WebP, and SVG images are allowed.",
            400
          )
        );
      }

      const ext = path.extname(req.file.originalname).toLowerCase();
      if (![".jpg", ".jpeg", ".png", ".webp", ".svg"].includes(ext)) {
        return next(new ErrorResponse("Invalid file extension", 400));
      }

      // 5MB limit
      if (req.file.size > 5 * 1024 * 1024) {
        return next(new ErrorResponse("Image size must not exceed 5MB", 400));
      }

      let logoUrl = "";
      try {
        logoUrl = await uploadFileToAzure(req.file.buffer, req.file.originalname);
      } catch (uploadErr: any) {
        // Fallback to data URI if Azure upload encounters network or credentials issues
        console.warn("Azure upload failed, generating data URL fallback:", uploadErr.message);
        const b64 = req.file.buffer.toString("base64");
        logoUrl = `data:${req.file.mimetype};base64,${b64}`;
      }

      const merchantId = getMerchantId(req);
      const settings = await CompanySettings.findOneAndUpdate(
        { merchantId },
        { $set: { logoUrl, companyLogo: logoUrl } },
        { new: true, upsert: true }
      );

      res
        .status(200)
        .json(new ApiResponse(200, { logoUrl, settings }, "Logo uploaded successfully"));
    }
  );

  /**
   * DELETE /company-settings/logo
   * Removes company logo
   */
  static removeLogo = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      if (!checkSuperAdmin(req)) {
        return next(new ErrorResponse("Only Super Admin can remove company logo", 403));
      }

      const merchantId = getMerchantId(req);
      const settings = await CompanySettings.findOneAndUpdate(
        { merchantId },
        { $set: { logoUrl: "", companyLogo: "" } },
        { new: true }
      );

      res
        .status(200)
        .json(new ApiResponse(200, settings, "Logo removed successfully"));
    }
  );

  /**
   * POST /company-settings/signature
   * Uploads authorized signature image
   */
  static uploadSignature = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      if (!checkSuperAdmin(req)) {
        return next(new ErrorResponse("Only Super Admin can update signature", 403));
      }

      if (!req.file) {
        return next(new ErrorResponse("No signature image file provided", 400));
      }

      const allowedMimes = ["image/jpeg", "image/png", "image/webp"];
      if (!allowedMimes.includes(req.file.mimetype)) {
        return next(new ErrorResponse("Only JPEG, PNG, and WebP images are allowed", 400));
      }

      if (req.file.size > 2 * 1024 * 1024) {
        return next(new ErrorResponse("Signature file size must not exceed 2MB", 400));
      }

      let signatureUrl = "";
      try {
        signatureUrl = await uploadFileToAzure(req.file.buffer, req.file.originalname);
      } catch (uploadErr: any) {
        const b64 = req.file.buffer.toString("base64");
        signatureUrl = `data:${req.file.mimetype};base64,${b64}`;
      }

      const merchantId = getMerchantId(req);
      const settings = await CompanySettings.findOneAndUpdate(
        { merchantId },
        { $set: { signatureUrl } },
        { new: true, upsert: true }
      );

      res
        .status(200)
        .json(
          new ApiResponse(
            200,
            { signatureUrl, settings },
            "Signature uploaded successfully"
          )
        );
    }
  );

  /**
   * DELETE /company-settings/signature
   * Removes authorized signature image
   */
  static removeSignature = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      if (!checkSuperAdmin(req)) {
        return next(new ErrorResponse("Only Super Admin can remove signature", 403));
      }

      const merchantId = getMerchantId(req);
      const settings = await CompanySettings.findOneAndUpdate(
        { merchantId },
        { $set: { signatureUrl: "" } },
        { new: true }
      );

      res
        .status(200)
        .json(new ApiResponse(200, settings, "Signature removed successfully"));
    }
  );
}

export default CompanySettingsController;
