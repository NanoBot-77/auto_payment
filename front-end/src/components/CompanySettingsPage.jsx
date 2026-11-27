import React, { useState, useEffect, useRef } from 'react';
import {
  Building2, Save, Loader2, AlertCircle,
  Hash, Landmark, FileText,
  ArrowLeft, Info, Upload, Trash2, Image, ShieldCheck,
  RefreshCw, Check, Sparkles, X, Layers
} from 'lucide-react';
import { apiService } from '../services/apiService';

// ─── Indian States Master with Official 2-digit GST Codes ─────────────────────
const INDIAN_STATES = [
  { name: 'Jammu & Kashmir', code: '01' },
  { name: 'Himachal Pradesh', code: '02' },
  { name: 'Punjab', code: '03' },
  { name: 'Chandigarh', code: '04' },
  { name: 'Uttarakhand', code: '05' },
  { name: 'Haryana', code: '06' },
  { name: 'Delhi', code: '07' },
  { name: 'Rajasthan', code: '08' },
  { name: 'Uttar Pradesh', code: '09' },
  { name: 'Bihar', code: '10' },
  { name: 'Sikkim', code: '11' },
  { name: 'Arunachal Pradesh', code: '12' },
  { name: 'Nagaland', code: '13' },
  { name: 'Manipur', code: '14' },
  { name: 'Mizoram', code: '15' },
  { name: 'Tripura', code: '16' },
  { name: 'Meghalaya', code: '17' },
  { name: 'Assam', code: '18' },
  { name: 'West Bengal', code: '19' },
  { name: 'Jharkhand', code: '20' },
  { name: 'Odisha', code: '21' },
  { name: 'Chhattisgarh', code: '22' },
  { name: 'Madhya Pradesh', code: '23' },
  { name: 'Gujarat', code: '24' },
  { name: 'Dadra & Nagar Haveli and Daman & Diu', code: '26' },
  { name: 'Maharashtra', code: '27' },
  { name: 'Karnataka', code: '29' },
  { name: 'Goa', code: '30' },
  { name: 'Lakshadweep', code: '31' },
  { name: 'Kerala', code: '32' },
  { name: 'Tamil Nadu', code: '33' },
  { name: 'Puducherry', code: '34' },
  { name: 'Andaman & Nicobar Islands', code: '35' },
  { name: 'Telangana', code: '36' },
  { name: 'Andhra Pradesh', code: '37' },
  { name: 'Ladakh', code: '38' },
  { name: 'Other Territory', code: '97' },
];

const BUSINESS_TYPES = [
  'Proprietorship',
  'Partnership',
  'Limited Liability Partnership (LLP)',
  'Private Limited Company',
  'Public Limited Company',
  'Individual / Freelancer',
  'Non-Profit / Trust',
];

const GST_REGISTRATION_TYPES = [
  'Regular',
  'Composition',
  'Consumer',
  'Unregistered',
  'SEZ Developer',
  'SEZ Unit',
  'Overseas',
];

const GST_RATES = [0, 5, 12, 18, 28];

const CURRENCIES = [
  { label: 'INR (₹) - Indian Rupee', value: 'INR (₹)' },
  { label: 'USD ($) - US Dollar', value: 'USD ($)' },
  { label: 'EUR (€) - Euro', value: 'EUR (€)' },
  { label: 'GBP (£) - British Pound', value: 'GBP (£)' },
  { label: 'AED (د.إ) - UAE Dirham', value: 'AED (د.إ)' },
];

const FINANCIAL_YEARS = [
  '2023-2024',
  '2024-2025',
  '2025-2026',
  '2026-2027',
];

// ─── UI Helper Components ─────────────────────────────────────────────────────
function Field({ label, required, children, hint, error }) {
  return (
    <div className="flex flex-col">
      <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-[11px] text-slate-400">{hint}</p>}
      {error && (
        <p className="mt-1 text-xs text-red-500 flex items-center gap-1 font-medium">
          <AlertCircle className="w-3.5 h-3.5 inline shrink-0" /> {error}
        </p>
      )}
    </div>
  );
}

function Input({ className = '', ...props }) {
  return (
    <input
      className={`w-full px-3 py-2 sm:py-2.5 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition bg-white shadow-sm ${className}`}
      {...props}
    />
  );
}

function Select({ children, className = '', ...props }) {
  return (
    <select
      className={`w-full px-3 py-2 sm:py-2.5 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition bg-white shadow-sm cursor-pointer ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

function Textarea({ className = '', ...props }) {
  return (
    <textarea
      className={`w-full px-3 py-2 sm:py-2.5 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition bg-white shadow-sm resize-none ${className}`}
      rows={3}
      {...props}
    />
  );
}

function SectionCard({ id, title, subtitle, icon: Icon, children }) {
  return (
    <div id={id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition-all duration-200 hover:border-slate-300">
      <div className="flex items-center gap-3 px-5 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/60">
        <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {children}
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function CompanySettingsPage({ showToast, onBack }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [isDirty, setIsDirty] = useState(false);
  const [activeTab, setActiveTab] = useState('ALL');

  // Media upload states
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingSignature, setUploadingSignature] = useState(false);
  const logoInputRef = useRef(null);
  const signatureInputRef = useRef(null);

  // Original settings snapshot for cancel / reset
  const [originalSettings, setOriginalSettings] = useState(null);

  // Form state
  const [form, setForm] = useState({
    // A. Company Information
    companyName: '',
    businessType: 'Proprietorship',
    email: '',
    phone: '',
    website: '',
    address: '',
    city: '',
    state: 'Tamil Nadu',
    pincode: '',
    country: 'India',

    // B. GST Registration
    gstApplicable: true,
    gstin: '',
    pan: '',
    registeredState: 'Tamil Nadu',
    stateCode: '33',
    registrationType: 'Regular',
    defaultGstRate: 18,
    gstRegistrations: [],

    // C. Document Configuration
    quotationPrefix: 'QT-',
    invoicePrefix: 'INV-',
    financialYear: '2024-2025',
    currency: 'INR (₹)',
    paymentTerms: 30,
    invoiceFooter: 'This is a computer generated document and does not require a physical signature.',
    termsAndConditions: '1. Payment is due within agreed terms.\n2. Goods once sold will not be returned.\n3. Subject to jurisdiction.',
    defaultNotes: 'Thank you for your business!',
    authorizedPerson: '',

    // D. Branding
    logoUrl: '',
    signatureUrl: '',

    // E. Bank Details
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    accountHolderName: '',
    branchName: '',
    upiId: '',

    // Live Counters (read-only)
    invoiceCounter: 0,
    quotationCounter: 0,
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const res = await apiService.getCompanySettings();
      if (res) {
        populateForm(res);
      }
    } catch (err) {
      showToast(err.message || 'Failed to load company settings', 'error');
    } finally {
      setLoading(false);
    }
  };

  const populateForm = (s) => {
    setOriginalSettings(s);
    setForm({
      companyName: s.companyName || '',
      businessType: s.businessType || 'Proprietorship',
      email: s.email || '',
      phone: s.phone || '',
      website: s.website || '',
      address: s.address || '',
      city: s.city || '',
      state: s.state || s.registeredState || 'Tamil Nadu',
      pincode: s.pincode || '',
      country: s.country || 'India',

      gstApplicable: s.gstApplicable !== false,
      gstin: s.gstin || '',
      pan: s.pan || '',
      registeredState: s.registeredState || 'Tamil Nadu',
      stateCode: s.stateCode || '33',
      registrationType: s.registrationType || 'Regular',
      defaultGstRate: s.defaultGstRate ?? 18,
      gstRegistrations: s.gstRegistrations || [],

      quotationPrefix: s.quotationPrefix || 'QT-',
      invoicePrefix: s.invoicePrefix || 'INV-',
      financialYear: s.financialYear || '2024-2025',
      currency: s.currency || 'INR (₹)',
      paymentTerms: s.paymentTerms ?? s.defaultPaymentTerms ?? 30,
      invoiceFooter: s.invoiceFooter || 'This is a computer generated document and does not require a physical signature.',
      termsAndConditions: s.termsAndConditions || s.defaultTermsConditions || '1. Payment is due within agreed terms.\n2. Goods once sold will not be returned.',
      defaultNotes: s.defaultNotes || 'Thank you for your business!',
      authorizedPerson: s.authorizedPerson || '',

      logoUrl: s.logoUrl || s.companyLogo || '',
      signatureUrl: s.signatureUrl || '',

      bankName: s.bankDetails?.bankName || s.bankName || '',
      accountNumber: s.bankDetails?.accountNumber || s.accountNumber || '',
      ifscCode: s.bankDetails?.ifscCode || s.ifscCode || '',
      accountHolderName: s.bankDetails?.accountHolderName || '',
      branchName: s.bankDetails?.branchName || '',
      upiId: s.bankDetails?.upiId || s.upiId || '',

      invoiceCounter: s.invoiceCounter || 0,
      quotationCounter: s.quotationCounter || 0,
    });
    setIsDirty(false);
    setErrors({});
  };

  const setField = (key, value) => {
    setIsDirty(true);
    setForm(prev => {
      const next = { ...prev, [key]: value };

      // When State changes, automatically auto-fill stateCode
      if (key === 'registeredState' || key === 'state') {
        const found = INDIAN_STATES.find(s => s.name === value);
        if (found) {
          next.registeredState = found.name;
          next.state = found.name;
          next.stateCode = found.code;
        }
      }

      // If stateCode is changed manually, sync registeredState
      if (key === 'stateCode') {
        const found = INDIAN_STATES.find(s => s.code === value.padStart(2, '0'));
        if (found) {
          next.registeredState = found.name;
          next.state = found.name;
        }
      }

      return next;
    });

    if (errors[key]) {
      setErrors(prev => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  // Client-side validations
  const validateForm = () => {
    const errs = {};
    if (!form.companyName.trim()) {
      errs.companyName = 'Company name is required';
    }

    if (form.gstin && form.gstin.trim()) {
      const gstinVal = form.gstin.trim().toUpperCase();
      const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
      if (!GSTIN_REGEX.test(gstinVal)) {
        errs.gstin = 'Invalid GSTIN format (e.g. 33AABCT1332L1Z5)';
      } else {
        const gstinStateCode = gstinVal.substring(0, 2);
        if (form.stateCode && gstinStateCode !== form.stateCode) {
          errs.gstin = `GSTIN state code '${gstinStateCode}' does not match registered state code '${form.stateCode}'`;
        }
      }
    }

    if (form.email && form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errs.email = 'Please enter a valid email address';
    }

    if (form.pincode && form.pincode.trim() && !/^\d{6}$/.test(form.pincode.trim())) {
      errs.pincode = 'Pincode must be exactly 6 digits';
    }

    if (form.ifscCode && form.ifscCode.trim()) {
      const ifsc = form.ifscCode.trim().toUpperCase();
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
        errs.ifscCode = 'Invalid IFSC format (e.g. SBIN0001234)';
      }
    }

    return errs;
  };

  // Save Settings
  const handleSave = async () => {
    const errs = validateForm();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      showToast('Please fix form validation errors before saving', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        companyName: form.companyName.trim(),
        businessType: form.businessType,
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        website: form.website.trim() || undefined,
        address: form.address.trim() || undefined,
        city: form.city.trim() || undefined,
        state: form.registeredState,
        pincode: form.pincode.trim() || undefined,
        country: form.country || 'India',

        gstApplicable: form.gstApplicable,
        gstin: form.gstin.trim().toUpperCase() || undefined,
        pan: form.pan.trim().toUpperCase() || undefined,
        registeredState: form.registeredState,
        stateCode: form.stateCode,
        registrationType: form.registrationType,
        defaultGstRate: Number(form.defaultGstRate),
        gstRegistrations: form.gstRegistrations,

        quotationPrefix: form.quotationPrefix.trim() || 'QT-',
        invoicePrefix: form.invoicePrefix.trim() || 'INV-',
        financialYear: form.financialYear,
        currency: form.currency,
        paymentTerms: Number(form.paymentTerms) || 30,
        defaultPaymentTerms: Number(form.paymentTerms) || 30,
        invoiceFooter: form.invoiceFooter.trim() || undefined,
        termsAndConditions: form.termsAndConditions.trim() || undefined,
        defaultNotes: form.defaultNotes.trim() || undefined,
        authorizedPerson: form.authorizedPerson.trim() || undefined,

        bankDetails: {
          bankName: form.bankName.trim() || undefined,
          accountNumber: form.accountNumber.trim() || undefined,
          ifscCode: form.ifscCode.trim().toUpperCase() || undefined,
          accountHolderName: form.accountHolderName.trim() || undefined,
          branchName: form.branchName.trim() || undefined,
          upiId: form.upiId.trim() || undefined,
        },
      };

      const res = await apiService.updateCompanySettings(payload);
      showToast('Company settings saved successfully', 'success');
      populateForm(res);
    } catch (err) {
      showToast(err.message || 'Failed to save company settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Logo upload
  const handleLogoFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'].includes(file.type)) {
      showToast('Only JPEG, PNG, WebP and SVG images are allowed', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Logo file size must be under 5MB', 'error');
      return;
    }

    setUploadingLogo(true);
    try {
      const res = await apiService.uploadCompanyLogo(file);
      const url = res.logoUrl || res.settings?.logoUrl;
      setField('logoUrl', url);
      showToast('Logo uploaded and updated successfully', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to upload logo', 'error');
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleRemoveLogo = async () => {
    setUploadingLogo(true);
    try {
      await apiService.deleteCompanyLogo();
      setField('logoUrl', '');
      showToast('Logo removed successfully', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to remove logo', 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  // Signature upload
  const handleSignatureFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Only JPEG, PNG and WebP images are allowed for signatures', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('Signature file size must be under 2MB', 'error');
      return;
    }

    setUploadingSignature(true);
    try {
      const res = await apiService.uploadCompanySignature(file);
      const url = res.signatureUrl || res.settings?.signatureUrl;
      setField('signatureUrl', url);
      showToast('Signature uploaded successfully', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to upload signature', 'error');
    } finally {
      setUploadingSignature(false);
      if (signatureInputRef.current) signatureInputRef.current.value = '';
    }
  };

  const handleRemoveSignature = async () => {
    setUploadingSignature(true);
    try {
      await apiService.deleteCompanySignature();
      setField('signatureUrl', '');
      showToast('Signature removed successfully', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to remove signature', 'error');
    } finally {
      setUploadingSignature(false);
    }
  };

  const handleCancel = () => {
    if (originalSettings) {
      populateForm(originalSettings);
      showToast('Changes discarded', 'info');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-112.5 gap-3">
        <Loader2 className="w-9 h-9 animate-spin text-blue-600" />
        <p className="text-slate-600 text-sm font-medium">Loading company settings…</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-36">
      {/* ─── Top Bar ────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-6 border-b border-slate-200 mb-6">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className="p-2 hover:bg-slate-100 rounded-xl transition text-slate-500 cursor-pointer"
              title="Go back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Company Settings
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Manage organization details, GST registration, document numbering & branding
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          {isDirty && (
            <button
              onClick={handleCancel}
              disabled={saving}
              className="flex-1 sm:flex-none px-4 py-2.5 border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer"
            >
              Cancel
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl text-xs sm:text-sm font-bold transition shadow-sm cursor-pointer shadow-blue-500/20"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Unsaved Changes Banner */}
      {isDirty && (
        <div className="mb-5 flex items-center justify-between p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs sm:text-sm text-amber-800 animate-in fade-in duration-150">
          <div className="flex items-center gap-2 font-medium">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <span>You have unsaved changes. Don't forget to click <strong>Save Changes</strong>.</span>
          </div>
          <button
            onClick={handleSave}
            disabled={saving}
            className="text-xs bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-lg font-bold transition ml-2 cursor-pointer shrink-0"
          >
            Save
          </button>
        </div>
      )}

      {/* GST Rule Banner */}
      <div className="mb-6 flex items-start gap-3 p-4 bg-blue-50/70 border border-blue-200 rounded-2xl">
        <ShieldCheck className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
        <div className="text-xs sm:text-sm text-blue-900 leading-relaxed">
          <span className="font-bold">GST Engine Notice:</span> The <strong>Registered State</strong> ({form.registeredState} - Code {form.stateCode}) is automatically used as the supplier's state to determine <strong>Intra-State (CGST + SGST)</strong> vs <strong>Inter-State (IGST)</strong> on all quotations and invoices.
        </div>
      </div>

      {/* ─── Forms Container ────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-6">

        {/* ── SECTION A: Company Information ─────────────────────────────────── */}
        <SectionCard
          id="company-info"
          title="Company Information"
          subtitle="Legal name and physical address for quotation & invoice headers"
          icon={Building2}
        >
          <div className="md:col-span-2">
            <Field label="Legal Company / Trade Name" required error={errors.companyName}>
              <Input
                value={form.companyName}
                onChange={e => setField('companyName', e.target.value)}
                placeholder="e.g. Acme Logistics Solutions Pvt Ltd"
              />
            </Field>
          </div>

          <Field label="Business Type">
            <Select
              value={form.businessType}
              onChange={e => setField('businessType', e.target.value)}
            >
              {BUSINESS_TYPES.map(bt => <option key={bt} value={bt}>{bt}</option>)}
            </Select>
          </Field>

          <Field label="Contact Phone" hint="Appears on document contact line">
            <Input
              type="tel"
              value={form.phone}
              onChange={e => setField('phone', e.target.value)}
              placeholder="+91 98765 43210"
            />
          </Field>

          <Field label="Contact Email" error={errors.email}>
            <Input
              type="email"
              value={form.email}
              onChange={e => setField('email', e.target.value)}
              placeholder="billing@company.com"
            />
          </Field>

          <Field label="Website URL">
            <Input
              type="url"
              value={form.website}
              onChange={e => setField('website', e.target.value)}
              placeholder="https://www.company.com"
            />
          </Field>

          <div className="md:col-span-2">
            <Field label="Street / Registered Office Address">
              <Textarea
                value={form.address}
                onChange={e => setField('address', e.target.value)}
                placeholder="Door No, Floor, Building Name, Street, Landmark"
                rows={2}
              />
            </Field>
          </div>

          <Field label="City">
            <Input
              value={form.city}
              onChange={e => setField('city', e.target.value)}
              placeholder="Chennai"
            />
          </Field>

          <Field label="Pincode" error={errors.pincode}>
            <Input
              value={form.pincode}
              onChange={e => setField('pincode', e.target.value)}
              placeholder="600001"
              maxLength={6}
            />
          </Field>

          <Field label="Country">
            <Input
              value={form.country}
              onChange={e => setField('country', e.target.value)}
              placeholder="India"
            />
          </Field>
        </SectionCard>

        {/* ── SECTION B: GST Registration ────────────────────────────────────── */}
        <SectionCard
          id="gst-registration"
          title="GST Registration & Tax Rules"
          subtitle="Configure GST compliance, state code, and applicable tax rates"
          icon={ShieldCheck}
        >
          <div className="md:col-span-2">
            <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div>
                <p className="text-xs sm:text-sm font-bold text-slate-800">GST Applicable</p>
                <p className="text-xs text-slate-500">Enable tax calculations on quotations and invoices</p>
              </div>
              <button
                type="button"
                onClick={() => setField('gstApplicable', !form.gstApplicable)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${form.gstApplicable ? 'bg-blue-600' : 'bg-slate-300'}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${form.gstApplicable ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
          </div>

          <Field label="GSTIN" hint="15-character Goods & Services Tax ID" error={errors.gstin}>
            <Input
              value={form.gstin}
              onChange={e => setField('gstin', e.target.value.toUpperCase())}
              placeholder="33AABCT1332L1Z5"
              maxLength={15}
            />
          </Field>

          <Field label="PAN" hint="Permanent Account Number">
            <Input
              value={form.pan}
              onChange={e => setField('pan', e.target.value.toUpperCase())}
              placeholder="AABCT1332L"
              maxLength={10}
            />
          </Field>

          <Field label="Registered State" required hint="Crucial: Supplier state for GST intra vs inter state calculation">
            <Select
              value={form.registeredState}
              onChange={e => setField('registeredState', e.target.value)}
            >
              {INDIAN_STATES.map(s => (
                <option key={s.name} value={s.name}>
                  {s.name} ({s.code})
                </option>
              ))}
            </Select>
          </Field>

          <Field label="2-Digit State Code" hint="Auto-synced with Registered State">
            <Input
              value={form.stateCode}
              onChange={e => setField('stateCode', e.target.value)}
              placeholder="33"
              maxLength={2}
            />
          </Field>

          <Field label="Registration Type">
            <Select
              value={form.registrationType}
              onChange={e => setField('registrationType', e.target.value)}
            >
              {GST_REGISTRATION_TYPES.map(rt => <option key={rt} value={rt}>{rt}</option>)}
            </Select>
          </Field>

          <Field label="Default Product GST Rate">
            <Select
              value={form.defaultGstRate}
              onChange={e => setField('defaultGstRate', Number(e.target.value))}
            >
              {GST_RATES.map(r => (
                <option key={r} value={r}>
                  {r}% {r === 0 ? '(Exempt / Non-taxable)' : ''}
                </option>
              ))}
            </Select>
          </Field>
        </SectionCard>

        {/* ── SECTION C: Document Configuration ───────────────────────────────── */}
        <SectionCard
          id="doc-config"
          title="Document Configuration"
          subtitle="Numbering prefixes, financial year, currency, payment terms and footer"
          icon={FileText}
        >
          <Field label="Quotation Number Prefix" hint="e.g. QT- results in QT-1001">
            <Input
              value={form.quotationPrefix}
              onChange={e => setField('quotationPrefix', e.target.value)}
              placeholder="QT-"
              maxLength={10}
            />
          </Field>

          <Field label="Invoice Number Prefix" hint="e.g. INV- results in INV-1001">
            <Input
              value={form.invoicePrefix}
              onChange={e => setField('invoicePrefix', e.target.value)}
              placeholder="INV-"
              maxLength={10}
            />
          </Field>

          <Field label="Financial Year">
            <Select
              value={form.financialYear}
              onChange={e => setField('financialYear', e.target.value)}
            >
              {FINANCIAL_YEARS.map(fy => <option key={fy} value={fy}>{fy}</option>)}
            </Select>
          </Field>

          <Field label="Currency">
            <Select
              value={form.currency}
              onChange={e => setField('currency', e.target.value)}
            >
              {CURRENCIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </Select>
          </Field>

          <Field label="Default Payment Terms (Days)">
            <Input
              type="number"
              min={0}
              max={365}
              value={form.paymentTerms}
              onChange={e => setField('paymentTerms', e.target.value)}
              placeholder="30"
            />
          </Field>

          <Field label="Authorized Person (Name & Title)">
            <Input
              value={form.authorizedPerson}
              onChange={e => setField('authorizedPerson', e.target.value)}
              placeholder="e.g. Rajesh Kumar (Managing Director)"
            />
          </Field>

          <div className="md:col-span-2">
            <Field label="Invoice Footer Message" hint="Appears at the very bottom of printed invoices">
              <Input
                value={form.invoiceFooter}
                onChange={e => setField('invoiceFooter', e.target.value)}
                placeholder="This is a computer generated document and does not require a physical signature."
              />
            </Field>
          </div>

          <div className="md:col-span-2">
            <Field label="Default Notes / Greeting">
              <Input
                value={form.defaultNotes}
                onChange={e => setField('defaultNotes', e.target.value)}
                placeholder="Thank you for your business!"
              />
            </Field>
          </div>

          <div className="md:col-span-2">
            <Field label="Default Terms & Conditions">
              <Textarea
                value={form.termsAndConditions}
                onChange={e => setField('termsAndConditions', e.target.value)}
                placeholder="1. Payment due within 30 days.&#10;2. Goods once sold will not be returned."
                rows={3}
              />
            </Field>
          </div>
        </SectionCard>

        {/* ── SECTION D: Branding & Signatures ────────────────────────────────── */}
        <SectionCard
          id="branding"
          title="Branding & Signatures"
          subtitle="Upload company logo and authorized signature for generated PDFs"
          icon={Image}
        >
          {/* Logo Upload Box */}
          <div className="flex flex-col gap-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm font-bold text-slate-800">Company Logo</p>
                <p className="text-xs text-slate-400">JPEG, PNG, WebP or SVG up to 5MB</p>
              </div>
              {form.logoUrl && (
                <button
                  type="button"
                  onClick={handleRemoveLogo}
                  disabled={uploadingLogo}
                  className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  title="Remove Logo"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              )}
            </div>

            {/* Preview Area */}
            <div className="h-28 bg-white border border-dashed border-slate-200 rounded-xl flex items-center justify-center overflow-hidden p-2">
              {uploadingLogo ? (
                <div className="flex items-center gap-2 text-blue-600 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin" /> Uploading…
                </div>
              ) : form.logoUrl ? (
                <img
                  src={form.logoUrl}
                  alt="Company Logo Preview"
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-1 text-slate-400 text-xs">
                  <Image className="w-6 h-6 text-slate-300" />
                  <span>No logo uploaded</span>
                </div>
              )}
            </div>

            <input
              ref={logoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/svg+xml"
              onChange={handleLogoFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              disabled={uploadingLogo}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              {form.logoUrl ? 'Replace Logo' : 'Upload Logo'}
            </button>
          </div>

          {/* Signature Upload Box */}
          <div className="flex flex-col gap-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm font-bold text-slate-800">Authorized Signature</p>
                <p className="text-xs text-slate-400">JPEG, PNG or WebP up to 2MB</p>
              </div>
              {form.signatureUrl && (
                <button
                  type="button"
                  onClick={handleRemoveSignature}
                  disabled={uploadingSignature}
                  className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  title="Remove Signature"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              )}
            </div>

            {/* Preview Area */}
            <div className="h-28 bg-white border border-dashed border-slate-200 rounded-xl flex items-center justify-center overflow-hidden p-2">
              {uploadingSignature ? (
                <div className="flex items-center gap-2 text-blue-600 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin" /> Uploading…
                </div>
              ) : form.signatureUrl ? (
                <img
                  src={form.signatureUrl}
                  alt="Signature Preview"
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-1 text-slate-400 text-xs">
                  <Image className="w-6 h-6 text-slate-300" />
                  <span>No signature uploaded</span>
                </div>
              )}
            </div>

            <input
              ref={signatureInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleSignatureFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => signatureInputRef.current?.click()}
              disabled={uploadingSignature}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              {form.signatureUrl ? 'Replace Signature' : 'Upload Signature'}
            </button>
          </div>
        </SectionCard>

        {/* ── SECTION E: Bank & Payment Details ────────────────────────────────── */}
        <SectionCard
          id="bank-details"
          title="Bank & Payment Details"
          subtitle="Bank account information printed on invoices for customer remittance"
          icon={Landmark}
        >
          <Field label="Bank Name">
            <Input
              value={form.bankName}
              onChange={e => setField('bankName', e.target.value)}
              placeholder="e.g. State Bank of India"
            />
          </Field>

          <Field label="Account Holder Name">
            <Input
              value={form.accountHolderName}
              onChange={e => setField('accountHolderName', e.target.value)}
              placeholder="e.g. Acme Logistics Solutions Pvt Ltd"
            />
          </Field>

          <Field label="Account Number">
            <Input
              value={form.accountNumber}
              onChange={e => setField('accountNumber', e.target.value)}
              placeholder="e.g. 123456789012"
            />
          </Field>

          <Field label="IFSC Code" error={errors.ifscCode}>
            <Input
              value={form.ifscCode}
              onChange={e => setField('ifscCode', e.target.value.toUpperCase())}
              placeholder="SBIN0001234"
              maxLength={11}
            />
          </Field>

          <Field label="Branch Name">
            <Input
              value={form.branchName}
              onChange={e => setField('branchName', e.target.value)}
              placeholder="e.g. T. Nagar Branch"
            />
          </Field>

          <Field label="UPI ID / VPA">
            <Input
              value={form.upiId}
              onChange={e => setField('upiId', e.target.value)}
              placeholder="acme@upi"
            />
          </Field>
        </SectionCard>

        {/* ── Live Counters Preview ───────────────────────────────────────────── */}
        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Hash className="w-4 h-4 text-slate-500" />
            <h3 className="text-xs sm:text-sm font-bold text-slate-800">
              Live Document Sequences (Backend Atomic Counters)
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-400 font-medium mb-1">Invoice Counter</p>
              <p className="text-lg font-black text-blue-600">
                {form.invoicePrefix}{form.invoiceCounter + 1}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Next generated: {form.invoicePrefix}{form.invoiceCounter + 1} (Total generated: {form.invoiceCounter})
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-400 font-medium mb-1">Quotation Counter</p>
              <p className="text-lg font-black text-violet-600">
                {form.quotationPrefix}{form.quotationCounter + 1}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Next generated: {form.quotationPrefix}{form.quotationCounter + 1} (Total generated: {form.quotationCounter})
              </p>
            </div>
          </div>
        </div>

        {/* ── Bottom Save Action ──────────────────────────────────────────────── */}
        <div className="flex items-center justify-end gap-3 pt-2">
          {isDirty && (
            <button
              onClick={handleCancel}
              disabled={saving}
              className="px-5 py-2.5 border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer"
            >
              Discard Changes
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-8 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl text-xs sm:text-sm font-bold transition shadow-md shadow-blue-500/25 cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving All Settings…' : 'Save Company Settings'}
          </button>
        </div>

      </div>
    </div>
  );
}
