# Mini ERP: From Demand to Delivery — Implementation Plan ("Shiv Furniture Works")

> **Stack:** MERN (MongoDB + Mongoose, Express.js, React + Vite, Node.js)  
> **Core Concept:** Every module revolves around **Inventory Movement** (`On Hand`, `Reserved`, `Free To Use`, and an immutable `Stock Ledger`).  
> **Reference Mockup (from specification PDF):** https://link.excalidraw.com/l/65VNwvy7c4X/gt2p7234Do

---

## 1. Proposed Repository & Folder Structure

```text
ERP/
├── README.md                       # Root project overview & quick start
├── plan.md                         # Master architecture & module-by-module plan
├── .gitignore
├── package.json                    # Root scripts (concurrent dev, lint, test)
│
├── server/                         # Express + Node.js + MongoDB API
│   ├── README.md                   # Backend architecture, env vars & API docs
│   ├── package.json
│   ├── .env.example
│   ├── src/
│   │   ├── app.js                  # Express app, middleware, CORS, error handler
│   │   ├── server.js               # Entry point (DB connect + HTTP/Socket server)
│   │   ├── config/
│   │   │   ├── db.js               # Mongoose connection + transaction helper
│   │   │   └── env.js              # Environment validation
│   │   ├── constants/
│   │   │   ├── roles.js            # User types & module permission matrix
│   │   │   └── statuses.js         # Order workflows (SO, PO, MO, WorkOrder)
│   │   ├── middleware/
│   │   │   ├── auth.middleware.js  # JWT verification
│   │   │   ├── rbac.middleware.js  # Module-level Admin / User / None checks
│   │   │   ├── validate.middleware.js
│   │   │   └── error.middleware.js
│   │   ├── models/                 # Mongoose schemas
│   │   │   ├── User.js
│   │   │   ├── Product.js
│   │   │   ├── StockLedger.js
│   │   │   ├── Vendor.js
│   │   │   ├── Customer.js
│   │   │   ├── WorkCenter.js
│   │   │   ├── Bom.js
│   │   │   ├── PurchaseOrder.js
│   │   │   ├── SalesOrder.js
│   │   │   ├── ManufacturingOrder.js
│   │   │   └── AuditLog.js
│   │   ├── services/               # Pure business logic & atomic operations
│   │   │   ├── auth.service.js
│   │   │   ├── inventory.service.js   # Reserve, release, consume, produce + StockLedger
│   │   │   ├── procurement.service.js # MTS vs MTO shortage & auto PO/MO engine
│   │   │   ├── bom.service.js
│   │   │   ├── purchase.service.js
│   │   │   ├── sales.service.js
│   │   │   ├── manufacturing.service.js
│   │   │   ├── audit.service.js
│   │   │   └── dashboard.service.js
│   │   ├── controllers/            # Thin HTTP request/response handlers
│   │   ├── routes/                 # Versioned REST routes (/api/v1/...)
│   │   └── seed/                   # Demo seed for "Shiv Furniture Works"
│   └── tests/                      # Unit & API integration tests (Vitest/Supertest)
│
└── client/                         # React + Vite + Tailwind CSS Frontend
    ├── README.md                   # Frontend architecture, proxy & UI docs
    ├── package.json
    ├── index.html
    ├── src/
    │   ├── main.jsx
    │   ├── App.jsx
    │   ├── api/                    # Axios client + typed endpoint modules
    │   ├── context/                # AuthContext (user + RBAC helpers)
    │   ├── hooks/                  # React Query hooks & shared UI hooks
    │   ├── components/
    │   │   ├── layout/             # AppShell, Role-filtered Sidebar, Topbar, Cmd+K
    │   │   ├── common/             # StatusBadge, StockPill, ConfirmModal, DataTable
    │   │   └── traceability/       # Visual Demand-to-Delivery flow tree
    │   ├── pages/
    │   │   ├── auth/               # Login, User & Access Rights Manager
    │   │   ├── dashboard/          # Real-time KPIs & Delayed/Shortage alerts
    │   │   ├── products/           # Products list, Procurement setup, Stock Ledger
    │   │   ├── bom/                # Work Centers & Bill of Materials builder
    │   │   ├── purchases/          # Vendors, Purchase Orders, Receive Goods
    │   │   ├── sales/              # Customers, Sales Orders, Deliveries & Auto-MTO
    │   │   ├── manufacturing/      # Manufacturing Orders & Shop-Floor Work Orders
    │   │   └── audit/              # Audit Logs explorer (Admin)
    │   └── utils/                  # Formatters, permission checks, status maps
    └── tests/                      # Frontend component/flow tests
```

---

## 2. Core Data & Business Rules (From Specification PDF)

1. **Inventory Equation:**
   - `Free To Use Qty = On Hand Qty - Reserved Qty`
   - All stock changes must append an entry to **Stock Ledger** (`product`, `movementType`, `quantityDelta`, `onHandBefore`, `onHandAfter`, `referenceType`, `referenceId`, `performedBy`, `timestamp`).
2. **Role-Based Access Rights (Per Module: `Admin` | `User` | `None`):**
   - Roles: `Admin`, `Sales User`, `Purchase User`, `Manufacturing User`, `Inventory Manager`, `Business Owner`.
   - Every API route and UI navigation item enforces the user's module permission matrix.
3. **Procurement Strategy (`MTS` vs `MTO`):**
   - **MTS (Make To Stock):** Fulfill from existing `Free To Use` stock; no automatic order created on SO confirmation.
   - **MTO (Make To Order) / Procure on Demand:** When a Sales Order is confirmed and `Shortage = Ordered Qty - Free To Use Qty > 0`:
     - If `Procurement Type === 'Manufacturing'` -> auto-create **Manufacturing Order (MO)** for `Shortage` linked to the Sales Order.
     - If `Procurement Type === 'Purchase'` -> auto-create **Purchase Order (PO)** for `Shortage` with the product's default Vendor, linked to the Sales Order.
4. **Workflows:**
   - **Sales Order:** `Draft -> Confirmed -> Partially Delivered -> Fully Delivered` (or `Draft -> Cancelled`)
   - **Purchase Order:** `Draft -> Confirmed -> Partially Received -> Fully Received`
   - **Manufacturing Order:** `Draft -> Confirmed (Components Reserved) -> In Progress (Work Orders) -> Completed`

---

## 3. Module-by-Module Implementation Roadmap

### Module 0 — Workspace Scaffolding, Environment & Git Workflow
- **Goal:** Initialize `server/` and `client/` skeletons, linting, env templates, MongoDB connection, healthcheck endpoint, and base layout shell.
- **Git Branch:** `feat/module-0-setup` -> merged to `main`.

### Module 1 — Authentication & Role-Based Access Rights (RBAC)
- **Backend:** `User` model with role presets and granular per-module access map (`products`, `sales`, `purchase`, `manufacturing`, `bom`, `inventory`, `auditLogs`, `users`: `'Admin' | 'User' | 'None'`). JWT auth (`/api/v1/auth/login`, `/me`), Admin user management (`/api/v1/users`).
- **Frontend:** Clean Login screen (with quick demo-role switcher in dev), `AuthContext`, dynamic sidebar hiding `None` modules, route guards, and Admin Access Matrix UI.
- **Git Branch:** `feat/module-1-auth-rbac`

### Module 2 — Products, Procurement Config & Stock Ledger
- **Backend:** `Product` model (`name`, `sku`, `category`, `isRawMaterial`, `salesPrice`, `costPrice`, `onHandQty`, `reservedQty`, virtual `freeToUseQty`, `procurementStrategy` (`MTS`/`MTO`), `procureOnDemand`, `procurementType` (`Purchase`/`Manufacturing`), `defaultVendor`, `defaultBom`). `StockLedger` model + centralized `inventory.service.js`.
- **Frontend:** Product catalog with live `On Hand` / `Reserved` / `Free To Use` pills, Product create/edit form (with conditional Vendor vs BoM picker), and per-product Stock Ledger drawer.
- **Git Branch:** `feat/module-2-products-inventory`

### Module 3 — Work Centers & Bill of Materials (BoM)
- **Backend:** `WorkCenter` model (Assembly Line, Paint Floor, Packaging Unit) and `Bom` model (`product`, `components: [{ product, qty }]`, `operations: [{ name, workCenter, durationMinutes, sequence }]`). Circular-BoM validation & estimated unit manufacturing cost/time calculation.
- **Frontend:** Work Centers manager and interactive BoM Builder (add raw materials + operation steps with durations, auto-calculate total production time & material cost).
- **Git Branch:** `feat/module-3-bom-workcenters`

### Module 4 — Purchase Management & Vendors
- **Backend:** `Vendor` model + `PurchaseOrder` model (`poNumber`, `vendor`, `items: [{ product, orderedQty, receivedQty, unitCost }]`, `status`, `expectedDate`, `linkedSalesOrder`). Receiving endpoint handles partial/full receipts, increments `onHandQty`, and writes `+Qty` to `StockLedger`.
- **Frontend:** Vendor directory, PO creation/confirmation, and a 1-click "Receive Goods" modal supporting partial quantities with instant stock preview.
- **Git Branch:** `feat/module-4-purchase`

### Module 5 — Sales Management & Automated Procurement Engine (MTS / MTO)
- **Backend:** `Customer` model + `SalesOrder` model (`soNumber`, `customer`, `items: [{ product, orderedQty, reservedQty, deliveredQty, unitPrice }]`, `status`, `dueDate`, `linkedProcurementOrders`).
  - On **Confirm**: check `Free To Use Qty`, reserve available stock, and run `procurement.service.js` for MTO/Procure-on-Demand shortages to auto-spawn POs or MOs.
  - On **Deliver** (partial/full): decrement `onHandQty` & `reservedQty`, log `-Qty` in `StockLedger`, transition status.
- **Frontend:** Sales Order builder showing live stock availability badge per line item *before* confirmation, confirmation summary showing auto-generated MOs/POs, and Delivery slip flow.
- **Git Branch:** `feat/module-5-sales-procurement`

### Module 6 — Manufacturing Orders (MO) & Work Orders Execution
- **Backend:** `ManufacturingOrder` model (`moNumber`, `finishedProduct`, `quantity`, `bom`, `assignee`, `status`, `components: [{ product, requiredQty, reservedQty, consumedQty }]`, `workOrders: [{ operationName, workCenter, durationMinutes, status, startedAt, completedAt, operator }]`, `linkedSalesOrder`).
  - Confirming MO reserves components from stock.
  - Completing MO deducts consumed components (`-Qty` StockLedger + release reservation) and adds finished goods (`+Qty` StockLedger).
- **Frontend:** MO queue, component readiness indicator ("Ready" vs "Missing Raw Materials"), and a clean step-by-step **Work Order Shop-Floor View** (Start / Complete operations: Assembly -> Painting -> Packing).
- **Git Branch:** `feat/module-6-manufacturing`

### Module 7 — Audit Logs & End-to-End Traceability
- **Backend:** `AuditLog` model + `audit.service.js` integrated into status changes, quantity edits, price updates, deliveries, receipts, and MO completions. Traceability API linking `SO <-> MO/PO <-> StockLedger`.
- **Frontend:** Filterable Audit Log timeline (Admin/Owner) + visual **Demand-to-Delivery Traceability Tree** on any Sales Order.
- **Git Branch:** `feat/module-7-audit-traceability`

### Module 8 — Real-Time Operational Dashboard & Seed Data
- **Backend:** Aggregation endpoints for Total Sales Orders, Pending Deliveries, Active Manufacturing Orders, Delayed Orders, Total Purchase Orders, Partial Receipts, Low-Stock alerts, and Manufacturing Efficiency. Comprehensive "Shiv Furniture Works" seed script (Wooden Table, Office Chair, Dining Table, Legs, Tops, Screws, Work Centers, BoMs).
- **Frontend:** Role-aware Real-Time Dashboard with clickable KPI cards (clicking "Delayed Orders" filters directly to delayed items) + optional Socket.IO live refresh.
- **Git Branch:** `feat/module-8-dashboard-polish`

---

## 4. Testing Strategy (Per Module & End-to-End)

1. **Unit Tests (`vitest`):**
   - `Free To Use = On Hand - Reserved` invariants (never negative `onHand` or `reserved`).
   - Shortage math for MTS vs MTO (`Ordered 20, Available 5 -> Shortage 15 -> Auto MO/PO`).
   - BoM scaling math (`10 Tables -> -40 Legs, -10 Tops, -120 Screws, +10 Tables`).
2. **API Integration Tests (`supertest` + MongoDB Memory Server):**
   - RBAC matrix enforcement (`Sales User` gets `403` on Audit Logs & Purchase).
   - Full lifecycle tests: `PO Receive -> Stock Up`, `SO Confirm -> Reserve + Auto-MO -> MO Complete -> SO Deliver`.
   - Partial delivery & partial receipt state transitions (`Partially Delivered`, `Partially Received`).
   - Concurrency test: two simultaneous SO confirmations competing for the same last 5 units in stock.
3. **UI / Flow Tests:**
   - Verify role-based navigation hiding, form validation, and live stock indicator updates.

---

## 5. Unconventional & High-Impact Features (Beyond Standard CRUD)

1. **Demand-to-Delivery Visual Traceability Graph:** Click any Sales Order to see an interactive live chain (`SO #104 -> Auto-MO #22 -> Work Orders [Assembly ✓, Painting ●, Packing ○] -> Linked Component PO #18`).
2. **Pre-Confirm "Impact & Bottleneck Preview":** Before a Sales User clicks *Confirm Order*, show a plain-English simulation: *"5 units in stock will be reserved now; 15 units will auto-create an MO (~27.5 hrs across Assembly/Paint/Pack)."*
3. **Shop-Floor Kiosk / Kanban Mode:** A distraction-free tablet view for factory operators showing only "What to build next", big Start/Done buttons, live timer vs BoM expected duration, and component checklist.
4. **Global Command Palette (`Ctrl+K`):** Jump to any order (`SO-`, `PO-`, `MO-`), product stock check, or quick action without clicking through menus.
5. **Delayed Order Risk Radar:** Flags orders likely to miss delivery dates *before* they are late (e.g., an SO due in 2 days whose linked MO still lacks raw materials).

---

## 6. Simple, Seamless UX Design Principles

- **Plain Language Over ERP Jargon:** Show *"Available to Promise"* alongside *"Free To Use"*, and explain numbers in tooltips (`100 On Hand − 20 Reserved = 80 Free`).
- **One Primary Action Per Screen State:** In `Draft` -> big primary **"Confirm Order"** button; in `Confirmed` -> **"Deliver Goods"** or **"Receive Goods"**. Never show all actions at once.
- **Traffic-Light Stock Pills:** Green (`In Stock`), Amber (`Partial / Auto-Procurement Triggered`), Red (`Out of Stock / Delayed`).
- **Role-Focused Workspaces:** A Carpenter/Operator sees only Work Orders—no clutter from Pricing, Vendors, or Audit Logs.
- **Inline Stock Feedback:** Never let a Sales User discover a shortage *after* submitting; show live stock while typing quantities.
