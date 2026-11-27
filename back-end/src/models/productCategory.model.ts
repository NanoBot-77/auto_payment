import mongoose, { Document } from "mongoose";

export interface IProductCategory extends Document {
  name: string;
  description?: string;
  isDeleted: boolean;
}

const productCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

productCategorySchema.index({ name: 1 });

const ProductCategory = mongoose.model<IProductCategory>(
  "ProductCategory",
  productCategorySchema
);
export default ProductCategory;
