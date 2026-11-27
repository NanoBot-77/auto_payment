import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Plus, Search, Edit2, Trash2, FileText, Eye, Copy, Download, Printer,
  ChevronLeft, ChevronRight, X, Check, AlertCircle, Loader2, ArrowRight,
  RefreshCw, IndianRupee, Building2, User
} from 'lucide-react';
import { apiService } from '../services/apiService';
import { generateQuotationPDF, printDocument } from './PdfGenerator';

const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
  'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
  'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh',
  'Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir',
  'Ladakh','Lakshadweep','Puducherry'
];

const PAYMENT_METHODS = ['Cash', 'UPI', 'Bank Transfer', 'NEFT', 'RTGS', 'Cheque', 'Online', 'Card'];

function fmt(n) { return (Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function Spinner() { return <Loader2 className="w-5 h-5 animate-spin text-blue-600" />; }

function Badge({ children, color = 'slate' }) {
  const c = { green: 'bg-green-100 text-green-700', red: 'bg-red-100 text-red-700', blue: 'bg-blue-100 text-blue-700', slate: 'bg-slate-100 text-slate-600', amber: 'bg-amber-100 text-amber-700', purple: 'bg-purple-100 text-purple-700', orange: 'bg-orange-100 text-orange-700' };
  return <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${c[color] || c.slate}`}>{children}</span>;
}

function quotationStatusColor(s) {
  if (s === 'Accepted' || s === 'Converted') return 'green';
  if (s === 'Rejected' || s === 'Expired') return 'red';
  if (s === 'Sent') return 'blue';
  if (s === 'Draft') return 'slate';
  return 'slate';
}

// ─── Line Items Editor ───────────────────────────────────────────────────────
function LineItemsEditor({ items, onChange, products, isInterState }) {
  const addRow = () => {
    onChange([...items, { productId: '', productName: '', productCode: '', category: '', hsnSacCode: '', description: '', quantity: 1, unit: '', unitPrice: 0, discountPercent: 0, gstApplicable: true, gstRate: 18 }]);
  };

  const removeRow = (i) => onChange(items.filter((_, idx) => idx !== i));

  const updateRow = (i, key, val) => {
    const updated = items.map((row, idx) => {
      if (idx !== i) return row;
      let r = { ...row, [key]: val };
      // Auto-fill from product selection
      if (key === 'productId' && val) {
        const p = products.find(p => p._id === val);
        if (p) r = { ...r, productName: p.name, productCode: p.sku, category: p.category?.name || '', hsnSacCode: p.hsnSacCode || '', description: p.description || '', unit: p.unit || '', unitPrice: p.sellingPrice, gstApplicable: p.gstApplicable, gstRate: p.gstRate };
      }
      return r;
    });
    onChange(updated);
  };

  const calc = (row) => {
    const qty = parseFloat(row.quantity) || 0;
    const price = parseFloat(row.unitPrice) || 0;
    const disc = Math.min(100, Math.max(0, parseFloat(row.discountPercent) || 0));
    const gross = qty * price;
    const discAmt = gross * (disc / 100);
    const taxable = gross - discAmt;
    const gstRate = row.gstApplicable ? (parseFloat(row.gstRate) || 0) : 0;
    const gstAmt = taxable * (gstRate / 100);
    return { gross, discAmt, taxable, gstAmt, lineTotal: taxable + gstAmt };
  };

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-xs min-w-225">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              {['Product', 'HSN/SAC', 'Qty', 'Unit', 'Unit Price', 'Disc%', 'Taxable', 'GST%', 'GST Amt', 'Total', ''].map(h => (
                <th key={h} className="px-3 py-2.5 text-left font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {items.length === 0 ? (
              <tr><td colSpan={11} className="px-4 py-6 text-center text-slate-400">No items added yet</td></tr>
            ) : items.map((row, i) => {
              const c = calc(row);
              return (
                <tr key={i} className="bg-white">
                  <td className="px-2 py-2">
                    <div className="space-y-1">
                      <select value={row.productId || ''} onChange={e => updateRow(i, 'productId', e.target.value)}
                        className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-400 bg-white min-w-37.5">
                        <option value="">Custom...</option>
                        {products.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
                      </select>
                      {!row.productId && (
                        <input type="text" value={row.productName} onChange={e => updateRow(i, 'productName', e.target.value)}
                          placeholder="Product name" className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-400" />
                      )}
                      <input type="text" value={row.description} onChange={e => updateRow(i, 'description', e.target.value)}
                        placeholder="Description (optional)" className="w-full px-2 py-1.5 border border-slate-100 rounded-lg text-xs text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-400" />
                    </div>
                  </td>
                  <td className="px-2 py-2"><input type="text" value={row.hsnSacCode} onChange={e => updateRow(i, 'hsnSacCode', e.target.value)} className="w-20 px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-400" /></td>
                  <td className="px-2 py-2"><input type="number" value={row.quantity} min="0" onChange={e => updateRow(i, 'quantity', e.target.value)} className="w-16 px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-400" /></td>
                  <td className="px-2 py-2"><input type="text" value={row.unit} onChange={e => updateRow(i, 'unit', e.target.value)} placeholder="Pcs" className="w-16 px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-400" /></td>
                  <td className="px-2 py-2"><input type="number" value={row.unitPrice} min="0" onChange={e => updateRow(i, 'unitPrice', e.target.value)} className="w-24 px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-400" /></td>
                  <td className="px-2 py-2"><input type="number" value={row.discountPercent} min="0" max="100" onChange={e => updateRow(i, 'discountPercent', e.target.value)} className="w-14 px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-400" /></td>
                  <td className="px-2 py-2 font-semibold text-slate-700">₹{fmt(c.taxable)}</td>
                  <td className="px-2 py-2">
                    <div className="flex items-center gap-1">
                      <input type="checkbox" checked={row.gstApplicable} onChange={e => updateRow(i, 'gstApplicable', e.target.checked)} className="w-3 h-3 accent-blue-600" />
                      {row.gstApplicable && (
                        <select value={row.gstRate} onChange={e => updateRow(i, 'gstRate', e.target.value)}
                          className="px-1.5 py-1 border border-slate-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-blue-400">
                          {[5, 12, 18, 28].map(r => <option key={r} value={r}>{r}%</option>)}
                        </select>
                      )}
                    </div>
                  </td>
                  <td className="px-2 py-2 text-slate-600">
                    {row.gstApplicable && row.gstRate > 0 ? (
                      <div className="text-xs">
                        {isInterState ? <span>IGST: ₹{fmt(c.gstAmt)}</span> : <><span>C: ₹{fmt(c.gstAmt / 2)}</span><br /><span>S: ₹{fmt(c.gstAmt / 2)}</span></>}
                      </div>
                    ) : '—'}
                  </td>
                  <td className="px-2 py-2 font-bold text-slate-900 whitespace-nowrap">₹{fmt(c.lineTotal)}</td>
                  <td className="px-2 py-2">
                    <button onClick={() => removeRow(i)} className="p-1 hover:bg-red-50 hover:text-red-500 rounded-lg transition-colors text-slate-400"><X className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <button onClick={addRow} className="flex items-center gap-2 px-4 py-2 border border-dashed border-blue-300 hover:border-blue-500 hover:bg-blue-50 text-blue-600 rounded-xl text-sm font-semibold transition-colors">
        <Plus className="w-4 h-4" /> Add Line Item
      </button>
    </div>
  );
}

// ─── Summary Box ─────────────────────────────────────────────────────────────
function TotalsSummary({ items, isInterState }) {
  const totals = items.reduce((acc, row) => {
    const qty = parseFloat(row.quantity) || 0;
    const price = parseFloat(row.unitPrice) || 0;
    const disc = Math.min(100, Math.max(0, parseFloat(row.discountPercent) || 0));
    const gross = qty * price;
    const discAmt = gross * (disc / 100);
    const taxable = gross - discAmt;
    const gstRate = row.gstApplicable ? (parseFloat(row.gstRate) || 0) : 0;
    const gst = taxable * (gstRate / 100);
    acc.subtotal += gross;
    acc.discount += discAmt;
    acc.taxable += taxable;
    if (isInterState) acc.igst += gst; else { acc.cgst += gst / 2; acc.sgst += gst / 2; }
    return acc;
  }, { subtotal: 0, discount: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0 });

  const gstTotal = totals.cgst + totals.sgst + totals.igst;
  const raw = totals.taxable + gstTotal;
  const roundOff = Math.round(raw) - raw;
  const grand = raw + roundOff;

  const row = (label, val, bold = false, separator = false) => (
    <div key={label} className={`flex justify-between text-sm py-1.5 ${separator ? 'border-t border-slate-200 mt-1 pt-2.5' : ''} ${bold ? 'font-bold text-slate-900' : 'text-slate-600'}`}>
      <span>{label}</span><span>₹{fmt(val)}</span>
    </div>
  );

  return (
    <div className="bg-slate-50 rounded-xl p-4 space-y-0.5 min-w-70">
      {row('Subtotal', totals.subtotal)}
      {totals.discount > 0 && row('Discount', -totals.discount)}
      {row('Taxable Value', totals.taxable)}
      {!isInterState && totals.cgst > 0 && <><div className="flex justify-between text-sm py-1 text-slate-500"><span>CGST</span><span>₹{fmt(totals.cgst)}</span></div><div className="flex justify-between text-sm py-1 text-slate-500"><span>SGST</span><span>₹{fmt(totals.sgst)}</span></div></>}
      {isInterState && totals.igst > 0 && <div className="flex justify-between text-sm py-1 text-slate-500"><span>IGST</span><span>₹{fmt(totals.igst)}</span></div>}
      {Math.abs(roundOff) > 0 && row('Round Off', roundOff)}
      {row('Grand Total', grand, true, true)}
    </div>
  );
}

// ─── Quotation Form Modal ────────────────────────────────────────────────────
function QuotationFormModal({ isOpen, onClose, editItem, products, categories, companySettings, onSuccess, showToast }) {
  const emptyForm = () => ({
    customerType: 'B2C', customerName: '', customerPhone: '', customerEmail: '',
    gstin: '', placeOfSupply: companySettings?.registeredState || 'Tamil Nadu',
    projectName: '', projectType: '', leadSource: '', siteAddress: '', billingAddress: '', billingSameAsSite: true,
    status: 'Draft', notes: '', termsAndConditions: companySettings?.termsAndConditions || '',
    lineItems: []
  });
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const isInterState = form.placeOfSupply?.trim().toLowerCase() !== (companySettings?.registeredState || 'Tamil Nadu').trim().toLowerCase();

  useEffect(() => {
    if (isOpen) {
      if (editItem) {
        setForm({
          customerType: editItem.customerType || 'B2C',
          customerName: editItem.customerName || '',
          customerPhone: editItem.customerPhone || '',
          customerEmail: editItem.customerEmail || '',
          gstin: editItem.gstin || '',
          placeOfSupply: editItem.placeOfSupply || companySettings?.registeredState || 'Tamil Nadu',
          projectName: editItem.projectName || '',
          projectType: editItem.projectType || '',
          leadSource: editItem.leadSource || '',
          siteAddress: editItem.siteAddress || '',
          billingAddress: editItem.billingAddress || '',
          billingSameAsSite: editItem.billingSameAsSite !== false,
          status: editItem.status || 'Draft',
          notes: editItem.notes || '',
          termsAndConditions: editItem.termsAndConditions || companySettings?.termsAndConditions || '',
          lineItems: editItem.lineItems || [],
        });
      } else {
        setForm(emptyForm());
      }
      setErrors({});
    }
  }, [isOpen, editItem, companySettings]);

  const f = (key) => form[key];
  const set = (key, val) => setForm(prev => ({ ...prev, [key]: val }));

  const validate = () => {
    const e = {};
    if (!form.customerName.trim()) e.customerName = 'Customer name is required';
    if (!form.placeOfSupply) e.placeOfSupply = 'Place of supply is required';
    if (form.lineItems.length === 0) e.lineItems = 'Add at least one line item';
    return e;
  };

  const handleSubmit = async (statusOverride) => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true);
    const payload = { ...form, status: statusOverride || form.status };
    try {
      if (editItem) {
        await apiService.updateQuotation(editItem._id, payload);
        showToast('Quotation updated', 'success');
      } else {
        await apiService.createQuotation(payload);
        showToast('Quotation created', 'success');
      }
      onSuccess();
      onClose();
    } catch (err) {
      setErrors({ general: err.message || 'Failed to save quotation' });
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 overflow-y-auto p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-5xl mx-auto my-4">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white z-10 rounded-t-2xl">
          <h2 className="text-lg font-bold text-slate-900">{editItem ? `Edit ${editItem.quotationNumber}` : 'New Quotation'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-6">
          {errors.general && <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center gap-2 text-sm text-red-700"><AlertCircle className="w-4 h-4 shrink-0" />{errors.general}</div>}

          {/* Customer Type */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Customer Type</label>
            <div className="flex gap-3">
              {['B2B', 'B2C'].map(t => (
                <button key={t} type="button" onClick={() => set('customerType', t)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl border text-sm font-semibold transition-colors ${f('customerType') === t ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}>
                  {t === 'B2B' ? <Building2 className="w-4 h-4" /> : <User className="w-4 h-4" />} {t}
                </button>
              ))}
            </div>
          </div>

          {/* Customer Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { key: 'customerName', label: 'Customer Name', required: true, placeholder: 'Full name' },
              { key: 'customerPhone', label: 'Phone', placeholder: '+91 98765 43210' },
              { key: 'customerEmail', label: 'Email', placeholder: 'customer@email.com' },
            ].map(({ key, label, required, placeholder }) => (
              <div key={key}>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">{label} {required && <span className="text-red-500">*</span>}</label>
                <input type="text" value={f(key)} onChange={e => { set(key, e.target.value); setErrors(x => ({ ...x, [key]: '' })); }} placeholder={placeholder}
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${errors[key] ? 'border-red-400' : 'border-slate-200'}`} />
                {errors[key] && <p className="text-xs text-red-600 mt-1">{errors[key]}</p>}
              </div>
            ))}
            {f('customerType') === 'B2B' && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">GSTIN</label>
                <input type="text" value={f('gstin')} onChange={e => set('gstin', e.target.value.toUpperCase())} placeholder="22AAAAA0000A1Z5"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" />
              </div>
            )}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Place of Supply <span className="text-red-500">*</span></label>
              <select value={f('placeOfSupply')} onChange={e => { set('placeOfSupply', e.target.value); setErrors(x => ({ ...x, placeOfSupply: '' })); }}
                className={`w-full px-3.5 py-2.5 border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${errors.placeOfSupply ? 'border-red-400' : 'border-slate-200'}`}>
                {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <p className="text-xs mt-1 font-medium text-blue-600">{isInterState ? '⚡ Inter-State → IGST' : '✓ Intra-State → CGST + SGST'}</p>
            </div>
          </div>

          {/* Project Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { key: 'projectName', label: 'Project Name' },
              { key: 'projectType', label: 'Project Type' },
              { key: 'leadSource', label: 'Lead Source' },
            ].map(({ key, label }) => (
              <div key={key}>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">{label}</label>
                <input type="text" value={f(key)} onChange={e => set(key, e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" />
              </div>
            ))}
          </div>

          {/* Addresses */}
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Site / Shipping Address</label>
              <textarea value={f('siteAddress')} onChange={e => { set('siteAddress', e.target.value); if (f('billingSameAsSite')) set('billingAddress', e.target.value); }} rows={2}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-none" />
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={f('billingSameAsSite')} onChange={e => { set('billingSameAsSite', e.target.checked); if (e.target.checked) set('billingAddress', f('siteAddress')); }}
                className="w-4 h-4 accent-blue-600 rounded" />
              <span className="font-semibold text-slate-700">Billing address same as site address</span>
            </label>
            {!f('billingSameAsSite') && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Billing Address</label>
                <textarea value={f('billingAddress')} onChange={e => set('billingAddress', e.target.value)} rows={2}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-none" />
              </div>
            )}
          </div>

          {/* Line Items */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-bold text-slate-700">Products & Services</label>
              {errors.lineItems && <p className="text-xs text-red-600">{errors.lineItems}</p>}
            </div>
            <LineItemsEditor items={f('lineItems')} onChange={v => { set('lineItems', v); setErrors(x => ({ ...x, lineItems: '' })); }} products={products} isInterState={isInterState} />
          </div>

          {/* Totals */}
          {f('lineItems').length > 0 && (
            <div className="flex justify-end">
              <TotalsSummary items={f('lineItems')} isInterState={isInterState} />
            </div>
          )}

          {/* Notes / Terms */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[{ key: 'notes', label: 'Notes' }, { key: 'termsAndConditions', label: 'Terms & Conditions' }].map(({ key, label }) => (
              <div key={key}>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">{label}</label>
                <textarea value={f(key)} onChange={e => set(key, e.target.value)} rows={3}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-none" />
              </div>
            ))}
          </div>
        </div>
        <div className="flex gap-3 p-5 border-t border-slate-100 flex-wrap">
          <button type="button" onClick={onClose} className="px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="button" disabled={saving} onClick={() => handleSubmit('Draft')}
            className="px-4 py-2.5 border border-blue-200 bg-blue-50 text-blue-700 rounded-xl text-sm font-semibold hover:bg-blue-100 disabled:opacity-60 flex items-center gap-2">
            {saving ? <Spinner /> : null} Save Draft
          </button>
          <button type="button" disabled={saving} onClick={() => handleSubmit('Sent')}
            className="ml-auto px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold disabled:opacity-60 flex items-center gap-2">
            {saving ? <Spinner /> : <Check className="w-4 h-4" />}
            {editItem ? 'Update & Send' : 'Create & Send'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Quotations Page ────────────────────────────────────────────────────
export default function QuotationsPage({ showToast, onConvertToInvoice }) {
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, pages: 1 });
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [convertTarget, setConvertTarget] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [companySettings, setCompanySettings] = useState(null);

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState([]);
  const [showBulkDelete, setShowBulkDelete] = useState(false);

  const isAllSelected = quotations.length > 0 && quotations.every(q => selectedIds.includes(q._id));
  const isIndeterminate = selectedIds.length > 0 && !isAllSelected;

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(quotations.map(q => q._id));
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    try {
      await apiService.bulkDeleteQuotations(selectedIds);
      showToast(`${selectedIds.length} quotations deleted successfully`, 'success');
      setSelectedIds([]);
      setShowBulkDelete(false);
      fetchAll(pagination.page);
    } catch (err) {
      showToast(err.message || 'Failed to delete selected quotations', 'error');
    }
  };

  const fetchAll = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const [data, prods, cats, settings] = await Promise.all([
        apiService.getQuotations({ search, status: filterStatus, page, limit: 10 }),
        apiService.getProducts({ limit: 200 }),
        apiService.getProductCategories(),
        apiService.getCompanySettings().catch(() => null),
      ]);
      setQuotations(data.quotations || []);
      setPagination(data.pagination || { total: 0, page: 1, limit: 10, pages: 1 });
      setProducts(prods.products || []);
      setCategories(cats || []);
      setCompanySettings(settings);
    } catch {
      showToast('Failed to load quotations', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, filterStatus]);

  useEffect(() => { setSelectedIds([]); fetchAll(1); }, [search, filterStatus]);

  const handleDelete = async () => {
    try {
      await apiService.deleteQuotation(deleteTarget._id);
      showToast('Quotation deleted', 'success');
      fetchAll(pagination.page);
    } catch (err) { showToast(err.message || 'Failed to delete', 'error'); }
  };

  const handleConvert = async () => {
    try {
      const result = await apiService.convertQuotationToInvoice(convertTarget._id);
      showToast(`Converted to Invoice ${result.invoice.invoiceNumber}`, 'success');
      fetchAll(1);
      if (onConvertToInvoice) onConvertToInvoice(result.invoice);
    } catch (err) { showToast(err.message || 'Failed to convert', 'error'); }
  };

  const handlePDF = async (q) => {
    try { await generateQuotationPDF(q, companySettings); } catch { showToast('Failed to generate PDF', 'error'); }
  };
  const handlePrint = (q) => { printDocument(q, companySettings, 'quotation'); };

  const ConfirmDialog = ({ isOpen, onClose, onConfirm, title, message, confirmLabel, confirmClass }) => {
    const [loading, setLoading] = useState(false);
    if (!isOpen) return null;
    return (
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-70 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
          <div className="w-12 h-12 rounded-2xl bg-red-100 flex items-center justify-center mb-4"><AlertCircle className="w-6 h-6 text-red-600" /></div>
          <h3 className="text-base font-bold text-slate-900 mb-2">{title}</h3>
          <p className="text-sm text-slate-600 mb-5">{message}</p>
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button disabled={loading} onClick={async () => { setLoading(true); await onConfirm(); setLoading(false); onClose(); }}
              className={`flex-1 px-4 py-2.5 text-white rounded-xl text-sm font-semibold disabled:opacity-60 flex items-center justify-center gap-2 ${confirmClass}`}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Quotations</h1>
          <p className="text-sm text-slate-500 mt-0.5">Create and manage sales quotations</p>
        </div>
        <button onClick={() => { setEditItem(null); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm">
          <Plus className="w-4 h-4" /> New Quotation
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Search by number, customer, project..." value={search} onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" />
          </div>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 bg-white">
            <option value="">All Status</option>
            {['Draft','Sent','Accepted','Rejected','Expired','Converted'].map(s => <option key={s} value={s}>{s}</option>)}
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
              {selectedIds.length === quotations.length ? 'All items on page selected' : `${selectedIds.length} of ${quotations.length} items selected`}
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

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-h-155 flex flex-col justify-between">
        {loading ? (
          <div className="flex items-center justify-center flex-1 min-h-100"><Spinner /></div>
        ) : quotations.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 min-h-100 text-center px-4">
            <FileText className="w-12 h-12 text-slate-200 mb-3" />
            <p className="text-slate-500 font-semibold">No quotations found</p>
            <p className="text-slate-400 text-sm mt-1">Create your first quotation to get started</p>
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
                    {['Quotation #', 'Date', 'Customer', 'Amount', 'Status', 'Actions'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {quotations.map(q => {
                    const isSelected = selectedIds.includes(q._id);
                    return (
                      <tr key={q._id} className={`transition-colors ${isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50/50'}`}>
                        <td className="w-10 px-4 py-3" onClick={e => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelect(q._id)}
                            className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-mono font-semibold text-blue-600">{q.quotationNumber}</div>
                          {q.projectName && <div className="text-xs text-slate-400">{q.projectName}</div>}
                        </td>
                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{new Date(q.quotationDate).toLocaleDateString('en-IN')}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{q.customerName}</div>
                          <div className="flex gap-1.5 mt-0.5">
                            <Badge color={q.customerType === 'B2B' ? 'blue' : 'purple'}>{q.customerType}</Badge>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900">₹{fmt(q.grandTotal)}</td>
                        <td className="px-4 py-3"><Badge color={quotationStatusColor(q.status)}>{q.status}</Badge></td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {/* Edit Button: Always Available */}
                            <button
                              onClick={() => { setEditItem(q); setShowForm(true); }}
                              title="Edit Quotation"
                              className="p-1.5 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors text-slate-500 cursor-pointer"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>

                            {/* Delete Button: Always Available */}
                            <button
                              onClick={() => setDeleteTarget(q)}
                              title="Delete Quotation"
                              className="p-1.5 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors text-slate-500 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            {!q.convertedToInvoice && (
                              <button
                                onClick={() => setConvertTarget(q)}
                                title="Convert to Invoice"
                                className="flex items-center gap-1 px-2.5 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg text-xs font-semibold transition cursor-pointer"
                              >
                                <ArrowRight className="w-3.5 h-3.5" /> Convert
                              </button>
                            )}
                            <button onClick={() => handlePDF(q)} title="Download PDF" className="p-1.5 hover:bg-green-50 hover:text-green-600 rounded-lg transition-colors text-slate-500 cursor-pointer"><Download className="w-4 h-4" /></button>
                            <button onClick={() => handlePrint(q)} title="Print" className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-500 cursor-pointer"><Printer className="w-4 h-4" /></button>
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
              {quotations.map(q => {
                const isSelected = selectedIds.includes(q._id);
                return (
                  <div key={q._id} className={`p-4 space-y-3 transition-colors ${isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50/50'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(q._id)}
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0 mt-1"
                        />
                        <div>
                          <div className="font-mono font-bold text-blue-600 text-sm">{q.quotationNumber}</div>
                          {q.projectName && <div className="text-xs text-slate-400 font-medium">{q.projectName}</div>}
                        </div>
                      </div>
                      <Badge color={quotationStatusColor(q.status)}>{q.status}</Badge>
                    </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{q.customerName}</span>
                      <Badge color={q.customerType === 'B2B' ? 'blue' : 'purple'}>{q.customerType}</Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                      <span>Date: {new Date(q.quotationDate).toLocaleDateString('en-IN')}</span>
                      {q.validUntil && <span>Valid: {new Date(q.validUntil).toLocaleDateString('en-IN')}</span>}
                    </div>
                  </div>

                  <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl">
                    <span className="text-xs font-semibold text-slate-500">Quotation Total</span>
                    <span className="text-sm font-extrabold text-slate-900">₹{fmt(q.grandTotal)}</span>
                  </div>

                  {/* Actions Row */}
                  <div className="flex items-center gap-1.5 pt-1 overflow-x-auto pb-1">
                    {/* Edit Button: Always Available */}
                    <button
                      onClick={() => { setEditItem(q); setShowForm(true); }}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-xs font-semibold transition shrink-0 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Edit
                    </button>

                    {/* Delete Button: Always Available */}
                    <button
                      onClick={() => setDeleteTarget(q)}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-xs font-semibold transition shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>

                    {!q.convertedToInvoice && (
                      <button
                        onClick={() => setConvertTarget(q)}
                        className="flex items-center gap-1 px-3 py-1.5 bg-purple-50 text-purple-700 hover:bg-purple-100 rounded-lg text-xs font-bold transition shrink-0 cursor-pointer"
                      >
                        <ArrowRight className="w-3.5 h-3.5" /> Convert to Invoice
                      </button>
                    )}
                    <button
                      onClick={() => handlePDF(q)}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> PDF
                    </button>
                    <button
                      onClick={() => handlePrint(q)}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition shrink-0 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> Print
                    </button>
                  </div>
                </div>
              );
            })}
            </div>
          </div>
            {/* Pagination Footer */}
            <div className="bg-slate-50/80 border-t border-slate-100 px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-slate-500 font-semibold">
                Showing <strong className="text-slate-800 font-bold">{pagination.total > 0 ? ((pagination.page - 1) * pagination.limit) + 1 : 0}</strong>–<strong className="text-slate-800 font-bold">{Math.min(pagination.page * pagination.limit, pagination.total)}</strong> of <strong className="text-slate-800 font-bold">{pagination.total}</strong> quotations
              </p>
              {pagination.pages > 1 && (
                <div className="flex items-center gap-1.5">
                  <button disabled={pagination.page <= 1} onClick={() => fetchAll(pagination.page - 1)} className="p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-slate-700 transition shadow-2xs flex items-center gap-1 cursor-pointer" title="Previous Page">
                    <ChevronLeft className="w-4 h-4" />
                    <span className="hidden sm:inline">Prev</span>
                  </button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: pagination.pages }, (_, i) => i + 1)
                      .filter(p => p === 1 || p === pagination.pages || Math.abs(p - pagination.page) <= 1)
                      .map((p, idx, arr) => (
                        <React.Fragment key={p}>
                          {idx > 0 && arr[idx - 1] !== p - 1 && <span className="px-1 text-xs text-slate-400 font-bold">…</span>}
                          <button onClick={() => fetchAll(p)} className={`w-8 h-8 rounded-xl text-xs font-bold transition shadow-2xs cursor-pointer ${pagination.page === p ? 'bg-blue-600 text-white shadow-blue-500/20 shadow-sm' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}>{p}</button>
                        </React.Fragment>
                      ))}
                  </div>
                  <button disabled={pagination.page >= pagination.pages} onClick={() => fetchAll(pagination.page + 1)} className="p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-slate-700 transition shadow-2xs flex items-center gap-1 cursor-pointer" title="Next Page">
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <QuotationFormModal isOpen={showForm} onClose={() => { setShowForm(false); setEditItem(null); }}
        editItem={editItem} products={products} categories={categories} companySettings={companySettings}
        onSuccess={() => fetchAll(1)} showToast={showToast} />
      <ConfirmDialog isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        title="Delete Quotation" message={`Delete "${deleteTarget?.quotationNumber}"? This cannot be undone.`}
        confirmLabel="Delete" confirmClass="bg-red-600 hover:bg-red-700" />
      <ConfirmDialog isOpen={showBulkDelete} onClose={() => setShowBulkDelete(false)} onConfirm={handleBulkDelete}
        title={`Delete ${selectedIds.length} Quotations`}
        message={`Are you sure you want to delete ${selectedIds.length} selected quotations? This cannot be undone.`}
        confirmLabel={`Delete (${selectedIds.length})`} confirmClass="bg-red-600 hover:bg-red-700" />
      <ConfirmDialog isOpen={!!convertTarget} onClose={() => setConvertTarget(null)} onConfirm={handleConvert}
        title="Convert to Invoice" message={`Convert "${convertTarget?.quotationNumber}" to an Invoice? This cannot be reversed and the quotation will be locked.`}
        confirmLabel="Convert" confirmClass="bg-purple-600 hover:bg-purple-700" />
    </div>
  );
}
