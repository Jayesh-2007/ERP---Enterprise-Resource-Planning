# Shiv Furniture Works — Mini ERP (MERN Stack)

A modular **Mini ERP: From Demand to Delivery** application built on the **MERN stack** (MongoDB, Express.js, React + Vite, Node.js). Everything in the system revolves around real-time **Inventory Movement** (`Free To Use = On Hand − Reserved`) and an immutable **Stock Ledger**.

---

## Documentation Index

- **[Master Plan & Architecture](./plan.md)** — Complete specification breakdown, folder layout, and module-by-module build roadmap.
- **[Backend Documentation](./server/README.md)** — Express API structure, environment setup, DB helpers, endpoints, and Vitest/Supertest suite.
- **[Frontend Documentation](./client/README.md)** — React + Vite + Tailwind CSS v4 architecture, API proxy, layout shell, and module tracker.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Database** | MongoDB + Mongoose (`v8`) |
| **Backend** | Node.js (`v24+`), Express.js (`v4`), JWT (`jsonwebtoken`), `bcryptjs`, Zod, Helmet, Morgan |
| **Frontend** | React (`v19`), Vite (`v6`), Tailwind CSS (`v4`), TanStack Query, React Router, Lucide Icons |
| **Testing** | Vitest + Supertest + `mongodb-memory-server` |

---

## Quick Start (Local Development)

### 1. Prerequisites
- **Node.js** `v20+` (verified on `v24.19.0`) & **npm**
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection URI

### 2. Install Dependencies
```bash
npm install
npm --prefix server install
npm --prefix client install
```

### 3. Configure Environment
Copy `server/.env.example` to `server/.env` and update values if needed:
```bash
cp server/.env.example server/.env
```

### 4. Seed Default Users & Sample Products, Then Run Both Servers
Seed the System Administrator, demo ERP users, and Shiv Furniture Works sample products (requires MongoDB running locally):
```bash
npm --prefix server run seed:users
npm --prefix server run seed:products
npm --prefix server run seed:boms
npm --prefix server run seed:purchases
```
From the root `ERP/` directory:
```bash
npm run dev
```
- **API:** `http://localhost:5000` (health check: `http://localhost:5000/api/v1/health`)
- **Frontend:** `http://localhost:5173` (automatically proxies `/api` requests to `:5000`)

### 5. Run Tests & Build
```bash
npm test        # Runs backend Vitest + Supertest suite
npm run build   # Builds production bundle in client/dist/
```

---

## Module Progress

| Module | Status | Description |
| :--- | :--- | :--- |
| **Module 0** | Completed | Monorepo scaffolding, Express health API, React/Tailwind shell, GitHub setup |
| **Module 1** | Completed | Auth (Login/Signup/Profile), System Admin User Management & RBAC Matrix |
| **Module 2** | Completed | Products, MTS/MTO Procurement Config & Stock Ledger |
| **Module 3** | Completed | Work Centers & Bill of Materials (BoM) |
| **Module 4** | Completed | Purchase Orders & Vendor Receiving |
| **Module 5** | Next | Sales Orders & Automated Procurement Engine (MTS / MTO) |
| **Module 6** | Planned | Manufacturing Orders (MO) & Shop-Floor Work Orders |
| **Module 7** | Planned | Audit Logs & Demand-to-Delivery Traceability |
| **Module 8** | Planned | Real-Time Operational Dashboard & Seed Data |

---

## Git Workflow

- `main` always holds verified, tested modules.
- Each module is developed on a dedicated branch (`feat/module-X-...`), tested, merged with `--no-ff`, and pushed to `origin/main`.
- Documentation (`README.md`, `server/README.md`, `client/README.md`) is updated alongside every module.
