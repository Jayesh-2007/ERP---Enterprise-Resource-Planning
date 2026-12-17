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
│   │   └── User.js           # User schema with moduleAccess & fieldPermissions
│   ├── services/
│   │   ├── auth.service.js   # Signup rules, login, immutable-email/position profile updates
│   │   └── user.service.js   # Admin user search, position & permission management
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   └── user.controller.js
│   ├── routes/
│   │   ├── health.routes.js  # GET /api/v1/health
│   │   ├── auth.routes.js    # /api/v1/auth/*
│   │   └── user.routes.js    # /api/v1/users/* (System Admin only)
│   └── seed/
│       └── seedUsers.js      # Seeds sysadmin + sample Sales/Purchase/Manufacturing users
└── tests/
    ├── health.test.js        # Health & 404 tests
    └── auth-rbac.test.js     # Signup, login, profile immutability & RBAC matrix tests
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
| `PATCH` | `/api/v1/auth/profile` | Bearer JWT | Update `name`, `address`, `mobileNumber`, `avatarDataUrl` (`email` & `position` remain immutable) |

### User Management & RBAC (Module 1 — System Administrator Only)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/users` | System Admin | List/search users (`?search=`) |
| `GET` | `/api/v1/users/:id` | System Admin | Fetch single user details & permissions |
| `PATCH` | `/api/v1/users/:id` | System Admin | Update user `position`, `roleType`, `moduleAccess`, and `fieldPermissions` |
| `GET` | `/api/v1/users/meta/roles` | System Admin | Retrieve role presets, module keys & default field permission matrix |

---

## Scripts & Testing

```bash
npm --prefix server run dev         # Start server with Node --watch
npm --prefix server start           # Start server in production mode
npm --prefix server run seed:users  # Seed System Admin & demo users
npm --prefix server test            # Run Vitest + Supertest suite
```
