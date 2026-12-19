import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Cog,
  FileText,
  Layers,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  createBomApi,
  createWorkCenterApi,
  deleteBomApi,
  deleteWorkCenterApi,
  listBomsApi,
  listWorkCentersApi,
  updateBomApi,
} from '../../api/boms.js';
import { listProductsApi } from '../../api/products.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function BomsPage() {
  const { canAccessModule } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [editingBom, setEditingBom] = useState(null); // null = list, {} = new, bom = edit
  const [wcDrawerOpen, setWcDrawerOpen] = useState(false);

  const canCreate = canAccessModule('bom', 'create');

  const { data, isLoading } = useQuery({
    queryKey: ['boms', search],
    queryFn: () => listBomsApi({ search }),
  });

  const boms = data?.boms || [];

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  if (editingBom !== null) {
    return (
      <BomFormView
        initialBom={editingBom._id ? editingBom : null}
        onBack={() => setEditingBom(null)}
        onOpenWorkCenters={() => setWcDrawerOpen(true)}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ['boms'] });
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Sub-header matching Excalidraw Bills of Materials List View (No Kanban) */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {canCreate && (
            <button
              type="button"
              onClick={() => setEditingBom({})}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
            >
              <Plus className="w-4 h-4" />
              New
            </button>
          )}
          <div>
            <h1 className="text-lg font-bold text-slate-900">Bills of Materials</h1>
            <p className="text-xs text-slate-500">
              Define components and work-center operations for manufacturing
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setWcDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Cog className="w-3.5 h-3.5" />
            Work Centers
          </button>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search BoM or product..."
              className="pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Loading Bills of Materials...
        </div>
      ) : boms.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
          <Layers className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <div className="text-sm font-semibold text-slate-800">No Bills of Materials yet</div>
          <p className="text-xs text-slate-500 mt-1">
            Create a BoM template so Manufacturing Orders can auto-populate components and operations.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === boms.length && boms.length > 0}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? boms.map((b) => b._id) : [])
                    }
                  />
                </th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Finished Product</th>
                <th className="px-4 py-3 text-right">Quantity</th>
                <th className="px-4 py-3">Unit</th>
                <th className="px-4 py-3 text-right">Est. Material Cost</th>
                <th className="px-4 py-3 text-right">Total Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {boms.map((bom) => (
                <tr
                  key={bom._id}
                  onClick={() => setEditingBom(bom)}
                  className="hover:bg-amber-50/40 cursor-pointer transition"
                >
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(bom._id)}
                      onChange={() => toggleSelect(bom._id)}
                    />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">
                    <div>{bom.bomNumber}</div>
                    {bom.reference && (
                      <div className="text-[11px] text-slate-400">{bom.reference}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {bom.finishedProduct?.name || '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-slate-800">
                    {Number(bom.quantity).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{bom.unit}</td>
                  <td className="px-4 py-3 text-right text-slate-700">
                    ₹ {Number(bom.estimatedComponentCost || 0).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600">
                    {bom.totalDurationMinutes || 0} mins
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {wcDrawerOpen && <WorkCentersDrawer onClose={() => setWcDrawerOpen(false)} />}
    </div>
  );
}

function BomFormView({ initialBom, onBack, onOpenWorkCenters, onSaved }) {
  const { canAccessModule } = useAuth();
  const isNew = !initialBom?._id;
  const canSave = isNew
    ? canAccessModule('bom', 'create')
    : canAccessModule('bom', 'edit');
  const canDelete = !isNew && canAccessModule('bom', 'delete');

  const [bom, setBom] = useState(initialBom || null);
  const [finishedProduct, setFinishedProduct] = useState(
    initialBom?.finishedProduct?._id || ''
  );
  const [quantity, setQuantity] = useState(initialBom?.quantity ?? 1);
  const [unit, setUnit] = useState(initialBom?.unit || 'Units');
  const [reference, setReference] = useState(initialBom?.reference || '');
  const [activeTab, setActiveTab] = useState('components');

  const [components, setComponents] = useState(() =>
    (initialBom?.components || []).map((c) => ({
      product: c.product?._id || c.product || '',
      quantity: c.quantity ?? 1,
      unit: c.unit || c.product?.unit || 'Units',
    }))
  );

  const [operations, setOperations] = useState(() =>
    (initialBom?.operations || []).map((o) => ({
      name: o.name || '',
      workCenter: o.workCenter?._id || o.workCenter || '',
      expectedDurationMinutes: o.expectedDurationMinutes ?? 30,
    }))
  );

  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [logsNotice, setLogsNotice] = useState(false);

  const { data: productsData } = useQuery({
    queryKey: ['products-all-for-bom'],
    queryFn: () => listProductsApi({}),
  });
  const { data: wcData } = useQuery({
    queryKey: ['work-centers'],
    queryFn: () => listWorkCentersApi(),
  });

  const products = productsData?.products || [];
  const workCenters = wcData?.workCenters || [];
  const productMap = new Map(products.map((p) => [p._id, p]));

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      bom?._id ? updateBomApi(bom._id, payload) : createBomApi(payload),
    onSuccess: (res) => {
      setBom(res.bom);
      setSavedMsg('Bill of Materials saved.');
      setError('');
      onSaved();
    },
    onError: (err) => {
      const details = err.response?.data?.details;
      const firstErr = details ? Object.values(details).flat()[0] : null;
      setError(firstErr || err.response?.data?.message || 'Failed to save BoM');
      setSavedMsg('');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteBomApi(bom._id),
    onSuccess: () => {
      onSaved();
      onBack();
    },
    onError: (err) => setError(err.response?.data?.message || 'Failed to delete BoM'),
  });

  const handleFinishedChange = (prodId) => {
    setFinishedProduct(prodId);
    const prod = productMap.get(prodId);
    if (prod?.unit) setUnit(prod.unit);
  };

  const addComponentRow = () => {
    const candidate = products.find((p) => p._id !== finishedProduct);
    setComponents((prev) => [
      ...prev,
      {
        product: candidate?._id || '',
        quantity: 1,
        unit: candidate?.unit || 'Units',
      },
    ]);
  };

  const updateComponentRow = (idx, patch) => {
    setComponents((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const next = { ...row, ...patch };
        if (patch.product) {
          const prod = productMap.get(patch.product);
          if (prod?.unit) next.unit = prod.unit;
        }
        return next;
      })
    );
  };

  const addOperationRow = () => {
    setOperations((prev) => [
      ...prev,
      {
        name: '',
        workCenter: workCenters[0]?._id || '',
        expectedDurationMinutes: 30,
      },
    ]);
  };

  const updateOperationRow = (idx, patch) => {
    setOperations((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  };

  const liveEstCost = components.reduce((sum, row) => {
    const prod = productMap.get(row.product);
    return sum + Number(prod?.costPrice || 0) * Number(row.quantity || 0);
  }, 0);

  const liveTotalMinutes = operations.reduce(
    (sum, op) => sum + Number(op.expectedDurationMinutes || 0),
    0
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    saveMutation.mutate({
      finishedProduct,
      quantity: Number(quantity),
      unit,
      reference: reference.trim(),
      components: components.map((c) => ({
        product: c.product,
        quantity: Number(c.quantity),
        unit: c.unit,
      })),
      operations: operations.map((o, idx) => ({
        name: o.name,
        workCenter: o.workCenter,
        expectedDurationMinutes: Number(o.expectedDurationMinutes),
        sequence: idx + 1,
      })),
    });
  };

  return (
    <div className="space-y-4">
      <div className="bg-amber-50/70 border border-amber-200 rounded-xl px-4 py-2 text-xs text-amber-800">
        Template rule: Selecting this BoM in a Manufacturing Order automatically populates all components and work-order operations.
      </div>

      {/* Form View Header */}
      <div className="bg-white rounded-xl border border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>

          {canSave && (
            <button
              type="submit"
              form="bom-form"
              disabled={saveMutation.isPending}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {saveMutation.isPending ? 'Saving...' : 'Save'}
            </button>
          )}

          {canDelete && (
            <button
              type="button"
              onClick={() => deleteMutation.mutate()}
              disabled={deleteMutation.isPending}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          {bom?.bomNumber && (
            <span className="font-mono text-xs px-2.5 py-1 rounded border border-dashed border-slate-300 bg-slate-50 text-slate-700">
              {bom.bomNumber}
            </span>
          )}
          <button
            type="button"
            onClick={() => setLogsNotice((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50"
          >
            <FileText className="w-3.5 h-3.5" />
            Logs
          </button>
        </div>
      </div>

      {logsNotice && (
        <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-2.5 text-xs text-slate-600">
          BoM change history will automatically link to the global Audit Logs viewer (filter: <strong>BoM</strong>) in Module 7.
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {savedMsg && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {savedMsg}
        </div>
      )}

      <form id="bom-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Finished Product *
            </label>
            <select
              required
              disabled={!canSave}
              value={finishedProduct}
              onChange={(e) => handleFinishedChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            >
              <option value="">Select finished product...</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.reference})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Quantity ({unit}) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              disabled={!canSave}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reference (Max 8 chars)
            </label>
            <input
              type="text"
              maxLength={8}
              disabled={!canSave}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g. WTBL-STD"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono disabled:bg-slate-50"
            />
          </div>
        </div>

        {/* Tabs: Components | Work Orders */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 pt-3 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {[
                ['components', `Components (${components.length})`],
                ['workOrders', `Work Orders (${operations.length})`],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`px-4 py-2 text-xs font-semibold border-b-2 transition ${
                    activeTab === key
                      ? 'border-slate-900 text-slate-900 bg-slate-100/70 rounded-t-lg'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onOpenWorkCenters}
              className="text-xs text-blue-600 hover:underline font-medium pb-2"
            >
              Manage Work Centers
            </button>
          </div>

          {activeTab === 'components' ? (
            <div className="p-4 space-y-3">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                  <tr>
                    <th className="px-3 py-2">Components</th>
                    <th className="px-3 py-2 w-32">To Consume</th>
                    <th className="px-3 py-2 w-24">Units</th>
                    <th className="px-3 py-2 text-right w-28">Est. Cost</th>
                    {canSave && <th className="px-3 py-2 w-12" />}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {components.map((row, idx) => {
                    const prod = productMap.get(row.product);
                    const rowCost = Number(prod?.costPrice || 0) * Number(row.quantity || 0);
                    return (
                      <tr key={idx}>
                        <td className="px-3 py-2">
                          <select
                            required
                            disabled={!canSave}
                            value={row.product}
                            onChange={(e) =>
                              updateComponentRow(idx, { product: e.target.value })
                            }
                            className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                          >
                            <option value="">Select component...</option>
                            {products.map((p) => (
                              <option key={p._id} value={p._id}>
                                {p.name} ({p.reference})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            required
                            disabled={!canSave}
                            value={row.quantity}
                            onChange={(e) =>
                              updateComponentRow(idx, { quantity: e.target.value })
                            }
                            className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                        </td>
                        <td className="px-3 py-2 text-slate-600">{row.unit || 'Units'}</td>
                        <td className="px-3 py-2 text-right text-slate-700">
                          ₹ {rowCost.toFixed(2)}
                        </td>
                        {canSave && (
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setComponents((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {canSave && (
                <button
                  type="button"
                  onClick={addComponentRow}
                  className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add a product
                </button>
              )}
            </div>
          ) : (
            <div className="p-4 space-y-3">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                  <tr>
                    <th className="px-3 py-2">Operations</th>
                    <th className="px-3 py-2">Work Center *</th>
                    <th className="px-3 py-2 w-40">Expected Duration (mins)</th>
                    {canSave && <th className="px-3 py-2 w-12" />}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {operations.map((op, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          required
                          disabled={!canSave}
                          value={op.name}
                          onChange={(e) => updateOperationRow(idx, { name: e.target.value })}
                          placeholder="e.g. Assembly"
                          className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <select
                          required
                          disabled={!canSave}
                          value={op.workCenter}
                          onChange={(e) =>
                            updateOperationRow(idx, { workCenter: e.target.value })
                          }
                          className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                        >
                          <option value="">Select Work Center...</option>
                          {workCenters.map((wc) => (
                            <option key={wc._id} value={wc._id}>
                              {wc.name} ({wc.code})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          min="1"
                          required
                          disabled={!canSave}
                          value={op.expectedDurationMinutes}
                          onChange={(e) =>
                            updateOperationRow(idx, {
                              expectedDurationMinutes: e.target.value,
                            })
                          }
                          className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                      </td>
                      {canSave && (
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setOperations((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>

              {canSave && (
                <button
                  type="button"
                  onClick={addOperationRow}
                  className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add a line
                </button>
              )}
            </div>
          )}

          <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700">
            <span>
              Estimated Material Cost:{' '}
              <strong>₹ {liveEstCost.toFixed(2)}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              Total Expected Duration: <strong>{liveTotalMinutes} mins</strong>
            </span>
          </div>
        </div>
      </form>
    </div>
  );
}

function WorkCentersDrawer({ onClose }) {
  const { canAccessModule } = useAuth();
  const queryClient = useQueryClient();
  const canCreate = canAccessModule('bom', 'create');
  const canDelete = canAccessModule('bom', 'delete');

  const [name, setName] = useState('');
  const [location, setLocation] = useState('Main Factory Floor');
  const [hourlyCost, setHourlyCost] = useState(0);
  const [err, setErr] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['work-centers'],
    queryFn: () => listWorkCentersApi(),
  });

  const createMutation = useMutation({
    mutationFn: createWorkCenterApi,
    onSuccess: () => {
      setName('');
      setHourlyCost(0);
      setErr('');
      queryClient.invalidateQueries({ queryKey: ['work-centers'] });
    },
    onError: (e) => setErr(e.response?.data?.message || 'Failed to add Work Center'),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteWorkCenterApi,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['work-centers'] }),
  });

  const workCenters = data?.workCenters || [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-950/40" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col z-10">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Work Centers</h3>
            <p className="text-xs text-slate-500">
              Physical factory areas where production operations run
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {canCreate && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate({ name, location, hourlyCost: Number(hourlyCost) });
            }}
            className="p-4 bg-slate-50 border-b border-slate-200 space-y-2"
          >
            <div className="text-xs font-semibold text-slate-700">Add Work Center</div>
            {err && <div className="text-xs text-rose-600">{err}</div>}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Assembly Line"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  value={hourlyCost}
                  onChange={(e) => setHourlyCost(e.target.value)}
                  placeholder="₹/hr"
                  className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                >
                  Add
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {isLoading ? (
            <div className="text-xs text-slate-500 text-center py-8">Loading...</div>
          ) : workCenters.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-8">
              No Work Centers added yet.
            </div>
          ) : (
            workCenters.map((wc) => (
              <div
                key={wc._id}
                className="rounded-lg border border-slate-200 p-3 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    {wc.name}{' '}
                    <span className="font-mono text-[11px] text-slate-400">({wc.code})</span>
                  </div>
                  <div className="text-slate-500">
                    {wc.location} • ₹ {wc.hourlyCost}/hr
                  </div>
                </div>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(wc._id)}
                    className="p-1.5 text-rose-500 hover:bg-rose-50 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
