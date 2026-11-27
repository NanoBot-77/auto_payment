import mongoose, { Document, Types } from "mongoose";

const invoiceLineItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    productName: { type: String, required: true },
    productCode: { type: String },
    category: { type: String },
    hsnSacCode: { type: String },
    description: { type: String },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String },
    unitPrice: { type: Number, required: true, min: 0 },
    discountPercent: { type: Number, default: 0, min: 0, max: 100 },
    discountAmount: { type: Number, default: 0 },
    taxableAmount: { type: Number, required: true },
    gstApplicable: { type: Boolean, default: true },
    gstRate: { type: Number, default: 0 },
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    igst: { type: Number, default: 0 },
    gstAmount: { type: Number, default: 0 },
    lineTotal: { type: Number, required: true },
  },
  { _id: false }
);

const invoicePaymentSchema = new mongoose.Schema(
  {
    paymentDate: { type: Date, default: Date.now },
    amount: { type: Number, required: true, min: 0 },
    method: { type: String, required: true },
    reference: { type: String },
    notes: { type: String },
    recordedAt: { type: Date, default: Date.now },
  },
  { _id: true, timestamps: false }
);

export interface IInvoice extends Document {
  invoiceNumber: string;
  invoiceDate: Date;
  dueDate?: Date;
  paymentTerms?: string;
  status: "Draft" | "Issued" | "Partially Paid" | "Paid" | "Overdue" | "Cancelled";

  // Source
  quotationId?: Types.ObjectId;
  quotationNumber?: string;

  // Customer info snapshot
  customerType: "B2B" | "B2C";
  customerId?: Types.ObjectId;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  gstin?: string;
  placeOfSupply: string;
  placeOfSupplyCode?: string;

  // Addresses
  siteAddress?: string;
  billingAddress?: string;
  billingSameAsSite?: boolean;

  // Line items (immutable snapshot)
  lineItems: any[];

  // Totals (backend-calculated)
  subtotal: number;
  totalDiscount: number;
  taxableValue: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  gstTotal: number;
  roundOff: number;
  grandTotal: number;

  isInterState: boolean;

  // Company snapshot (frozen at creation time)
  companySnapshot?: any;

  // Payments
  amountPaid: number;
  amountDue: number;
  payments: any[];

  notes?: string;
  termsAndConditions?: string;

  // Cancellation
  cancelledAt?: Date;
  cancelReason?: string;

  isDeleted: boolean;
}

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true },
    invoiceDate: { type: Date, required: true, default: Date.now },
    dueDate: { type: Date },
    paymentTerms: { type: String },
    status: {
      type: String,
      enum: ["Draft", "Issued", "Partially Paid", "Paid", "Overdue", "Cancelled"],
      default: "Draft",
    },

    quotationId: { type: mongoose.Schema.Types.ObjectId, ref: "Quotation" },
    quotationNumber: { type: String },

    customerType: { type: String, enum: ["B2B", "B2C"], default: "B2C" },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer" },
    customerName: { type: String, default: "Customer" },
    customerPhone: { type: String },
    customerEmail: { type: String },
    gstin: { type: String },
    placeOfSupply: { type: String, default: "Tamil Nadu" },
    placeOfSupplyCode: { type: String },

    siteAddress: { type: String },
    billingAddress: { type: String },
    billingSameAsSite: { type: Boolean, default: false },

    lineItems: { type: [invoiceLineItemSchema], default: [] },

    subtotal: { type: Number, default: 0 },
    totalDiscount: { type: Number, default: 0 },
    taxableValue: { type: Number, default: 0 },
    cgstTotal: { type: Number, default: 0 },
    sgstTotal: { type: Number, default: 0 },
    igstTotal: { type: Number, default: 0 },
    gstTotal: { type: Number, default: 0 },
    roundOff: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },

    isInterState: { type: Boolean, default: false },

    companySnapshot: { type: mongoose.Schema.Types.Mixed },

    amountPaid: { type: Number, default: 0 },
    amountDue: { type: Number, default: 0 },
    payments: { type: [invoicePaymentSchema], default: [] },

    notes: { type: String },
    termsAndConditions: { type: String },

    cancelledAt: { type: Date },
    cancelReason: { type: String },

    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

invoiceSchema.index({ customerId: 1 });
invoiceSchema.index({ status: 1 });
invoiceSchema.index({ invoiceDate: -1 });
invoiceSchema.index({ quotationId: 1 });

const Invoice = mongoose.model<IInvoice>("Invoice", invoiceSchema);
export default Invoice;
