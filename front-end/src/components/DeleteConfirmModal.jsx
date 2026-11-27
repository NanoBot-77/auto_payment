import React from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';

export default function DeleteConfirmModal({ isOpen, onClose, onConfirm, transaction }) {
  if (!isOpen || !transaction) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-3xl max-w-sm w-full shadow-2xl border border-slate-200/90 overflow-hidden transform animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 text-center flex flex-col items-center">
          {/* Warning Icon Circle */}
          <div className="w-16 h-16 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center text-red-600 mb-4 shadow-sm animate-bounce">
            <AlertTriangle className="w-8 h-8 stroke-2" />
          </div>

          <h3 className="text-lg font-black text-slate-900 tracking-tight">
            Delete Transaction?
          </h3>

          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            Are you sure you want to permanently delete <strong className="text-slate-800 font-bold">{transaction.name}</strong> (<span className="font-mono text-slate-700">{transaction.id}</span>)?
          </p>

          <div className="mt-3 p-3 bg-red-50/60 rounded-xl border border-red-100/80 w-full text-left">
            <div className="flex justify-between items-center text-xs font-bold">
              <span className="text-slate-600">Amount:</span>
              <span className="text-red-600 font-black">₹{transaction.amount?.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between items-center text-[11px] text-slate-500 mt-1 font-medium">
              <span>Status:</span>
              <span className="font-bold text-slate-700">{transaction.status}</span>
            </div>
          </div>

          <p className="text-[11px] font-semibold text-red-600 mt-3 flex items-center justify-center gap-1">
            <span>⚠️ This action cannot be undone.</span>
          </p>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 w-full mt-6">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onConfirm(transaction.id)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#FB1E01] hover:bg-[#df1b01] text-white font-extrabold text-xs shadow-md shadow-[#FB1E01]/25 inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Now</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
