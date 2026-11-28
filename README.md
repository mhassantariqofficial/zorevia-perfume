# Zorevia Perfume

Zorevia Perfume is an online store for men's perfumes, built with the MERN stack (MongoDB, Express, React and Node.js).

Customers can browse perfumes, add them to a cart, pay by Cash on Delivery or by card, and track their orders. An admin can manage products, stock, orders, coupons and customers from a dashboard.

**Live website:** [https://zorevia-perfume-steel.vercel.app/](https://zorevia-perfume-steel.vercel.app/)
)
**Screenshorts:** [Click Here!](https://github.com/mhassantariqofficial/zorevia-perfume/tree/main/docs/screenshots)

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | [admin email] | [admin password] |
| Customer | [customer email] | [customer password] |

Please do not change the demo passwords.

**Test card for payments (Stripe test mode):**
Card number `4242 4242 4242 4242`, any future expiry date and any 3-digit CVC. No real money is used.


## Features

### For customers
- Sign up, log in, log out, and reset a forgotten password by email
- Edit profile and save many delivery addresses (with a default address)
- Search perfumes by name or brand
- Filter by fragrance family, brand, size, price range and stock
- Sort by newest, price (low to high or high to low) and top rated
- Pagination done on the server
- Product page with an image gallery, fragrance notes, sizes (30, 50 and 100 ml), stock status, reviews and related products
- Each size has its own price and stock
- Cart saved in the database, with a stock check
- Wishlist with a "Move to cart" button
- Checkout in 3 steps: address, payment and review
- Coupon codes
- Pay with Cash on Delivery or with a card (Stripe)
- Order history, order details and order progress
- Cancel an order while it is still Pending (stock and coupon are given back, and card payments are refunded)
- Ratings and reviews, only for customers who received the product (one review per product)

### For admins
- Dashboard: total sales, orders by status, new customers, low stock, top selling products and a 7-day chart
- Products: add, edit and delete, upload many images, set sizes, prices and stock, mark as featured or hidden
- Orders: filter by status, search by order number, and update the status step by step
- Coupons: percentage or fixed amount, minimum order, expiry date and usage limit
- Customers list
- Delete bad reviews

### Emails
Welcome email, order confirmation, order shipped, order delivered, order cancelled and password reset.

## Tech stack

| Part | Technology |
| --- | --- |
| Frontend | React (Vite), React Router, Axios, Context API, Tailwind CSS |
| Backend | Node.js, Express |
| Database | MongoDB Atlas with Mongoose |
| Login | JWT and bcrypt, with customer and admin roles |
| Images | Cloudinary and Multer |
| Payments | Cash on Delivery and Stripe Checkout (test mode) |
| Emails | Brevo API, and Nodemailer for local testing |
| Validation and security | Zod, Helmet, CORS, rate limiting, input sanitizing |
| Hosting | Vercel (frontend), Render (backend), MongoDB Atlas (database) |

## What I focused on

- **The server decides the prices.** The browser never sends prices or totals. The server reads prices from the database and works out the total, delivery charge and coupon discount.
- **Safe order placing.** Reducing stock, using a coupon, creating the order and emptying the cart happen together in one MongoDB transaction. If one step fails, all steps are undone. Stock can never go below zero, even when two people buy the last item at the same time.
- **Old orders never change.** Each order saves the name, image and price at the time of purchase, so a later price change does not affect it.
- **Stripe payments are checked twice.** A webhook marks the order as paid, and the success page also asks Stripe to confirm. Card orders that are not paid within 30 minutes are cancelled automatically and the stock is released.
- **Admin routes are protected twice.** The frontend hides admin pages from customers, and the backend checks the admin role again on every admin API.
- **Ready for a mobile app.** The backend is a plain JSON API, so a React Native app can use it later.

## Project structure

```
zorevia-perfume/
├── client/                  React app (Vite)
│   └── src/
│       ├── components/      Navbar, ProductCard, FilterSidebar, ...
│       ├── context/         AuthContext, CartContext, WishlistContext
│       ├── pages/           shop/, auth/, admin/
│       ├── routes/          ProtectedRoute, AdminRoute
│       ├── services/        API calls (Axios)
│       └── utils/
└── server/                  Node + Express API
    ├── config/              database, Cloudinary, Stripe
    ├── models/              User, Product, Cart, Wishlist, Order, Review, Coupon
    ├── controllers/
    ├── routes/
    ├── middleware/          auth, admin, upload, validate, sanitize, errors
    ├── validators/          Zod schemas
    └── utils/               emails, order and payment helpers
```

## Run the project on your computer

### What you need
- Node.js 20 or newer
- A free MongoDB Atlas cluster
- A free Cloudinary account
- A Stripe account (test mode is enough)

### 1. Get the code

```bash
git clone https://github.com/[your-username]/zorevia-perfume.git
cd zorevia-perfume
```

### 2. Start the backend

```bash
cd server
npm install
```

Create your `.env` file from the example (on Windows CMD use `copy` instead of `cp`):

```bash
cp .env.example .env
```

Open `.env` and fill in your own values (see the table below). Then:

```bash
node seedAdmin.js
npm run dev
```

The API runs at `http://localhost:5000`. The `seedAdmin.js` command creates the admin account using the `ADMIN_*` values from your `.env`.

**Optional:** to add 6 sample perfumes, put product pictures in `server/seed-images/` and run:

```bash
node seedProducts.js
```

### 3. Start the frontend

Open a second terminal:

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

The website runs at `http://localhost:5173`.

### 4. Test Stripe webhooks locally (optional)

Install the [Stripe CLI](https://docs.stripe.com/stripe-cli) and run:

```bash
stripe listen --forward-to localhost:5000/api/payments/webhook
```

Copy the `whsec_...` secret it prints into `STRIPE_WEBHOOK_SECRET` in `server/.env`.

## Environment variables

Real secrets are never saved in Git. See `server/.env.example` and `client/.env.example`.

**Backend (`server/.env`)**

| Name | What it is for |
| --- | --- |
| `PORT` | Server port (default 5000) |
| `NODE_ENV` | `development` or `production` |
| `CLIENT_URL` | The frontend address (used for CORS and Stripe redirects) |
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | A long random text used to sign login tokens |
| `JWT_EXPIRES_IN` | How long a login lasts (for example `7d`) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary keys |
| `STRIPE_SECRET_KEY` | Stripe secret key (`sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook secret (`whsec_...`) |
| `STRIPE_CURRENCY` | Payment currency, for example `pkr` |
| `BREVO_API_KEY`, `EMAIL_FROM` | Email sending with Brevo |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used only by `seedAdmin.js` |

**Frontend (`client/.env`)**

| Name | What it is for |
| --- | --- |
| `VITE_API_URL` | Backend address, for example `http://localhost:5000/api` |

If you do not set up email, the local server uses a free test inbox and prints a preview link in the terminal.

## API overview

| Area | Main endpoints |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password/:token` |
| Products | `GET /api/products` (search, filter, sort, pagination), `GET /api/products/:id`, `GET /api/products/filters`, `GET /api/products/best-sellers`; admin: `POST`, `PUT`, `DELETE` |
| Cart | `GET`, `POST`, `PUT /:itemId`, `DELETE /:itemId` on `/api/cart` |
| Wishlist | `GET /api/wishlist`, `POST` and `DELETE /api/wishlist/:productId` |
| Addresses | `GET`, `POST`, `PUT`, `DELETE` on `/api/addresses` |
| Orders | `POST /api/orders`, `GET /api/orders/my`, `GET /api/orders/:id`, `PUT /api/orders/:id/cancel`; admin: `GET /api/orders`, `PUT /api/orders/:id/status` |
| Payments | `POST /api/payments/confirm`, `POST /api/payments/checkout/:orderId`, `POST /api/payments/webhook` |
| Coupons | `POST /api/coupons/apply`; admin: full CRUD on `/api/coupons` |
| Reviews | `GET` and `POST /api/products/:id/reviews`, `DELETE /api/reviews/:id` |
| Admin | `GET /api/admin/stats`, `GET /api/admin/customers` |


## Known limits

- The cart needs a login. A guest cart is not built yet.
- The form on the Contact page is only a demo. It does not send messages yet.
- There are no automated tests yet.
- The free server can be slow on the first request after a break.

## Future ideas

- A React Native mobile app using the same API
- Next.js for better SEO
- TypeScript
- Unit and integration tests (Jest and Supertest)
- Courier tracking
- Product sales and discount banners
- A working Contact form
