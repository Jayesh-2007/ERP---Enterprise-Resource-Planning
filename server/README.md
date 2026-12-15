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
│   ├── middleware/
│   │   └── error.middleware.js # AppError class, notFoundHandler (404), errorHandler
│   └── routes/
│       └── health.routes.js  # GET /api/v1/health
└── tests/
    └── health.test.js        # Vitest + Supertest integration tests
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

*(New endpoints will be documented here as Modules 1–8 are implemented.)*

---

## Scripts & Testing

```bash
npm --prefix server run dev     # Start server with Node --watch
npm --prefix server start       # Start server in production mode
npm --prefix server test        # Run Vitest + Supertest suite
```
