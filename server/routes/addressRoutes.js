import express from "express";
import {
  getAddresses,
  addAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
} from "../controllers/addressController.js";
import { protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { saveAddressSchema } from "../validators/schemas.js";

const router = express.Router();

router.use(protect);

router.get("/", getAddresses);
router.post("/", validate(saveAddressSchema), addAddress);
router.put("/:id/default", setDefaultAddress);
router.put("/:id", validate(saveAddressSchema), updateAddress);
router.delete("/:id", deleteAddress);

export default router;