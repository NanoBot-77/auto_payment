import mongoose, { Document, Types } from "mongoose";

// Immutable line item snapshot stored inside a quotation/invoice
const lineItemSchema = new mongoose.Schema(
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

export interface IQuotation extends Document {
  quotationNumber: string;
  quotationDate: Date;
  validUntil?: Date;
  status: "Draft" | "Sent" | "Accepted" | "Rejected" | "Expired" | "Converted";

  // Customer info snapshot
  customerType: "B2B" | "B2C";
  customerId?: Types.ObjectId;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  gstin?: string;
  placeOfSupply: string;
  placeOfSupplyCode?: string;

  // Project / lead
  projectName?: string;
  projectType?: string;
  leadSource?: string;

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

  // GST mode
  isInterState: boolean;

  // Company snapshot (frozen at creation time)
  companySnapshot?: any;

  notes?: string;
  termsAndConditions?: string;

  // Conversion
  convertedToInvoice: boolean;
  invoiceId?: Types.ObjectId;

  isDeleted: boolean;
}

const quotationSchema = new mongoose.Schema(
  {
    quotationNumber: { type: String, required: true, unique: true },
    quotationDate: { type: Date, required: true, default: Date.now },
    validUntil: { type: Date },
    status: {
      type: String,
      enum: ["Draft", "Sent", "Accepted", "Rejected", "Expired", "Converted"],
      default: "Draft",
    },

    customerType: { type: String, enum: ["B2B", "B2C"], default: "B2C" },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer" },
    customerName: { type: String, required: true },
    customerPhone: { type: String },
    customerEmail: { type: String },
    gstin: { type: String },
    placeOfSupply: { type: String, required: true },
    placeOfSupplyCode: { type: String },

    projectName: { type: String },
    projectType: { type: String },
    leadSource: { type: String },

    siteAddress: { type: String },
    billingAddress: { type: String },
    billingSameAsSite: { type: Boolean, default: false },

    lineItems: { type: [lineItemSchema], default: [] },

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

    notes: { type: String },
    termsAndConditions: { type: String },

    convertedToInvoice: { type: Boolean, default: false },
    invoiceId: { type: mongoose.Schema.Types.ObjectId, ref: "Invoice" },

    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

quotationSchema.index({ customerId: 1 });
quotationSchema.index({ status: 1 });
quotationSchema.index({ quotationDate: -1 });

const Quotation = mongoose.model<IQuotation>("Quotation", quotationSchema);
export default Quotation;
