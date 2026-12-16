# CrustCraft — Pizza Delivery & Inventory Platform

Full-stack MERN pizza ordering, custom pizza builder, inventory management, and real-time order status tracking web application built for Oasis Infobyte Web Development Level 3.

## Folder Structure

- `server/` — Express.js + MongoDB REST API, JWT & role middleware, Nodemailer email verification/reset & low-stock alerts (`node-cron`), Razorpay test-mode integration.
- `client/` — React + Vite SPA for browsing signature pizzas, building custom pizzas (5 bases, 5 sauces, cheeses, multi-select veggies), Razorpay test checkout, live order tracking, and admin inventory/order management.

## Quick Start

### 1. Backend
```bash
cd server
copy .env.example .env
npm install
npm run seed
npm run dev
```

### 2. Frontend
```bash
cd client
copy .env.example .env
npm install
npm run dev
```

### Default Seeded Admin Credentials
- **Email:** `admin@example.com`
- **Password:** `AdminPassword123`
