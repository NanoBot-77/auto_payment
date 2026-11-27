import { Request, Response, NextFunction } from "express";
import asyncHandler from "../utils/asyncHandler";
import ProductCategory from "../models/productCategory.model";
import Product from "../models/product.model";
import ApiResponse from "../utils/ApiResponse";
import ErrorResponse from "../utils/errorResponse";

class ProductCategoryController {
  static getAll = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { search } = req.query;
      const query: any = { isDeleted: false };
      if (search) {
        query.name = { $regex: search as string, $options: "i" };
      }
      const categories = await ProductCategory.find(query).sort({ name: 1 });
      res.status(200).json(new ApiResponse(200, categories));
    }
  );

  static create = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { name, description } = req.body;
      if (!name || !name.trim()) {
        return next(new ErrorResponse("Category name is required", 400));
      }
      // Duplicate check
      const existing = await ProductCategory.findOne({
        name: { $regex: `^${name.trim()}$`, $options: "i" },
        isDeleted: false,
      });
      if (existing) {
        return next(new ErrorResponse("Category with this name already exists", 409));
      }
      const category = await ProductCategory.create({
        name: name.trim(),
        description: description?.trim(),
      });
      res.status(201).json(new ApiResponse(201, category, "Category created successfully"));
    }
  );

  static update = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { categoryId } = req.params;
      const { name, description } = req.body;
      if (!name || !name.trim()) {
        return next(new ErrorResponse("Category name is required", 400));
      }
      // Duplicate check (excluding current)
      const existing = await ProductCategory.findOne({
        name: { $regex: `^${name.trim()}$`, $options: "i" },
        isDeleted: false,
        _id: { $ne: categoryId },
      });
      if (existing) {
        return next(new ErrorResponse("Category with this name already exists", 409));
      }
      const category = await ProductCategory.findByIdAndUpdate(
        categoryId,
        { name: name.trim(), description: description?.trim() },
        { new: true }
      );
      if (!category) {
        return next(new ErrorResponse("Category not found", 404));
      }
      res.status(200).json(new ApiResponse(200, category, "Category updated successfully"));
    }
  );

  static delete = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { categoryId } = req.params;
      const category = await ProductCategory.findById(categoryId);
      if (!category || category.isDeleted) {
        return next(new ErrorResponse("Category not found", 404));
      }
      // Check if any active products still reference this category
      const productCount = await Product.countDocuments({
        category: categoryId,
        isDeleted: false,
      });
      if (productCount > 0) {
        return next(
          new ErrorResponse(
            `Cannot delete category: ${productCount} active product(s) still reference it. Reassign or archive those products first.`,
            409
          )
        );
      }
      category.isDeleted = true;
      await category.save();
      res.status(200).json(new ApiResponse(200, {}, "Category deleted successfully"));
    }
  );
}

export default ProductCategoryController;
