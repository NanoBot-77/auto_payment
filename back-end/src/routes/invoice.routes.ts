import express from "express";
import InvoiceController from "../controllers/invoice.controller";

const router = express.Router();

// Invoices
router.post("/invoices/bulk-delete", InvoiceController.bulkDelete);

router.route("/invoices")
  .get(InvoiceController.getAll)
  .post(InvoiceController.create);

router.route("/invoices/:invoiceId")
  .get(InvoiceController.getOne)
  .put(InvoiceController.update)
  .delete(InvoiceController.delete);

router.route("/invoices/:invoiceId/cancel")
  .post(InvoiceController.cancel)
  .put(InvoiceController.cancel);
router.post("/invoices/:invoiceId/payments", InvoiceController.recordPayment);
router.get("/invoices/:invoiceId/payments", InvoiceController.getPayments);

export default router;
