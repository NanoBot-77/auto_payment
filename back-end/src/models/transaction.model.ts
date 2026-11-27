import mongoose, { Document, Types } from "mongoose";

export interface ITransaction extends Document {
  id: string; // The frontend sequential ID like INV-123
  customerId: string; // The ID of the customer it belongs to
  name: string;
  phone: string;
  billDate: string;
  followupDate: string;
  followupDateISO: string;
  followUpDateRaw: string;
  followUpTimeRaw: string;
  followUpDate: string;
  followUpTime: string;
  type: string;
  category: string;
  method: string;
  bank: string;
  amount: number;
  status: string;
  dateGroup: string;
  time: string;
  utr: string;
  upiId: string;
  notes: string;
  isDeleted: boolean;
  followupHistory: any[];
  notesHistory: any[];
  paymentHistory: any[];
  amountPaid: number;
  receipts: any[];
  vehicle?: string;
  driver?: string;
  from?: string;
  fromKms?: string;
  to?: string;
  toKms?: string;
}

const transactionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    customerId: { type: String },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    billDate: { type: String },
    followupDate: { type: String },
    followupDateISO: { type: String },
    followUpDateRaw: { type: String }, // Raw date string
    followUpTimeRaw: { type: String }, // Raw time string
    followUpDate: { type: String },
    followUpTime: { type: String },
    type: { type: String, default: "CREDIT" },
    category: { type: String },
    method: { type: String },
    bank: { type: String },
    amount: { type: Number, required: true },
    status: { type: String, default: "Pending" },
    dateGroup: { type: String },
    time: { type: String },
    utr: { type: String },
    upiId: { type: String },
    notes: { type: String },
    isDeleted: { type: Boolean, default: false },
    followupHistory: { type: Array, default: [] },
    notesHistory: { type: Array, default: [] },
    paymentHistory: { type: Array, default: [] },
    amountPaid: { type: Number, default: 0 },
    receipts: { type: Array, default: [] },
    vehicle: { type: String },
    driver: { type: String },
    from: { type: String },
    fromKms: { type: String },
    to: { type: String },
    toKms: { type: String },
  },
  {
    timestamps: true,
  }
);

const Transaction = mongoose.model<ITransaction>("Transaction", transactionSchema);
export default Transaction;
