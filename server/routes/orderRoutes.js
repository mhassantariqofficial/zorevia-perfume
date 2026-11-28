import express from "express";
import {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelMyOrder,
  getAllOrders,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { protect } from "../middleware/auth.js";
import { adminOnly } from "../middleware/admin.js";
import { validate } from "../middleware/validate.js";
import { createOrderSchema } from "../validators/schemas.js";

const router = express.Router();

router.use(protect);

router.post("/", validate(createOrderSchema), createOrder);
router.get("/my", getMyOrders); // must be before "/:id"
router.get("/", adminOnly, getAllOrders);
router.get("/:id", getOrderById);
router.put("/:id/cancel", cancelMyOrder);
router.put("/:id/status", adminOnly, updateOrderStatus);

export default router;