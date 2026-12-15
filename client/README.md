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
    ├── App.jsx               # Root page rendering AppShell & Module Build Tracker
    ├── index.css             # Tailwind CSS v4 entry (@import "tailwindcss";)
    ├── api/
    │   └── client.js         # Shared Axios instance (baseURL: /api/v1) & fetchHealth()
    └── components/
        └── layout/
            └── AppShell.jsx  # Sidebar navigation, top header, and live API/DB status pill
```

---

## Key Conventions

- **API Proxy:** `vite.config.js` proxies `/api/*` requests to `http://localhost:5000`, so frontend calls simply target `/api/v1/...` via `apiClient` in `src/api/client.js`.
- **Server State:** Managed with `@tanstack/react-query` (`QueryClientProvider` in `src/main.jsx`). For example, `AppShell.jsx` polls `/api/v1/health` every 15 seconds to display live API + MongoDB status.
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) with `lucide-react` icons.

---

## Scripts

```bash
npm --prefix client run dev      # Start Vite dev server on http://localhost:5173
npm --prefix client run build    # Create production bundle in client/dist/
npm --prefix client run preview  # Preview production build locally
```

*(Pages, auth context, RBAC guards, and UI components will be documented here as Modules 1–8 are built.)*
