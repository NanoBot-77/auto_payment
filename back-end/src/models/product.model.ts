import mongoose, { Document, Types } from "mongoose";

export interface IProduct extends Document {
  name: string;
  sku: string;
  category?: Types.ObjectId | string;
  productType: "Goods" | "Service";
  description?: string;
  hsnSacCode?: string;
  unit?: string;
  sellingPrice: number;
  gstApplicable: boolean;
  gstRate: 0 | 5 | 12 | 18 | 28;
  isActive: boolean;
  isDeleted: boolean;
}

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ProductCategory",
    },
    productType: {
      type: String,
      enum: ["Goods", "Service"],
      default: "Goods",
    },
    description: {
      type: String,
      trim: true,
    },
    hsnSacCode: {
      type: String,
      trim: true,
    },
    unit: {
      type: String,
      trim: true,
    },
    sellingPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    gstApplicable: {
      type: Boolean,
      default: true,
    },
    gstRate: {
      type: Number,
      enum: [0, 5, 12, 18, 28],
      default: 18,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

productSchema.index({ name: 1 });
productSchema.index({ category: 1 });

const Product = mongoose.model<IProduct>("Product", productSchema);
export default Product;
