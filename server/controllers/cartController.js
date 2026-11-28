import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import asyncHandler from "../utils/asyncHandler.js";

const fail = (res, message, status = 400) => {
  res.status(status);
  throw new Error(message);
};

// Builds the cart response with live prices and stock from the database
const buildCartResponse = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate({
    path: "items.product",
    select: "name slug brand images variants isActive",
  });

  const empty = { items: [], itemCount: 0, subtotal: 0, hasIssues: false };
  if (!cart) return { success: true, cart: empty };

  // Remove items whose product was deleted
  const orphaned = cart.items.filter((i) => !i.product).map((i) => i._id);
  if (orphaned.length) {
    orphaned.forEach((id) => cart.items.pull(id));
    await cart.save();
  }

  const items = cart.items
    .filter((i) => i.product)
    .map((item) => {
      const p = item.product;
      const variant = p.variants.find((v) => v.size === item.size);
      const price = variant ? variant.price : 0;
      const stock = variant ? variant.stock : 0;

      let issue = null;
      if (!p.isActive || !variant) issue = "This item is no longer available";
      else if (stock === 0) issue = "Out of stock";
      else if (stock < item.quantity) issue = `Only ${stock} left in stock`;

      return {
        _id: item._id,
        product: {
          _id: p._id,
          name: p.name,
          slug: p.slug,
          brand: p.brand,
          image: p.images[0]?.url || null,
        },
        size: item.size,
        quantity: item.quantity,
        price,
        stock,
        lineTotal: price * item.quantity,
        issue,
      };
    });

  return {
    success: true,
    cart: {
      items,
      itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal: items.reduce((sum, i) => sum + i.lineTotal, 0),
      hasIssues: items.some((i) => i.issue),
    },
  };
};

// @route   GET /api/cart
// @access  Private
export const getCart = asyncHandler(async (req, res) => {
  res.json(await buildCartResponse(req.user._id));
});

// @route   POST /api/cart
// @access  Private
// Body: { productId, size, quantity }
export const addToCart = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  const size = Number(req.body.size);
  const quantity = req.body.quantity === undefined ? 1 : Number(req.body.quantity);

  if (!mongoose.isValidObjectId(productId)) fail(res, "A valid productId is required");
  if (!Number.isInteger(size)) fail(res, "Size is required");
  if (!Number.isInteger(quantity) || quantity < 1) fail(res, "Quantity must be a whole number, 1 or more");

  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) fail(res, "Product not found", 404);

  const variant = product.variants.find((v) => v.size === size);
  if (!variant) fail(res, `${size}ml is not available for this product`);
  if (variant.stock === 0) fail(res, "This size is out of stock");

  const cart = (await Cart.findOne({ user: req.user._id })) || new Cart({ user: req.user._id, items: [] });

  const existing = cart.items.find(
    (i) => i.product.toString() === productId && i.size === size
  );

  const newQuantity = (existing ? existing.quantity : 0) + quantity;
  if (newQuantity > variant.stock) {
    fail(res, `Only ${variant.stock} available in stock (you already have ${existing ? existing.quantity : 0} in your cart)`);
  }

  if (existing) {
    existing.quantity = newQuantity;
  } else {
    cart.items.push({ product: productId, size, quantity });
  }

  await cart.save();
  res.status(201).json(await buildCartResponse(req.user._id));
});

// @route   PUT /api/cart/:itemId
// @access  Private
// Body: { quantity }
export const updateCartItem = asyncHandler(async (req, res) => {
  const quantity = Number(req.body.quantity);
  if (!Number.isInteger(quantity) || quantity < 1) {
    fail(res, "Quantity must be a whole number, 1 or more");
  }

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) fail(res, "Cart is empty", 404);

  const item = cart.items.id(req.params.itemId);
  if (!item) fail(res, "Cart item not found", 404);

  const product = await Product.findOne({ _id: item.product, isActive: true });
  const variant = product?.variants.find((v) => v.size === item.size);
  if (!variant) fail(res, "This item is no longer available");

  if (quantity > variant.stock) fail(res, `Only ${variant.stock} available in stock`);

  item.quantity = quantity;
  await cart.save();

  res.json(await buildCartResponse(req.user._id));
});

// @route   DELETE /api/cart/:itemId
// @access  Private
export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) fail(res, "Cart is empty", 404);

  const item = cart.items.id(req.params.itemId);
  if (!item) fail(res, "Cart item not found", 404);

  cart.items.pull(req.params.itemId);
  await cart.save();

  res.json(await buildCartResponse(req.user._id));
});

// @route   DELETE /api/cart
// @access  Private
export const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });
  res.json(await buildCartResponse(req.user._id));
});