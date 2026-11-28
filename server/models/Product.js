import mongoose from "mongoose";

const variantSchema = new mongoose.Schema({
  size: { type: Number, enum: [30, 50, 100], required: true }, // in ml
  price: { type: Number, required: true, min: 0 },
  stock: { type: Number, required: true, min: 0, default: 0 },
});

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Product name is required"], trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    brand: { type: String, trim: true, default: "Zorevia" },
    description: { type: String, required: [true, "Description is required"] },
    family: {
      type: String,
      enum: ["woody", "fresh", "oud", "spicy", "aquatic", "amber"],
      required: [true, "Fragrance family is required"],
    },
    notes: {
      top: [{ type: String, trim: true }],
      middle: [{ type: String, trim: true }],
      base: [{ type: String, trim: true }],
    },
    images: [
      {
        url: { type: String, required: true },
        public_id: { type: String, required: true },
      },
    ],
    variants: {
      type: [variantSchema],
      validate: [(v) => v.length > 0, "At least one variant is required"],
    },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

productSchema.index({ name: "text", brand: "text" });

productSchema.virtual("startingPrice").get(function () {
  if (!this.variants || this.variants.length === 0) return 0;
  return Math.min(...this.variants.map((v) => v.price));
});

productSchema.virtual("totalStock").get(function () {
  return (this.variants || []).reduce((sum, v) => sum + v.stock, 0);
});

productSchema.virtual("stockStatus").get(function () {
  const total = (this.variants || []).reduce((sum, v) => sum + v.stock, 0);
  if (total === 0) return "Out of stock";
  if (total <= 10) return "Low stock";
  return "In stock";
});

const Product = mongoose.model("Product", productSchema);

export default Product;