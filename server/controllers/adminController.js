import Order from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ORDER_STATUSES } from "../utils/orderConfig.js";

const LOW_STOCK_LIMIT = 5;
const TIMEZONE = "Asia/Karachi";
const DAY_MS = 24 * 60 * 60 * 1000;

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// "2026-10-24" style day key in the shop's timezone
const dayKey = (timestamp) =>
  new Date(timestamp).toLocaleDateString("en-CA", { timeZone: TIMEZONE });

// @route   GET /api/admin/stats
// @access  Admin
export const getStats = asyncHandler(async (req, res) => {
  const now = Date.now();
  const thirtyDaysAgo = new Date(now - 30 * DAY_MS);

  // Last 7 days (oldest first), used for the chart
  const days = Array.from({ length: 7 }, (_, i) => dayKey(now - (6 - i) * DAY_MS));
  const chartStart = new Date(`${days[0]}T00:00:00+05:00`);

  const [
    salesAgg,
    statusAgg,
    totalCustomers,
    newCustomers,
    totalProducts,
    lowStockList,
    topSelling,
    dailyAgg,
    recentOrders,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { paymentStatus: "Paid" } },
      { $group: { _id: null, total: { $sum: "$totalAmount" }, count: { $sum: 1 } } },
    ]),
    Order.aggregate([{ $group: { _id: "$orderStatus", count: { $sum: 1 } } }]),
    User.countDocuments({ role: "customer" }),
    User.countDocuments({ role: "customer", createdAt: { $gte: thirtyDaysAgo } }),
    Product.countDocuments(),
    Product.aggregate([
      { $match: { isActive: true } },
      { $unwind: "$variants" },
      { $match: { "variants.stock": { $lte: LOW_STOCK_LIMIT } } },
      { $sort: { "variants.stock": 1, name: 1 } },
      { $project: { name: 1, size: "$variants.size", stock: "$variants.stock" } },
    ]),
    Order.aggregate([
      { $match: { orderStatus: { $ne: "Cancelled" } } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.product",
          name: { $first: "$items.name" },
          image: { $first: "$items.image" },
          sold: { $sum: "$items.quantity" },
          revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
        },
      },
      { $sort: { sold: -1 } },
      { $limit: 5 },
    ]),
    Order.aggregate([
      { $match: { createdAt: { $gte: chartStart }, orderStatus: { $ne: "Cancelled" } } },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: TIMEZONE },
          },
          orders: { $sum: 1 },
          amount: { $sum: "$totalAmount" },
        },
      },
    ]),
    Order.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(5)
      .select("orderNumber user totalAmount orderStatus paymentStatus createdAt"),
  ]);

  const ordersByStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
  statusAgg.forEach((s) => {
    ordersByStatus[s._id] = s.count;
  });
  const totalOrders = Object.values(ordersByStatus).reduce((sum, n) => sum + n, 0);

  const dailyMap = new Map(dailyAgg.map((d) => [d._id, d]));
  const last7Days = days.map((date) => ({
    date,
    orders: dailyMap.get(date)?.orders || 0,
    amount: dailyMap.get(date)?.amount || 0,
  }));

  res.json({
    success: true,
    stats: {
      totalSales: salesAgg[0]?.total || 0,
      paidOrders: salesAgg[0]?.count || 0,
      totalOrders,
      ordersByStatus,
      totalCustomers,
      newCustomers,
      totalProducts,
      lowStockCount: lowStockList.length,
      lowStock: lowStockList.slice(0, 10),
      topSelling,
      last7Days,
      recentOrders,
    },
  });
});

// @route   GET /api/admin/customers
// @access  Admin
// Query: search, page, limit
export const getCustomers = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 15, 1), 100);

  const match = { role: "customer" };
  const search = String(req.query.search || "").trim();
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    match.$or = [{ name: regex }, { email: regex }];
  }

  const [result] = await User.aggregate([
    { $match: match },
    { $sort: { createdAt: -1 } },
    {
      $facet: {
        items: [
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $lookup: {
              from: "orders",
              localField: "_id",
              foreignField: "user",
              as: "orders",
            },
          },
          {
            $project: {
              name: 1,
              email: 1,
              phone: 1,
              createdAt: 1,
              orderCount: { $size: "$orders" },
              totalSpent: {
                $sum: {
                  $map: {
                    input: {
                      $filter: {
                        input: "$orders",
                        as: "o",
                        cond: { $ne: ["$$o.orderStatus", "Cancelled"] },
                      },
                    },
                    as: "o",
                    in: "$$o.totalAmount",
                  },
                },
              },
            },
          },
        ],
        total: [{ $count: "count" }],
      },
    },
  ]);

  const total = result.total[0]?.count || 0;

  res.json({
    success: true,
    customers: result.items,
    page,
    pages: Math.ceil(total / limit),
    total,
  });
});