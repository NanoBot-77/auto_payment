import React from 'react';
import { X, CalendarClock, History } from 'lucide-react';

export default function FollowupHistoryModal({ isOpen, onClose, transaction }) {
  if (!isOpen || !transaction) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="relative bg-white w-full max-w-md rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden animate-slide-up">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="font-heading text-lg font-bold text-slate-800 flex items-center gap-2">
              <History className="w-5 h-5 text-blue-600" />
              Followup History
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">Invoice: {transaction.id}</p>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {transaction.followupHistory && transaction.followupHistory.length > 0 ? (
            <div className="space-y-4">
              {transaction.followupHistory.map((history, index) => (
                <div key={index} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <CalendarClock className="w-4 h-4" />
                    </div>
                    {index !== transaction.followupHistory.length - 1 && (
                      <div className="w-px h-full bg-slate-200 mt-2"></div>
                    )}
                  </div>
                  <div className="pb-4">
                    <p className="text-sm font-bold text-slate-800">{history.date}</p>
                    <p className="text-xs text-slate-500 mt-1">{history.note || 'Followup scheduled'}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center mb-3">
                <History className="w-8 h-8 text-slate-300" />
              </div>
              <h4 className="text-sm font-bold text-slate-700 mb-1">No History</h4>
              <p className="text-xs text-slate-500">There is no followup history for this transaction.</p>
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 p-4 bg-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-sm font-bold text-white bg-slate-800 hover:bg-slate-900 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
