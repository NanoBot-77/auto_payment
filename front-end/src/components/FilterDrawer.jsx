import React, { useState } from 'react';
import { X } from 'lucide-react';

const allMethods = ["UPI", "MasterCard", "RuPay", "NetBanking", "Amazon Pay"];

export default function FilterDrawer({ isOpen, onClose, activeFilters, onApplyFilters, onResetFilters }) {
  const [methods, setMethods] = useState(activeFilters.methods || allMethods);
  const [minAmount, setMinAmount] = useState(activeFilters.minAmount ?? "");
  const [maxAmount, setMaxAmount] = useState(activeFilters.maxAmount ?? "");
  const [timePeriod, setTimePeriod] = useState(activeFilters.timePeriod || "ALL");

  if (!isOpen) return null;

  const handleToggleMethod = (m) => {
    if (methods.includes(m)) {
      setMethods(methods.filter(item => item !== m));
    } else {
      setMethods([...methods, m]);
    }
  };

  const handleApply = () => {
    onApplyFilters({
      methods,
      minAmount: minAmount === "" ? null : parseFloat(minAmount),
      maxAmount: maxAmount === "" ? null : parseFloat(maxAmount),
      timePeriod
    });
    onClose();
  };

  const handleReset = () => {
    setMethods(allMethods);
    setMinAmount("");
    setMaxAmount("");
    setTimePeriod("ALL");
    onResetFilters();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end bg-slate-900/40 backdrop-blur-xs animate-slide-in">
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-heading text-lg font-bold text-slate-900">
              Filter Transactions
            </h3>
            <span className="text-xs text-slate-500 font-medium">
              Refine by payment gateway, amount & dates
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* Payment Mode Checkboxes */}
          <div>
            <label className="block text-sm font-bold text-slate-800 mb-3">
              Payment Method
            </label>
            <div className="space-y-2.5">
              {allMethods.map(m => (
                <label key={m} className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={methods.includes(m)}
                    onChange={() => handleToggleMethod(m)}
                    className="w-4.5 h-4.5 rounded border-slate-300 text-red-600 focus:ring-red-600 cursor-pointer accent-red-600"
                  />
                  <span>{m}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Amount Range */}
          <div>
            <label className="block text-sm font-bold text-slate-800 mb-3">
              Amount Range (₹ INR)
            </label>
            <div className="flex items-center gap-3">
              <input
                type="number"
                placeholder="Min ₹"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
                className="w-full h-10.5 px-3 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-red-600 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <span className="text-slate-400 text-sm">to</span>
              <input
                type="number"
                placeholder="Max ₹"
                value={maxAmount}
                onChange={(e) => setMaxAmount(e.target.value)}
                className="w-full h-10.5 px-3 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-red-600 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
            </div>
          </div>

          {/* Time Period */}
          <div>
            <label className="block text-sm font-bold text-slate-800 mb-3">
              Time Period
            </label>
            <select
              value={timePeriod}
              onChange={(e) => setTimePeriod(e.target.value)}
              className="w-full h-10.5 px-3 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-red-600"
            >
              <option value="ALL">All Time</option>
              <option value="TODAY">Today Only</option>
              <option value="YESTERDAY">Yesterday Only</option>
              <option value="THIS_MONTH">This Month (July 2026)</option>
            </select>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
          <button
            onClick={handleReset}
            className="px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold text-sm rounded-xl transition-colors cursor-pointer"
          >
            Reset All
          </button>
          <button
            onClick={handleApply}
            className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white font-semibold text-sm rounded-xl shadow-md shadow-red-600/25 transition-all cursor-pointer"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
}
