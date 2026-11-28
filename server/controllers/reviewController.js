import mongoose from "mongoose";
import Review from "../models/Review.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import asyncHandler from "../utils/asyncHandler.js";
import { updateProductRating } from "../utils/ratingHelpers.js";

const fail = (res, message, status = 400) => {
  res.status(status);
  throw new Error(message);
};

// Finds an active product by id or slug
const findProduct = async (idOrSlug) =>
  mongoose.isValidObjectId(idOrSlug)
    ? Product.findOne({ _id: idOrSlug, isActive: true })
    : Product.findOne({ slug: idOrSlug, isActive: true });

// @route   GET /api/products/:id/reviews
// @access  Public
export const getProductReviews = asyncHandler(async (req, res) => {
  const product = await findProduct(req.params.id);
  if (!product) fail(res, "Product not found", 404);

  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);

  const filter = { product: product._id };

  const [total, reviews, breakdownRaw] = await Promise.all([
    Review.countDocuments(filter),
    Review.find(filter)
      .populate("user", "name")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Review.aggregate([
      { $match: filter },
      { $group: { _id: "$rating", count: { $sum: 1 } } },
    ]),
  ]);

  // How many reviews for each star: { "1": 0, "2": 1, ... "5": 4 }
  const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  breakdownRaw.forEach((b) => {
    breakdown[b._id] = b.count;
  });

  res.json({
    success: true,
    reviews,
    ratingAvg: product.ratingAvg,
    ratingCount: product.ratingCount,
    breakdown,
    page,
    pages: Math.ceil(total / limit),
    total,
  });
});

// @route   POST /api/products/:id/reviews
// @access  Private (only customers who received the product)
// Body: { rating, comment }
export const createReview = asyncHandler(async (req, res) => {
  const rating = Number(req.body.rating);
  const comment = String(req.body.comment || "").trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    fail(res, "Rating must be a whole number from 1 to 5");
  }
  if (comment.length > 1000) fail(res, "Comment cannot be longer than 1000 characters");

  const product = await findProduct(req.params.id);
  if (!product) fail(res, "Product not found", 404);

  // Must have a Delivered order that contains this product
  const hasReceived = await Order.exists({
    user: req.user._id,
    orderStatus: "Delivered",
    "items.product": product._id,
  });
  if (!hasReceived) {
    fail(res, "You can only review products that you have bought and received", 403);
  }

  const alreadyReviewed = await Review.exists({ user: req.user._id, product: product._id });
  if (alreadyReviewed) fail(res, "You have already reviewed this product");

  let review;
  try {
    review = await Review.create({
      user: req.user._id,
      product: product._id,
      rating,
      comment,
    });
  } catch (error) {
    // Two requests at the same time can still hit the unique index
    if (error.code === 11000) fail(res, "You have already reviewed this product");
    throw error;
  }

  await updateProductRating(product._id);

  await review.populate("user", "name");
  res.status(201).json({ success: true, review });
});

// @route   DELETE /api/reviews/:id
// @access  Private (review owner or admin)
export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) fail(res, "Review not found", 404);

  const isOwner = review.user.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== "admin") fail(res, "Review not found", 404);

  const productId = review.product;
  await review.deleteOne();
  await updateProductRating(productId);

  res.json({ success: true, message: "Review deleted" });
});