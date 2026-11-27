import express from "express";
import CompanySettingsController from "../controllers/companySettings.controller";
import upload from "../middlewares/upload";

const router = express.Router();

// Company Settings CRUD
router
  .route("/company-settings")
  .get(CompanySettingsController.getSettings)
  .post(CompanySettingsController.updateSettings)
  .put(CompanySettingsController.updateSettings);

// Company Logo
router
  .route("/company-settings/logo")
  .post(upload.single("logo"), CompanySettingsController.uploadLogo)
  .delete(CompanySettingsController.removeLogo);

// Authorized Signature
router
  .route("/company-settings/signature")
  .post(upload.single("signature"), CompanySettingsController.uploadSignature)
  .delete(CompanySettingsController.removeSignature);

export default router;
