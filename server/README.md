# Backend API Documentation (`server/`)

Express.js + Mongoose REST API for **Shiv Furniture Works Mini ERP**.

---

## Folder Structure

```text
server/
├── .env.example              # Environment template (copied to .env locally)
├── package.json
├── src/
│   ├── app.js                # Express app setup (Helmet, CORS, JSON parser, routes, error handlers)
│   ├── server.js             # Entry point: connects MongoDB and starts HTTP server
│   ├── config/
│   │   ├── env.js            # Zod-validated environment config
│   │   └── db.js             # Mongoose connection, health status & runInTransaction helper
│   ├── constants/
│   │   └── roles.js          # Role presets, module access levels & field-permission matrix
│   ├── middleware/
│   │   ├── auth.middleware.js     # Bearer JWT verification (requireAuth)
│   │   ├── rbac.middleware.js     # requireSystemAdmin & requireModuleAccess
│   │   ├── validate.middleware.js # Zod request validation wrapper
│   │   └── error.middleware.js    # AppError class, notFoundHandler (404), errorHandler
│   ├── models/
│   │   ├── Counter.js        # Sequential ERP reference counter (PROD-, BOM-, PO-, SO-, MO-)
│   │   ├── User.js           # User schema with moduleAccess & fieldPermissions
│   │   ├── Product.js        # Central inventory model (On Hand, Reserved, Free To Use, MTS/MTO)
│   │   ├── StockLedger.js    # Immutable inventory movement history
│   │   ├── WorkCenter.js     # Physical factory locations (Assembly Line, Paint Floor, Packing)
│   │   ├── Bom.js            # Bill of Materials (components, operations, durations)
│   │   ├── Vendor.js         # Supplier directory (VND-XXXXXX)
│   │   └── PurchaseOrder.js  # PO workflow (Draft -> Confirmed -> Partial/Full Received)
│   ├── services/
│   │   ├── auth.service.js       # Signup, login, profile updates & staff directory
│   │   ├── user.service.js       # Admin user search, position & permission management
│   │   ├── inventory.service.js  # Atomic adjustOnHand, reserveAvailableStock, release, consume
│   │   ├── product.service.js    # Product CRUD, Procure on Demand validation & ledger queries
│   │   ├── workCenter.service.js # Work Center CRUD & sequential WC- codes
│   │   ├── bom.service.js        # BoM CRUD, circular-dependency guard & cost/duration totals
│   │   ├── vendor.service.js     # Vendor CRUD & sequential VND- codes
│   │   └── purchase.service.js   # PO workflow, partial/full receive & StockLedger updates
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── user.controller.js
│   │   ├── product.controller.js
│   │   ├── workCenter.controller.js
│   │   ├── bom.controller.js
│   │   ├── vendor.controller.js
│   │   └── purchase.controller.js
│   ├── routes/
│   │   ├── health.routes.js     # GET /api/v1/health
│   │   ├── auth.routes.js       # /api/v1/auth/*
│   │   ├── user.routes.js       # /api/v1/users/* (System Admin only)
│   │   ├── product.routes.js    # /api/v1/products/* (RBAC guarded)
│   │   ├── workCenter.routes.js # /api/v1/work-centers/*
│   │   ├── bom.routes.js        # /api/v1/boms/*
│   │   ├── vendor.routes.js     # /api/v1/vendors/*
│   │   └── purchase.routes.js   # /api/v1/purchase-orders/*
│   └── seed/
│       ├── seedUsers.js      # Seeds sysadmin + sample Sales/Purchase/Manufacturing users
│       ├── seedProducts.js   # Seeds Shiv Furniture Works finished goods & raw materials
│       ├── seedBoms.js       # Seeds Work Centers & Wooden Table / Dining Table BoMs
│       └── seedPurchases.js  # Seeds Plastofact IN, ORM Metals & sample Purchase Orders
└── tests/
    ├── health.test.js              # Health & 404 tests
    ├── auth-rbac.test.js           # Signup, login, profile immutability & RBAC matrix tests
    ├── products-inventory.test.js  # Sequential refs, MTS/MTO rules, concurrency & StockLedger tests
    ├── bom-workcenters.test.js     # Work Centers, BoM totals, circular dependency & RBAC tests
    └── purchases.test.js           # Vendor CRUD, PO state machine, partial/full receive & RBAC tests
```

---

## Environment Variables (`server/.env`)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `development` | `development`, `test`, or `production` |
| `PORT` | `5000` | HTTP port for the Express API |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/shiv_furniture_erp` | MongoDB connection string |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origin for the Vite client |
| `JWT_SECRET` | *(dev fallback in `env.js`)* | Secret used to sign JWT tokens (Module 1+) |
| `JWT_EXPIRES_IN` | `7d` | JWT expiration window |

---

## Key Architectural Helpers

- **`runInTransaction(work)`** (`src/config/db.js`): Runs `work(session)` inside a MongoDB multi-document transaction when connected to a replica set / Atlas, and automatically falls back to direct execution on standalone local MongoDB instances.
- **`AppError(message, statusCode, details)`** (`src/middleware/error.middleware.js`): Standard operational error thrown by services/controllers and serialized into `{ ok: false, message, details? }`.

---

## API Endpoints

Base URL: `/api/v1`

### Health & Diagnostics (Module 0)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Returns `{ ok, service, db: { state, readyState, name }, timestamp }` |

### Authentication & Profile (Module 1)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/signup` | Public | Register System User (6–12 char unique `loginId`, unique `email`, password >8 chars w/ upper, lower, special) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate by `loginId`, `password`, and optional `loginAs` (`system_user` \| `system_admin`) |
| `GET` | `/api/v1/auth/me` | Bearer JWT | Return current user profile & permissions |
| `GET` | `/api/v1/auth/staff` | Bearer JWT | Return lightweight active staff list for order assignees |
| `PATCH` | `/api/v1/auth/profile` | Bearer JWT | Update `name`, `address`, `mobileNumber`, `avatarDataUrl` (`email` & `position` remain immutable) |

### User Management & RBAC (Module 1 — System Administrator Only)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/users` | System Admin | List/search users (`?search=`) |
| `GET` | `/api/v1/users/:id` | System Admin | Fetch single user details & permissions |
| `PATCH` | `/api/v1/users/:id` | System Admin | Update user `position`, `roleType`, `moduleAccess`, and `fieldPermissions` |
| `GET` | `/api/v1/users/meta/roles` | System Admin | Retrieve role presets, module keys & default field permission matrix |

### Products & Stock Ledger (Module 2 — RBAC `product`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/products` | `product:view` | List/search products (`?search=&strategy=MTS\|MTO`) |
| `GET` | `/api/v1/products/:id` | `product:view` | Fetch product with virtual `freeToUseQty` & `procurementStrategy` |
| `POST` | `/api/v1/products` | `product:create` | Create product, auto-generate `PROD-XXXXXX`, log `OPENING_STOCK` |
| `PATCH` | `/api/v1/products/:id` | `product:edit` | Update product details / MTO config / On-Hand (logged to Stock Ledger) |
| `POST` | `/api/v1/products/:id/adjust-stock` | `product:edit` | Manual `+`/`-` stock adjustment with reason note |
| `GET` | `/api/v1/products/:id/ledger` | `product:view` | Fetch product's Stock Ledger movement history |
| `GET` | `/api/v1/products/ledger/recent` | `product:view` | Fetch latest 50 stock movements across all products |
| `DELETE` | `/api/v1/products/:id` | `product:delete` | Soft-delete product (blocked if `reservedQty > 0`) |

### Work Centers & Bill of Materials (Module 3 — RBAC `bom`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/work-centers` | `bom\|manufacturing\|product:view` | List/search Work Centers |
| `POST` | `/api/v1/work-centers` | `bom:create` | Create Work Center (`WC-XXXXXX`) |
| `PATCH` | `/api/v1/work-centers/:id` | `bom:edit` | Update Work Center details |
| `DELETE` | `/api/v1/work-centers/:id` | `bom:delete` | Soft-delete Work Center |
| `GET` | `/api/v1/boms` | `bom\|manufacturing\|product:view` | List/search BoMs with computed duration & cost |
| `GET` | `/api/v1/boms/:id` | `bom\|manufacturing\|product:view` | Fetch populated BoM details |
| `POST` | `/api/v1/boms` | `bom:create` | Create BoM (`BOM-XXXXXX`, `<=8` char ref, circular check) |
| `PATCH` | `/api/v1/boms/:id` | `bom:edit` | Update BoM components/operations |
| `DELETE` | `/api/v1/boms/:id` | `bom:delete` | Soft-delete BoM |

### Vendors & Purchase Orders (Module 4 — RBAC `purchase`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/vendors` | `purchase\|product\|sales:view` | List/search active vendors |
| `POST` | `/api/v1/vendors` | `purchase:create` | Create Vendor (`VND-XXXXXX`) |
| `PATCH` | `/api/v1/vendors/:id` | `purchase:edit` | Update Vendor details |
| `DELETE` | `/api/v1/vendors/:id` | `purchase:delete` | Soft-delete Vendor |
| `GET` | `/api/v1/purchase-orders` | `purchase:view` | List/search POs (`?status=&mine=true`) |
| `GET` | `/api/v1/purchase-orders/:id` | `purchase:view` | Fetch populated PO details |
| `POST` | `/api/v1/purchase-orders` | `purchase:create` | Create `Draft` PO (`PO-XXXXXX`) |
| `PATCH` | `/api/v1/purchase-orders/:id` | `purchase:edit` | Edit `Draft` PO |
| `POST` | `/api/v1/purchase-orders/:id/confirm` | `purchase:approve` | Confirm PO (`Draft -> Confirmed`) |
| `POST` | `/api/v1/purchase-orders/:id/receive` | `purchase:edit` | Receive partial/full goods (`+OnHand` & `PURCHASE_RECEIVE` ledger) |
| `POST` | `/api/v1/purchase-orders/:id/cancel` | `purchase:approve` | Cancel `Draft` or `Confirmed` PO |

---

## Scripts & Testing

```bash
npm --prefix server run dev             # Start server with Node --watch
npm --prefix server start               # Start server in production mode
npm --prefix server run seed:users      # Seed System Admin & demo users
npm --prefix server run seed:products   # Seed Shiv Furniture Works products
npm --prefix server run seed:boms       # Seed Work Centers & sample furniture BoMs
npm --prefix server run seed:purchases  # Seed Vendors & sample Purchase Orders
npm --prefix server test                # Run Vitest + Supertest suite
```
