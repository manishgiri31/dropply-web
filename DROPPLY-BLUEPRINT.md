# Dropply (`dropply.in`) — Complete Architecture, Schema & Build Prompts

> **Purpose:** This document is a complete, self-contained specification and prompt pack to scaffold and build **Dropply** (operated by **Dropply Enterprises**, Yamunanagar, Haryana) from an empty repository—adapting the battle-tested financial, tax, security, and idempotency architecture of MotoXPlus into a lean, zero-inventory **B2B Wholesale & Dropshipping Platform** for **Hardware, Plywood Fittings, and Sanitaryware**.

---

## Table of Contents

1. [System Overview & Business Model](#1-system-overview--business-model)
2. [Tech Stack & Infrastructure Blueprint](#2-tech-stack--infrastructure-blueprint)
3. [Complete Prisma Database Schema (`schema.prisma`)](#3-complete-prisma-database-schema-schemaprisma)
4. [End-to-End Business, Money & Logistics Flows](#4-end-to-end-business-money--logistics-flows)
5. [Repository Folder Structure](#5-repository-folder-structure)
6. [Step-by-Step AI Build Prompts (Empty Repo to Production)](#6-step-by-step-ai-build-prompts-empty-repo-to-production)

---

## 1. System Overview & Business Model

**Dropply** is a B2B wholesale and zero-inventory dropshipping platform connecting local manufacturers/wholesalers (starting in the Yamunanagar–Jagadhri hardware & plywood cluster) with retail hardware stores, sanitaryware dealers, contractors, and interior fit-out businesses across India.

### Core Commercial Surfaces

1. **B2B Buyer Storefront & Portal (`dropply.in` / `/buyer/*`):**
   * Verified B2B buyers (GST-registered or unregistered retail shops) browse box/carton SKUs, unlock **quantity slab discounts** (`1–4 Boxes`, `5–19 Boxes`, `20+ Boxes`), and pay via **100% Prepaid (Razorpay / Direct UPI UTR)** or **20% Token Advance + 80% Balance on Delivery (`ADVANCE_20`)**.
2. **Dropshipping Supplier Portal (`/supplier/*`):**
   * Local factories and stockists onboard via KYC + GSTIN + Pickup Warehouse setup, list SKUs with their ex-GST `supplierPrice`, and fulfill sub-orders via **Shiprocket** blind shipping (shipping labels display **Dropply Enterprises** as the sender).
3. **Admin & Operations Console (`/admin/*`):**
   * Manages supplier approvals, Dropply margin/slab pricing rules, manual UPI payment verification, multi-supplier order routing, GST invoicing, and supplier payouts.

### Key Architectural Decisions (Adapted from MotoXPlus)

* **Single Backend Runtime:** Consolidates MotoXPlus's dual Next.js + Java Spring Boot setup into a unified **Next.js 15 (App Router) + Node/Express API + PostgreSQL (Prisma)** stack—eliminating JVM memory overhead on VPS hosting while preserving MotoXPlus's exact money, tax, and idempotency guarantees.
* **Paise-Safe Accounting:** All monetary calculations round at every line item using `roundToPaise()` before summing order totals to prevent penny-rounding drift between `Order`, `OrderItem`, and `Invoice`.
* **Double-Invoicing Dropshipping Model:**
  1. Supplier bills **Dropply Enterprises** (`supplierPrice + GST` -> Dropply claims Input Tax Credit).
  2. **Dropply Enterprises** issues the buyer-facing Tax Invoice (`buyerPrice + GST` -> CGST/SGST for Haryana `06`, IGST for out-of-state).

---

## 2. Tech Stack & Infrastructure Blueprint

| Layer | Technology | Notes |
| :--- | :--- | :--- |
| **Frontend** | Next.js 15 (App Router), TypeScript, Tailwind CSS, Shadcn/UI | Storefront, Buyer Dashboard, Supplier Portal, Admin Console |
| **Backend API** | Next.js Route Handlers or Express (`api.dropply.in`) | REST JSON API with Zod validation & `Idempotency-Key` support |
| **Database** | PostgreSQL 16 + Prisma ORM | `connection_limit=5` on VPS; transactional stock & payment guards |
| **Cache / Rate Limit** | Redis (or in-memory sliding-window fallback) | OTP burst protection, Shiprocket token cache, API rate limits |
| **Storage** | Cloudflare R2 (`dropply-public` & `dropply-private`) | Public bucket for product/box photos; private bucket for KYC & invoices |
| **Payments** | Razorpay (Checkout + Webhooks) + Manual UPI UTR Verification | HMAC-SHA256 verification + `payments.fetch` double-check |
| **Logistics** | Shiprocket API | Multi-pickup warehouse registration, live courier rates, AWB & tracking |
| **Notifications** | Resend (Email) + MSG91 / Meta WhatsApp API | OTP verification, order confirmation, supplier dispatch alerts |
| **Hosting** | Hetzner Ubuntu 24.04 VPS + Nginx + PM2 + Cloudflare | PM2 capped at `--max-old-space-size=384` per worker |

---

## 3. Complete Prisma Database Schema (`schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserRole {
  BUYER
  SUPPLIER
  ADMIN
  SUPER_ADMIN
}

enum AccountStatus {
  PENDING
  ACTIVE
  SUSPENDED
  BLOCKED
}

enum GstVerificationStatus {
  UNVERIFIED
  PENDING
  VERIFIED
  REJECTED
}

enum PaymentMode {
  FULL_100
  ADVANCE_20
  UPI_MANUAL
}

enum PaymentStatus {
  UNPAID
  PARTIAL
  PAID
  REFUNDED
  FAILED
}

enum OrderStatus {
  PENDING
  CONFIRMED
  PROCESSING
  PARTIALLY_SHIPPED
  SHIPPED
  DELIVERED
  CANCELLED
  RETURNED
}

enum FulfillmentStatus {
  PENDING_PACKING
  READY_TO_DISPATCH
  MANIFESTED
  PICKED_UP
  IN_TRANSIT
  OUT_FOR_DELIVERY
  DELIVERED
  RTO_INITIATED
  RTO_DELIVERED
  CANCELLED
}

model User {
  id                  String        @id @default(cuid())
  email               String        @unique
  mobile              String        @unique
  passwordHash        String
  role                UserRole      @default(BUYER)
  isActive            Boolean       @default(true)
  emailVerified       DateTime?
  mobileVerified      Boolean       @default(false)
  failedLoginAttempts Int           @default(0)
  accountLockedUntil  DateTime?
  createdAt           DateTime      @default(now())
  updatedAt           DateTime      @updatedAt

  buyerProfile        Buyer?
  supplierProfile     Supplier?
  sessions            UserSession[]
}

model UserSession {
  id           String    @id @default(cuid())
  userId       String
  refreshToken String    @unique
  userAgent    String?
  ipAddress    String?
  expiresAt    DateTime
  revokedAt    DateTime?
  createdAt    DateTime  @default(now())

  user         User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([userId])
}

model OtpVerification {
  id         String    @id @default(cuid())
  target     String    // mobile or email
  channel    String    // "MOBILE" | "EMAIL"
  purpose    String    // "REGISTER" | "LOGIN" | "RESET"
  codeHash   String
  attempts   Int       @default(0)
  expiresAt  DateTime
  consumedAt DateTime?
  createdAt  DateTime  @default(now())

  @@index([target, purpose])
}

model Buyer {
  id                    String                @id @default(cuid())
  userId                String                @unique
  firmName              String
  ownerName             String
  gstNumber             String?
  gstVerified           Boolean               @default(false)
  gstVerificationStatus GstVerificationStatus @default(UNVERIFIED)
  panNumber             String?
  addressLine1          String
  addressLine2          String?
  city                  String
  state                 String
  stateCode             String                // 2-digit GST state code e.g. "06"
  pincode               String
  status                AccountStatus         @default(ACTIVE)
  createdAt             DateTime              @default(now())
  updatedAt             DateTime              @updatedAt

  user                  User                  @relation(fields: [userId], references: [id], onDelete: Cascade)
  cart                  Cart?
  orders                Order[]
}

model Supplier {
  id                    String                @id @default(cuid())
  userId                String                @unique
  supplierCode          String                @unique // e.g. "SUP-YNR-001"
  firmName              String
  ownerName             String
  businessType          String                // MANUFACTURER | WHOLESALER | DISTRIBUTOR
  gstNumber             String
  gstVerified           Boolean               @default(false)
  panNumber             String
  bankAccountEnc        String?               // AES-256-GCM encrypted
  bankAccountLast4      String?
  bankIfsc              String?
  bankHolderName        String?
  kycDocKey             String?               // R2 private key
  status                AccountStatus         @default(PENDING)
  defaultMarginPercent  Float                 @default(12.0)
  createdAt             DateTime              @default(now())
  updatedAt             DateTime              @updatedAt

  user                  User                  @relation(fields: [userId], references: [id], onDelete: Cascade)
  warehouses            PickupWarehouse[]
  products              Product[]
  subOrders             SupplierSubOrder[]
  ledgerEntries         SupplierLedger[]
}

model PickupWarehouse {
  id                     String   @id @default(cuid())
  supplierId             String
  shiprocketPickupCode   String   @unique // e.g. "SUP-YNR-001-135001"
  contactName            String
  phone                  String
  addressLine1           String
  city                   String   @default("Yamunanagar")
  state                  String   @default("Haryana")
  pincode                String
  isActive               Boolean  @default(false)
  createdAt              DateTime @default(now())

  supplier               Supplier @relation(fields: [supplierId], references: [id], onDelete: Cascade)
  subOrders              SupplierSubOrder[]
}

model Category {
  id          String    @id @default(cuid())
  name        String
  slug        String    @unique
  hsnDefault  String?   // e.g. "8302", "7318", "4412", "3922", "8481"
  description String?
  isActive    Boolean   @default(true)
  products    Product[]
}

model Product {
  id          String           @id @default(cuid())
  supplierId  String
  categoryId  String
  sku         String           @unique
  name        String
  slug        String           @unique
  brand       String?
  description String?
  hsnCode     String           // 4 to 8 digit HSN
  gstRate     Float            @default(18.0) // 5, 12, 18, 28
  material    String?          // SS304, Brass, Zinc, PVC, Plywood, etc.
  finish      String?          // Matte Black, Chrome, Satin, Antique
  images      String[]         // R2 public URLs
  isActive    Boolean          @default(true)
  createdAt   DateTime         @default(now())
  updatedAt   DateTime         @updatedAt

  supplier    Supplier         @relation(fields: [supplierId], references: [id])
  category    Category         @relation(fields: [categoryId], references: [id])
  variants    ProductVariant[]

  @@index([categoryId, isActive])
  @@index([supplierId])
}

model ProductVariant {
  id              String        @id @default(cuid())
  productId       String
  variantSku      String        @unique
  packLabel       String        // e.g. "Box of 20 Pcs", "Master Carton (100 Pcs)"
  sizeSpec        String?       // e.g. "4 Inch", "19mm", "1/2 Inch"
  unitsPerPack    Int           @default(1)
  moqPacks        Int           @default(1) // Minimum Order Quantity in packs/boxes
  supplierPrice   Float         // Ex-GST cost payable to supplier per pack
  baseBuyerPrice  Float         // Ex-GST base wholesale price per pack
  mrp             Float?        // Reference MRP per pack
  weightGrams     Int           // Dead weight per pack for Shiprocket
  lengthCm        Float         @default(20)
  breadthCm       Float         @default(15)
  heightCm        Float         @default(10)
  stockPacks      Int           @default(0)
  isActive        Boolean       @default(true)

  product         Product       @relation(fields: [productId], references: [id], onDelete: Cascade)
  pricingSlabs    PricingSlab[]
  cartItems       CartItem[]
  orderItems      OrderItem[]
}

model PricingSlab {
  id             String         @id @default(cuid())
  variantId      String
  minPacks       Int            // e.g. 5
  maxPacks       Int?           // e.g. 19 (null = unlimited)
  buyerUnitPrice Float          // Ex-GST wholesale price per pack in this slab

  variant        ProductVariant @relation(fields: [variantId], references: [id], onDelete: Cascade)
  @@index([variantId])
}

model Cart {
  id        String     @id @default(cuid())
  buyerId   String     @unique
  updatedAt DateTime   @updatedAt

  buyer     Buyer      @relation(fields: [buyerId], references: [id], onDelete: Cascade)
  items     CartItem[]
}

model CartItem {
  id        String         @id @default(cuid())
  cartId    String
  variantId String
  packsQty  Int

  cart      Cart           @relation(fields: [cartId], references: [id], onDelete: Cascade)
  variant   ProductVariant @relation(fields: [variantId], references: [id])

  @@unique([cartId, variantId])
}

model Order {
  id               String             @id @default(cuid())
  orderNumber      String             @unique // e.g. "DRP-2026-000101"
  buyerId          String
  idempotencyKey   String?
  status           OrderStatus        @default(PENDING)
  paymentMode      PaymentMode
  paymentStatus    PaymentStatus      @default(UNPAID)
  stockReserved    Boolean            @default(false)

  // Money fields (all rounded to paise)
  subtotal         Float              // Ex-GST sum of buyer line items
  gstAmount        Float              // Total GST
  cgstAmount       Float              @default(0)
  sgstAmount       Float              @default(0)
  igstAmount       Float              @default(0)
  shippingCost     Float              @default(0)
  grandTotal       Float              // subtotal + gstAmount + shippingCost
  amountPaid       Float              @default(0)
  amountDue        Float              // Payable now or balance due on delivery

  // Delivery Snapshot
  shippingName     String
  shippingPhone    String
  shippingAddress  String
  shippingCity     String
  shippingState    String
  placeOfSupply    String             // 2-digit state code
  shippingPincode  String

  createdAt        DateTime           @default(now())
  updatedAt        DateTime           @updatedAt

  buyer            Buyer              @relation(fields: [buyerId], references: [id])
  items            OrderItem[]
  subOrders        SupplierSubOrder[]
  payments         Payment[]
  invoice          Invoice?

  @@unique([buyerId, idempotencyKey])
  @@index([buyerId, createdAt])
}

model OrderItem {
  id                String         @id @default(cuid())
  orderId           String
  subOrderId        String?
  variantId         String
  supplierId        String
  productName       String
  packLabel         String
  hsnCode           String
  gstRate           Float
  packsQty          Int
  supplierUnitPrice Float          // Snapshot ex-GST cost
  buyerUnitPrice    Float          // Snapshot ex-GST slab price
  lineSubtotal      Float
  lineGstAmount     Float
  lineTotal         Float

  order             Order          @relation(fields: [orderId], references: [id], onDelete: Cascade)
  subOrder          SupplierSubOrder? @relation(fields: [subOrderId], references: [id])
  variant           ProductVariant @relation(fields: [variantId], references: [id])
}

model SupplierSubOrder {
  id                  String            @id @default(cuid())
  subOrderNumber      String            @unique // e.g. "DRP-2026-000101-S1"
  orderId             String
  supplierId          String
  warehouseId         String
  status              FulfillmentStatus @default(PENDING_PACKING)
  supplierPayable     Float             // Sum of supplierUnitPrice * packsQty + GST
  shiprocketOrderId   String?
  shiprocketShipmentId String?
  awbCode             String?
  courierName         String?
  labelUrl            String?
  trackingUrl         String?
  dispatchedAt        DateTime?
  deliveredAt         DateTime?
  createdAt           DateTime          @default(now())
  updatedAt           DateTime          @updatedAt

  order               Order             @relation(fields: [orderId], references: [id], onDelete: Cascade)
  supplier            Supplier          @relation(fields: [supplierId], references: [id])
  warehouse           PickupWarehouse   @relation(fields: [warehouseId], references: [id])
  items               OrderItem[]
}

model Payment {
  id                String        @id @default(cuid())
  orderId           String
  provider          String        // "RAZORPAY" | "UPI_MANUAL"
  razorpayOrderId   String?       @unique
  razorpayPaymentId String?       @unique
  utrNumber         String?
  screenshotKey     String?
  amount            Float
  status            PaymentStatus @default(PENDING)
  verifiedByAdminId String?
  createdAt         DateTime      @default(now())
  updatedAt         DateTime      @updatedAt

  order             Order         @relation(fields: [orderId], references: [id], onDelete: Cascade)
}

model Invoice {
  id            String   @id @default(cuid())
  invoiceNumber String   @unique // e.g. "INV/26-27/0001"
  orderId       String   @unique
  sellerGstin   String   // Dropply Enterprises GSTIN
  buyerGstin    String?  // Populated ONLY if buyer.gstVerified === true
  placeOfSupply String
  subtotal      Float
  cgstAmount    Float
  sgstAmount    Float
  igstAmount    Float
  shippingCost  Float
  grandTotal    Float
  pdfR2Key      String?
  issuedAt      DateTime @default(now())

  order         Order    @relation(fields: [orderId], references: [id])
}

model SupplierLedger {
  id          String   @id @default(cuid())
  supplierId  String
  subOrderId  String?
  type        String   // "CREDIT_DELIVERY" | "DEBIT_RTO" | "PAYOUT"
  amount      Float
  balanceAfter Float
  note        String?
  createdAt   DateTime @default(now())

  supplier    Supplier @relation(fields: [supplierId], references: [id])
  @@index([supplierId, createdAt])
}

model Setting {
  key       String   @id
  value     String
  updatedAt DateTime @updatedAt
}
```

---

## 4. End-to-End Business, Money & Logistics Flows

### 4.1 Pricing & Slab Resolution (`resolveSlabPrice`)

1. Cart rows (`CartItem`) **never persist prices**. Every `GET /api/cart` and `POST /api/orders` resolves live pricing from `ProductVariant` + `PricingSlab`.
2. Enforce `packsQty >= variant.moqPacks` and `packsQty % variant.moqPacks === 0`.
3. Find matching `PricingSlab` where `minPacks <= packsQty && (maxPacks === null || packsQty <= maxPacks)`; fallback to `variant.baseBuyerPrice`.
4. **Line & Order Totals (Tax-Exclusive B2B):**

   $$
   \text{lineSubtotal} = \text{roundToPaise}(\text{buyerUnitPrice} \times \text{packsQty})
   $$

   $$
   \text{lineGstAmount} = \text{roundToPaise}\left(\text{lineSubtotal} \times \frac{\text{gstRate}}{100}\right)
   $$

   $$
   \text{order.subtotal} = \sum \text{lineSubtotal}, \quad \text{order.gstAmount} = \sum \text{lineGstAmount}
   $$

### 4.2 GST Place-of-Supply Split

* Seller state is **Haryana (`06`)** (`Dropply Enterprises`).
* If `shippingStateCode === "06"`:

  $$
  \text{cgstAmount} = \text{roundToPaise}(\text{gstAmount} / 2), \quad \text{sgstAmount} = \text{roundToPaise}(\text{gstAmount} - \text{cgstAmount}), \quad \text{igstAmount} = 0
  $$
* Else (Inter-state):

  $$
  \text{cgstAmount} = 0, \quad \text{sgstAmount} = 0, \quad \text{igstAmount} = \text{roundToPaise}(\text{gstAmount})
  $$

### 4.3 Payment Modes & Idempotent Confirmation

* **`FULL_100` (Razorpay):** `amountDue = grandTotal`. On `POST /api/payments/verify` or `POST /api/webhooks/razorpay` (`payment.captured`), run `finalizeCapturedPayment()` inside a single DB transaction guarded by `Order.updateMany({ where: { id, stockReserved: false } })`:
  1. Decrement `ProductVariant.stockPacks` atomically.
  2. Mark `Order.status = CONFIRMED`, `paymentStatus = PAID`, `stockReserved = true`.
  3. Generate `Invoice` (printing `buyerGstin` **only if** `buyer.gstVerified === true`).
  4. Split items by `supplierId` into `SupplierSubOrder` records and notify suppliers.
* **`ADVANCE_20` (B2B Partial Advance):** Buyer pays `20%` of `grandTotal` online via Razorpay; remaining `80%` becomes `amountDue` collected via courier COD / verified before dispatch.
* **`UPI_MANUAL`:** Buyer uploads UTR + screenshot to R2; Admin verifies via `/api/admin/payments/[id]/verify` using the exact same `stockReserved: false` transactional guard.

### 4.4 Zero-Inventory Dropshipping Fulfillment (Shiprocket)

1. One `Order` splits into $N$ `SupplierSubOrder` rows (one per supplier).
2. Supplier packs the cartons and clicks **Ready to Dispatch** in `/supplier/orders`.
3. Backend calls **Shiprocket Create Adhoc Order API** using the supplier's `PickupWarehouse.shiprocketPickupCode` as pickup location, while setting **Dropply Enterprises** as the billing/brand name on the shipping label.
4. Shiprocket Webhook updates `SupplierSubOrder.status` (`PICKED_UP` -> `IN_TRANSIT` -> `DELIVERED`). When all sub-orders reach `DELIVERED`, parent `Order.status` flips to `DELIVERED` and `SupplierLedger` credits `supplierPayable`.

---

## 5. Repository Folder Structure

```text
dropply-web/
├── prisma/
│   ├── schema.prisma
│   └── seed.ts                  # Seeds Haryana categories, HSN codes & admin user
├── src/
│   ├── app/
│   │   ├── (storefront)/        # Public catalog, category pages, slab calculator
│   │   ├── (auth)/              # Login, B2B Buyer Signup, Supplier Signup, OTP Verify
│   │   ├── buyer/               # Buyer dashboard, orders, invoices, GST profile
│   │   ├── supplier/            # Supplier KYC, warehouse setup, listings, sub-orders, ledger
│   │   ├── admin/               # Admin approvals, UPI verification, orders, payouts
│   │   └── api/
│   │       ├── auth/            # Register, login, OTP, refresh, logout
│   │       ├── products/        # Catalog search, HSN filters, slab pricing
│   │       ├── cart/            # Live slab-priced cart & shipping quote
│   │       ├── orders/          # Idempotent checkout & cancellation
│   │       ├── payments/        # Razorpay create/verify + Manual UPI UTR
│   │       ├── webhooks/        # Razorpay & Shiprocket signed webhooks
│   │       ├── supplier/        # Warehouse registration, listings, dispatch
│   │       └── admin/           # Approvals, UPI verify, GST verify, payouts
│   ├── lib/
│   │   ├── auth/                # Dual JWT (access 15m + refresh 30d), RBAC guards
│   │   ├── crypto/              # AES-256-GCM bank/Aadhaar encryption, HMAC helpers
│   │   ├── pricing/             # roundToPaise, resolveSlabPrice, computeOrderLines
│   │   ├── tax/                 # gst-split.ts (CGST/SGST vs IGST), amount-in-words.ts
│   │   ├── orders/              # finalizeCapturedPayment, splitIntoSubOrders
│   │   ├── shiprocket/          # Cached auth token, rate quote, create order, AWB
│   │   ├── storage/             # Cloudflare R2 public upload & private presigned URLs
│   │   └── notify/              # Resend email & WhatsApp/SMS OTP templates
│   └── middleware.ts            # Portal RBAC & OTP verification gating
├── .env.example
├── ecosystem.config.js          # PM2 config capped for Hetzner VPS
└── package.json
```

---

## 6. Step-by-Step AI Build Prompts (Empty Repo to Production)

Copy and paste these prompts **one phase at a time** into your AI coding assistant (Cursor / Claude Code / Windsurf) inside your empty `dropply-web` directory.

---

### Prompt 1 — Project Scaffold, Database Schema & Security Core

```text
Initialize a new Next.js 15 (App Router, TypeScript, Tailwind CSS, src/ directory) project named "dropply-web" for Dropply Enterprises (a B2B wholesale and zero-inventory dropshipping platform for hardware, plywood fittings, and sanitaryware in Haryana, India).

1. Install dependencies: prisma, @prisma/client, zod, jose, bcryptjs, lucide-react, @aws-sdk/client-s3, @aws-sdk/s3-request-presigner, razorpay, jspdf, jspdf-autotable.
2. Create `prisma/schema.prisma` using PostgreSQL with models: User (roles: BUYER, SUPPLIER, ADMIN, SUPER_ADMIN), UserSession, OtpVerification, Buyer (with gstNumber, gstVerified, stateCode), Supplier (with supplierCode, AES-256-GCM encrypted bank fields, defaultMarginPercent), PickupWarehouse, Category, Product (with hsnCode, gstRate), ProductVariant (with packLabel, moqPacks, supplierPrice, baseBuyerPrice, weightGrams, stockPacks), PricingSlab, Cart, CartItem, Order (with idempotencyKey, stockReserved, cgstAmount, sgstAmount, igstAmount, paymentMode: FULL_100 | ADVANCE_20 | UPI_MANUAL), OrderItem, SupplierSubOrder, Payment, Invoice, SupplierLedger, and Setting.
3. Build `src/lib/crypto/encryption.ts` implementing AES-256-GCM (`iv.tag.ciphertext` base64) using `ENCRYPTION_KEY` for encrypting supplier bank account numbers, and `src/lib/pricing/round.ts` implementing `roundToPaise(val: number): number`.
4. Create `prisma/seed.ts` to seed initial categories with default HSN codes:
   - Architectural & Furniture Hardware (HSN 8302)
   - Screws, Bolts & Fasteners (HSN 7318)
   - Plywood & Laminate Boards (HSN 4412)
   - Plastic & PVC Sanitaryware (HSN 3922)
   - Taps, Valves & Plumbing Fittings (HSN 8481)
   plus a SUPER_ADMIN account and default Setting rows (`seller.state = "Haryana"`, `seller.stateCode = "06"`, `seller.legalName = "Dropply Enterprises"`).
```

---

### Prompt 2 — Dual-Token Authentication, OTP Verification & RBAC Middleware

```text
Implement the authentication and portal isolation system in `dropply-web`:

1. Create `src/lib/auth/jwt.ts` using `jose` (HS256) to mint and verify `drp_access` (15 min) and `drp_refresh` (30 days) HTTP-only cookies backed by `UserSession` in PostgreSQL so revoking a session immediately invalidates tokens.
2. Build OTP verification (`src/lib/notify/otp.ts` and `/api/auth/otp/*`) storing SHA-256 hashed 6-digit codes in `OtpVerification` with 10-minute expiry, max 5 attempts, and console fallback when `RESEND_API_KEY` or `MSG91_AUTH_KEY` are unset.
3. Build registration and login endpoints:
   - `POST /api/auth/buyer/register`: creates User (role: BUYER) + Buyer profile (auto-extracting 2-digit stateCode from GSTIN if provided) and sends Mobile + Email OTPs.
   - `POST /api/auth/supplier/register`: creates User (role: SUPPLIER) + Supplier profile (status: PENDING) with encrypted bank details.
   - `POST /api/auth/login` & `POST /api/auth/refresh`: enforces 5-attempt account lockout (30-minute lock) and rotates refresh tokens.
4. Create `src/middleware.ts` to protect `/buyer/*`, `/supplier/*`, and `/admin/*` routes by role and redirect unverified accounts to `/verify-otp`.
```

---

### Prompt 3 — B2B Catalog, Box Variants, Slab Pricing & GST Split Engine

```text
Build the B2B catalog, slab pricing engine, and GST calculation modules:

1. Create `src/lib/pricing/slab.ts`:
   - `resolveSlabPrice(variant, slabs, packsQty)`: validates `packsQty >= variant.moqPacks` and `packsQty % variant.moqPacks === 0`, selects the matching `PricingSlab` for `packsQty`, or falls back to `variant.baseBuyerPrice`.
   - `computeOrderLines(items)`: computes tax-exclusive `lineSubtotal`, `lineGstAmount`, and `lineTotal` rounded via `roundToPaise()` per line, then sums line values to produce order `subtotal` and `gstAmount` without penny drift.
2. Create `src/lib/tax/gst-split.ts`:
   - Compares `placeOfSupply` (2-digit state code) against seller state code (`06` Haryana).
   - Intra-state (`06` === `06`): splits GST equally into `cgstAmount` and `sgstAmount` (`igstAmount = 0`).
   - Inter-state: assigns full GST to `igstAmount` (`cgstAmount = 0`, `sgstAmount = 0`).
3. Build APIs and UI:
   - `GET /api/products` and `GET /api/products/[slug]`: supports filtering by category, HSN code, material, and finish; displays live slab pricing tiers (`1–4 Boxes`, `5–19 Boxes`, `20+ Boxes`) and MOQ badges on the storefront.
   - `/supplier/products`: allows approved suppliers to create products and box variants (with `supplierPrice`, `moqPacks`, `weightGrams`, and `stockPacks`) while admin/system applies Dropply's margin slabs.
```

---

### Prompt 4 — Cart, Idempotent Checkout, Razorpay + Manual UPI & Tax Invoicing

```text
Build the cart, checkout, payment verification, and GST tax invoice system:

1. Cart APIs (`GET/POST/PATCH/DELETE /api/cart`): stores only `variantId` and `packsQty` in `CartItem`; dynamically computes slab prices, tier savings, and estimated shipping weight on every fetch.
2. Order Creation (`POST /api/orders`):
   - Requires `Idempotency-Key` header (`@@unique([buyerId, idempotencyKey])`) so retries replay the existing order safely.
   - Re-validates active buyer status, variant stock, MOQ, slab prices, GST split, and shipping quote; creates `Order` (`status: PENDING`, `stockReserved: false`) and `OrderItem` rows; clears cart.
3. Payment Flows & Transactional Finalization (`src/lib/orders/finalize-payment.ts`):
   - Implement `POST /api/payments/create-order` and `POST /api/payments/verify` (HMAC-SHA256 signature + `razorpay.payments.fetch` check) plus `POST /api/webhooks/razorpay` (`payment.captured`).
   - Implement `POST /api/payments/upi-submit` (UTR + R2 screenshot) and `POST /api/admin/payments/[id]/verify`.
   - Both Razorpay and Admin UPI verification must call `finalizeCapturedPayment()` inside a single Prisma transaction guarded by `Order.updateMany({ where: { id, stockReserved: false } })`: decrements `ProductVariant.stockPacks`, updates `Order.status = CONFIRMED`, creates `Invoice` (including `buyerGstin` ONLY when `buyer.gstVerified === true`), and splits items by `supplierId` into `SupplierSubOrder` records.
4. Build `src/components/invoice/TaxInvoicePdf.tsx` using `jsPDF` + `jspdf-autotable` to render and download GST-compliant B2B Tax Invoices for Dropply Enterprises (`06ELJPG1958P...`) with HSN summary, CGST/SGST or IGST columns, and amount in words.
```

---

### Prompt 5 — Multi-Supplier Dropshipping Fulfillment (Shiprocket) & Ledger

```text
Implement Shiprocket dropshipping integration, supplier sub-order dispatch, and supplier payout accounting:

1. Create `src/lib/shiprocket/client.ts`: authenticates with Shiprocket API, caches the bearer token for 9 days, and auto-retries once on 401.
2. Supplier Warehouse Setup (`/supplier/warehouse` & `POST /api/supplier/warehouse`):
   - Registers the supplier's Yamunanagar/Jagadhri pickup address with Shiprocket using permanent pickup code `SUP-<supplierCode>-<pincode>` and marks `PickupWarehouse.isActive = true`.
3. Sub-Order Dispatch (`POST /api/supplier/sub-orders/[id]/dispatch`):
   - Calculates total box weight and dimensions for that supplier's `OrderItem` lines.
   - Calls Shiprocket Create Adhoc Order + Generate AWB using the supplier's `shiprocketPickupCode` while printing **Dropply Enterprises** as the sender name (blind dropshipping).
   - Saves `awbCode`, `courierName`, `labelUrl`, and updates `SupplierSubOrder.status = MANIFESTED`.
4. Tracking Webhook & Settlement (`POST /api/webhooks/shiprocket`):
   - Updates `SupplierSubOrder.status` (`PICKED_UP`, `IN_TRANSIT`, `DELIVERED`, `RTO_DELIVERED`).
   - On `DELIVERED`, credits `supplierPayable` into `SupplierLedger` (`type: CREDIT_DELIVERY`) and marks parent `Order.status = DELIVERED` once all sub-orders are delivered.
   - Build `/admin/payouts` so admin can record supplier bank transfers (`type: PAYOUT`).
```

---

### Prompt 6 — Hetzner VPS Deployment, Nginx & PM2 Hardening

```text
Generate production deployment configuration files for hosting `dropply-web` on a Hetzner Ubuntu 24.04 VPS alongside PostgreSQL, Nginx, Cloudflare R2, and PM2:

1. Create `ecosystem.config.js` running Next.js in cluster mode with `instances: 2`, `node_args: "--max-old-space-size=384"`, and `max_memory_restart: "450M"`.
2. Create `nginx/dropply.conf` with reverse proxy to `127.0.0.1:3000`, Cloudflare real-IP headers (`CF-Connecting-IP`), gzip/brotli compression, 10MB max body size for KYC/invoice uploads, and rate-limiting zones on `/api/auth/*` and `/api/orders`.
3. Create `.env.example` documenting all required environment variables (`DATABASE_URL`, `JWT_SECRET`, `ENCRYPTION_KEY`, `R2_*`, `RAZORPAY_*`, `SHIPROCKET_*`, `RESEND_API_KEY`, `MSG91_AUTH_KEY`, `DROPPLY_GSTIN`).
4. Create `scripts/backup-db.sh` for daily `pg_dump` compressed backups uploaded to Cloudflare R2 with 30-day retention.
```
