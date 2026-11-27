import React from 'react';
import {
  Phone,
  ChevronRight,
  ShoppingBag,
  Store,
  Landmark,
  ShoppingCart,
  Utensils,
  Music,
  Briefcase,
  Wifi,
  Wallet,
  Clock,
  CheckCircle2,
  XCircle,
  PieChart,
  Eye,
  Trash2,
  CalendarClock,
  Bell,
  BadgeIndianRupee,
  Pencil,
  Layers
} from 'lucide-react';
import { formatINR, calculateAgingDays } from '../data/mockTransactions';
import PermissionGuard from './PermissionGuard';
import { PERMISSIONS } from '../services/auth/AuthService';

// Map icon string names to Lucide icon components
const iconMap = {
  ShoppingBag,
  Store,
  Landmark,
  ShoppingCart,
  Utensils,
  Music,
  Briefcase,
  Wifi,
  Wallet
};

export default function TransactionCard({ tx, onSelect, onDeleteRequest, onEditRequest, onMarkPaid, onFollowupClick, onCustomerClick }) {
  const isCredit = tx.type === "CREDIT";
  const sign = isCredit ? "+ " : "- ";
  const amountColorClass = isCredit ? "text-emerald-600" : "text-rose-600";

  // Status badge styling
  let statusBadge = (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60 shadow-2xs">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
      {tx.status}
    </span>
  );

  if (tx.status === "Failed") {
    statusBadge = (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200/60 shadow-2xs">
        <XCircle className="w-3.5 h-3.5 text-rose-600" />
        {tx.status}
      </span>
    );
  } else if (tx.status === "Pending") {
    statusBadge = (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/60 shadow-2xs">
        <Clock className="w-3.5 h-3.5 text-amber-600 animate-spin" />
        {tx.status}
      </span>
    );
  } else if (tx.status?.toLowerCase().includes("partial")) {
    statusBadge = (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200/60 shadow-2xs">
        <PieChart className="w-3.5 h-3.5 text-purple-600" />
        {tx.status}
      </span>
    );
  }

  // Icon component resolution
  const IconComponent = tx.icon ? (iconMap[tx.icon] || Wallet) : Wallet;

  return (
    <div
      onClick={() => onSelect(tx)}
      className="bg-white border border-slate-200/80 hover:border-slate-300 rounded-3xl p-5 flex flex-col gap-4 transition-all duration-300 shadow-2xs hover:shadow-lg cursor-pointer group relative overflow-hidden"
    >
      {/* Top Section: Name, Inv No & Status */}
      <div className="flex justify-between items-start gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span 
              onClick={(e) => { e.stopPropagation(); onCustomerClick && onCustomerClick(tx); }}
              className="font-heading text-base font-extrabold leading-tight text-slate-900 hover:text-[#FB1E01] hover:underline cursor-pointer transition-colors truncate block max-w-37.5 sm:max-w-50"
            >
              {tx.name}
            </span>
            {tx.billCount > 1 && (
              <span className="text-[10px] font-bold bg-blue-50 text-blue-600 border border-blue-100 px-1.5 py-0.5 rounded-md shrink-0">
                {tx.billCount} Bills
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0">Inv No:</span>
            <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold">{tx.id}</span>
            {(() => {
              const aging = calculateAgingDays(tx);
              if (aging > 0) {
                return (
                  <>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0 ml-1">Aging:</span>
                    <span className="bg-red-50 text-red-600 border border-red-100 px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold">{aging} Days</span>
                  </>
                );
              }
              return null;
            })()}
          </div>
        </div>
        <div className="shrink-0">
          {statusBadge}
        </div>
      </div>

      {/* Middle Section: Amount, Time, Followup */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-t border-slate-100 pt-4">
        {/* Left: Followup (if any) */}
        <div className="flex items-center h-full">
          {tx.followupDate ? (
            (() => {
              const isDue = tx.followupDateISO ? new Date(tx.followupDateISO) <= new Date() : false;
              return (
                <button 
                  onClick={(e) => { e.stopPropagation(); onFollowupClick && onFollowupClick(tx); }}
                  className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                    isDue 
                      ? 'bg-[#FB1E01]/10 hover:bg-[#FB1E01]/20 border-[#FB1E01]/30 text-[#FB1E01]' 
                      : 'bg-blue-50 hover:bg-blue-100 border-blue-100 text-blue-700'
                  }`}
                >
                  {isDue && (
                    <span className="absolute -top-1 -right-1 flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FB1E01] opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-[#FB1E01] border border-white"></span>
                    </span>
                  )}
                  {isDue ? <Bell className="w-4 h-4 shrink-0 animate-[wiggle_1s_ease-in-out_infinite]" /> : <CalendarClock className="w-4 h-4 shrink-0" />}
                  <span className="text-xs font-bold whitespace-nowrap">Follow-up: {tx.followupDate}</span>
                </button>
              );
            })()
          ) : (
            <div className="hidden sm:block text-xs text-transparent select-none">No Follow-up</div>
          )}
        </div>

        {/* Right: Amount & Time */}
        <div className="flex flex-col gap-2 min-w-35">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Amount:</span>
              <span className={`font-heading text-lg font-black tracking-tight text-right ${amountColorClass}`}>
                {formatINR(tx.amount)}
              </span>
            </div>
            {tx.amountPaid > 0 && (
              <div className="flex flex-col items-end">
                <span className={`text-[11px] font-bold flex items-center gap-1.5 ${tx.amountPaid >= tx.amount ? 'text-emerald-600' : 'text-slate-500'}`}>
                  <span>Paid: {formatINR(tx.amountPaid)}</span>
                  {tx.amount > tx.amountPaid && (
                    <span className="text-rose-500 border-l border-slate-300 pl-1.5">
                      Rem: {formatINR(tx.amount - tx.amountPaid)}
                    </span>
                  )}
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Time:</span>
            <span className="text-xs font-semibold text-slate-500 text-right">{tx.time}</span>
          </div>
        </div>
      </div>

      {/* Bottom Section: Actions */}
      <div className="flex items-center justify-end gap-1.5 sm:gap-2 border-t border-slate-100 pt-3 sm:pt-4 mt-1 flex-wrap sm:flex-nowrap">
        {tx.status?.toLowerCase() !== "completed" && tx.status?.toLowerCase() !== "success" && (
          <PermissionGuard permission={PERMISSIONS.PAYMENTS_EDIT}>
            <button
              onClick={(e) => { e.stopPropagation(); onMarkPaid && onMarkPaid(tx); }}
              className="px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-800 text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 shadow-2xs transition-all cursor-pointer"
              title="Pay / Update Payment"
            >
              <BadgeIndianRupee className="w-3.5 h-3.5" />
              <span>Pay</span>
            </button>
          </PermissionGuard>
        )}
        <PermissionGuard permission={PERMISSIONS.PAYMENTS_EDIT}>
          <button
            onClick={(e) => { e.stopPropagation(); onEditRequest && onEditRequest(tx); }}
            className="px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 shadow-2xs transition-all cursor-pointer"
            title="Edit"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>
        </PermissionGuard>
        <a
          href={`tel:${tx.phone}`}
          onClick={(e) => e.stopPropagation()}
          className="px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-xl border border-blue-200/80 bg-blue-50/50 hover:bg-blue-100 text-blue-600 hover:text-blue-700 text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 shadow-2xs transition-all cursor-pointer"
          title="Call Customer"
        >
          <Phone className="w-3.5 h-3.5" />
          <span>Call</span>
        </a>
        <button
          onClick={(e) => { e.stopPropagation(); onSelect(tx); }}
          className="px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 shadow-2xs transition-all cursor-pointer"
          title="View Details"
        >
          <Eye className="w-3.5 h-3.5 text-slate-500" />
          <span>View</span>
        </button>
        <PermissionGuard permission={PERMISSIONS.PAYMENTS_DELETE}>
          <button
            onClick={(e) => { e.stopPropagation(); onDeleteRequest && onDeleteRequest(tx); }}
            className="px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-xl border border-red-100/80 bg-red-50/50 hover:bg-red-100 text-red-500 hover:text-red-700 text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 shadow-2xs transition-all cursor-pointer"
            title="Delete"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </PermissionGuard>
      </div>
    </div>
  );
}
