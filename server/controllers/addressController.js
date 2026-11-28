import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";

const MAX_ADDRESSES = 10;

const fail = (res, message, status = 400) => {
  res.status(status);
  throw new Error(message);
};

// Only one address can be the default
const makeOnlyDefault = (user, addressId) => {
  user.addresses.forEach((a) => {
    a.isDefault = a._id.toString() === addressId.toString();
  });
};

const sendAddresses = (res, user, status = 200) =>
  res.status(status).json({ success: true, addresses: user.addresses });

// @route   GET /api/addresses
// @access  Private
export const getAddresses = asyncHandler(async (req, res) => {
  res.json({ success: true, addresses: req.user.addresses });
});

// @route   POST /api/addresses
// @access  Private
export const addAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (user.addresses.length >= MAX_ADDRESSES) {
    fail(res, `You can save up to ${MAX_ADDRESSES} addresses`);
  }

  const { isDefault, ...fields } = req.body;
  const isFirst = user.addresses.length === 0;

  user.addresses.push({ ...fields, isDefault: false });
  const added = user.addresses[user.addresses.length - 1];

  // The first address is always the default
  if (isFirst || isDefault === true) makeOnlyDefault(user, added._id);

  await user.save();
  sendAddresses(res, user, 201);
});

// @route   PUT /api/addresses/:id
// @access  Private
export const updateAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const address = user.addresses.id(req.params.id);
  if (!address) fail(res, "Address not found", 404);

  const { isDefault, ...fields } = req.body;
  address.set(fields);

  if (isDefault === true) makeOnlyDefault(user, address._id);

  await user.save();
  sendAddresses(res, user);
});

// @route   PUT /api/addresses/:id/default
// @access  Private
export const setDefaultAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const address = user.addresses.id(req.params.id);
  if (!address) fail(res, "Address not found", 404);

  makeOnlyDefault(user, address._id);

  await user.save();
  sendAddresses(res, user);
});

// @route   DELETE /api/addresses/:id
// @access  Private
export const deleteAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const address = user.addresses.id(req.params.id);
  if (!address) fail(res, "Address not found", 404);

  const wasDefault = address.isDefault;
  user.addresses.pull(req.params.id);

  // If the default was deleted, the first remaining address becomes the default
  if (wasDefault && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }

  await user.save();
  sendAddresses(res, user);
});