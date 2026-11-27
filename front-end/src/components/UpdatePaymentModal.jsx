import React, { useState, useEffect, useMemo } from 'react';
import { X, Check, IndianRupee, Paperclip, UploadCloud, FileText, Trash2, Eye, Image as ImageIcon, Calendar, Layers, ChevronDown } from 'lucide-react';
import { toInputDate, toDisplayDate, toInputTime, safeParseDate, formatINR } from '../data/mockTransactions';

export default function UpdatePaymentModal({ isOpen, onClose, transaction, allTransactions = [], onUpdateTransaction, onSwitchToBulkPay }) {
  const [activeTx, setActiveTx] = useState(transaction);
  const [formData, setFormData] = useState({
    type: "CREDIT",
    status: "Pending",
    name: "",
    amount: "",
    amountPaidSoFar: 0,
    currentPayment: "",
    method: "UPI",
    bank: "Default",
    category: "",
    followUpDate: "",
    followUpTime: "",
    notes: "",
  });
  const [receipts, setReceipts] = useState([]);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setActiveTx(transaction);
  }, [transaction]);

  useEffect(() => {
    if (activeTx) {
      const rawFollowupDate = activeTx.followUpDate || activeTx.followupDateISO || activeTx.followupDate;
      const rawFollowupTime = activeTx.followUpTime || activeTx.followupDateISO || activeTx.followupDate;

      setFormData({
        type: activeTx.type || "CREDIT",
        status: activeTx.status || "Pending",
        name: activeTx.name || "",
        amount: activeTx.amount || "",
        amountPaidSoFar: activeTx.amountPaid || 0,
        currentPayment: "",
        method: activeTx.method || "UPI",
        bank: activeTx.bank || "",
        category: activeTx.category || "",
        followUpDate: toInputDate(rawFollowupDate) || "",
        followUpTime: toInputTime(rawFollowupTime) || "",
        notes: "",
      });
      setReceipts(activeTx.receipts || []);
      setErrors({});
    }
  }, [activeTx]);

  // Find all pending bills for this customer
  const customerPendingBills = useMemo(() => {
    if (!allTransactions || !activeTx) return [];
    return allTransactions.filter(t => {
      const matchCustomer = (activeTx.customerId && t.customerId === activeTx.customerId) ||
                            (activeTx.phone && t.phone === activeTx.phone) ||
                            (activeTx.name && t.name === activeTx.name);
      const isUnpaid = t.status !== 'Completed' && t.status !== 'Success';
      return matchCustomer && isUnpaid;
    });
  }, [allTransactions, activeTx]);

  useEffect(() => {
    // Auto-update status based on payments if user types
    const total = parseFloat(formData.amount) || 0;
    const paidSoFar = parseFloat(formData.amountPaidSoFar) || 0;
    const payingNow = parseFloat(formData.currentPayment) || 0;
    const remaining = total - paidSoFar - payingNow;

    if (payingNow > 0) {
      if (remaining <= 0) {
        setFormData(prev => ({ ...prev, status: "Completed" }));
      } else {
        setFormData(prev => ({ ...prev, status: "Partially Paid" }));
      }
    }
  }, [formData.currentPayment, formData.amount, formData.amountPaidSoFar]);

  if (!isOpen || !activeTx) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const payingNow = parseFloat(formData.currentPayment) || 0;
    const total = parseFloat(formData.amount) || 0;
    const paidSoFar = parseFloat(formData.amountPaidSoFar) || 0;
    const remaining = total - paidSoFar;

    if (payingNow > remaining) {
      setErrors(prev => ({ ...prev, currentPayment: `Cannot exceed remaining balance of ₹ ${remaining}` }));
      return;
    }

    const remainingAfterPayment = Math.max(0, remaining - payingNow);
    
    if (remainingAfterPayment > 0) {
      if (!formData.followUpDate) {
        setErrors(prev => ({ ...prev, followUpDate: "Follow-up date is mandatory." }));
        return;
      }
      if (!formData.followUpTime) {
        setErrors(prev => ({ ...prev, followUpTime: "Follow-up time is mandatory." }));
        return;
      }
    }
    const newAmountPaid = paidSoFar + payingNow;
    
    const newHistoryEntry = {
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '/'),
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      amount: payingNow,
      method: formData.method
    };
    const updatedHistory = [...(activeTx.paymentHistory || []), newHistoryEntry];
    
    let finalStatus = "Pending";
    if (newAmountPaid >= total) {
      finalStatus = "Completed";
    } else if (newAmountPaid > 0) {
      finalStatus = "Partially Paid";
    }

    let followupDateStr = activeTx.followupDate || "";
    let followupDateISO = activeTx.followupDateISO || "";
    let updatedFollowupHistory = activeTx.followupHistory || [];

    if (remainingAfterPayment > 0 && formData.followUpDate) {
      const normalizedDate = toInputDate(formData.followUpDate);
      const datePart = toDisplayDate(normalizedDate);
      const timePart = formData.followUpTime ? toInputTime(formData.followUpTime) : "";
      
      let formattedTime = "";
      if (timePart) {
        let [h, m] = timePart.split(':');
        let hour = parseInt(h, 10);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        hour = hour % 12;
        hour = hour ? hour : 12;
        formattedTime = `${hour.toString().padStart(2, '0')}:${m} ${ampm}`;
      }
      
      const newFollowupDateStr = `${datePart}${formattedTime ? ' ' + formattedTime : ''}`.trim();
      
      if (newFollowupDateStr !== followupDateStr) {
        followupDateStr = newFollowupDateStr;
        followupDateISO = timePart
          ? `${normalizedDate}T${timePart}`
          : `${normalizedDate}T00:00`;
          
        updatedFollowupHistory = [
          ...updatedFollowupHistory,
          {
            date: followupDateStr,
            note: `Followup updated during payment (₹${payingNow.toLocaleString('en-IN')} paid)`
          }
        ];
      }
    } else if (remainingAfterPayment <= 0) {
      followupDateStr = "";
      followupDateISO = "";
    }
    
    onUpdateTransaction({
      ...activeTx,
      type: activeTx.type,
      status: finalStatus,
      name: formData.name,
      amount: parseFloat(formData.amount),
      amountPaid: newAmountPaid,
      paymentHistory: updatedHistory,
      method: formData.method,
      bank: formData.bank,
      category: formData.category,
      followUpDate: remainingAfterPayment <= 0 ? "" : (formData.followUpDate ? toInputDate(formData.followUpDate) : (activeTx.followUpDate ? toInputDate(activeTx.followUpDate) : "")),
      followUpTime: remainingAfterPayment <= 0 ? "" : (formData.followUpDate ? (toInputTime(formData.followUpTime) || formData.followUpTime) : (activeTx.followUpTime || "")),
      followupDate: followupDateStr,
      followupDateISO: followupDateISO,
      followupHistory: updatedFollowupHistory,
      receipts: receipts,
      notesHistory: formData.notes?.trim()
        ? [
            ...(activeTx.notesHistory || (activeTx.notes ? [{ text: activeTx.notes, date: 'Earlier', time: '' }] : [])),
            {
              text: formData.notes.trim(),
              date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }),
              time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
            }
          ]
        : (activeTx.notesHistory || (activeTx.notes ? [{ text: activeTx.notes, date: 'Earlier', time: '' }] : [])),
    });
    onClose();
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const sizeKb = Math.round(file.size / 1024);
        setReceipts((prev) => [
          ...prev,
          {
            id: `RCP-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
            name: file.name,
            size: sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`,
            type: file.type,
            dataUrl: event.target.result,
            file: file
          }
        ]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeReceipt = (id) => {
    setReceipts((prev) => prev.filter((r) => r.id !== id));
  };

  const currentTotal = parseFloat(formData.amount) || 0;
  const currentPaidSoFar = parseFloat(formData.amountPaidSoFar) || 0;
  const currentPayingNow = parseFloat(formData.currentPayment) || 0;
  const currentRemaining = Math.max(0, currentTotal - currentPaidSoFar - currentPayingNow);

  const parseTime = (time24) => {
    if (!time24) return { hour: '12', minute: '00', ampm: 'AM' };
    let [h, m] = time24.split(':');
    h = parseInt(h, 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return { hour: h.toString().padStart(2, '0'), minute: m, ampm };
  };

  const formatTime = (hour, minute, ampm) => {
    let h = parseInt(hour, 10);
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    return `${h.toString().padStart(2, '0')}:${minute}`;
  };

  const handleTimeChange = (type, val) => {
    const current = parseTime(formData.followUpTime);
    let newHour = current.hour;
    let newMinute = current.minute;
    let newAmpm = current.ampm;
    if (type === 'hour') newHour = val;
    if (type === 'minute') newMinute = val;
    if (type === 'ampm') newAmpm = val;
    setFormData({ ...formData, followUpTime: formatTime(newHour, newMinute, newAmpm) });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/40 backdrop-blur-xs animate-slide-in">
      <div 
        className="absolute inset-0 bg-transparent"
        onClick={onClose}
      />

      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-[94vh] flex flex-col overflow-hidden border border-slate-200 animate-slide-up">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex-1 pr-2">
            <h3 className="font-heading text-lg font-bold text-slate-900 flex items-center flex-wrap gap-2">
              <span>Update Payment</span>
              <span className="text-xs font-mono font-bold bg-red-50 text-[#FB1E01] px-2.5 py-0.5 rounded-lg border border-red-100 whitespace-nowrap">
                #{activeTx.id || activeTx._id}
              </span>
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Modify payment details and upload receipts
            </p>
          </div>
          <button 
            onClick={onClose}
            className="w-9 h-9 shrink-0 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Multi-Bill Selector / Switcher Banner */}
        {customerPendingBills.length > 1 && (
          <div className="px-5 sm:px-6 py-3 bg-linear-to-r from-purple-50 via-slate-50 to-purple-50 border-b border-purple-100 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-purple-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                <Layers className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800 flex items-center gap-1">
                  <span>Customer has</span>
                  <span className="text-purple-700 bg-purple-100 px-1.5 py-0.2 rounded font-black">{customerPendingBills.length} pending bills</span>
                </p>
                <div className="flex items-center gap-1 mt-0.5 text-[11px] text-slate-500">
                  <span>Switch bill:</span>
                  <select
                    value={activeTx.id || activeTx._id}
                    onChange={(e) => {
                      const found = customerPendingBills.find(b => String(b.id || b._id) === String(e.target.value));
                      if (found) setActiveTx(found);
                    }}
                    className="h-6 px-1.5 bg-white border border-purple-200 rounded font-bold text-purple-800 text-[11px] focus:outline-none cursor-pointer"
                  >
                    {customerPendingBills.map((b) => {
                      const bDue = Math.max(0, (parseFloat(b.amount) || 0) - (parseFloat(b.amountPaid) || 0));
                      return (
                        <option key={b.id || b._id} value={b.id || b._id}>
                          Bill #{b.id || b._id} (₹{bDue.toLocaleString('en-IN')} due)
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
            </div>

            {onSwitchToBulkPay && (
              <button
                type="button"
                onClick={() => {
                  onSwitchToBulkPay({
                    ...activeTx,
                    bills: allTransactions.filter(t => (activeTx.customerId && t.customerId === activeTx.customerId) || (activeTx.phone && t.phone === activeTx.phone) || (activeTx.name && t.name === activeTx.name))
                  });
                }}
                className="h-7 px-2.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-bold flex items-center gap-1 shadow-sm shadow-purple-600/20 transition-all cursor-pointer whitespace-nowrap"
                title="Choose and pay multiple bills together"
              >
                <Layers className="w-3 h-3" />
                <span>Choose Multiple Bills</span>
              </button>
            )}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1 hide-scrollbar">
          
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Party Name / Merchant
            </label>
            <input
              type="text"
              value={formData.name}
              disabled
              className="w-full h-10.5 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-500 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Total Invoice Amount
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 font-bold text-slate-500">₹</span>
              <input
                type="number"
                value={formData.amount}
                disabled
                className="w-full h-10.5 pl-8 pr-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-500 cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Amount Paying Now (in ₹ INR) <span className="text-red-500">*</span>
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 font-bold text-slate-500">₹</span>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                placeholder="e.g. 1000"
                value={formData.currentPayment}
                onWheel={(e) => e.target.blur()}
                onChange={(e) => {
                  const val = e.target.value;
                  setFormData({ ...formData, currentPayment: val });
                  const payingNow = parseFloat(val) || 0;
                  const total = parseFloat(formData.amount) || 0;
                  const paidSoFar = parseFloat(formData.amountPaidSoFar) || 0;
                  const remaining = total - paidSoFar;
                  if (payingNow > remaining) {
                    setErrors(prev => ({ ...prev, currentPayment: `Cannot exceed remaining balance of ₹ ${remaining}` }));
                  } else {
                    setErrors(prev => ({ ...prev, currentPayment: "" }));
                  }
                }}
                className={`w-full h-10.5 pl-8 pr-3.5 bg-white border rounded-xl text-sm font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${errors.currentPayment ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-slate-300 focus:border-red-600 focus:ring-red-600/10'}`}
              />
            </div>
            {errors.currentPayment && <p className="text-xs text-red-500 mt-1.5 font-medium">{errors.currentPayment}</p>}
          </div>

          <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 flex justify-between items-center">
            <span className="text-xs font-semibold text-slate-600">Remaining Balance</span>
            <span className={`text-sm font-black ${(parseFloat(formData.amount) || 0) - (parseFloat(formData.amountPaidSoFar) || 0) - (parseFloat(formData.currentPayment) || 0) <= 0 ? 'text-emerald-600' : 'text-slate-800'}`}>
              ₹ {Math.max(0, (parseFloat(formData.amount) || 0) - (parseFloat(formData.amountPaidSoFar) || 0) - (parseFloat(formData.currentPayment) || 0)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Payment Mode
            </label>
            <select
              value={formData.method}
              onChange={(e) => setFormData({ ...formData, method: e.target.value })}
              className="w-full h-10.5 px-3 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/10"
              required
            >
              <option value="" disabled>Select Payment Mode</option>
              <option value="UPI">UPI Payment</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card (Debit/Credit)</option>
              <option value="NetBanking">NetBanking</option>
              <option value="Cheque">Cheque</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>

          {currentRemaining > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Next Follow-up Date <span className="text-red-500">*</span>
                </label>
                <div className="relative z-0">
                  <input
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    value={formData.followUpDate || ""}
                    onChange={(e) => {
                      setFormData({ ...formData, followUpDate: e.target.value });
                      setErrors(p => ({ ...p, followUpDate: '' }));
                    }}
                    className={`w-full h-10.5 px-3 bg-white border rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 transition-colors ${errors.followUpDate ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-slate-300 focus:border-red-600 focus:ring-red-600/10'}`}
                  />
                </div>
                {errors.followUpDate && <p className="text-xs text-red-500 mt-1 font-medium">{errors.followUpDate}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Follow-up Time <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-1">
                  <select
                    value={formData.followUpTime ? parseTime(formData.followUpTime).hour : "12"}
                    onChange={(e) => handleTimeChange('hour', e.target.value)}
                    className="w-1/3 h-10.5 px-1 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 text-center focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/10 appearance-none"
                  >
                    {Array.from({length: 12}, (_, i) => i + 1).map(h => (
                      <option key={h} value={h.toString().padStart(2, '0')}>{h.toString().padStart(2, '0')}</option>
                    ))}
                  </select>
                  <span className="flex items-center font-bold text-slate-400">:</span>
                  <select
                    value={formData.followUpTime ? parseTime(formData.followUpTime).minute : "00"}
                    onChange={(e) => handleTimeChange('minute', e.target.value)}
                    className="w-1/3 h-10.5 px-1 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 text-center focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/10 appearance-none"
                  >
                    {['00', '15', '30', '45'].map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                  <select
                    value={formData.followUpTime ? parseTime(formData.followUpTime).ampm : "AM"}
                    onChange={(e) => handleTimeChange('ampm', e.target.value)}
                    className="w-1/3 h-10.5 px-1 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 text-center focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/10 appearance-none"
                  >
                    <option value="AM">AM</option>
                    <option value="PM">PM</option>
                  </select>
                </div>
                {errors.followUpTime && <p className="text-xs text-red-500 mt-1 font-medium">{errors.followUpTime}</p>}
              </div>
            </div>
          )}
          
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Description / Notes
            </label>
            <textarea
              placeholder="Add any notes or description here..."
              value={formData.notes || ""}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full h-24 p-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/10 resize-none"
            />
          </div>

          {/* Receipt Upload */}
          <div className="pt-2">
            <label className="flex items-center justify-between text-xs font-bold text-slate-800 mb-1.5">
              <span className="flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5 text-[#FB1E01]" />
                <span>Upload Receipts / Invoices (Single or Multiple)</span>
              </span>
              {receipts.length > 0 && (
                <span className="text-[11px] font-extrabold text-[#FB1E01] bg-red-50 px-2 py-0.5 rounded-md">
                  {receipts.length} attached
                </span>
              )}
            </label>

            <div className="border-2 border-dashed border-slate-300 hover:border-[#FB1E01] rounded-2xl p-4 bg-slate-50/70 hover:bg-red-50/20 transition-all text-center relative group">
              <input
                type="file"
                multiple
                accept="image/*,.pdf,.doc,.docx"
                onChange={handleFileSelect}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                title="Click or drag files here"
              />
              <div className="flex flex-col items-center justify-center pointer-events-none">
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#FB1E01] shadow-2xs mb-2 group-hover:scale-110 transition-transform">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-slate-800">
                  Click to choose or drag & drop receipts
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Supports Single or Multiple files (Images PNG/JPG & PDF bills)
                </p>
              </div>
            </div>

            {/* Attached Files Preview */}
            {receipts.length > 0 && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {receipts.map((receipt) => {
                  const isImage = receipt.type.startsWith("image/");
                  return (
                    <div key={receipt.id} className="relative group bg-white border border-slate-200 rounded-xl p-2.5 flex items-center gap-3 shadow-2xs hover:border-[#FB1E01]/40 transition-colors">
                      <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-50 border border-slate-100 shrink-0 flex items-center justify-center">
                        {isImage ? (
                          <img src={receipt.dataUrl} alt="preview" className="w-full h-full object-cover" />
                        ) : (
                          <FileText className="w-5 h-5 text-slate-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-700 truncate">{receipt.name}</p>
                        <p className="text-[10px] font-semibold text-slate-400 mt-0.5 uppercase tracking-wider">{receipt.size}</p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => { e.preventDefault(); removeReceipt(receipt.id); }}
                        className="w-7 h-7 rounded-lg bg-red-50 text-red-500 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0 hover:bg-red-100"
                        title="Remove file"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </form>
        
        <div className="px-5 sm:px-6 py-4 border-t border-slate-200 flex justify-end gap-3 bg-white shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            onClick={handleSubmit}
            className="px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-[#FB1E01] hover:bg-[#E01A01] shadow-md shadow-red-600/20 transition-all flex items-center gap-2 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Update Payment</span>
          </button>
        </div>
      </div>
    </div>
  );
}
