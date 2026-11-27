import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import asyncHandler from "../utils/asyncHandler";
import Product from "../models/product.model";
import ApiResponse from "../utils/ApiResponse";
import ErrorResponse from "../utils/errorResponse";

class ProductController {
  static getAll = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const {
        search,
        category,
        productType,
        isActive,
        page = "1",
        limit = "10",
      } = req.query;

      const query: any = { isDeleted: false };

      if (search) {
        query.$or = [
          { name: { $regex: search as string, $options: "i" } },
          { sku: { $regex: search as string, $options: "i" } },
          { description: { $regex: search as string, $options: "i" } },
        ];
      }
      if (category) query.category = category;
      if (productType) query.productType = productType;
      if (isActive !== undefined && isActive !== "") {
        query.isActive = isActive === "true";
      }

      const pageNum = Math.max(1, parseInt(page as string));
      const limitNum = Math.min(100, Math.max(1, parseInt(limit as string)));
      const skip = (pageNum - 1) * limitNum;

      const [products, total] = await Promise.all([
        Product.find(query)
          .populate("category", "name")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limitNum),
        Product.countDocuments(query),
      ]);

      res.status(200).json(
        new ApiResponse(200, {
          products,
          pagination: {
            total,
            page: pageNum,
            limit: limitNum,
            pages: Math.ceil(total / limitNum),
          },
        })
      );
    }
  );

  static getOne = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { productId } = req.params;
      const product = await Product.findOne({
        _id: productId,
        isDeleted: false,
      }).populate("category", "name");
      if (!product) {
        return next(new ErrorResponse("Product not found", 404));
      }
      res.status(200).json(new ApiResponse(200, product));
    }
  );

  static create = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const {
        name,
        sku,
        category,
        productType,
        description,
        hsnSacCode,
        unit,
        sellingPrice,
        gstApplicable,
        gstRate,
        isActive,
      } = req.body;

      if (!name || !sku || sellingPrice === undefined) {
        return next(
          new ErrorResponse("Name, SKU, and Selling Price are required", 400)
        );
      }

      // Duplicate SKU check
      const existing = await Product.findOne({
        sku: sku.toString().trim().toUpperCase(),
        isDeleted: false,
      });
      if (existing) {
        return next(
          new ErrorResponse(`Product with SKU "${sku}" already exists`, 409)
        );
      }

      const product = await Product.create({
        name: name.trim(),
        sku: sku.trim().toUpperCase(),
        category: category || undefined,
        productType: productType || "Goods",
        description: description?.trim(),
        hsnSacCode: hsnSacCode?.trim(),
        unit: unit?.trim(),
        sellingPrice: parseFloat(sellingPrice),
        gstApplicable: gstApplicable !== false && gstApplicable !== "false",
        gstRate: gstApplicable ? (parseInt(gstRate) || 18) : 0,
        isActive: isActive !== false && isActive !== "false",
      });

      const populated = await product.populate("category", "name");
      res
        .status(201)
        .json(new ApiResponse(201, populated, "Product created successfully"));
    }
  );

  static update = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { productId } = req.params;
      const updateData = { ...req.body };

      // SKU uniqueness check if updating SKU
      if (updateData.sku) {
        const sku = updateData.sku.toString().trim().toUpperCase();
        updateData.sku = sku;
        const existing = await Product.findOne({
          sku,
          isDeleted: false,
          _id: { $ne: productId },
        });
        if (existing) {
          return next(
            new ErrorResponse(`Product with SKU "${sku}" already exists`, 409)
          );
        }
      }

      // Normalize
      delete updateData._id;
      delete updateData.createdAt;
      delete updateData.updatedAt;
      delete updateData.__v;

      if (updateData.gstApplicable === false || updateData.gstApplicable === "false") {
        updateData.gstRate = 0;
      }

      const product = await Product.findOneAndUpdate(
        { _id: productId, isDeleted: false },
        { $set: updateData },
        { new: true }
      ).populate("category", "name");

      if (!product) {
        return next(new ErrorResponse("Product not found", 404));
      }
      res
        .status(200)
        .json(new ApiResponse(200, product, "Product updated successfully"));
    }
  );

  static delete = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { productId } = req.params;
      const product = await Product.findOneAndUpdate(
        { _id: productId, isDeleted: false },
        { $set: { isDeleted: true } },
        { new: true }
      );
      if (!product) {
        return next(new ErrorResponse("Product not found", 404));
      }
      res
        .status(200)
        .json(new ApiResponse(200, {}, "Product archived successfully"));
    }
  );

  static bulkDelete = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      const { ids } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return next(new ErrorResponse("No product IDs provided", 400));
      }
      const validIds = ids.filter(id => mongoose.isValidObjectId(id));
      await Product.updateMany(
        { _id: { $in: validIds }, isDeleted: false },
        { $set: { isDeleted: true } }
      );
      res
        .status(200)
        .json(
          new ApiResponse(
            200,
            { count: ids.length },
            `${ids.length} products deleted successfully`
          )
        );
    }
  );
}

export default ProductController;
