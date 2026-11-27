import express from "express";
import QuotationController from "../controllers/quotation.controller";

const router = express.Router();

// Quotations
router.post("/quotations/bulk-delete", QuotationController.bulkDelete);

router
  .route("/quotations")
  .get(QuotationController.getAll)
  .post(QuotationController.create);

router
  .route("/quotations/:quotationId")
  .get(QuotationController.getOne)
  .put(QuotationController.update)
  .delete(QuotationController.delete);

router.post(
  "/quotations/:quotationId/convert-to-invoice",
  QuotationController.convertToInvoice
);

router.post(
  "/quotations/:quotationId/convert",
  QuotationController.convertToInvoice
);

export default router;
