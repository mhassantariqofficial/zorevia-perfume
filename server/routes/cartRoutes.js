import express from "express";
import {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
} from "../controllers/cartController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.use(protect); // every cart route needs login

router.get("/", getCart);
router.post("/", addToCart);
router.delete("/", clearCart); // must be before "/:itemId"
router.put("/:itemId", updateCartItem);
router.delete("/:itemId", removeCartItem);

export default router;