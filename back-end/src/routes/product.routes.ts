import express from "express";
import ProductCategoryController from "../controllers/productCategory.controller";
import ProductController from "../controllers/product.controller";

const router = express.Router();

// Product Categories
router.route("/product-categories")
  .get(ProductCategoryController.getAll)
  .post(ProductCategoryController.create);

router.route("/product-categories/:categoryId")
  .put(ProductCategoryController.update)
  .delete(ProductCategoryController.delete);

// Products
router.post("/products/bulk-delete", ProductController.bulkDelete);

router.route("/products")
  .get(ProductController.getAll)
  .post(ProductController.create);

router.route("/products/:productId")
  .get(ProductController.getOne)
  .put(ProductController.update)
  .delete(ProductController.delete);

export default router;
