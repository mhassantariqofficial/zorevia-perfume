import mongoose from "mongoose";

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Coupon code is required"],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
    },
    discountType: {
      type: String,
      enum: ["percentage", "flat"],
      required: [true, "Discount type is required"],
    },
    value: {
      type: Number,
      required: [true, "Discount value is required"],
      min: [1, "Discount value must be at least 1"],
    },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, required: [true, "Expiry date is required"] },
    usageLimit: { type: Number, default: null, min: 1 }, // null = unlimited
    usedCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

couponSchema.pre("validate", function () {
  if (this.discountType === "percentage" && this.value > 100) {
    this.invalidate("value", "Percentage discount cannot be more than 100");
  }
});

couponSchema.virtual("isExpired").get(function () {
  return this.expiresAt < new Date();
});

const Coupon = mongoose.model("Coupon", couponSchema);

export default Coupon;