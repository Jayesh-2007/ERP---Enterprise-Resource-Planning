import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Truck,
  Factory,
  Layers,
  ShieldCheck,
  Activity,
} from 'lucide-react';
import { fetchHealth } from '../../api/client.js';

const NAV_ITEMS = [
  { label: 'Dashboard', icon: LayoutDashboard, active: true, badge: 'Module 8' },
  { label: 'Products & Stock', icon: Package, active: false, badge: 'Module 2' },
  { label: 'Bill of Materials', icon: Layers, active: false, badge: 'Module 3' },
  { label: 'Purchase Orders', icon: Truck, active: false, badge: 'Module 4' },
  { label: 'Sales Orders', icon: ShoppingCart, active: false, badge: 'Module 5' },
  { label: 'Manufacturing', icon: Factory, active: false, badge: 'Module 6' },
  { label: 'Users & Audit Logs', icon: ShieldCheck, active: false, badge: 'Module 1 & 7' },
];

export function AppShell({ children }) {
  const { data: health, isError, isLoading } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
    retry: false,
    refetchInterval: 15000,
  });

  const apiOnline = Boolean(health?.ok);

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <aside className="w-64 bg-slate-900 text-slate-100 flex flex-col border-r border-slate-800 shrink-0">
        <div className="px-5 py-4 border-b border-slate-800">
          <div className="text-xs font-semibold uppercase tracking-wider text-amber-400">
            Mini ERP
          </div>
          <div className="text-lg font-bold tracking-tight">Shiv Furniture Works</div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition ${
                  item.active
                    ? 'bg-amber-500/15 text-amber-300 font-medium'
                    : 'text-slate-400 hover:bg-slate-800/60'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                  {item.badge}
                </span>
              </div>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 text-xs text-slate-400">
          From Demand to Delivery
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
          <div className="text-sm font-medium text-slate-700">
            Workspace Shell <span className="text-slate-400">/ Module 0</span>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium">
            <Activity className="w-4 h-4 text-slate-400" />
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ${
                isLoading
                  ? 'bg-slate-100 text-slate-600'
                  : apiOnline && !isError
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isLoading
                    ? 'bg-slate-400'
                    : apiOnline && !isError
                      ? 'bg-emerald-500'
                      : 'bg-amber-500'
                }`}
              />
              {isLoading
                ? 'Checking API...'
                : apiOnline && !isError
                  ? `API Online (${health.db?.state ?? 'unknown'} DB)`
                  : 'API Offline (Start server to connect)'}
            </span>
          </div>
        </header>

        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
