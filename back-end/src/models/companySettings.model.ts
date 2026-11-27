import mongoose, { Document } from "mongoose";

export interface IGstRegistrationSubdoc {
  gstin?: string;
  registeredState?: string;
  stateCode?: string;
  registrationType?: string;
  isDefault?: boolean;
}

export interface ICompanySettings extends Document {
  merchantId: string;
  // A. Company Information
  companyName: string;
  businessType?: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country: string;

  // B. GST Registration
  gstApplicable: boolean;
  gstin?: string;
  pan?: string;
  registeredState: string;
  stateCode: string;
  registrationType?: string;
  defaultGstRate: number;
  gstRegistrations: IGstRegistrationSubdoc[];

  // C. Document Configuration
  quotationPrefix: string;
  invoicePrefix: string;
  financialYear?: string;
  currency: string;
  paymentTerms: number;
  defaultPaymentTerms?: number;
  invoiceFooter?: string;
  termsAndConditions?: string;
  defaultNotes?: string;
  defaultTermsConditions?: string;
  authorizedPerson?: string;

  // D. Branding & Signature
  logoUrl?: string;
  companyLogo?: string;
  signatureUrl?: string;

  // E. Bank Details
  bankDetails?: {
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
    accountHolderName?: string;
    branchName?: string;
    upiId?: string;
  };
  bankName?: string;
  accountNumber?: string;
  ifscCode?: string;
  upiId?: string;

  // Counters
  invoiceCounter: number;
  quotationCounter: number;
}

const gstRegistrationSchema = new mongoose.Schema(
  {
    gstin: { type: String, trim: true, uppercase: true },
    registeredState: { type: String, trim: true },
    stateCode: { type: String, trim: true },
    registrationType: { type: String, default: "Regular" },
    isDefault: { type: Boolean, default: false },
  },
  { _id: false }
);

const companySettingsSchema = new mongoose.Schema(
  {
    merchantId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      default: "MID-984210-IN",
    },
    // Company Information
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    businessType: {
      type: String,
      trim: true,
      default: "Proprietorship",
    },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    website: { type: String, trim: true },
    address: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    pincode: { type: String, trim: true },
    country: { type: String, default: "India", trim: true },

    // GST Registration
    gstApplicable: { type: Boolean, default: true },
    gstin: { type: String, trim: true, uppercase: true },
    pan: { type: String, trim: true, uppercase: true },
    registeredState: { type: String, required: true, trim: true },
    stateCode: { type: String, required: true, trim: true },
    registrationType: { type: String, default: "Regular", trim: true },
    defaultGstRate: { type: Number, default: 18 },
    gstRegistrations: { type: [gstRegistrationSchema], default: [] },

    // Document Configuration
    quotationPrefix: { type: String, default: "QT-", trim: true },
    invoicePrefix: { type: String, default: "INV-", trim: true },
    financialYear: { type: String, default: "2024-2025", trim: true },
    currency: { type: String, default: "INR (₹)", trim: true },
    paymentTerms: { type: Number, default: 30 },
    defaultPaymentTerms: { type: Number, default: 30 },
    invoiceFooter: {
      type: String,
      default: "This is a computer generated document and does not require a physical signature.",
    },
    termsAndConditions: { type: String, default: "1. Payment is due within the agreed payment terms.\n2. Goods once sold will not be returned." },
    defaultNotes: { type: String, default: "Thank you for your business!" },
    defaultTermsConditions: { type: String },
    authorizedPerson: { type: String, trim: true },

    // Branding
    logoUrl: { type: String },
    companyLogo: { type: String },
    signatureUrl: { type: String },

    // Bank Details
    bankDetails: {
      bankName: { type: String, trim: true },
      accountNumber: { type: String, trim: true },
      ifscCode: { type: String, trim: true, uppercase: true },
      accountHolderName: { type: String, trim: true },
      branchName: { type: String, trim: true },
      upiId: { type: String, trim: true },
    },
    bankName: { type: String, trim: true },
    accountNumber: { type: String, trim: true },
    ifscCode: { type: String, trim: true, uppercase: true },
    upiId: { type: String, trim: true },

    // Sequence Counters
    invoiceCounter: { type: Number, default: 0 },
    quotationCounter: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Keep legacy fields in sync before saving
companySettingsSchema.pre("save", function (next) {
  if (this.bankDetails) {
    this.bankName = this.bankDetails.bankName || this.bankName;
    this.accountNumber = this.bankDetails.accountNumber || this.accountNumber;
    this.ifscCode = this.bankDetails.ifscCode || this.ifscCode;
    this.upiId = this.bankDetails.upiId || this.upiId;
  }
  if (this.logoUrl && !this.companyLogo) {
    this.companyLogo = this.logoUrl;
  }
  if (this.companyLogo && !this.logoUrl) {
    this.logoUrl = this.companyLogo;
  }
  if (!this.state && this.registeredState) {
    this.state = this.registeredState;
  }
  if (this.state && !this.registeredState) {
    this.registeredState = this.state;
  }
  if (this.paymentTerms && !this.defaultPaymentTerms) {
    this.defaultPaymentTerms = this.paymentTerms;
  }
  next();
});

const CompanySettings = mongoose.model<ICompanySettings>(
  "CompanySettings",
  companySettingsSchema
);
export default CompanySettings;
