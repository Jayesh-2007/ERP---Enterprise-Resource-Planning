import { AppShell } from './components/layout/AppShell.jsx';

const MODULES = [
  { id: 'Module 0', name: 'Workspace Scaffolding & Healthcheck', status: 'Ready' },
  { id: 'Module 1', name: 'Authentication & Role-Based Access Rights', status: 'Next' },
  { id: 'Module 2', name: 'Products, MTS/MTO Setup & Stock Ledger', status: 'Planned' },
  { id: 'Module 3', name: 'Work Centers & Bill of Materials (BoM)', status: 'Planned' },
  { id: 'Module 4', name: 'Purchase Orders & Vendor Receiving', status: 'Planned' },
  { id: 'Module 5', name: 'Sales Orders & MTO Procurement Engine', status: 'Planned' },
  { id: 'Module 6', name: 'Manufacturing Orders & Work Orders', status: 'Planned' },
  { id: 'Module 7', name: 'Audit Logs & Demand-to-Delivery Traceability', status: 'Planned' },
  { id: 'Module 8', name: 'Real-Time Dashboard & Furniture Seed Data', status: 'Planned' },
];

export default function App() {
  return (
    <AppShell>
      <div className="max-w-4xl space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
          <h1 className="text-xl font-bold text-slate-900">
            Shiv Furniture Works — Mini ERP Foundation
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Module 0 scaffolding is complete. Every upcoming module connects directly to a central
            Stock Ledger (<code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">Free To Use = On Hand − Reserved</code>).
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-slate-200 font-semibold text-sm text-slate-800">
            Module Build Tracker
          </div>
          <ul className="divide-y divide-slate-100">
            {MODULES.map((mod) => (
              <li key={mod.id} className="px-6 py-3 flex items-center justify-between text-sm">
                <div>
                  <span className="font-semibold text-slate-800 mr-2">{mod.id}</span>
                  <span className="text-slate-600">{mod.name}</span>
                </div>
                <span
                  className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                    mod.status === 'Ready'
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
    </AppShell>
  );
}
