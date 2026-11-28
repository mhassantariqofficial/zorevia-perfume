import mongoose from "mongoose";
import Wishlist from "../models/Wishlist.js";
import Product from "../models/Product.js";
import asyncHandler from "../utils/asyncHandler.js";

const fail = (res, message, status = 400) => {
  res.status(status);
  throw new Error(message);
};

const getWishlistProducts = async (userId) => {
  const wishlist = await Wishlist.findOne({ user: userId }).populate({
    path: "products",
    select: "name slug brand family images variants isActive isFeatured ratingAvg ratingCount",
  });

  if (!wishlist) return [];

  // Hide deleted or inactive products
  return wishlist.products.filter((p) => p && p.isActive);
};

// @route   GET /api/wishlist
// @access  Private
export const getWishlist = asyncHandler(async (req, res) => {
  const products = await getWishlistProducts(req.user._id);
  res.json({ success: true, count: products.length, products });
});

// @route   POST /api/wishlist/:productId
// @access  Private
export const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  if (!mongoose.isValidObjectId(productId)) fail(res, "Invalid product id");

  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) fail(res, "Product not found", 404);

  // $addToSet makes sure the same product is never added twice
  await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    { $addToSet: { products: productId } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const products = await getWishlistProducts(req.user._id);
  res.status(201).json({ success: true, count: products.length, products });
});

// @route   DELETE /api/wishlist/:productId
// @access  Private
export const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  if (!mongoose.isValidObjectId(productId)) fail(res, "Invalid product id");

  await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    { $pull: { products: productId } }
  );

  const products = await getWishlistProducts(req.user._id);
  res.json({ success: true, count: products.length, products });
});