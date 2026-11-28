import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import slugify from "slugify";
import cloudinary from "./config/cloudinary.js";
import Product from "./models/Product.js";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IMAGES_DIR = path.join(__dirname, "seed-images");

// Edit prices, stock, notes and descriptions as you like
const products = [
  {
    name: "Zorevia Élan",
    family: "fresh",
    description: "A fresh, elegant and modern fragrance for everyday confidence.",
    notes: {
      top: ["Bergamot", "Grapefruit"],
      middle: ["Lavender", "Sage"],
      base: ["Cedarwood", "Musk"],
    },
    variants: [
      { size: 30, price: 3000, stock: 20 },
      { size: 50, price: 4500, stock: 15 },
      { size: 100, price: 7500, stock: 10 },
    ],
    images: ["elan.png"],
    isFeatured: true,
  },
  {
    name: "Zorevia Intense",
    family: "aquatic",
    description: "A deep, powerful and long lasting fragrance with a cool character.",
    notes: {
      top: ["Sea Salt", "Mint"],
      middle: ["Juniper", "Geranium"],
      base: ["Vetiver", "Ambergris"],
    },
    variants: [
      { size: 30, price: 3200, stock: 20 },
      { size: 50, price: 4800, stock: 15 },
      { size: 100, price: 8000, stock: 10 },
    ],
    images: ["intense.png"],
    isFeatured: false,
  },
  {
    name: "Zorevia Vantage",
    family: "spicy",
    description: "A strong, confident and bold fragrance that leaves a lasting impression.",
    notes: {
      top: ["Pink Pepper", "Cardamom"],
      middle: ["Saffron", "Red Apple"],
      base: ["Amber", "Leather"],
    },
    variants: [
      { size: 30, price: 3300, stock: 20 },
      { size: 50, price: 5000, stock: 15 },
      { size: 100, price: 8200, stock: 10 },
    ],
    images: ["vantage.png"],
    isFeatured: true,
  },
  {
    name: "Zorevia Legacy",
    family: "woody",
    description: "A refined, distinct and unforgettable woody fragrance with a green touch.",
    notes: {
      top: ["Green Apple", "Bergamot"],
      middle: ["Fig Leaf", "Patchouli"],
      base: ["Sandalwood", "Oakmoss"],
    },
    variants: [
      { size: 30, price: 3400, stock: 20 },
      { size: 50, price: 5200, stock: 15 },
      { size: 100, price: 8500, stock: 10 },
    ],
    images: ["legacy.png"],
    isFeatured: false,
  },
  {
    name: "Zorevia Noir",
    family: "amber",
    description: "A bold, mysterious and timeless evening fragrance.",
    notes: {
      top: ["Lemon", "Black Pepper"],
      middle: ["Cinnamon", "Black Rose"],
      base: ["Oud", "Amber"],
    },
    variants: [
      { size: 30, price: 3500, stock: 20 },
      { size: 50, price: 5500, stock: 15 },
      { size: 100, price: 9000, stock: 10 },
    ],
    images: ["noir.png", "noir-packing.png"],
    isFeatured: true,
  },
  {
    name: "Zorevia Oud",
    family: "oud",
    description: "A rich, warm and luxurious oud fragrance with deep smoky woods.",
    notes: {
      top: ["Saffron", "Cardamom"],
      middle: ["Rose", "Incense"],
      base: ["Agarwood", "Amber", "Musk"],
    },
    variants: [
      { size: 30, price: 4000, stock: 20 },
      { size: 50, price: 6000, stock: 15 },
      { size: 100, price: 10000, stock: 10 },
    ],
    images: ["oud.png"],
    isFeatured: true,
  },
];

const uploadLocalImage = async (fileName) => {
  const result = await cloudinary.uploader.upload(path.join(IMAGES_DIR, fileName), {
    folder: "zorevia/products",
    resource_type: "image",
    transformation: [{ width: 1200, crop: "limit", quality: "auto", fetch_format: "auto" }],
  });
  return { url: result.secure_url, public_id: result.public_id };
};

const seedProducts = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    for (const item of products) {
      const slug = slugify(item.name, { lower: true, strict: true });

      const exists = await Product.findOne({ slug });
      if (exists) {
        console.log(`Skipped (already exists): ${item.name}`);
        continue;
      }

      console.log(`Uploading images for ${item.name}...`);
      const images = [];
      for (const fileName of item.images) {
        images.push(await uploadLocalImage(fileName));
      }

      await Product.create({
        name: item.name,
        slug,
        brand: "Zorevia",
        description: item.description,
        family: item.family,
        notes: item.notes,
        images,
        variants: item.variants,
        isFeatured: item.isFeatured,
      });

      console.log(`Created: ${item.name}`);
    }

    console.log("Seeding finished");
  } catch (error) {
    console.error("Seed error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

seedProducts();