import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Search, Edit2, Trash2, FileText, Download, Printer, ChevronLeft,
  ChevronRight, X, Check, AlertCircle, Loader2, XCircle, IndianRupee,
  Clock, CheckCircle2, CreditCard
} from 'lucide-react';
import { apiService } from '../services/apiService';
import { generateInvoicePDF, printDocument } from './PdfGenerator';

const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
  'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
  'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh',
  'Uttarakhand','West Bengal','Delhi','Chandigarh','Puducherry'
];

const PAYMENT_METHODS = ['Cash', 'UPI', 'Bank Transfer', 'NEFT', 'RTGS', 'Cheque', 'Online', 'Card', 'Demand Draft'];

function fmt(n) { return (Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function Spinner() { return <Loader2 className="w-5 h-5 animate-spin text-blue-600" />; }

function Badge({ children, color = 'slate' }) {
  const c = { green: 'bg-green-100 text-green-700', red: 'bg-red-100 text-red-700', blue: 'bg-blue-100 text-blue-700', slate: 'bg-slate-100 text-slate-600', amber: 'bg-amber-100 text-amber-700', purple: 'bg-purple-100 text-purple-700', orange: 'bg-orange-100 text-orange-700' };
  return <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${c[color] || c.slate}`}>{children}</span>;
}

function invoiceStatusColor(s) {
  if (s === 'Paid') return 'green';
  if (s === 'Cancelled') return 'red';
  if (s === 'Issued') return 'blue';
  if (s === 'Partially Paid') return 'amber';
  if (s === 'Overdue') return 'orange';
  return 'slate';
}

// ─── Payment Modal ───────────────────────────────────────────────────────────
function RecordPaymentModal({ isOpen, invoice, onClose, onSuccess, showToast }) {
  const [form, setForm] = useState({ paymentDate: new Date().toISOString().slice(0, 10), amount: '', method: 'UPI', reference: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && invoice) {
      setForm({
        paymentDate: new Date().toISOString().slice(0, 10),
        amount: String(Math.round(invoice.amountDue * 100) / 100),
        method: 'UPI', reference: '', notes: ''
      });
      setError('');
    }
  }, [isOpen, invoice]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.amount || isNaN(parseFloat(form.amount)) || parseFloat(form.amount) <= 0) { setError('Enter a valid payment amount'); return; }
    setSaving(true); setError('');
    try {
      await apiService.recordInvoicePayment(invoice._id, { ...form, amount: parseFloat(form.amount) });
      showToast('Payment recorded successfully', 'success');
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to record payment');
    } finally { setSaving(false); }
  };

  if (!isOpen || !invoice) return null;
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Record Payment</h2>
            <p className="text-sm text-slate-500">{invoice.invoiceNumber} · Outstanding: ₹{fmt(invoice.amountDue)}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center gap-2 text-sm text-red-700"><AlertCircle className="w-4 h-4 shrink-0" />{error}</div>}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Payment Date <span className="text-red-500">*</span></label>
              <input type="date" value={form.paymentDate} onChange={e => setForm(f => ({ ...f, paymentDate: e.target.value }))}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Amount (₹) <span className="text-red-500">*</span></label>
              <input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} min="0.01" step="0.01"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Payment Method <span className="text-red-500">*</span></label>
            <select value={form.method} onChange={e => setForm(f => ({ ...f, method: e.target.value }))}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500">
              {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Reference / UTR</label>
            <input type="text" value={form.reference} onChange={e => setForm(f => ({ ...f, reference: e.target.value }))} placeholder="Transaction ID, Cheque No. etc."
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Notes</label>
            <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-none" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-semibold disabled:opacity-60 flex items-center justify-center gap-2">
              {saving ? <Spinner /> : <Check className="w-4 h-4" />}
              {saving ? 'Recording...' : 'Record Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Payment History Drawer ──────────────────────────────────────────────────
function PaymentHistoryDrawer({ isOpen, invoice, onClose }) {
  if (!isOpen || !invoice) return null;
  return (
    <div className="fixed inset-0 z-60 flex justify-end">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full max-w-sm shadow-2xl overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-slate-100 p-5 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Payment History</h2>
            <p className="text-sm text-slate-500">{invoice.invoiceNumber}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-sm">
            <div className="flex justify-between font-semibold"><span>Grand Total</span><span>₹{fmt(invoice.grandTotal)}</span></div>
            <div className="flex justify-between text-green-700"><span>Amount Paid</span><span>₹{fmt(invoice.amountPaid)}</span></div>
            <div className="flex justify-between text-red-600 font-bold border-t border-slate-200 pt-2"><span>Outstanding</span><span>₹{fmt(invoice.amountDue)}</span></div>
          </div>
          {(!invoice.payments || invoice.payments.length === 0) ? (
            <div className="text-center py-8 text-slate-400">
              <CreditCard className="w-10 h-10 mx-auto mb-2 text-slate-200" />
              <p>No payments recorded yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {invoice.payments.map((p, i) => (
                <div key={i} className="bg-white border border-slate-100 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-green-100 flex items-center justify-center">
                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">₹{fmt(p.amount)}</p>
                        <p className="text-xs text-slate-500">{p.method}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">{new Date(p.paymentDate).toLocaleDateString('en-IN')}</p>
                      {p.reference && <p className="text-xs text-slate-400 font-mono">{p.reference}</p>}
                    </div>
                  </div>
                  {p.notes && <p className="text-xs text-slate-400 border-t border-slate-50 pt-2">{p.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Invoice Form Modal ──────────────────────────────────────────────────────
function InvoiceFormModal({ isOpen, onClose, editItem, products, companySettings, onSuccess, showToast }) {
  const emptyForm = () => ({
    customerType: 'B2C', customerName: '', customerPhone: '', customerEmail: '',
    gstin: '', placeOfSupply: companySettings?.registeredState || 'Tamil Nadu',
    siteAddress: '', billingAddress: '', billingSameAsSite: true,
    invoiceDate: new Date().toISOString().slice(0, 10),
    dueDate: '', paymentTerms: 'Due on receipt',
    notes: '', termsAndConditions: companySettings?.termsAndConditions || '',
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
          siteAddress: editItem.siteAddress || '',
          billingAddress: editItem.billingAddress || '',
          billingSameAsSite: editItem.billingSameAsSite !== false,
          invoiceDate: editItem.invoiceDate ? new Date(editItem.invoiceDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
          dueDate: editItem.dueDate ? new Date(editItem.dueDate).toISOString().slice(0, 10) : '',
          paymentTerms: editItem.paymentTerms || 'Due on receipt',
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

  // Reuse line item components from QuotationsPage
  const addRow = () => setForm(f => ({ ...f, lineItems: [...f.lineItems, { productId: '', productName: '', productCode: '', category: '', hsnSacCode: '', description: '', quantity: 1, unit: '', unitPrice: 0, discountPercent: 0, gstApplicable: true, gstRate: 18 }] }));
  const removeRow = (i) => setForm(f => ({ ...f, lineItems: f.lineItems.filter((_, idx) => idx !== i) }));
  const updateRow = (i, key, val) => {
    setForm(f => ({
      ...f,
      lineItems: f.lineItems.map((row, idx) => {
        if (idx !== i) return row;
        let r = { ...row, [key]: val };
        if (key === 'productId' && val) {
          const p = products.find(p => p._id === val);
          if (p) r = { ...r, productName: p.name, productCode: p.sku, hsnSacCode: p.hsnSacCode || '', description: p.description || '', unit: p.unit || '', unitPrice: p.sellingPrice, gstApplicable: p.gstApplicable, gstRate: p.gstRate };
        }
        return r;
      })
    }));
  };

  const calc = (row) => {
    const qty = parseFloat(row.quantity) || 0, price = parseFloat(row.unitPrice) || 0, disc = Math.min(100, Math.max(0, parseFloat(row.discountPercent) || 0));
    const gross = qty * price, discAmt = gross * (disc / 100), taxable = gross - discAmt;
    const gstRate = row.gstApplicable ? (parseFloat(row.gstRate) || 0) : 0;
    const gstAmt = taxable * (gstRate / 100);
    return { gross, discAmt, taxable, gstAmt, lineTotal: taxable + gstAmt };
  };

  const totals = form.lineItems.reduce((acc, row) => {
    const c = calc(row); acc.subtotal += c.gross; acc.discount += c.discAmt; acc.taxable += c.taxable;
    if (isInterState) acc.igst += c.gstAmt; else { acc.cgst += c.gstAmt / 2; acc.sgst += c.gstAmt / 2; }
    return acc;
  }, { subtotal: 0, discount: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0 });
  const gstT = totals.cgst + totals.sgst + totals.igst;
  const raw = totals.taxable + gstT;
  const grand = raw + (Math.round(raw) - raw);

  const f = (key) => form[key];
  const set = (key, val) => setForm(prev => ({ ...prev, [key]: val }));

  const handleSubmit = async (statusOverride) => {
    const e = {};
    if (!form.customerName.trim()) e.customerName = 'Customer name is required';
    if (!form.placeOfSupply) e.placeOfSupply = 'Place of supply is required';
    if (form.lineItems.length === 0) e.lineItems = 'Add at least one line item';
    if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true);
    const payload = { ...form, status: statusOverride || 'Draft' };
    try {
      if (editItem) {
        await apiService.updateInvoice(editItem._id, payload);
        showToast('Invoice updated', 'success');
      } else {
        await apiService.createInvoice(payload);
        showToast('Invoice created', 'success');
      }
      onSuccess();
      onClose();
    } catch (err) {
      setErrors({ general: err.message || 'Failed to save invoice' });
    } finally { setSaving(false); }
  };

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 overflow-y-auto p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-5xl mx-auto my-4">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white z-10 rounded-t-2xl">
          <h2 className="text-lg font-bold text-slate-900">{editItem ? `Edit ${editItem.invoiceNumber}` : 'New Invoice'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-6">
          {errors.general && <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center gap-2 text-sm text-red-700"><AlertCircle className="w-4 h-4 shrink-0" />{errors.general}</div>}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { key: 'customerName', label: 'Customer Name', required: true },
              { key: 'customerPhone', label: 'Phone' },
              { key: 'customerEmail', label: 'Email' },
              { key: 'gstin', label: 'GSTIN' },
            ].map(({ key, label, required }) => (
              <div key={key}>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">{label} {required && <span className="text-red-500">*</span>}</label>
                <input type="text" value={f(key)} onChange={e => { set(key, e.target.value); setErrors(x => ({ ...x, [key]: '' })); }}
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${errors[key] ? 'border-red-400' : 'border-slate-200'}`} />
                {errors[key] && <p className="text-xs text-red-600 mt-1">{errors[key]}</p>}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Place of Supply <span className="text-red-500">*</span></label>
              <select value={f('placeOfSupply')} onChange={e => { set('placeOfSupply', e.target.value); setErrors(x => ({ ...x, placeOfSupply: '' })); }}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500">
                {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <p className="text-xs mt-1 font-medium text-blue-600">{isInterState ? '⚡ Inter-State → IGST' : '✓ Intra-State → CGST + SGST'}</p>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Invoice Date</label>
              <input type="date" value={f('invoiceDate')} onChange={e => set('invoiceDate', e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Due Date</label>
              <input type="date" value={f('dueDate')} onChange={e => set('dueDate', e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Payment Terms</label>
              <select value={f('paymentTerms')} onChange={e => set('paymentTerms', e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500">
                {['Due on receipt', 'Net 7', 'Net 15', 'Net 30', 'Net 45', 'Net 60'].map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          {/* Line Items */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-bold text-slate-700">Products & Services</label>
              {errors.lineItems && <p className="text-xs text-red-600">{errors.lineItems}</p>}
            </div>
            <div className="space-y-3">
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-xs min-w-225">
                  <thead className="bg-slate-50 border-b border-slate-100">
                    <tr>{['Product', 'HSN/SAC', 'Qty', 'Unit', 'Unit Price', 'Disc%', 'Taxable', 'GST%', 'GST Amt', 'Total', ''].map(h => <th key={h} className="px-3 py-2.5 text-left font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {f('lineItems').length === 0 ? (
                      <tr><td colSpan={11} className="px-4 py-6 text-center text-slate-400">No items added yet</td></tr>
                    ) : f('lineItems').map((row, i) => {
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
                              {!row.productId && <input type="text" value={row.productName} onChange={e => updateRow(i, 'productName', e.target.value)} placeholder="Product name" className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-400" />}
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
                              {row.gstApplicable && <select value={row.gstRate} onChange={e => updateRow(i, 'gstRate', e.target.value)} className="px-1.5 py-1 border border-slate-200 rounded-lg text-xs bg-white">{[5,12,18,28].map(r => <option key={r} value={r}>{r}%</option>)}</select>}
                            </div>
                          </td>
                          <td className="px-2 py-2 text-slate-600 text-xs">{row.gstApplicable && row.gstRate > 0 ? (isInterState ? `IGST: ₹${fmt(c.gstAmt)}` : `C+S: ₹${fmt(c.gstAmt)}`) : '—'}</td>
                          <td className="px-2 py-2 font-bold text-slate-900 whitespace-nowrap">₹{fmt(c.lineTotal)}</td>
                          <td className="px-2 py-2"><button onClick={() => removeRow(i)} className="p-1 hover:bg-red-50 hover:text-red-500 rounded-lg transition-colors text-slate-400"><X className="w-3.5 h-3.5" /></button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <button onClick={addRow} className="flex items-center gap-2 px-4 py-2 border border-dashed border-blue-300 hover:border-blue-500 hover:bg-blue-50 text-blue-600 rounded-xl text-sm font-semibold transition-colors">
                <Plus className="w-4 h-4" /> Add Line Item
              </button>
              {f('lineItems').length > 0 && (
                <div className="flex justify-end">
                  <div className="bg-slate-50 rounded-xl p-4 space-y-1 min-w-70 text-sm">
                    <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>₹{fmt(totals.subtotal)}</span></div>
                    {totals.discount > 0 && <div className="flex justify-between text-slate-600"><span>Discount</span><span>-₹{fmt(totals.discount)}</span></div>}
                    <div className="flex justify-between text-slate-600"><span>Taxable Value</span><span>₹{fmt(totals.taxable)}</span></div>
                    {!isInterState && gstT > 0 && <><div className="flex justify-between text-slate-500"><span>CGST</span><span>₹{fmt(totals.cgst)}</span></div><div className="flex justify-between text-slate-500"><span>SGST</span><span>₹{fmt(totals.sgst)}</span></div></>}
                    {isInterState && gstT > 0 && <div className="flex justify-between text-slate-500"><span>IGST</span><span>₹{fmt(totals.igst)}</span></div>}
                    <div className="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-2 mt-1"><span>Grand Total</span><span>₹{fmt(grand)}</span></div>
                  </div>
                </div>
              )}
            </div>
          </div>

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
          <button type="button" disabled={saving} onClick={() => handleSubmit('Draft')} className="px-4 py-2.5 border border-blue-200 bg-blue-50 text-blue-700 rounded-xl text-sm font-semibold hover:bg-blue-100 disabled:opacity-60 flex items-center gap-2">
            {saving ? <Spinner /> : null} Save Draft
          </button>
          <button type="button" disabled={saving} onClick={() => handleSubmit('Issued')} className="ml-auto px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold disabled:opacity-60 flex items-center gap-2">
            {saving ? <Spinner /> : <Check className="w-4 h-4" />}
            {editItem ? 'Update Invoice' : 'Issue Invoice'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Invoices Page ──────────────────────────────────────────────────────
export default function InvoicesPage({ showToast }) {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, pages: 1 });
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [paymentInvoice, setPaymentInvoice] = useState(null);
  const [historyInvoice, setHistoryInvoice] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [products, setProducts] = useState([]);
  const [companySettings, setCompanySettings] = useState(null);

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState([]);
  const [showBulkDelete, setShowBulkDelete] = useState(false);

  const isAllSelected = invoices.length > 0 && invoices.every(inv => selectedIds.includes(inv._id));
  const isIndeterminate = selectedIds.length > 0 && !isAllSelected;

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(invoices.map(inv => inv._id));
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    try {
      await apiService.bulkDeleteInvoices(selectedIds);
      showToast(`${selectedIds.length} invoices deleted successfully`, 'success');
      setSelectedIds([]);
      setShowBulkDelete(false);
      fetchAll(pagination.page);
    } catch (err) {
      showToast(err.message || 'Failed to delete selected invoices', 'error');
    }
  };

  const fetchAll = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const [data, prods, settings] = await Promise.all([
        apiService.getInvoices({ search, status: filterStatus, page, limit: 10 }),
        apiService.getProducts({ limit: 200 }),
        apiService.getCompanySettings().catch(() => null),
      ]);
      setInvoices(data.invoices || []);
      setPagination(data.pagination || { total: 0, page: 1, limit: 10, pages: 1 });
      setProducts(prods.products || []);
      setCompanySettings(settings);
    } catch {
      showToast('Failed to load invoices', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, filterStatus]);

  useEffect(() => { setSelectedIds([]); fetchAll(1); }, [search, filterStatus]);

  const handleDelete = async () => {
    try { await apiService.deleteInvoice(deleteTarget._id); showToast('Invoice deleted', 'success'); fetchAll(pagination.page); }
    catch (err) { showToast(err.message || 'Failed to delete invoice', 'error'); }
  };

  const handleCancel = async () => {
    try { await apiService.cancelInvoice(cancelTarget._id, cancelReason); showToast('Invoice cancelled', 'success'); fetchAll(pagination.page); setCancelReason(''); }
    catch (err) { showToast(err.message || 'Failed to cancel', 'error'); }
  };

  const handlePDF = async (inv) => { try { await generateInvoicePDF(inv, companySettings); } catch { showToast('Failed to generate PDF', 'error'); } };
  const handlePrint = (inv) => { printDocument(inv, companySettings, 'invoice'); };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Invoices</h1>
          <p className="text-sm text-slate-500 mt-0.5">Create and manage sales invoices</p>
        </div>
        <button onClick={() => { setEditItem(null); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm">
          <Plus className="w-4 h-4" /> New Invoice
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Search by invoice number, customer..." value={search} onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" />
          </div>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500">
            <option value="">All Status</option>
            {['Draft','Issued','Partially Paid','Paid','Overdue','Cancelled'].map(s => <option key={s} value={s}>{s}</option>)}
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
              {selectedIds.length === invoices.length ? 'All items on page selected' : `${selectedIds.length} of ${invoices.length} items selected`}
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
        ) : invoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 min-h-100 text-center px-4">
            <FileText className="w-12 h-12 text-slate-200 mb-3" />
            <p className="text-slate-500 font-semibold">No invoices found</p>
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
                      {['Invoice #', 'Date', 'Customer', 'Amount', 'Paid', 'Due', 'Status', 'Actions'].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                  {invoices.map(inv => {
                    const isSelected = selectedIds.includes(inv._id);
                    return (
                    <tr key={inv._id} className={`transition-colors ${isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50/50'}`}>
                      <td className="w-10 px-4 py-3" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(inv._id)}
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-mono font-semibold text-blue-600">{inv.invoiceNumber}</div>
                        {inv.quotationNumber && <div className="text-xs text-slate-400">From: {inv.quotationNumber}</div>}
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{new Date(inv.invoiceDate).toLocaleDateString('en-IN')}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{inv.customerName}</div>
                        {inv.dueDate && <div className="text-xs text-slate-400">Due: {new Date(inv.dueDate).toLocaleDateString('en-IN')}</div>}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">₹{fmt(inv.grandTotal)}</td>
                      <td className="px-4 py-3 text-green-700 font-semibold">₹{fmt(inv.amountPaid)}</td>
                      <td className="px-4 py-3 text-red-600 font-semibold">₹{fmt(inv.amountDue)}</td>
                      <td className="px-4 py-3"><Badge color={invoiceStatusColor(inv.status)}>{inv.status}</Badge></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {/* Payment Button */}
                          {inv.amountDue > 0.01 && inv.status !== 'Cancelled' ? (
                            <button
                              onClick={() => { const full = invoices.find(i => i._id === inv._id) || inv; setPaymentInvoice(full); }}
                              title="Record Payment"
                              className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer"
                            >
                              <IndianRupee className="w-3.5 h-3.5" /> Pay
                            </button>
                          ) : inv.status === 'Paid' ? (
                            <span className="px-2 py-1 bg-green-50 text-green-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1">
                              <Check className="w-3 h-3" /> Paid
                            </span>
                          ) : null}

                          {/* Edit Button: Always Available */}
                          <button
                            onClick={() => { setEditItem(inv); setShowForm(true); }}
                            title="Edit Invoice"
                            className="p-1.5 hover:bg-blue-50 hover:text-blue-600 rounded-lg text-slate-500 transition cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {/* Delete Button: Always Available */}
                          <button
                            onClick={() => setDeleteTarget(inv)}
                            title="Delete Invoice"
                            className="p-1.5 hover:bg-red-50 hover:text-red-600 rounded-lg text-slate-500 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                          <button onClick={() => setHistoryInvoice(inv)} title="Payment History" className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 transition cursor-pointer">
                            <Clock className="w-4 h-4" />
                          </button>
                          <button onClick={() => handlePDF(inv)} title="Download PDF" className="p-1.5 hover:bg-green-50 hover:text-green-600 rounded-lg text-slate-500 transition cursor-pointer">
                            <Download className="w-4 h-4" />
                          </button>
                          <button onClick={() => handlePrint(inv)} title="Print" className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 transition cursor-pointer">
                            <Printer className="w-4 h-4" />
                          </button>
                          {inv.status !== 'Cancelled' && inv.status !== 'Paid' && (
                            <button onClick={() => { setCancelTarget(inv); setCancelReason(''); }} title="Cancel Invoice" className="p-1.5 hover:bg-orange-50 hover:text-orange-600 rounded-lg text-slate-500 transition cursor-pointer">
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}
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
              {invoices.map(inv => {
                const isSelected = selectedIds.includes(inv._id);
                return (
                  <div key={inv._id} className={`p-4 space-y-3 transition-colors ${isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50/50'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(inv._id)}
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0 mt-1"
                        />
                        <div>
                          <div className="font-mono font-bold text-blue-600 text-sm">{inv.invoiceNumber}</div>
                          {inv.quotationNumber && <div className="text-[11px] text-slate-400">From: {inv.quotationNumber}</div>}
                        </div>
                      </div>
                      <Badge color={invoiceStatusColor(inv.status)}>{inv.status}</Badge>
                    </div>

                  <div>
                    <div className="font-bold text-slate-900 text-sm">{inv.customerName}</div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                      <span>Date: {new Date(inv.invoiceDate).toLocaleDateString('en-IN')}</span>
                      {inv.dueDate && <span>Due: {new Date(inv.dueDate).toLocaleDateString('en-IN')}</span>}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl text-center">
                    <div>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase">Total</p>
                      <p className="text-xs font-bold text-slate-900">₹{fmt(inv.grandTotal)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase">Paid</p>
                      <p className="text-xs font-bold text-green-600">₹{fmt(inv.amountPaid)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase">Due</p>
                      <p className="text-xs font-bold text-red-600">₹{fmt(inv.amountDue)}</p>
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="flex items-center gap-1.5 pt-1 overflow-x-auto pb-1">
                    {/* Payment Button */}
                    {inv.amountDue > 0.01 && inv.status !== 'Cancelled' ? (
                      <button
                        onClick={() => { const full = invoices.find(i => i._id === inv._id) || inv; setPaymentInvoice(full); }}
                        className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg text-xs font-bold transition shrink-0 shadow-xs cursor-pointer"
                      >
                        <IndianRupee className="w-3.5 h-3.5" /> Pay
                      </button>
                    ) : inv.status === 'Paid' ? (
                      <span className="px-2 py-1 bg-green-50 text-green-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1 shrink-0">
                        <Check className="w-3 h-3" /> Paid
                      </span>
                    ) : null}

                    {/* Edit Button: Always Available */}
                    <button
                      onClick={() => { setEditItem(inv); setShowForm(true); }}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-xs font-semibold transition shrink-0 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Edit
                    </button>

                    {/* Delete Button: Always Available */}
                    <button
                      onClick={() => setDeleteTarget(inv)}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-xs font-semibold transition shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>

                    <button
                      onClick={() => handlePDF(inv)}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> PDF
                    </button>
                    <button
                      onClick={() => handlePrint(inv)}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition shrink-0 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> Print
                    </button>
                    <button
                      onClick={() => setHistoryInvoice(inv)}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition shrink-0 cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5" /> History
                    </button>
                    {inv.status !== 'Cancelled' && inv.status !== 'Paid' && (
                      <button
                        onClick={() => { setCancelTarget(inv); setCancelReason(''); }}
                        className="flex items-center gap-1 px-2.5 py-1.5 bg-orange-50 text-orange-600 rounded-lg text-xs font-medium transition shrink-0 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            </div>
          </div>
            {/* Pagination Footer */}
            <div className="bg-slate-50/80 border-t border-slate-100 px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-slate-500 font-semibold">
                Showing <strong className="text-slate-800 font-bold">{pagination.total > 0 ? ((pagination.page - 1) * pagination.limit) + 1 : 0}</strong>–<strong className="text-slate-800 font-bold">{Math.min(pagination.page * pagination.limit, pagination.total)}</strong> of <strong className="text-slate-800 font-bold">{pagination.total}</strong> invoices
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

      {/* Modals */}
      <InvoiceFormModal isOpen={showForm} onClose={() => { setShowForm(false); setEditItem(null); }}
        editItem={editItem} products={products} companySettings={companySettings} onSuccess={() => fetchAll(1)} showToast={showToast} />
      <RecordPaymentModal isOpen={!!paymentInvoice} invoice={paymentInvoice} onClose={() => setPaymentInvoice(null)} onSuccess={() => fetchAll(pagination.page)} showToast={showToast} />
      <PaymentHistoryDrawer isOpen={!!historyInvoice} invoice={historyInvoice} onClose={() => setHistoryInvoice(null)} />

      {/* Cancel Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
            <div className="w-12 h-12 rounded-2xl bg-orange-100 flex items-center justify-center mb-4"><XCircle className="w-6 h-6 text-orange-600" /></div>
            <h3 className="text-base font-bold text-slate-900 mb-2">Cancel Invoice {cancelTarget.invoiceNumber}</h3>
            <p className="text-sm text-slate-600 mb-4">Please provide a reason for cancellation.</p>
            <textarea value={cancelReason} onChange={e => setCancelReason(e.target.value)} rows={3} placeholder="Reason for cancellation..."
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 resize-none mb-4" />
            <div className="flex gap-3">
              <button onClick={() => setCancelTarget(null)} className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button onClick={async () => { await handleCancel(); setCancelTarget(null); }} className="flex-1 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2">
                <XCircle className="w-4 h-4" /> Cancel Invoice
              </button>
            </div>
          </div>
        </div>
      )}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
            <div className="w-12 h-12 rounded-2xl bg-red-100 flex items-center justify-center mb-4"><AlertCircle className="w-6 h-6 text-red-600" /></div>
            <h3 className="text-base font-bold text-slate-900 mb-2">Delete Invoice {deleteTarget.invoiceNumber}</h3>
            <p className="text-sm text-slate-600 mb-5">Are you sure you want to delete this invoice? This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)} className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button onClick={async () => { await handleDelete(); setDeleteTarget(null); }} className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2"><Trash2 className="w-4 h-4" />Delete</button>
            </div>
          </div>
        </div>
      )}
      {showBulkDelete && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
            <div className="w-12 h-12 rounded-2xl bg-red-100 flex items-center justify-center mb-4"><AlertCircle className="w-6 h-6 text-red-600" /></div>
            <h3 className="text-base font-bold text-slate-900 mb-2">Delete {selectedIds.length} Invoices</h3>
            <p className="text-sm text-slate-600 mb-5">Are you sure you want to delete {selectedIds.length} selected invoices? This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowBulkDelete(false)} className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button onClick={handleBulkDelete} className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2"><Trash2 className="w-4 h-4" />Delete ({selectedIds.length})</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
