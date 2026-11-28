import express from "express";
import { payForOrder, confirmPayment } from "../controllers/paymentController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.post("/checkout/:orderId", protect, payForOrder);
router.post("/confirm", protect, confirmPayment);

// The webhook route is added directly in server.js (it needs the raw body)

export default router;