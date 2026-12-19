import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import { LoginPage } from './pages/auth/LoginPage.jsx';
import { SignUpPage } from './pages/auth/SignUpPage.jsx';
import { ProfilePage } from './pages/auth/ProfilePage.jsx';
import { AdminUsersPage } from './pages/auth/AdminUsersPage.jsx';
import { ProductsPage } from './pages/products/ProductsPage.jsx';
import { BomsPage } from './pages/bom/BomsPage.jsx';
import { PurchasesPage } from './pages/purchases/PurchasesPage.jsx';

const MODULES_ROADMAP = [
  { id: 'Module 0', name: 'Workspace Scaffolding & Healthcheck', status: 'Completed' },
  { id: 'Module 1', name: 'Authentication & Role-Based Access Rights', status: 'Completed' },
  { id: 'Module 2', name: 'Products, MTS/MTO Setup & Stock Ledger', status: 'Completed' },
  { id: 'Module 3', name: 'Work Centers & Bill of Materials (BoM)', status: 'Completed' },
  { id: 'Module 4', name: 'Purchase Orders & Vendor Receiving', status: 'Ready' },
  { id: 'Module 5', name: 'Sales Orders & MTO Procurement Engine', status: 'Next' },
  { id: 'Module 6', name: 'Manufacturing Orders & Work Orders', status: 'Planned' },
  { id: 'Module 7', name: 'Audit Logs & Demand-to-Delivery Traceability', status: 'Planned' },
  { id: 'Module 8', name: 'Real-Time Dashboard & Furniture Seed Data', status: 'Planned' },
];

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Loading workspace...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <AppShell>{children}</AppShell>;
}

function AdminRoute({ children }) {
  const { isSystemAdmin } = useAuth();
  if (!isSystemAdmin) return <Navigate to="/" replace />;
  return children;
}

function HomeDashboard() {
  const { user, canAccessModule } = useAuth();
  const visibleModules = ['sales', 'purchase', 'manufacturing', 'bom', 'product', 'auditLogs'].filter(
    (m) => canAccessModule(m, 'view')
  );

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">
          Welcome, {user?.name || user?.loginId}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Role: <span className="font-semibold text-slate-800">{user?.position}</span> • Accessible
          modules:{' '}
          <span className="font-medium text-slate-800">
            {visibleModules.length ? visibleModules.join(', ') : 'None assigned'}
          </span>
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200 font-semibold text-sm text-slate-800">
          Module Build Tracker
        </div>
        <ul className="divide-y divide-slate-100">
          {MODULES_ROADMAP.map((mod) => (
            <li key={mod.id} className="px-6 py-3 flex items-center justify-between text-sm">
              <div>
                <span className="font-semibold text-slate-800 mr-2">{mod.id}</span>
                <span className="text-slate-600">{mod.name}</span>
              </div>
              <span
                className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                  mod.status === 'Completed' || mod.status === 'Ready'
                    ? 'bg-emerald-50 text-emerald-700'
                    : mod.status === 'Next'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-slate-100 text-slate-500'
                }`}
              >
                {mod.status}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function UpcomingModulePlaceholder() {
  const { slug } = useParams();
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
      <h2 className="text-lg font-bold text-slate-900 capitalize">{slug?.replace('-', ' ')}</h2>
      <p className="mt-1 text-sm text-slate-500">
        Access verified! This module screen will be built in the upcoming sprint.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <HomeDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <AdminUsersPage />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/products"
            element={
              <ProtectedRoute>
                <ProductsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/boms"
            element={
              <ProtectedRoute>
                <BomsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/purchases"
            element={
              <ProtectedRoute>
                <PurchasesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/modules/:slug"
            element={
              <ProtectedRoute>
                <UpcomingModulePlaceholder />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
