import express from "express";
import {
  getProducts,
  getFilterOptions,
  getBestSellers,
  getAdminProducts,
  getAdminProduct,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import { getProductReviews, createReview } from "../controllers/reviewController.js";
import { protect } from "../middleware/auth.js";
import { adminOnly } from "../middleware/admin.js";
import { validate } from "../middleware/validate.js";
import { createReviewSchema } from "../validators/schemas.js";
import upload from "../middleware/upload.js";

const router = express.Router();

router.get("/", getProducts);
router.get("/filters", getFilterOptions); // must be before "/:id"
router.get("/best-sellers", getBestSellers); // must be before "/:id"
router.get("/admin/all", protect, adminOnly, getAdminProducts); // must be before "/admin/:id"
router.get("/admin/:id", protect, adminOnly, getAdminProduct);

router.get("/:id/reviews", getProductReviews);
router.post("/:id/reviews", protect, validate(createReviewSchema), createReview);

router.get("/:id", getProduct);

router.post("/", protect, adminOnly, upload.array("images", 6), createProduct);
router.put("/:id", protect, adminOnly, upload.array("images", 6), updateProduct);
router.delete("/:id", protect, adminOnly, deleteProduct);

export default router;