import { z } from "zod";

const email = z.string().trim().toLowerCase().email("Please provide a valid email").max(100);
const newPassword = z
  .string()
  .min(6, "Password must be at least 6 characters")
  .max(72, "Password must be at most 72 characters");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  email,
  password: newPassword,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required").max(72),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({ password: newPassword });

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60).optional(),
  phone: z.string().trim().max(20).optional(),
});

const addressSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(20),
  street: z.string().trim().min(3).max(200),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().max(60).default(""),
  postalCode: z.string().trim().max(20).default(""),
  country: z.string().trim().max(60).default("Pakistan"),
});
export const saveAddressSchema = addressSchema.extend({ isDefault: z.boolean().optional() });
export const createOrderSchema = z
  .object({
    paymentMethod: z.enum(["COD", "Stripe"]).default("COD"),
    addressId: z.string().trim().max(50).optional(),
    shippingAddress: addressSchema.optional(),
    couponCode: z.string().trim().max(30).optional(),
  })
  .refine((data) => data.addressId || data.shippingAddress, {
    message: "Delivery address is required",
    path: ["shippingAddress"],
  });

export const createReviewSchema = z.object({
  rating: z.coerce.number().int("Rating must be a whole number").min(1).max(5),
  comment: z.string().trim().max(1000).default(""),
});