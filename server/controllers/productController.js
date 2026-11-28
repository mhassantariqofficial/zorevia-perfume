import mongoose from "mongoose";
import slugify from "slugify";
import Product from "../models/Product.js";
import asyncHandler from "../utils/asyncHandler.js";
import { uploadBuffer, deleteImage } from "../utils/cloudinaryHelpers.js";
import Review from "../models/Review.js";
import Order from "../models/Order.js";

const ALLOWED_SIZES = [30, 50, 100];

const fail = (res, message, status = 400) => {
  res.status(status);
  throw new Error(message);
};

// form-data sends objects as strings, so we parse them
const parseField = (res, value, fieldName, fallback) => {
  if (value === undefined || value === "") return fallback;
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    fail(res, `${fieldName} must be valid JSON`);
  }
};

const toBool = (value) => value === true || value === "true";

const normalizeNotes = (notes) => {
  const toArray = (v) =>
    Array.isArray(v)
      ? v.map((s) => String(s).trim()).filter(Boolean)
      : String(v || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

  return {
    top: toArray(notes?.top),
    middle: toArray(notes?.middle),
    base: toArray(notes?.base),
  };
};

const validateVariants = (res, variants) => {
  if (!Array.isArray(variants) || variants.length === 0) {
    fail(res, "At least one size variant is required");
  }

  const seen = new Set();
  return variants.map((v) => {
    const size = Number(v.size);
    const price = Number(v.price);
    const stock = Number(v.stock);

    if (!ALLOWED_SIZES.includes(size)) fail(res, `Size must be one of: ${ALLOWED_SIZES.join(", ")} ml`);
    if (!(price > 0)) fail(res, "Variant price must be greater than 0");
    if (!Number.isInteger(stock) || stock < 0) fail(res, "Variant stock must be a whole number, 0 or more");
    if (seen.has(size)) fail(res, `Duplicate variant size: ${size}ml`);

    seen.add(size);
    return { size, price, stock };
  });
};

const generateUniqueSlug = async (name, excludeId = null) => {
  const base = slugify(name, { lower: true, strict: true });
  let slug = base;
  let count = 1;

  while (
    await Product.findOne({
      slug,
      ...(excludeId && { _id: { $ne: excludeId } }),
    })
  ) {
    slug = `${base}-${count++}`;
  }
  return slug;
};

// @route   GET /api/products
// @access  Public (filters, search and sorting come in the next step)
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toList = (value) =>
  String(value || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

// @route   GET /api/products
// @access  Public
// Query params:
//   search     name or brand (partial match)
//   brand      one or more, comma separated (e.g. Zorevia)
//   family     one or more, comma separated (e.g. woody,oud)
//   size       one or more, comma separated (e.g. 50,100)
//   minPrice   minimum variant price
//   maxPrice   maximum variant price
//   inStock    "true" to hide out-of-stock products
//   featured   "true" for featured products only
//   sort       newest | price_asc | price_desc | rating
//   page, limit
export const getProducts = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 50);

  const { search, brand, family, size, minPrice, maxPrice, inStock, featured, sort } = req.query;

  const match = { isActive: true };

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    match.$or = [{ name: regex }, { brand: regex }];
  }

  if (brand) {
    match.brand = { $in: toList(brand).map((b) => new RegExp(`^${escapeRegex(b)}$`, "i")) };
  }

  if (family) {
    match.family = { $in: toList(family).map((f) => f.toLowerCase()) };
  }

  if (featured === "true") match.isFeatured = true;

  // Size, price and stock must all match on the SAME variant, so we use $elemMatch
  const variantCondition = {};

  if (size) {
    const sizes = toList(size).map(Number).filter((n) => !Number.isNaN(n));
    if (sizes.length) variantCondition.size = { $in: sizes };
  }

  const priceCondition = {};
  if (minPrice !== undefined && minPrice !== "" && !Number.isNaN(Number(minPrice))) {
    priceCondition.$gte = Number(minPrice);
  }
  if (maxPrice !== undefined && maxPrice !== "" && !Number.isNaN(Number(maxPrice))) {
    priceCondition.$lte = Number(maxPrice);
  }
  if (Object.keys(priceCondition).length) variantCondition.price = priceCondition;

  if (inStock === "true") variantCondition.stock = { $gt: 0 };

  if (Object.keys(variantCondition).length) {
    match.variants = { $elemMatch: variantCondition };
  }

  const sortOptions = {
    newest: { createdAt: -1, _id: -1 },
    price_asc: { minPrice: 1, _id: 1 },
    price_desc: { minPrice: -1, _id: 1 },
    rating: { ratingAvg: -1, ratingCount: -1, createdAt: -1, _id: -1 },
  };
  const sortStage = sortOptions[sort] || sortOptions.newest;

  const [result] = await Product.aggregate([
    { $match: match },
    { $addFields: { minPrice: { $min: "$variants.price" } } },
    { $sort: sortStage },
    {
      $facet: {
        items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
        total: [{ $count: "count" }],
      },
    },
  ]);

  const total = result.total[0]?.count || 0;

  // hydrate() turns plain objects back into documents so virtuals
  // (startingPrice, stockStatus, totalStock) are included in the JSON
  const products = result.items.map((doc) => Product.hydrate(doc));

  res.json({
    success: true,
    products,
    page,
    pages: Math.ceil(total / limit),
    total,
    limit,
  });
});

// @route   GET /api/products/filters
// @access  Public
// Gives the frontend the values for its filter sidebar
export const getFilterOptions = asyncHandler(async (req, res) => {
  const [brands, families, sizes, priceRange] = await Promise.all([
    Product.distinct("brand", { isActive: true }),
    Product.distinct("family", { isActive: true }),
    Product.distinct("variants.size", { isActive: true }),
    Product.aggregate([
      { $match: { isActive: true } },
      { $unwind: "$variants" },
      {
        $group: {
          _id: null,
          min: { $min: "$variants.price" },
          max: { $max: "$variants.price" },
        },
      },
    ]),
  ]);

  res.json({
    success: true,
    brands: brands.sort(),
    families: families.sort(),
    sizes: sizes.sort((a, b) => a - b),
    price: {
      min: priceRange[0]?.min || 0,
      max: priceRange[0]?.max || 0,
    },
  });
});

// @route   GET /api/products/admin/all
// @access  Admin
export const getAdminProducts = asyncHandler(async (req, res) => {
  const products = await Product.find().sort({ createdAt: -1 });
  res.json({ success: true, count: products.length, products });
});

// @route   GET /api/products/:id   (id or slug)
// @access  Public
export const getProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const product = mongoose.isValidObjectId(id)
    ? await Product.findOne({ _id: id, isActive: true })
    : await Product.findOne({ slug: id, isActive: true });

  if (!product) fail(res, "Product not found", 404);

  res.json({ success: true, product });
});

// @route   POST /api/products
// @access  Admin
export const createProduct = asyncHandler(async (req, res) => {
  const { name, brand, description, family } = req.body;

  if (!name || !description || !family) {
    fail(res, "Name, description and family are required");
  }

  const variants = validateVariants(res, parseField(res, req.body.variants, "variants", []));
  const notes = normalizeNotes(parseField(res, req.body.notes, "notes", {}));

  if (!req.files || req.files.length === 0) {
    fail(res, "At least one product image is required");
  }

  const images = await Promise.all(req.files.map((file) => uploadBuffer(file.buffer)));

  try {
    const product = await Product.create({
      name,
      slug: await generateUniqueSlug(name),
      brand: brand || "Zorevia",
      description,
      family,
      notes,
      images,
      variants,
      isFeatured: toBool(req.body.isFeatured),
      isActive: req.body.isActive === undefined ? true : toBool(req.body.isActive),
    });

    res.status(201).json({ success: true, product });
  } catch (error) {
    // Remove uploaded images if saving to the database fails
    await Promise.all(images.map((img) => deleteImage(img.public_id)));
    throw error;
  }
});

// @route   PUT /api/products/:id
// @access  Admin
// Optional: send `removeImages` as a JSON array of public_ids to delete old images
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) fail(res, "Product not found", 404);

  const { name, brand, description, family } = req.body;

  if (req.body.variants !== undefined) {
    product.variants = validateVariants(res, parseField(res, req.body.variants, "variants", []));
  }

  if (req.body.notes !== undefined) {
    product.notes = normalizeNotes(parseField(res, req.body.notes, "notes", {}));
  }

  if (name && name !== product.name) {
    product.name = name;
    product.slug = await generateUniqueSlug(name, product._id);
  }
  if (brand !== undefined) product.brand = brand;
  if (description !== undefined) product.description = description;
  if (family !== undefined) product.family = family;
  if (req.body.isFeatured !== undefined) product.isFeatured = toBool(req.body.isFeatured);
  if (req.body.isActive !== undefined) product.isActive = toBool(req.body.isActive);

  // Images to remove
  const removeIds = parseField(res, req.body.removeImages, "removeImages", []);
  const remaining = product.images.filter((img) => !removeIds.includes(img.public_id));
  const newFilesCount = req.files ? req.files.length : 0;

  if (remaining.length + newFilesCount === 0) {
    fail(res, "A product must have at least one image");
  }

  const toDelete = product.images.filter((img) => removeIds.includes(img.public_id));
  product.images = remaining;

  if (newFilesCount > 0) {
    const uploaded = await Promise.all(req.files.map((file) => uploadBuffer(file.buffer)));
    product.images.push(...uploaded);
  }

  await product.save();
  await Promise.all(toDelete.map((img) => deleteImage(img.public_id)));

  res.json({ success: true, product });
});

// @route   DELETE /api/products/:id
// @access  Admin
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) fail(res, "Product not found", 404);

  await Promise.all(product.images.map((img) => deleteImage(img.public_id)));
  await Review.deleteMany({ product: product._id });
  await product.deleteOne();

  res.json({ success: true, message: "Product deleted" });
});

// @route   GET /api/products/best-sellers
// @access  Public
// Ranked by quantity sold in non-cancelled orders. If there are not enough sales yet,
// the rest is filled with the best rated products.
export const getBestSellers = asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 4, 1), 12);

  const sales = await Order.aggregate([
    { $match: { orderStatus: { $ne: "Cancelled" } } },
    { $unwind: "$items" },
    { $group: { _id: "$items.product", sold: { $sum: "$items.quantity" } } },
    { $sort: { sold: -1 } },
    { $limit: limit * 3 },
  ]);

  const ids = sales.map((s) => s._id);
  const found = await Product.find({ _id: { $in: ids }, isActive: true });
  const byId = new Map(found.map((p) => [p._id.toString(), p]));

  let products = ids
    .map((id) => byId.get(id.toString()))
    .filter(Boolean)
    .slice(0, limit);

  if (products.length < limit) {
    const extra = await Product.find({
      isActive: true,
      _id: { $nin: products.map((p) => p._id) },
    })
      .sort({ ratingAvg: -1, ratingCount: -1, createdAt: -1 })
      .limit(limit - products.length);

    products = [...products, ...extra];
  }

  res.json({ success: true, products });
});

// @route   GET /api/products/admin/:id
// @access  Admin
export const getAdminProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) fail(res, "Product not found", 404);

  res.json({ success: true, product });
});