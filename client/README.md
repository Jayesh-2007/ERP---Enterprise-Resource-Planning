# Frontend Documentation (`client/`)

React 19 + Vite + Tailwind CSS v4 frontend for **Shiv Furniture Works Mini ERP**.

---

## Folder Structure

```text
client/
├── index.html
├── package.json
├── vite.config.js            # Vite + React + Tailwind v4 + /api proxy to :5000
└── src/
    ├── main.jsx              # Root mount with QueryClientProvider
    ├── App.jsx               # React Router routes, ProtectedRoute, AdminRoute & Module Tracker
    ├── index.css             # Tailwind CSS v4 entry (@import "tailwindcss";)
    ├── api/
    │   ├── client.js         # Shared Axios instance (/api/v1) + Bearer token interceptor
    │   ├── auth.js           # signupApi, loginApi, fetchMeApi, updateProfileApi
    │   ├── users.js          # listUsersApi, getUserApi, updateUserAccessApi, fetchRolesMetaApi
    │   ├── products.js       # Product CRUD, stock adjustments & Stock Ledger queries
    │   ├── boms.js           # BoM & Work Center CRUD API helpers
    │   └── purchases.js      # Vendor & Purchase Order workflow API helpers
    ├── context/
    │   └── AuthContext.jsx   # Session state, JWT persistence & canAccessModule() helper
    ├── components/
    │   └── layout/
    │       └── AppShell.jsx  # Top bar (Hamburger Master Menu, Logo pill, User Avatar menu)
    └── pages/
        ├── auth/
        │   ├── LoginPage.jsx       # System User / System Admin login switcher & demo shortcuts
        │   ├── SignUpPage.jsx      # Sign up with live Login ID & password rule validation
        │   ├── ProfilePage.jsx     # User Login Detail Management (photo + editable contact info)
        │   └── AdminUsersPage.jsx  # Admin User list/kanban + Module & Field Access Matrix
        ├── products/
        │   └── ProductsPage.jsx    # Products List/Kanban, Product Form (MTO/MTS) & Stock Ledger Drawer
        ├── bom/
        │   └── BomsPage.jsx        # BoM List, Form (Components & Work Orders tabs) & Work Centers Drawer
        └── purchases/
            └── PurchasesPage.jsx   # PO List/Kanban, PO Form, Receive Goods Modal & Vendors Drawer
```

---

## Key Conventions

- **API Proxy:** `vite.config.js` proxies `/api/*` requests to `http://localhost:5000`, so frontend calls simply target `/api/v1/...` via `apiClient` in `src/api/client.js`.
- **Server State:** Managed with `@tanstack/react-query` (`QueryClientProvider` in `src/main.jsx`). For example, `AppShell.jsx` polls `/api/v1/health` every 15 seconds to display live API + MongoDB status.
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) with `lucide-react` icons.

---

## Routes & Access Control (Module 1)

| Route | Guard | Description |
| :--- | :--- | :--- |
| `/login` | Public | Login as System User or System Administrator |
| `/signup` | Public | System User self-registration with password strength validation |
| `/` | `ProtectedRoute` | App Dashboard & accessible module overview |
| `/profile` | `ProtectedRoute` | User Login Detail Management (Email & Position read-only) |
| `/admin/users` | `ProtectedRoute` + `AdminRoute` | System Administrator Dashboard & User Management Form View (`Sales`, `Purchase`, `Manufacturing`, `Product` field tabs) |
| `/products` | `ProtectedRoute` | Products List/Kanban View, Product Form View (MTS/MTO setup) & Stock Ledger Drawer |
| `/boms` | `ProtectedRoute` | Bills of Materials List/Form View (`Components` & `Work Orders` tabs) + Work Centers Drawer |
| `/purchases` | `ProtectedRoute` | Purchase Orders List/Kanban View, PO Form, Receive Modal & Vendors Drawer |
| `/modules/:slug` | `ProtectedRoute` | Placeholder routes for upcoming Modules 5–7 |

---

## Scripts

```bash
npm --prefix client run dev      # Start Vite dev server on http://localhost:5173
npm --prefix client run build    # Create production bundle in client/dist/
npm --prefix client run preview  # Preview production build locally
```
