import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Search, Edit2, Trash2, Package, Tag, Filter, ChevronLeft, ChevronRight,
  X, Check, AlertCircle, Loader2, Archive, Eye, ToggleLeft, ToggleRight
} from 'lucide-react';
import { apiService } from '../services/apiService';

// ─── Shared Utilities ────────────────────────────────────────────────────────
const GST_RATES = [0, 5, 12, 18, 28];
const UNITS = ['Pcs', 'Kg', 'Litre', 'Metre', 'Box', 'Set', 'Hour', 'Day', 'Month', 'Service'];

function Badge({ children, color = 'slate' }) {
  const colors = {
    green: 'bg-green-100 text-green-700',
    red: 'bg-red-100 text-red-700',
    blue: 'bg-blue-100 text-blue-700',
    slate: 'bg-slate-100 text-slate-600',
    amber: 'bg-amber-100 text-amber-700',
    purple: 'bg-purple-100 text-purple-700',
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${colors[color] || colors.slate}`}>
      {children}
    </span>
  );
}

function Spinner() {
  return <Loader2 className="w-5 h-5 animate-spin text-blue-600" />;
}

// ─── Category Modal ──────────────────────────────────────────────────────────
function CategoryModal({ isOpen, onClose, editItem, onSuccess, showToast }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName(editItem?.name || '');
      setDescription(editItem?.description || '');
      setError('');
    }
  }, [isOpen, editItem]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) { setError('Category name is required'); return; }
    setSaving(true);
    setError('');
    try {
      if (editItem) {
        await apiService.updateProductCategory(editItem._id, { name, description });
        showToast('Category updated successfully', 'success');
      } else {
        await apiService.createProductCategory({ name, description });
        showToast('Category created successfully', 'success');
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">{editItem ? 'Edit Category' : 'Add Category'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-colors"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center gap-2 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0" />{error}
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Category Name <span className="text-red-500">*</span></label>
            <input
              type="text" value={name} onChange={e => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              placeholder="e.g. Electronics, Software"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Description</label>
            <textarea
              value={description} onChange={e => setDescription(e.target.value)} rows={3}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-none"
              placeholder="Optional description"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
              {saving ? <Spinner /> : <Check className="w-4 h-4" />}
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Product Form Modal ──────────────────────────────────────────────────────
function ProductFormModal({ isOpen, onClose, editItem, categories, onSuccess, showToast }) {
  const emptyForm = {
    name: '', sku: '', category: '', productType: 'Goods', description: '',
    hsnSacCode: '', unit: '', sellingPrice: '', gstApplicable: true, gstRate: 18, isActive: true
  };
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      if (editItem) {
        setForm({
          name: editItem.name || '',
          sku: editItem.sku || '',
          category: editItem.category?._id || editItem.category || '',
          productType: editItem.productType || 'Goods',
          description: editItem.description || '',
          hsnSacCode: editItem.hsnSacCode || '',
          unit: editItem.unit || '',
          sellingPrice: editItem.sellingPrice !== undefined ? String(editItem.sellingPrice) : '',
          gstApplicable: editItem.gstApplicable !== false,
          gstRate: editItem.gstRate ?? 18,
          isActive: editItem.isActive !== false,
        });
      } else {
        setForm(emptyForm);
      }
      setErrors({});
    }
  }, [isOpen, editItem]);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Product name is required';
    if (!form.sku.trim()) e.sku = 'SKU is required';
    if (!form.sellingPrice || isNaN(parseFloat(form.sellingPrice))) e.sellingPrice = 'Valid selling price is required';
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true);
    try {
      const payload = { ...form, sellingPrice: parseFloat(form.sellingPrice), gstRate: form.gstApplicable ? parseInt(form.gstRate) : 0 };
      if (editItem) {
        await apiService.updateProduct(editItem._id, payload);
        showToast('Product updated successfully', 'success');
      } else {
        await apiService.createProduct(payload);
        showToast('Product created successfully', 'success');
      }
      onSuccess();
      onClose();
    } catch (err) {
      setErrors({ general: err.message || 'Failed to save product' });
    } finally {
      setSaving(false);
    }
  };

  const field = (key, label, required, children) => (
    <div>
      <label className="block text-sm font-semibold text-slate-700 mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {errors[key] && <p className="text-xs text-red-600 mt-1">{errors[key]}</p>}
    </div>
  );

  const inp = (key, type = 'text', placeholder = '') => (
    <input
      type={type} value={form[key]} placeholder={placeholder}
      onChange={e => { setForm(f => ({ ...f, [key]: e.target.value })); setErrors(e2 => ({ ...e2, [key]: '' })); }}
      className={`w-full px-3.5 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${errors[key] ? 'border-red-400' : 'border-slate-200'}`}
    />
  );

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-4">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">{editItem ? 'Edit Product' : 'Add Product'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-colors"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errors.general && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center gap-2 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0" />{errors.general}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field('name', 'Product Name', true, inp('name', 'text', 'e.g. Website Development'))}
            {field('sku', 'SKU / Product Code', true, inp('sku', 'text', 'e.g. WEB-001'))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Category</label>
              <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 bg-white">
                <option value="">Select category</option>
                {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Product Type</label>
              <select value={form.productType} onChange={e => setForm(f => ({ ...f, productType: e.target.value }))}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 bg-white">
                <option value="Goods">Goods</option>
                <option value="Service">Service</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field('sellingPrice', 'Selling Price (₹)', true, inp('sellingPrice', 'number', '0.00'))}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Unit</label>
              <select value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 bg-white">
                <option value="">Select unit</option>
                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">HSN / SAC Code</label>
              <input type="text" value={form.hsnSacCode} onChange={e => setForm(f => ({ ...f, hsnSacCode: e.target.value }))}
                placeholder="e.g. 998314" className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">GST Rate</label>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={form.gstApplicable} onChange={e => setForm(f => ({ ...f, gstApplicable: e.target.checked }))}
                    className="w-4 h-4 rounded accent-blue-600" />
                  GST Applicable
                </label>
                {form.gstApplicable && (
                  <select value={form.gstRate} onChange={e => setForm(f => ({ ...f, gstRate: parseInt(e.target.value) }))}
                    className="flex-1 px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 bg-white">
                    {GST_RATES.filter(r => r > 0).map(r => <option key={r} value={r}>{r}%</option>)}
                  </select>
                )}
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Description</label>
            <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-none"
              placeholder="Product description..." />
          </div>
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
            <span className="text-sm font-semibold text-slate-700">Status</span>
            <button type="button" onClick={() => setForm(f => ({ ...f, isActive: !f.isActive }))} className="flex items-center gap-2 text-sm transition-colors">
              {form.isActive ? <ToggleRight className="w-6 h-6 text-green-600" /> : <ToggleLeft className="w-6 h-6 text-slate-400" />}
              <span className={form.isActive ? 'text-green-600 font-semibold' : 'text-slate-500'}>{form.isActive ? 'Active' : 'Inactive'}</span>
            </button>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
              {saving ? <Spinner /> : <Check className="w-4 h-4" />}
              {saving ? 'Saving...' : editItem ? 'Update Product' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Delete Confirm Dialog ───────────────────────────────────────────────────
function ConfirmDialog({ isOpen, onClose, onConfirm, title, message, confirmLabel = 'Delete', confirmClass = 'bg-red-600 hover:bg-red-700' }) {
  const [loading, setLoading] = useState(false);
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
        <div className="w-12 h-12 rounded-2xl bg-red-100 flex items-center justify-center mb-4">
          <AlertCircle className="w-6 h-6 text-red-600" />
        </div>
        <h3 className="text-base font-bold text-slate-900 mb-2">{title}</h3>
        <p className="text-sm text-slate-600 mb-5">{message}</p>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button onClick={async () => { setLoading(true); await onConfirm(); setLoading(false); onClose(); }}
            disabled={loading}
            className={`flex-1 px-4 py-2.5 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-60 flex items-center justify-center gap-2 ${confirmClass}`}>
            {loading ? <Spinner /> : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Products Page ──────────────────────────────────────────────────────
export default function ProductsPage({ showToast }) {
  const [activeTab, setActiveTab] = useState('products'); // 'products' | 'categories'
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, pages: 1 });

  // Filters
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Modals
  const [showProductForm, setShowProductForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [editCategory, setEditCategory] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState(null);

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState([]);
  const [showBulkDelete, setShowBulkDelete] = useState(false);

  const isAllSelected = products.length > 0 && products.every(p => selectedIds.includes(p._id));
  const isIndeterminate = selectedIds.length > 0 && !isAllSelected;

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map(p => p._id));
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    try {
      await apiService.bulkDeleteProducts(selectedIds);
      showToast(`${selectedIds.length} products deleted successfully`, 'success');
      setSelectedIds([]);
      setShowBulkDelete(false);
      fetchProducts(pagination.page);
    } catch (err) {
      showToast(err.message || 'Failed to delete selected products', 'error');
    }
  };

  const fetchProducts = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const data = await apiService.getProducts({
        search, category: filterCategory, productType: filterType,
        isActive: filterStatus, page, limit: 10
      });
      setProducts(data.products || []);
      setPagination(data.pagination || { total: 0, page: 1, limit: 10, pages: 1 });
    } catch (err) {
      showToast('Failed to load products', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, filterCategory, filterType, filterStatus]);

  const fetchCategories = useCallback(async () => {
    try {
      const data = await apiService.getProductCategories();
      setCategories(data);
    } catch (err) {
      showToast('Failed to load categories', 'error');
    }
  }, []);

  useEffect(() => { setSelectedIds([]); fetchProducts(1); }, [search, filterCategory, filterType, filterStatus]);
  useEffect(() => { fetchCategories(); }, []);

  const handleDeleteProduct = async () => {
    try {
      await apiService.deleteProduct(deleteTarget._id);
      showToast('Product archived successfully', 'success');
      fetchProducts(pagination.page);
    } catch (err) {
      showToast(err.message || 'Failed to archive product', 'error');
    }
  };

  const handleDeleteCategory = async () => {
    try {
      await apiService.deleteProductCategory(deleteCategoryTarget._id);
      showToast('Category deleted', 'success');
      fetchCategories();
    } catch (err) {
      showToast(err.message || 'Failed to delete category', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Products</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage your product catalog and categories</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { setShowCategoryForm(true); setEditCategory(null); }}
            className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 bg-white rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm">
            <Tag className="w-4 h-4" /> Add Category
          </button>
          <button onClick={() => { setShowProductForm(true); setEditProduct(null); }}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm">
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-slate-100/60 p-1 rounded-2xl w-max border border-slate-200">
        {[{ id: 'products', label: 'Products' }, { id: 'categories', label: 'Categories' }].map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`px-5 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === t.id ? 'bg-white text-slate-900 shadow-sm border border-slate-200/60' : 'text-slate-500 hover:text-slate-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'products' ? (
        <>
          {/* Filters */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="text" placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" />
              </div>
              <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
                className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 bg-white">
                <option value="">All Categories</option>
                {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
              <select value={filterType} onChange={e => setFilterType(e.target.value)}
                className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 bg-white">
                <option value="">All Types</option>
                <option value="Goods">Goods</option>
                <option value="Service">Service</option>
              </select>
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 bg-white">
                <option value="">All Status</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>

          {/* Bulk Action Bar */}
          {selectedIds.length > 0 && (
            <div className="bg-slate-900 text-white px-4 sm:px-5 py-3 rounded-2xl shadow-xl flex items-center justify-between animate-in fade-in slide-in-from-top-2 border border-slate-800">
              <div className="flex items-center gap-3">
                <span className="text-xs sm:text-sm font-bold bg-blue-600 text-white px-2.5 py-1 rounded-xl shadow-xs">
                  {selectedIds.length} Selected
                </span>
                <span className="text-xs text-slate-300 hidden sm:inline">
                  {selectedIds.length === products.length ? 'All items on page selected' : `${selectedIds.length} of ${products.length} items selected`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedIds([])}
                  className="px-3 py-1.5 text-xs text-slate-300 hover:text-white font-semibold transition cursor-pointer"
                >
                  Deselect
                </button>
                <button
                  onClick={() => setShowBulkDelete(true)}
                  className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Selected ({selectedIds.length})</span>
                </button>
              </div>
            </div>
          )}

          {/* Products Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-h-155 flex flex-col justify-between">
            {loading ? (
              <div className="flex items-center justify-center flex-1 min-h-100"><Spinner /></div>
            ) : products.length === 0 ? (
              <div className="flex flex-col items-center justify-center flex-1 min-h-100 text-center px-4">
                <Package className="w-12 h-12 text-slate-200 mb-3" />
                <p className="text-slate-500 font-semibold">No products found</p>
                <p className="text-slate-400 text-sm mt-1">Add your first product to get started</p>
              </div>
            ) : (
              <>
                <div className="flex-1">
                  {/* Desktop Table View */}
                  <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-100">
                      <tr>
                        <th className="w-10 px-4 py-3 text-left">
                          <input
                            type="checkbox"
                            checked={isAllSelected}
                            ref={el => { if (el) el.indeterminate = isIndeterminate; }}
                            onChange={toggleSelectAll}
                            className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            title="Select All"
                          />
                        </th>
                        {['Product Name', 'SKU', 'Category', 'Type', 'Price', 'GST', 'Status', 'Actions'].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {products.map(p => {
                        const isSelected = selectedIds.includes(p._id);
                        return (
                          <tr key={p._id} className={`transition-colors ${isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50/50'}`}>
                            <td className="w-10 px-4 py-3" onClick={e => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSelect(p._id)}
                                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-slate-900">{p.name}</div>
                              {p.hsnSacCode && <div className="text-xs text-slate-400">HSN: {p.hsnSacCode}</div>}
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-slate-600">{p.sku}</td>
                            <td className="px-4 py-3 text-slate-600">{p.category?.name || '—'}</td>
                            <td className="px-4 py-3"><Badge color={p.productType === 'Service' ? 'purple' : 'blue'}>{p.productType}</Badge></td>
                            <td className="px-4 py-3 font-semibold text-slate-900">₹{p.sellingPrice.toLocaleString('en-IN')}</td>
                            <td className="px-4 py-3">{p.gstApplicable ? <Badge color="amber">{p.gstRate}%</Badge> : <span className="text-slate-400 text-xs">N/A</span>}</td>
                            <td className="px-4 py-3"><Badge color={p.isActive ? 'green' : 'slate'}>{p.isActive ? 'Active' : 'Inactive'}</Badge></td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1">
                                <button onClick={() => { setEditProduct(p); setShowProductForm(true); }}
                                  title="Edit Product"
                                  className="p-1.5 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors text-slate-500 cursor-pointer">
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button onClick={() => setDeleteTarget(p)}
                                  title="Delete Product"
                                  className="p-1.5 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors text-slate-500 cursor-pointer">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Responsive Cards View */}
                <div className="md:hidden divide-y divide-slate-100">
                  {products.map(p => {
                    const isSelected = selectedIds.includes(p._id);
                    return (
                      <div key={p._id} className={`p-4 space-y-3 transition-colors ${isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50/50'}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelect(p._id)}
                              className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0 mt-1"
                            />
                            <div>
                              <div className="font-bold text-slate-900 text-sm">{p.name}</div>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="font-mono text-xs text-blue-600 font-semibold">{p.sku}</span>
                                {p.hsnSacCode && <span className="text-[11px] text-slate-400">HSN: {p.hsnSacCode}</span>}
                              </div>
                            </div>
                          </div>
                          <Badge color={p.isActive ? 'green' : 'slate'}>{p.isActive ? 'Active' : 'Inactive'}</Badge>
                        </div>

                      <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                        <span className="bg-slate-100 px-2 py-0.5 rounded-md font-medium text-slate-600">
                          {p.category?.name || 'Uncategorized'}
                        </span>
                        <Badge color={p.productType === 'Service' ? 'purple' : 'blue'}>{p.productType}</Badge>
                        {p.gstApplicable && (
                          <span className="bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded text-[11px] font-semibold">
                            {p.gstRate}% GST
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-semibold">Selling Price</p>
                          <p className="text-base font-extrabold text-slate-900">₹{p.sellingPrice.toLocaleString('en-IN')}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => { setEditProduct(p); setShowProductForm(true); }}
                            className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-semibold hover:bg-blue-100 transition cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button
                            onClick={() => setDeleteTarget(p)}
                            className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition cursor-pointer"
                            title="Delete Product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
                </div>
              </div>
                {/* Pagination Footer */}
                <div className="bg-slate-50/80 border-t border-slate-100 px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <p className="text-xs sm:text-sm text-slate-500 font-semibold">
                    Showing <strong className="text-slate-800 font-bold">{pagination.total > 0 ? ((pagination.page - 1) * pagination.limit) + 1 : 0}</strong>–<strong className="text-slate-800 font-bold">{Math.min(pagination.page * pagination.limit, pagination.total)}</strong> of <strong className="text-slate-800 font-bold">{pagination.total}</strong> products
                  </p>
                  {pagination.pages > 1 && (
                    <div className="flex items-center gap-1.5">
                      <button disabled={pagination.page <= 1} onClick={() => fetchProducts(pagination.page - 1)} className="p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-slate-700 transition shadow-2xs flex items-center gap-1 cursor-pointer" title="Previous Page">
                        <ChevronLeft className="w-4 h-4" />
                        <span className="hidden sm:inline">Prev</span>
                      </button>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: pagination.pages }, (_, i) => i + 1)
                          .filter(p => p === 1 || p === pagination.pages || Math.abs(p - pagination.page) <= 1)
                          .map((p, idx, arr) => (
                            <React.Fragment key={p}>
                              {idx > 0 && arr[idx - 1] !== p - 1 && <span className="px-1 text-xs text-slate-400 font-bold">…</span>}
                              <button onClick={() => fetchProducts(p)} className={`w-8 h-8 rounded-xl text-xs font-bold transition shadow-2xs cursor-pointer ${pagination.page === p ? 'bg-blue-600 text-white shadow-blue-500/20 shadow-sm' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}>{p}</button>
                            </React.Fragment>
                          ))}
                      </div>
                      <button disabled={pagination.page >= pagination.pages} onClick={() => fetchProducts(pagination.page + 1)} className="p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-slate-700 transition shadow-2xs flex items-center gap-1 cursor-pointer" title="Next Page">
                        <span className="hidden sm:inline">Next</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </>
      ) : (
        /* Categories Tab */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {categories.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-center px-4">
              <Tag className="w-12 h-12 text-slate-200 mb-3" />
              <p className="text-slate-500 font-semibold">No categories yet</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  {['Category Name', 'Description', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {categories.map(c => (
                  <tr key={c._id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3 font-semibold text-slate-900">{c.name}</td>
                    <td className="px-4 py-3 text-slate-500">{c.description || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => { setEditCategory(c); setShowCategoryForm(true); }}
                          className="p-1.5 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors text-slate-500">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => setDeleteCategoryTarget(c)}
                          className="p-1.5 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors text-slate-500">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Modals */}
      <ProductFormModal isOpen={showProductForm} onClose={() => { setShowProductForm(false); setEditProduct(null); }}
        editItem={editProduct} categories={categories} onSuccess={() => fetchProducts(1)} showToast={showToast} />
      <CategoryModal isOpen={showCategoryForm} onClose={() => { setShowCategoryForm(false); setEditCategory(null); }}
        editItem={editCategory} onSuccess={fetchCategories} showToast={showToast} />
      <ConfirmDialog isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDeleteProduct}
        title="Delete Product" message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete" confirmClass="bg-red-600 hover:bg-red-700" />
      <ConfirmDialog isOpen={showBulkDelete} onClose={() => setShowBulkDelete(false)} onConfirm={handleBulkDelete}
        title={`Delete ${selectedIds.length} Products`}
        message={`Are you sure you want to delete ${selectedIds.length} selected products? This action cannot be undone.`}
        confirmLabel={`Delete (${selectedIds.length})`} confirmClass="bg-red-600 hover:bg-red-700" />
      <ConfirmDialog isOpen={!!deleteCategoryTarget} onClose={() => setDeleteCategoryTarget(null)} onConfirm={handleDeleteCategory}
        title="Delete Category" message={`Delete "${deleteCategoryTarget?.name}"? This action cannot be undone.`}
        confirmLabel="Delete" confirmClass="bg-red-600 hover:bg-red-700" />
    </div>
  );
}
