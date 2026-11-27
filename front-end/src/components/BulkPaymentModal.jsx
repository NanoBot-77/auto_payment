import React, { useState, useEffect, useMemo } from 'react';
import { X, Check, Paperclip, UploadCloud, FileText, Trash2, Layers, CheckCircle2, AlertCircle, ArrowRight, Sparkles, CheckSquare, Square, Filter } from 'lucide-react';
import { formatINR, safeParseDate } from '../data/mockTransactions';

// Format any date value into date-month-year (DD-MM-YYYY)
const formatDateDMY = (dateVal) => {
  if (!dateVal) return '';
  const d = safeParseDate(dateVal);
  if (!d) return String(dateVal);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
};

export default function BulkPaymentModal({ isOpen, onClose, customer, onBulkPaymentSubmit }) {
  const [formData, setFormData] = useState({
    currentPayment: "",
    method: "UPI",
    notes: "",
  });
  const [receipts, setReceipts] = useState([]);
  const [errors, setErrors] = useState({});
  const [selectedBillIds, setSelectedBillIds] = useState(new Set());

  const bills = customer?.bills || [];
  const totalLifetimeValue = bills.reduce((acc, tx) => acc + (parseFloat(tx.amount) || 0), 0);
  const totalAmountPaid = bills.reduce((acc, tx) => acc + (tx.status === 'Completed' ? (parseFloat(tx.amount) || 0) : (parseFloat(tx.amountPaid) || 0)), 0);
  const totalOutstandingBalance = Math.max(0, totalLifetimeValue - totalAmountPaid);

  // Unpaid bills sorted oldest first (FIFO order)
  const unpaidBills = useMemo(() => {
    if (!customer?.bills) return [];
    return [...customer.bills]
      .filter(b => b.status !== 'Completed' && b.status !== 'Success')
      .sort((a, b) => {
        const dateA = a.billDate || a.createdAt || "";
        const dateB = b.billDate || b.createdAt || "";
        const da = safeParseDate(dateA);
        const db = safeParseDate(dateB);
        return (da ? da.getTime() : 0) - (db ? db.getTime() : 0);
      });
  }, [customer]);

  // Initialize all unpaid bills as selected when opened
  useEffect(() => {
    if (isOpen && unpaidBills.length > 0) {
      const allIds = new Set(unpaidBills.map(b => String(b.id || b._id)));
      setSelectedBillIds(allIds);
      setFormData({
        currentPayment: "",
        method: "UPI",
        notes: "",
      });
      setReceipts([]);
      setErrors({});
    }
  }, [isOpen, unpaidBills]);

  // Selected unpaid bills
  const selectedUnpaidBills = useMemo(() => {
    return unpaidBills.filter(b => selectedBillIds.has(String(b.id || b._id)));
  }, [unpaidBills, selectedBillIds]);

  // Selected outstanding balance
  const selectedOutstandingBalance = useMemo(() => {
    return selectedUnpaidBills.reduce((acc, b) => {
      const total = parseFloat(b.amount) || 0;
      const paid = parseFloat(b.amountPaid) || 0;
      return acc + Math.max(0, total - paid);
    }, 0);
  }, [selectedUnpaidBills]);

  // Toggle single bill selection
  const toggleBillSelection = (billId) => {
    const idStr = String(billId);
    setSelectedBillIds(prev => {
      const next = new Set(prev);
      if (next.has(idStr)) {
        next.delete(idStr);
      } else {
        next.add(idStr);
      }
      return next;
    });
    setErrors(prev => ({ ...prev, currentPayment: "" }));
  };

  // Select all bills
  const handleSelectAll = () => {
    const allIds = new Set(unpaidBills.map(b => String(b.id || b._id)));
    setSelectedBillIds(allIds);
    setErrors(prev => ({ ...prev, currentPayment: "" }));
  };

  // Deselect all bills
  const handleDeselectAll = () => {
    setSelectedBillIds(new Set());
    setErrors(prev => ({ ...prev, currentPayment: "" }));
  };

  // Select ONLY a specific bill and auto-populate amount
  const handleSelectOnlyThisBill = (bill) => {
    const idStr = String(bill.id || bill._id);
    setSelectedBillIds(new Set([idStr]));
    const total = parseFloat(bill.amount) || 0;
    const paid = parseFloat(bill.amountPaid) || 0;
    const due = Math.max(0, total - paid);
    setFormData(prev => ({ ...prev, currentPayment: String(due) }));
    setErrors(prev => ({ ...prev, currentPayment: "" }));
  };

  // Real-time allocation calculation for selected bills
  const allocation = useMemo(() => {
    const payingNow = Math.max(0, parseFloat(formData.currentPayment) || 0);
    let remaining = payingNow;

    let closedCount = 0;
    let partialCount = 0;
    let untouchedCount = 0;

    const simulatedBills = unpaidBills.map((bill, index) => {
      const idStr = String(bill.id || bill._id || index);
      const isSelected = selectedBillIds.has(idStr);
      const billTotal = parseFloat(bill.amount) || 0;
      const billPaid = parseFloat(bill.amountPaid) || 0;
      const currentDue = Math.max(0, billTotal - billPaid);

      if (!isSelected) {
        return {
          bill,
          index: index + 1,
          billId: bill.id || bill._id || `Bill #${index + 1}`,
          billDate: bill.billDate || bill.createdAt || bill.dateGroup,
          serviceDetails: bill.serviceDetails || bill.description || '',
          billTotal,
          billPaid,
          currentDue,
          allocatedAmount: 0,
          newAmountPaid: billPaid,
          balanceAfter: currentDue,
          isClosed: false,
          isPartial: false,
          isUntouched: true,
          isSelected: false
        };
      }

      const allocatedAmount = Math.min(currentDue, remaining);
      remaining = Math.max(0, remaining - allocatedAmount);

      const newAmountPaid = billPaid + allocatedAmount;
      const balanceAfter = Math.max(0, currentDue - allocatedAmount);
      const isClosed = balanceAfter === 0 && (billTotal > 0 ? newAmountPaid >= billTotal : true);
      const isPartial = allocatedAmount > 0 && !isClosed;
      const isUntouched = allocatedAmount === 0;

      if (isClosed && allocatedAmount > 0) closedCount++;
      else if (isPartial) partialCount++;
      else if (isUntouched) untouchedCount++;

      return {
        bill,
        index: index + 1,
        billId: bill.id || bill._id || `Bill #${index + 1}`,
        billDate: bill.billDate || bill.createdAt || bill.dateGroup,
        serviceDetails: bill.serviceDetails || bill.description || '',
        billTotal,
        billPaid,
        currentDue,
        allocatedAmount,
        newAmountPaid,
        balanceAfter,
        isClosed: isClosed && allocatedAmount > 0,
        isPartial,
        isUntouched,
        isSelected: true
      };
    });

    return {
      payingNow,
      simulatedBills,
      closedCount,
      partialCount,
      untouchedCount,
      totalRemainingUnpaid: Math.max(0, totalOutstandingBalance - payingNow),
      selectedRemainingUnpaid: Math.max(0, selectedOutstandingBalance - payingNow)
    };
  }, [unpaidBills, selectedBillIds, formData.currentPayment, totalOutstandingBalance, selectedOutstandingBalance]);

  if (!isOpen || !customer) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (selectedBillIds.size === 0) {
      setErrors(prev => ({ ...prev, currentPayment: `Please select at least one bill to pay` }));
      return;
    }

    const payingNow = parseFloat(formData.currentPayment) || 0;

    if (payingNow <= 0) {
      setErrors(prev => ({ ...prev, currentPayment: `Please enter a valid amount greater than 0` }));
      return;
    }
    if (payingNow > selectedOutstandingBalance) {
      setErrors(prev => ({ ...prev, currentPayment: `Cannot exceed selected bills balance of ₹ ${selectedOutstandingBalance.toLocaleString('en-IN')}` }));
      return;
    }

    onBulkPaymentSubmit({
      amount: payingNow,
      method: formData.method,
      notes: formData.notes,
      receipts: receipts,
      selectedBillIds: Array.from(selectedBillIds)
    });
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

  // Quick fill helper
  const handleQuickFill = (amount) => {
    const validAmt = Math.min(selectedOutstandingBalance, Math.max(0, amount));
    setFormData(prev => ({ ...prev, currentPayment: String(validAmt) }));
    setErrors(prev => ({ ...prev, currentPayment: "" }));
  };

  const allSelected = unpaidBills.length > 0 && selectedBillIds.size === unpaidBills.length;
  const isCustomSelection = selectedBillIds.size > 0 && selectedBillIds.size < unpaidBills.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 backdrop-blur-xs animate-slide-in">
      <div 
        className="absolute inset-0 bg-transparent"
        onClick={onClose}
      />

      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-slide-up">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex-1 pr-2">
            <h3 className="font-heading text-lg font-bold text-slate-900 flex items-center flex-wrap gap-2">
              <span>Update Payment</span>
              <span className="text-xs font-mono font-bold bg-purple-50 text-purple-700 px-2.5 py-0.5 rounded-lg border border-purple-100 whitespace-nowrap">
                {customer.name}
              </span>
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Select which bills to pay or distribute payment across chosen bills
            </p>
          </div>
          <button 
            onClick={onClose}
            className="w-9 h-9 shrink-0 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1 hide-scrollbar">
          
          {/* Outstanding & Selection Summary Card */}
          <div className="bg-linear-to-br from-slate-50 to-purple-50/40 rounded-2xl p-4 border border-slate-200/90 shadow-2xs flex flex-wrap justify-between items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  {isCustomSelection ? 'Selected Bills Due' : 'Total Outstanding Balance'}
                </span>
                {isCustomSelection && (
                  <span className="text-[10px] font-extrabold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-md border border-purple-200">
                    Custom Selection ({selectedBillIds.size} of {unpaidBills.length})
                  </span>
                )}
              </div>
              <span className="text-base sm:text-lg font-black text-purple-700 mt-0.5 block">
                {formatINR(selectedOutstandingBalance)}
              </span>
              {isCustomSelection && (
                <span className="text-[11px] font-semibold text-slate-400 block mt-0.5">
                  Total Account Outstanding: {formatINR(totalOutstandingBalance)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="text-right bg-white/90 px-3 py-1.5 rounded-xl border border-slate-200/80 shadow-2xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Selected Bills</span>
                <span className="text-xs font-black text-slate-800 flex items-center gap-1 justify-end mt-0.5">
                  <Layers className="w-3.5 h-3.5 text-purple-600" />
                  {selectedBillIds.size} / {unpaidBills.length} {unpaidBills.length === 1 ? 'bill' : 'bills'}
                </span>
              </div>
            </div>
          </div>

          {/* Amount Input */}
          <div>
            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
              <label className="text-xs font-bold text-slate-700">
                Amount Paying Now (in ₹ INR) <span className="text-red-500">*</span>
              </label>
              {selectedOutstandingBalance > 0 && (
                <button
                  type="button"
                  onClick={() => handleQuickFill(selectedOutstandingBalance)}
                  className="text-[11px] font-bold text-purple-600 hover:text-purple-800 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-purple-600" />
                  Pay Full Selected ₹ {selectedOutstandingBalance.toLocaleString('en-IN')}
                </button>
              )}
            </div>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 font-bold text-slate-500 text-sm">₹</span>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                placeholder={selectedOutstandingBalance > 0 ? `e.g. ${selectedOutstandingBalance}` : "Select bills below"}
                value={formData.currentPayment}
                onWheel={(e) => e.target.blur()}
                onChange={(e) => {
                  const val = e.target.value;
                  setFormData({ ...formData, currentPayment: val });
                  const payingNow = parseFloat(val) || 0;
                  if (payingNow > selectedOutstandingBalance) {
                    setErrors(prev => ({ ...prev, currentPayment: `Cannot exceed selected bills balance of ₹ ${selectedOutstandingBalance.toLocaleString('en-IN')}` }));
                  } else {
                    setErrors(prev => ({ ...prev, currentPayment: "" }));
                  }
                }}
                className={`w-full h-11 pl-8 pr-3.5 bg-white border rounded-xl text-sm font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${errors.currentPayment ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-slate-300 focus:border-purple-600 focus:ring-purple-600/10'}`}
              />
            </div>
            {errors.currentPayment && <p className="text-xs text-red-500 mt-1.5 font-medium">{errors.currentPayment}</p>}
          </div>

          {/* BILL SELECTION & SETTLEMENT BREAKDOWN */}
          <div className="bg-slate-50/90 rounded-2xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
            
            {/* Header with Selection Controls */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs">
                  {selectedBillIds.size}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <span>Choose Bills to Pay</span>
                    <span className="text-[10px] font-normal text-slate-500">
                      (Check/uncheck bills below)
                    </span>
                  </h4>
                  <p className="text-[10px] text-slate-500 font-medium">
                    {allocation.payingNow > 0 
                      ? 'Live preview of settlement for selected bills' 
                      : 'Select bills you want to include in this payment'}
                  </p>
                </div>
              </div>

              {/* Select All / Deselect Controls */}
              <div className="flex items-center gap-1.5">
                {allSelected ? (
                  <button
                    type="button"
                    onClick={handleDeselectAll}
                    className="text-[11px] font-bold text-slate-600 hover:text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                  >
                    Deselect All
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="text-[11px] font-bold text-purple-600 hover:text-purple-800 bg-purple-50 border border-purple-200 hover:bg-purple-100 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                  >
                    Select All ({unpaidBills.length})
                  </button>
                )}
              </div>
            </div>

            {/* Badges Summary */}
            {allocation.payingNow > 0 && selectedBillIds.size > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-200/60">
                {allocation.closedCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    {allocation.closedCount} {allocation.closedCount === 1 ? 'Bill Closed' : 'Bills Closed'}
                  </span>
                )}
                {allocation.partialCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200">
                    <AlertCircle className="w-3 h-3 text-amber-600" />
                    {allocation.partialCount} Partial
                  </span>
                )}
                {allocation.untouchedCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700">
                    {allocation.untouchedCount} Unpaid
                  </span>
                )}
                {unpaidBills.length - selectedBillIds.size > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-500 border border-slate-200">
                    {unpaidBills.length - selectedBillIds.size} Excluded
                  </span>
                )}
              </div>
            )}

            {/* Bill list items */}
            {allocation.simulatedBills.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-500 font-medium bg-white rounded-xl border border-slate-200">
                No pending bills found for this customer.
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                {allocation.simulatedBills.map((item) => {
                  const billKey = String(item.bill.id || item.bill._id || item.billId);
                  const isChecked = item.isSelected;

                  return (
                    <div 
                      key={billKey} 
                      onClick={() => toggleBillSelection(billKey)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer select-none ${
                        !isChecked
                          ? 'bg-slate-100/70 border-slate-200 opacity-60 hover:opacity-90'
                          : item.isClosed 
                            ? 'bg-emerald-50/80 border-emerald-300 ring-1 ring-emerald-400/20' 
                            : item.isPartial 
                              ? 'bg-amber-50/80 border-amber-300 ring-1 ring-amber-400/20' 
                              : 'bg-white border-purple-200/80 shadow-2xs hover:border-purple-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        
                        {/* Checkbox & Bill Info */}
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleBillSelection(billKey);
                            }}
                            className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center transition-colors shrink-0 ${
                              isChecked 
                                ? 'bg-purple-600 text-white shadow-xs' 
                                : 'bg-white border-2 border-slate-300 text-transparent hover:border-purple-400'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </button>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold text-slate-800 font-mono">
                                #{item.billId}
                              </span>
                              {item.billDate && (
                                <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                                  {formatDateDMY(item.billDate)}
                                </span>
                              )}
                              
                              {/* Settlement / Selection State Badge */}
                              {!isChecked && (
                                <span className="text-[10px] font-bold text-slate-400 bg-slate-200 px-1.5 py-0.5 rounded">
                                  Excluded
                                </span>
                              )}
                              {isChecked && item.isClosed && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-700 bg-emerald-100/90 px-2 py-0.5 rounded-md border border-emerald-200">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  FULLY CLOSED
                                </span>
                              )}
                              {isChecked && item.isPartial && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-700 bg-amber-100/90 px-2 py-0.5 rounded-md border border-amber-200">
                                  <AlertCircle className="w-3 h-3 text-amber-600" />
                                  PARTIAL ({formatINR(item.allocatedAmount)})
                                </span>
                              )}
                              {isChecked && item.isUntouched && (
                                <span className="text-[10px] font-bold text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-0.5 rounded">
                                  Selected
                                </span>
                              )}
                            </div>

                            {item.serviceDetails && (
                              <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                                {item.serviceDetails}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Due & Quick Actions */}
                        <div className="text-right shrink-0">
                          <div className="text-[11px] font-semibold text-slate-500">
                            Due: <span className="font-bold text-slate-800">{formatINR(item.currentDue)}</span>
                          </div>
                          {isChecked && item.allocatedAmount > 0 && (
                            <div className="text-xs font-extrabold text-purple-700 flex items-center justify-end gap-1 mt-0.5">
                              <span>Paying: +{formatINR(item.allocatedAmount)}</span>
                            </div>
                          )}
                          
                          {/* Quick 'Only this' button */}
                          <div className="mt-1 flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => handleSelectOnlyThisBill(item.bill)}
                              className="text-[10px] font-bold text-purple-600 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 px-1.5 py-0.5 rounded transition-colors cursor-pointer"
                              title="Pay only this single bill"
                            >
                              Pay only this
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Progress / Balance After Indicator */}
                      {isChecked && allocation.payingNow > 0 && (
                        <div className="mt-2 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                          <span className="text-slate-500 font-medium flex items-center gap-1">
                            Balance After: 
                            {item.balanceAfter === 0 ? (
                              <span className="font-extrabold text-emerald-600">₹ 0.00 (Cleared)</span>
                            ) : (
                              <span className="font-bold text-rose-600">{formatINR(item.balanceAfter)}</span>
                            )}
                          </span>
                          
                          {/* Quick fill button to settle up to this bill */}
                          {item.balanceAfter > 0 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                let cumAmt = 0;
                                for (let b of allocation.simulatedBills) {
                                  if (b.isSelected) {
                                    cumAmt += b.currentDue;
                                  }
                                  if (b.billId === item.billId) break;
                                }
                                handleQuickFill(cumAmt);
                              }}
                              className="text-[10px] font-bold text-purple-600 hover:text-purple-800 hover:underline flex items-center gap-0.5 cursor-pointer"
                            >
                              <span>Pay up to here</span>
                              <ArrowRight className="w-2.5 h-2.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Total Balance remaining after this bulk payment */}
            {allocation.payingNow > 0 && (
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs font-bold px-1">
                <span className="text-slate-600">
                  {isCustomSelection ? 'Selected Bills Balance After:' : 'Remaining Balance on Account:'}
                </span>
                <span className={allocation.selectedRemainingUnpaid === 0 ? 'text-emerald-600 font-extrabold' : 'text-rose-600 font-extrabold'}>
                  {formatINR(allocation.selectedRemainingUnpaid)}
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Payment Mode
            </label>
            <select
              value={formData.method}
              onChange={(e) => setFormData({ ...formData, method: e.target.value })}
              className="w-full h-10.5 px-3 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-600/10"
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
          
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Description / Notes
            </label>
            <textarea
              placeholder="Add any notes or description here..."
              value={formData.notes || ""}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full h-20 p-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-600/10 resize-none"
            />
          </div>

          {/* Receipt Upload */}
          <div className="pt-1">
            <label className="flex items-center justify-between text-xs font-bold text-slate-800 mb-1.5">
              <span className="flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5 text-purple-600" />
                <span>Upload Receipts / Invoices (Single or Multiple)</span>
              </span>
              {receipts.length > 0 && (
                <span className="text-[11px] font-extrabold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-100">
                  {receipts.length} attached
                </span>
              )}
            </label>

            <div className="border-2 border-dashed border-slate-300 hover:border-purple-500 rounded-2xl p-4 bg-slate-50/70 hover:bg-purple-50/20 transition-all text-center relative group">
              <input
                type="file"
                multiple
                accept="image/*,.pdf,.doc,.docx"
                onChange={handleFileSelect}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                title="Click or drag files here"
              />
              <div className="flex flex-col items-center justify-center pointer-events-none">
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-purple-600 shadow-2xs mb-2 group-hover:scale-110 transition-transform">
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
                    <div key={receipt.id} className="relative group bg-white border border-slate-200 rounded-xl p-2.5 flex items-center gap-3 shadow-2xs hover:border-purple-300 transition-colors">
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
        
        {/* Footer Actions */}
        <div className="px-5 sm:px-6 py-4 border-t border-slate-200 flex items-center justify-between bg-white shrink-0">
          <div className="text-xs font-medium text-slate-500 hidden sm:block">
            {allocation.payingNow > 0 && (
              <span>
                Paying <span className="font-bold text-slate-900">{formatINR(allocation.payingNow)}</span> across {selectedBillIds.size} selected {selectedBillIds.size === 1 ? 'bill' : 'bills'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 ml-auto">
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
              className="px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-purple-600 hover:bg-purple-700 shadow-md shadow-purple-600/20 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Process Payment</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
