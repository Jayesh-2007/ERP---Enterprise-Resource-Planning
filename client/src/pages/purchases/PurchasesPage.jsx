import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileText,
  LayoutGrid,
  List,
  PackageCheck,
  Plus,
  Save,
  Search,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { fetchStaffApi } from '../../api/auth.js';
import { listProductsApi } from '../../api/products.js';
import {
  cancelPurchaseOrderApi,
  confirmPurchaseOrderApi,
  createPurchaseOrderApi,
  createVendorApi,
  deleteVendorApi,
  listPurchaseOrdersApi,
  listVendorsApi,
  receivePurchaseOrderApi,
  updatePurchaseOrderApi,
} from '../../api/purchases.js';
import { useAuth } from '../../context/AuthContext.jsx';

const STATUS_BADGES = {
  Draft: 'bg-slate-100 text-slate-700',
  Confirmed: 'bg-blue-50 text-blue-700',
  'Partially Received': 'bg-amber-50 text-amber-700',
  'Fully Received': 'bg-emerald-50 text-emerald-700',
  Cancelled: 'bg-rose-50 text-rose-700',
};

function isLatePo(po) {
  return (
    po.status === 'Confirmed' &&
    po.expectedDate &&
    new Date(po.expectedDate) < new Date()
  );
}

export function PurchasesPage() {
  const { canAccessModule } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [viewMode, setViewMode] = useState('list');
  const [selectedIds, setSelectedIds] = useState([]);
  const [editingPo, setEditingPo] = useState(null);
  const [vendorsOpen, setVendorsOpen] = useState(false);

  const canCreate = canAccessModule('purchase', 'create');

  const { data, isLoading } = useQuery({
    queryKey: ['purchase-orders', search, statusFilter],
    queryFn: () => listPurchaseOrdersApi({ search, status: statusFilter }),
  });

  const orders = data?.purchaseOrders || [];

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  if (editingPo !== null) {
    return (
      <PurchaseOrderFormView
        initialPo={editingPo._id ? editingPo : null}
        onBack={() => setEditingPo(null)}
        onOpenVendors={() => setVendorsOpen(true)}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
          queryClient.invalidateQueries({ queryKey: ['products'] });
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {canCreate && (
              <button
                type="button"
                onClick={() => setEditingPo({})}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
              >
                <Plus className="w-4 h-4" />
                New
              </button>
            )}
            <div>
              <h1 className="text-lg font-bold text-slate-900">Purchase Order</h1>
              <p className="text-xs text-slate-500">
                Replenish raw materials & stock from vendors
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setVendorsOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Building2 className="w-3.5 h-3.5" />
              Vendors
            </button>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search PO, vendor..."
                className="pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
              />
            </div>

            <div className="flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-md ${
                  viewMode === 'list' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-500'
                }`}
                title="List View"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`p-1.5 rounded-md ${
                  viewMode === 'kanban' ? 'bg-white shadow-xs text-rose-600' : 'text-slate-500'
                }`}
                title="Kanban View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            ['', 'All'],
            ['Draft', 'Draft'],
            ['Confirmed', 'Confirmed'],
            ['Partially Received', 'Partially Received'],
            ['Fully Received', 'Fully Received'],
            ['Late', 'Late'],
          ].map(([val, label]) => (
            <button
              key={label}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`px-2.5 py-1 rounded-full border font-medium transition ${
                statusFilter === val
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Loading Purchase Orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
          <Truck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <div className="text-sm font-semibold text-slate-800">No Purchase Orders found</div>
          <p className="text-xs text-slate-500 mt-1">
            Click <strong>New</strong> to create a Purchase Order or manage suppliers under{' '}
            <strong>Vendors</strong>.
          </p>
        </div>
      ) : viewMode === 'list' ? (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === orders.length && orders.length > 0}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? orders.map((o) => o._id) : [])
                    }
                  />
                </th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Expected Date</th>
                <th className="px-4 py-3">Vendor</th>
                <th className="px-4 py-3">Responsible</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((po) => (
                <tr
                  key={po._id}
                  onClick={() => setEditingPo(po)}
                  className="hover:bg-amber-50/40 cursor-pointer transition"
                >
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(po._id)}
                      onChange={() => toggleSelect(po._id)}
                    />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">
                    {po.poNumber}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {po.expectedDate ? new Date(po.expectedDate).toLocaleDateString() : '—'}
                    {isLatePo(po) && (
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 font-semibold">
                        Late
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {po.vendor?.name || '—'}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {po.responsiblePerson?.name || po.responsiblePerson?.loginId || '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-slate-800">
                    ₹ {Number(po.totalAmount || 0).toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                        STATUS_BADGES[po.status] || 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {po.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {orders.map((po) => (
            <button
              key={po._id}
              type="button"
              onClick={() => setEditingPo(po)}
              className="text-left bg-white rounded-xl border border-slate-200 p-4 hover:border-amber-400 transition shadow-xs space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-slate-800">
                  {po.poNumber}
                </span>
                <span
                  className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                    STATUS_BADGES[po.status] || 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {po.status}
                </span>
              </div>
              <div className="font-semibold text-slate-900">{po.vendor?.name || '—'}</div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  {po.expectedDate ? new Date(po.expectedDate).toLocaleDateString() : '—'}
                </span>
                <span className="font-semibold text-slate-800">
                  ₹ {Number(po.totalAmount || 0).toFixed(2)}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {vendorsOpen && <VendorsDrawer onClose={() => setVendorsOpen(false)} />}
    </div>
  );
}

function PurchaseOrderFormView({ initialPo, onBack, onOpenVendors, onSaved }) {
  const { user, canAccessModule } = useAuth();
  const [po, setPo] = useState(initialPo || null);
  const status = po?.status || 'Draft';
  const isDraft = status === 'Draft';

  const canEditDraft = isDraft && (po?._id ? canAccessModule('purchase', 'edit') : canAccessModule('purchase', 'create'));
  const canApprove = canAccessModule('purchase', 'approve');
  const canReceive =
    ['Confirmed', 'Partially Received'].includes(status) &&
    canAccessModule('purchase', 'edit');

  const [vendor, setVendor] = useState(initialPo?.vendor?._id || '');
  const [vendorAddress, setVendorAddress] = useState(initialPo?.vendorAddress || '');
  const [expectedDate, setExpectedDate] = useState(
    initialPo?.expectedDate
      ? new Date(initialPo.expectedDate).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10)
  );
  const [responsiblePerson, setResponsiblePerson] = useState(
    initialPo?.responsiblePerson?._id || user?._id || ''
  );
  const [items, setItems] = useState(() =>
    (initialPo?.items || []).map((i) => ({
      product: i.product?._id || i.product || '',
      orderedQty: i.orderedQty ?? 1,
      receivedQty: i.receivedQty ?? 0,
      unit: i.unit || i.product?.unit || 'Units',
      costUnitPrice: i.costUnitPrice ?? i.product?.costPrice ?? 0,
    }))
  );

  const [receiveModalOpen, setReceiveModalOpen] = useState(false);
  const [logsNotice, setLogsNotice] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const { data: vendorsData } = useQuery({
    queryKey: ['vendors'],
    queryFn: () => listVendorsApi(),
  });
  const { data: productsData } = useQuery({
    queryKey: ['products-for-po'],
    queryFn: () => listProductsApi(),
  });
  const { data: staffData } = useQuery({
    queryKey: ['staff-directory'],
    queryFn: fetchStaffApi,
  });

  const vendors = vendorsData?.vendors || [];
  const products = productsData?.products || [];
  const staff = staffData?.staff || [];
  const productMap = new Map(products.map((p) => [p._id, p]));
  const vendorMap = new Map(vendors.map((v) => [v._id, v]));

  const syncFromResponse = (res, message) => {
    setPo(res.purchaseOrder);
    setItems(
      (res.purchaseOrder.items || []).map((i) => ({
        product: i.product?._id || i.product || '',
        orderedQty: i.orderedQty,
        receivedQty: i.receivedQty,
        unit: i.unit,
        costUnitPrice: i.costUnitPrice,
      }))
    );
    setSavedMsg(message);
    setError('');
    onSaved();
  };

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      po?._id ? updatePurchaseOrderApi(po._id, payload) : createPurchaseOrderApi(payload),
    onSuccess: (res) => syncFromResponse(res, 'Purchase Order saved.'),
    onError: (err) => setError(err.response?.data?.message || 'Failed to save Purchase Order'),
  });

  const confirmMutation = useMutation({
    mutationFn: () => confirmPurchaseOrderApi(po._id),
    onSuccess: (res) => syncFromResponse(res, 'Purchase Order confirmed.'),
    onError: (err) => setError(err.response?.data?.message || 'Failed to confirm PO'),
  });

  const cancelMutation = useMutation({
    mutationFn: () => cancelPurchaseOrderApi(po._id),
    onSuccess: (res) => syncFromResponse(res, 'Purchase Order cancelled.'),
    onError: (err) => setError(err.response?.data?.message || 'Failed to cancel PO'),
  });

  const handleVendorChange = (vId) => {
    setVendor(vId);
    const found = vendorMap.get(vId);
    if (found) setVendorAddress(found.address || '');
  };

  const addLine = () => {
    const first = products[0];
    setItems((prev) => [
      ...prev,
      {
        product: first?._id || '',
        orderedQty: 1,
        receivedQty: 0,
        unit: first?.unit || 'Units',
        costUnitPrice: first?.costPrice ?? 0,
      },
    ]);
  };

  const updateLine = (idx, patch) => {
    setItems((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const next = { ...row, ...patch };
        if (patch.product) {
          const prod = productMap.get(patch.product);
          if (prod) {
            next.unit = prod.unit || 'Units';
            next.costUnitPrice = prod.costPrice ?? 0;
          }
        }
        return next;
      })
    );
  };

  const grandTotal = items.reduce((sum, row) => {
    const qty = row.receivedQty > 0 ? row.receivedQty : row.orderedQty;
    return sum + Number(qty || 0) * Number(row.costUnitPrice || 0);
  }, 0);

  const handleSave = (e) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    saveMutation.mutate({
      vendor,
      vendorAddress,
      expectedDate,
      responsiblePerson: responsiblePerson || null,
      items: items.map((i) => ({
        product: i.product,
        orderedQty: Number(i.orderedQty),
        costUnitPrice: Number(i.costUnitPrice),
        unit: i.unit,
      })),
    });
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>

          {canEditDraft && (
            <button
              type="submit"
              form="po-form"
              disabled={saveMutation.isPending}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {saveMutation.isPending ? 'Saving...' : 'Save'}
            </button>
          )}

          {po?._id && isDraft && canApprove && (
            <button
              type="button"
              onClick={() => confirmMutation.mutate()}
              disabled={confirmMutation.isPending}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              Confirm
            </button>
          )}

          {po?._id && canReceive && (
            <button
              type="button"
              onClick={() => setReceiveModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              <PackageCheck className="w-3.5 h-3.5" />
              Receive
            </button>
          )}

          {po?._id && ['Draft', 'Confirmed'].includes(status) && canApprove && (
            <button
              type="button"
              onClick={() => cancelMutation.mutate()}
              disabled={cancelMutation.isPending}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-medium"
            >
              Cancel
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {po?.poNumber && (
            <span className="font-mono text-xs px-2.5 py-1 rounded border border-dashed border-slate-300 bg-slate-50 text-slate-700">
              {po.poNumber}
            </span>
          )}
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
              STATUS_BADGES[status] || 'bg-slate-100 text-slate-700'
            }`}
          >
            {status}
          </span>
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
          Every receipt updates Product On-Hand & Stock Ledger (`PURCHASE_RECEIVE`). Full audit log filter links in Module 7.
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

      <form id="po-form" onSubmit={handleSave} className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">Vendor *</label>
              <button
                type="button"
                onClick={onOpenVendors}
                className="text-[11px] text-blue-600 hover:underline"
              >
                + Manage
              </button>
            </div>
            <select
              required
              disabled={!canEditDraft}
              value={vendor}
              onChange={(e) => handleVendorChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            >
              <option value="">Select vendor...</option>
              {vendors.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.name} ({v.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Vendor Address
            </label>
            <input
              type="text"
              disabled={!canEditDraft}
              value={vendorAddress}
              onChange={(e) => setVendorAddress(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Expected Date
            </label>
            <input
              type="date"
              disabled={!canEditDraft}
              value={expectedDate}
              onChange={(e) => setExpectedDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Responsible Person
            </label>
            <select
              disabled={!canEditDraft}
              value={responsiblePerson}
              onChange={(e) => setResponsiblePerson(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            >
              <option value="">Unassigned</option>
              {staff.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name || u.loginId} ({u.position})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Line Items */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto p-4 space-y-3">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                <tr>
                  <th className="px-3 py-2">Products</th>
                  <th className="px-3 py-2 w-32">Ordered Qty</th>
                  <th className="px-3 py-2 w-32">Received Qty</th>
                  <th className="px-3 py-2 w-24">Units</th>
                  <th className="px-3 py-2 w-32">Cost Unit Price</th>
                  <th className="px-3 py-2 text-right w-32">Total</th>
                  {canEditDraft && <th className="px-3 py-2 w-10" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((row, idx) => {
                  const qtyForTotal = row.receivedQty > 0 ? row.receivedQty : row.orderedQty;
                  const lineTotal = Number(qtyForTotal || 0) * Number(row.costUnitPrice || 0);
                  return (
                    <tr key={idx}>
                      <td className="px-3 py-2">
                        <select
                          required
                          disabled={!canEditDraft}
                          value={row.product}
                          onChange={(e) => updateLine(idx, { product: e.target.value })}
                          className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs disabled:bg-slate-50"
                        >
                          <option value="">Select product...</option>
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
                          disabled={!canEditDraft}
                          value={row.orderedQty}
                          onChange={(e) => updateLine(idx, { orderedQty: e.target.value })}
                          className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs disabled:bg-slate-50"
                        />
                      </td>
                      <td className="px-3 py-2 font-medium text-slate-700">
                        {Number(row.receivedQty || 0)}
                      </td>
                      <td className="px-3 py-2 text-slate-600">{row.unit}</td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          required
                          disabled={!canEditDraft}
                          value={row.costUnitPrice}
                          onChange={(e) => updateLine(idx, { costUnitPrice: e.target.value })}
                          className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs disabled:bg-slate-50"
                        />
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-slate-800">
                        ₹ {lineTotal.toFixed(2)}
                      </td>
                      {canEditDraft && (
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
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

            {canEditDraft && (
              <button
                type="button"
                onClick={addLine}
                className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add a product
              </button>
            )}
          </div>

          <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end text-sm font-bold text-slate-900">
            Total: ₹ {grandTotal.toFixed(2)}
          </div>
        </div>
      </form>

      {receiveModalOpen && po?._id && (
        <ReceiveGoodsModal
          po={po}
          onClose={() => setReceiveModalOpen(false)}
          onReceived={(res) => {
            setReceiveModalOpen(false);
            syncFromResponse(res, `Goods received — status is now ${res.purchaseOrder.status}.`);
          }}
        />
      )}
    </div>
  );
}

function ReceiveGoodsModal({ po, onClose, onReceived }) {
  const [qtys, setQtys] = useState(() =>
    (po.items || []).reduce((acc, item) => {
      const prodId = item.product?._id || item.product;
      acc[prodId] = Math.max(0, Number(item.orderedQty) - Number(item.receivedQty));
      return acc;
    }, {})
  );
  const [err, setErr] = useState('');

  const mutation = useMutation({
    mutationFn: (payload) => receivePurchaseOrderApi(po._id, payload),
    onSuccess: (res) => onReceived(res),
    onError: (e) => setErr(e.response?.data?.message || 'Failed to receive goods'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    mutation.mutate({
      items: Object.entries(qtys).map(([product, receiveQty]) => ({
        product,
        receiveQty: Number(receiveQty || 0),
      })),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-950/40" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 z-10 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Receive Goods — {po.poNumber}</h3>
            <p className="text-xs text-slate-500">
              Enter received quantities (partial or full). On-Hand & Stock Ledger update automatically.
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {err && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {err}
            </div>
          )}

          <div className="space-y-2.5">
            {(po.items || []).map((item) => {
              const prodId = item.product?._id || item.product;
              const remaining = Math.max(0, Number(item.orderedQty) - Number(item.receivedQty));
              return (
                <div
                  key={prodId}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900">
                      {item.product?.name || 'Product'}
                    </div>
                    <div className="text-slate-500">
                      Ordered: {item.orderedQty} • Received: {item.receivedQty} • Remaining:{' '}
                      <strong>{remaining}</strong>
                    </div>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max={remaining}
                    disabled={remaining === 0}
                    value={qtys[prodId] ?? 0}
                    onChange={(e) => setQtys((prev) => ({ ...prev, [prodId]: e.target.value }))}
                    className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-right"
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => mutation.mutate({ receiveAllRemaining: true })}
              disabled={mutation.isPending}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Receive All Remaining
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              {mutation.isPending ? 'Receiving...' : 'Confirm Receipt'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function VendorsDrawer({ onClose }) {
  const { canAccessModule } = useAuth();
  const queryClient = useQueryClient();
  const canCreate = canAccessModule('purchase', 'create');
  const canDelete = canAccessModule('purchase', 'delete');

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [err, setErr] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['vendors'],
    queryFn: () => listVendorsApi(),
  });

  const createMutation = useMutation({
    mutationFn: createVendorApi,
    onSuccess: () => {
      setName('');
      setAddress('');
      setEmail('');
      setErr('');
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
    },
    onError: (e) => setErr(e.response?.data?.message || 'Failed to add vendor'),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteVendorApi,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vendors'] }),
  });

  const vendors = data?.vendors || [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-950/40" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col z-10">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Vendors</h3>
            <p className="text-xs text-slate-500">Suppliers for raw materials & MTO purchases</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        {canCreate && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate({ name, address, email });
            }}
            className="p-4 bg-slate-50 border-b border-slate-200 space-y-2"
          >
            <div className="text-xs font-semibold text-slate-700">Add Vendor</div>
            {err && <div className="text-xs text-rose-600">{err}</div>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Vendor Name"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email (optional)"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Address"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-2"
              />
            </div>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
            >
              Add Vendor
            </button>
          </form>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {isLoading ? (
            <div className="text-xs text-slate-500 text-center py-8">Loading...</div>
          ) : vendors.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-8">No vendors added yet.</div>
          ) : (
            vendors.map((v) => (
              <div
                key={v._id}
                className="rounded-lg border border-slate-200 p-3 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    {v.name} <span className="font-mono text-[11px] text-slate-400">({v.code})</span>
                  </div>
                  <div className="text-slate-500">
                    {v.address || 'No address'} {v.email ? `• ${v.email}` : ''}
                  </div>
                </div>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(v._id)}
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
