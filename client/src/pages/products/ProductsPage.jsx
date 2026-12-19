import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  LayoutGrid,
  List,
  Lock,
  Package,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  adjustProductStockApi,
  createProductApi,
  deleteProductApi,
  fetchProductLedgerApi,
  listProductsApi,
  updateProductApi,
} from '../../api/products.js';
import { listBomsApi } from '../../api/boms.js';
import { listVendorsApi } from '../../api/purchases.js';
import { useAuth } from '../../context/AuthContext.jsx';

function StockPill({ onHand, freeToUse, reserved, unit }) {
  const tone =
    freeToUse <= 0
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : reserved > 0
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : 'bg-emerald-50 text-emerald-700 border-emerald-200';

  return (
    <span
      title={`On Hand (${onHand}) − Reserved (${reserved}) = Free To Use (${freeToUse})`}
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${tone}`}
    >
      {freeToUse} {unit} free
    </span>
  );
}

export function ProductsPage() {
  const { canAccessModule } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [strategy, setStrategy] = useState('');
  const [viewMode, setViewMode] = useState('list');
  const [selectedIds, setSelectedIds] = useState([]);
  const [editingProduct, setEditingProduct] = useState(null); // null = list, {} = new, product = edit

  const canCreate = canAccessModule('product', 'create');

  const { data, isLoading } = useQuery({
    queryKey: ['products', search, strategy],
    queryFn: () => listProductsApi({ search, strategy }),
  });

  const products = data?.products || [];

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  if (editingProduct !== null) {
    return (
      <ProductFormView
        initialProduct={editingProduct._id ? editingProduct : null}
        onBack={() => setEditingProduct(null)}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ['products'] });
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Sub-header matching Excalidraw Products List View */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {canCreate && (
            <button
              type="button"
              onClick={() => setEditingProduct({})}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
            >
              <Plus className="w-4 h-4" />
              New
            </button>
          )}
          <div>
            <h1 className="text-lg font-bold text-slate-900">Products</h1>
            <p className="text-xs text-slate-500">
              Central inventory & MTS / MTO procurement setup
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs">
            {[
              ['', 'All'],
              ['MTS', 'MTS'],
              ['MTO', 'MTO'],
            ].map(([val, label]) => (
              <button
                key={label}
                type="button"
                onClick={() => setStrategy(val)}
                className={`px-2.5 py-1 rounded-md font-medium ${
                  strategy === val
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference or name..."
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

      {isLoading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Loading products...
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
          <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <div className="text-sm font-semibold text-slate-800">No products found</div>
          <p className="text-xs text-slate-500 mt-1">
            Click <strong>New</strong> to add your first furniture item or raw material.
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
                    checked={selectedIds.length === products.length && products.length > 0}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? products.map((p) => p._id) : [])
                    }
                  />
                </th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3 text-right">Sales Price</th>
                <th className="px-4 py-3 text-right">Cost Price</th>
                <th className="px-4 py-3 text-right">On Hand Qty</th>
                <th className="px-4 py-3">Free To Use</th>
                <th className="px-4 py-3">Strategy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((product) => (
                <tr
                  key={product._id}
                  onClick={() => setEditingProduct(product)}
                  className="hover:bg-amber-50/40 cursor-pointer transition"
                >
                  <td
                    className="px-4 py-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(product._id)}
                      onChange={() => toggleSelect(product._id)}
                    />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                    {product.reference}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {product.name}
                    {product.isRawMaterial && (
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-normal">
                        Component
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-700">
                    ₹ {Number(product.salesPrice).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600">
                    ₹ {Number(product.costPrice).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-slate-800">
                    {Number(product.onHandQty).toFixed(2)} {product.unit}
                  </td>
                  <td className="px-4 py-3">
                    <StockPill
                      onHand={product.onHandQty}
                      reserved={product.reservedQty}
                      freeToUse={product.freeToUseQty}
                      unit={product.unit}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        product.procureOnDemand
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {product.procureOnDemand
                        ? `MTO (${product.procurementMethod})`
                        : 'MTS'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((product) => (
            <button
              key={product._id}
              type="button"
              onClick={() => setEditingProduct(product)}
              className="text-left bg-white rounded-xl border border-slate-200 p-4 hover:border-amber-400 transition shadow-xs flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-mono text-[11px] text-slate-400">{product.reference}</div>
                  <div className="font-bold text-slate-900 text-base">{product.name}</div>
                </div>
                <div className="w-12 h-12 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                  {product.imageDataUrl ? (
                    <img
                      src={product.imageDataUrl}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package className="w-5 h-5 text-slate-400" />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-50 rounded-lg p-2">
                  <span className="text-slate-400 block">Sales Price</span>
                  <span className="font-semibold text-slate-800">
                    ₹ {Number(product.salesPrice).toFixed(2)}
                  </span>
                </div>
                <div className="bg-slate-50 rounded-lg p-2">
                  <span className="text-slate-400 block">Cost Price</span>
                  <span className="font-semibold text-slate-800">
                    ₹ {Number(product.costPrice).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <StockPill
                  onHand={product.onHandQty}
                  reserved={product.reservedQty}
                  freeToUse={product.freeToUseQty}
                  unit={product.unit}
                />
                <span className="text-[11px] font-medium text-slate-500">
                  {product.procureOnDemand ? `MTO • ${product.procurementMethod}` : 'MTS'}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ProductFormView({ initialProduct, onBack, onSaved }) {
  const { canAccessModule } = useAuth();
  const isNew = !initialProduct?._id;
  const canSave = isNew
    ? canAccessModule('product', 'create')
    : canAccessModule('product', 'edit');
  const canDelete = !isNew && canAccessModule('product', 'delete');

  const [product, setProduct] = useState(initialProduct || null);
  const [name, setName] = useState(initialProduct?.name || '');
  const [unit, setUnit] = useState(initialProduct?.unit || 'Units');
  const [category, setCategory] = useState(initialProduct?.category || 'Finished Goods');
  const [isRawMaterial, setIsRawMaterial] = useState(Boolean(initialProduct?.isRawMaterial));
  const [salesPrice, setSalesPrice] = useState(initialProduct?.salesPrice ?? 0);
  const [costPrice, setCostPrice] = useState(initialProduct?.costPrice ?? 0);
  const [onHandQty, setOnHandQty] = useState(initialProduct?.onHandQty ?? 0);
  const [procureOnDemand, setProcureOnDemand] = useState(
    Boolean(initialProduct?.procureOnDemand)
  );
  const [procurementMethod, setProcurementMethod] = useState(
    initialProduct?.procurementMethod || 'Purchase'
  );
  const [vendorId, setVendorId] = useState(initialProduct?.vendorId || '');
  const [vendorName, setVendorName] = useState(initialProduct?.vendorName || '');
  const [bomId, setBomId] = useState(initialProduct?.bomId || '');
  const [bomReference, setBomReference] = useState(initialProduct?.bomReference || '');
  const [imageDataUrl, setImageDataUrl] = useState(initialProduct?.imageDataUrl || '');

  const { data: vendorsData } = useQuery({
    queryKey: ['vendors-picker'],
    queryFn: () => listVendorsApi(),
    enabled: procureOnDemand && procurementMethod === 'Purchase',
  });
  const availableVendors = vendorsData?.vendors || [];

  const { data: bomsData } = useQuery({
    queryKey: ['boms-picker'],
    queryFn: () => listBomsApi(),
    enabled: procureOnDemand && procurementMethod === 'Manufacturing',
  });
  const availableBoms = bomsData?.boms || [];

  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [logsOpen, setLogsOpen] = useState(false);

  const reservedQty = product?.reservedQty ?? 0;
  const freeToUseQty = Math.max(0, Number(onHandQty || 0) - reservedQty);

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      product?._id ? updateProductApi(product._id, payload) : createProductApi(payload),
    onSuccess: (res) => {
      setProduct(res.product);
      setOnHandQty(res.product.onHandQty);
      setSavedMsg('Product saved & stock synced.');
      setError('');
      onSaved();
    },
    onError: (err) => {
      const fieldErrs = err.response?.data?.details;
      const firstDetail = fieldErrs
        ? Object.values(fieldErrs).flat()[0]
        : null;
      setError(firstDetail || err.response?.data?.message || 'Failed to save product');
      setSavedMsg('');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteProductApi(product._id),
    onSuccess: () => {
      onSaved();
      onBack();
    },
    onError: (err) => {
      setError(err.response?.data?.message || 'Cannot delete product');
    },
  });

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 400 * 1024) {
      setError('Image must be smaller than 400KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImageDataUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    saveMutation.mutate({
      name,
      unit,
      category,
      isRawMaterial,
      salesPrice: Number(salesPrice),
      costPrice: Number(costPrice),
      onHandQty: Number(onHandQty),
      procureOnDemand,
      procurementMethod: procureOnDemand ? procurementMethod : null,
      vendorId: procureOnDemand && procurementMethod === 'Purchase' && vendorId ? vendorId : null,
      vendorName: procureOnDemand && procurementMethod === 'Purchase' ? vendorName : '',
      bomId: procureOnDemand && procurementMethod === 'Manufacturing' && bomId ? bomId : null,
      bomReference:
        procureOnDemand && procurementMethod === 'Manufacturing' ? bomReference : '',
      imageDataUrl,
    });
  };

  return (
    <div className="space-y-4">
      {/* Form View Header (Back, Save | Logs) */}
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
              form="product-form"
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
          {product?.reference && (
            <span className="font-mono text-xs px-2.5 py-1 rounded border border-dashed border-slate-300 bg-slate-50 text-slate-700">
              {product.reference}
            </span>
          )}
          {product?._id && (
            <button
              type="button"
              onClick={() => setLogsOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50"
            >
              <FileText className="w-3.5 h-3.5" />
              Logs
            </button>
          )}
        </div>
      </div>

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

      {/* Main Product Form Card (aligned with Excalidraw Product Form View) */}
      <form
        id="product-form"
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-slate-200 p-6 grid grid-cols-1 lg:grid-cols-3 gap-6"
      >
        {/* Left Columns: Core Product & Inventory Fields */}
        <div className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Product Name
              </label>
              <input
                type="text"
                required
                disabled={!canSave}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Wooden Table"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sales Price (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                disabled={!canSave}
                value={salesPrice}
                onChange={(e) => setSalesPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cost Price (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                disabled={!canSave}
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                On Hand Qty
              </label>
              <input
                type="number"
                step="0.01"
                min={reservedQty}
                required
                disabled={!canSave}
                value={onHandQty}
                onChange={(e) => setOnHandQty(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-500 mb-1">
                <Lock className="w-3 h-3" /> Free to Use Qty (Computed)
              </label>
              <input
                type="text"
                disabled
                value={`${freeToUseQty} ${unit} (${onHandQty || 0} On Hand − ${reservedQty} Reserved)`}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Unit</label>
              <select
                disabled={!canSave}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
              >
                <option value="Units">Units</option>
                <option value="Pcs">Pcs</option>
                <option value="Kg">Kg</option>
                <option value="Sets">Sets</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <input
                type="text"
                disabled={!canSave}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              disabled={!canSave}
              checked={isRawMaterial}
              onChange={(e) => setIsRawMaterial(e.target.checked)}
            />
            Raw Material / Component (used inside Bill of Materials)
          </label>
        </div>

        {/* Right Column: Image Upload + Procure on Demand (MTS vs MTO) */}
        <div className="space-y-5">
          <div className="flex flex-col items-center">
            <div className="relative w-36 h-36 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden">
              {imageDataUrl ? (
                <img
                  src={imageDataUrl}
                  alt={name || 'Product'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Package className="w-10 h-10 text-slate-300" />
              )}
              {canSave && (
                <label className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-white border border-slate-300 shadow-xs flex items-center justify-center cursor-pointer hover:bg-slate-50">
                  <Pencil className="w-3.5 h-3.5 text-slate-700" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>
            <span className="mt-1.5 text-[11px] text-slate-500">Product Image</span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                disabled={!canSave}
                checked={procureOnDemand}
                onChange={(e) => setProcureOnDemand(e.target.checked)}
                className="mt-0.5"
              />
              <div>
                <div className="text-xs font-bold text-slate-900">Procure on Demand (MTO)</div>
                <div className="text-[11px] text-slate-500">
                  Auto-create PO or MO when Sales Order exceeds stock. Unchecked = Make To Stock (MTS).
                </div>
              </div>
            </label>

            {procureOnDemand && (
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Procurement Method *
                  </label>
                  <select
                    disabled={!canSave}
                    value={procurementMethod}
                    onChange={(e) => setProcurementMethod(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Purchase">Purchase</option>
                    <option value="Manufacturing">Manufacturing</option>
                  </select>
                </div>

                {procurementMethod === 'Purchase' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Vendor *
                    </label>
                    {availableVendors.length > 0 ? (
                      <select
                        required
                        disabled={!canSave}
                        value={vendorId || ''}
                        onChange={(e) => {
                          const picked = availableVendors.find((v) => v._id === e.target.value);
                          setVendorId(picked?._id || '');
                          setVendorName(picked?.name || '');
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="">Select Vendor...</option>
                        {availableVendors.map((v) => (
                          <option key={v._id} value={v._id}>
                            {v.name} ({v.code})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        required
                        disabled={!canSave}
                        value={vendorName}
                        onChange={(e) => {
                          setVendorId('');
                          setVendorName(e.target.value);
                        }}
                        placeholder="e.g. Plastofact IN"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                    )}
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Bill of Materials (BoM) *
                    </label>
                    {availableBoms.length > 0 ? (
                      <select
                        required
                        disabled={!canSave}
                        value={bomId || ''}
                        onChange={(e) => {
                          const picked = availableBoms.find((b) => b._id === e.target.value);
                          setBomId(picked?._id || '');
                          setBomReference(picked?.bomNumber || '');
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="">Select BoM...</option>
                        {availableBoms.map((b) => (
                          <option key={b._id} value={b._id}>
                            {b.bomNumber} — {b.finishedProduct?.name}
                            {b.reference ? ` (${b.reference})` : ''}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        required
                        disabled={!canSave}
                        value={bomReference}
                        onChange={(e) => {
                          setBomId('');
                          setBomReference(e.target.value);
                        }}
                        placeholder="e.g. BOM-000001"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </form>

      {logsOpen && product?._id && (
        <StockLedgerDrawer
          product={product}
          onClose={() => setLogsOpen(false)}
          onAdjusted={(updated) => {
            setProduct(updated);
            setOnHandQty(updated.onHandQty);
            onSaved();
          }}
        />
      )}
    </div>
  );
}

function StockLedgerDrawer({ product, onClose, onAdjusted }) {
  const { canAccessModule } = useAuth();
  const queryClient = useQueryClient();
  const [deltaQty, setDeltaQty] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['product-ledger', product._id],
    queryFn: () => fetchProductLedgerApi(product._id),
  });

  const adjustMutation = useMutation({
    mutationFn: (payload) => adjustProductStockApi(product._id, payload),
    onSuccess: (res) => {
      setDeltaQty('');
      setNote('');
      setErr('');
      queryClient.invalidateQueries({ queryKey: ['product-ledger', product._id] });
      onAdjusted(res.product);
    },
    onError: (e) => {
      setErr(e.response?.data?.message || 'Adjustment failed');
    },
  });

  const entries = data?.ledger || [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-950/40" onClick={onClose} />
      <div className="relative w-full max-w-xl bg-white h-full shadow-2xl flex flex-col z-10">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <div className="text-xs font-mono text-slate-400">{product.reference}</div>
            <h3 className="text-base font-bold text-slate-900">
              Stock Ledger — {product.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {canAccessModule('product', 'edit') && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              adjustMutation.mutate({ deltaQty: Number(deltaQty), note });
            }}
            className="p-4 bg-slate-50 border-b border-slate-200 space-y-2"
          >
            <div className="text-xs font-semibold text-slate-700">Quick Stock Adjustment (+ / -)</div>
            {err && <div className="text-xs text-rose-600">{err}</div>}
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="number"
                step="0.01"
                required
                value={deltaQty}
                onChange={(e) => setDeltaQty(e.target.value)}
                placeholder="+10 or -2"
                className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Reason (e.g. Cycle count)"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <button
                type="submit"
                disabled={adjustMutation.isPending}
                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
              >
                Apply
              </button>
            </div>
          </form>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {isLoading ? (
            <div className="text-xs text-slate-500 text-center py-8">Loading ledger...</div>
          ) : entries.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-8">
              No stock movements recorded yet.
            </div>
          ) : (
            entries.map((entry) => (
              <div
                key={entry._id}
                className="rounded-lg border border-slate-200 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">{entry.movementType}</span>
                  <span
                    className={`font-mono font-bold ${
                      entry.quantityDelta > 0
                        ? 'text-emerald-700'
                        : entry.quantityDelta < 0
                          ? 'text-rose-700'
                          : 'text-amber-700'
                    }`}
                  >
                    {entry.quantityDelta > 0
                      ? `+${entry.quantityDelta}`
                      : entry.quantityDelta !== 0
                        ? entry.quantityDelta
                        : `Res ${entry.reservedDelta > 0 ? `+${entry.reservedDelta}` : entry.reservedDelta}`}
                  </span>
                </div>
                <div className="text-slate-600 flex items-center justify-between">
                  <span>
                    On Hand: {entry.onHandBefore} → <strong>{entry.onHandAfter}</strong> | Free:{' '}
                    <strong>{entry.freeToUseAfter}</strong>
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {entry.referenceCode}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 flex items-center justify-between">
                  <span>
                    {entry.note || '—'} ({entry.performedByName})
                  </span>
                  <span>{new Date(entry.createdAt).toLocaleString()}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
