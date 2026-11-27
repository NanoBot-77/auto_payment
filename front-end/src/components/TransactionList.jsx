import React, { useState, useEffect } from 'react';
import TransactionCard from './TransactionCard';
import { Phone, FolderOpen, Eye, ArrowDownLeft, ArrowUpRight, CheckCircle2, Clock, XCircle, Building2, ExternalLink, PieChart, Trash2, CalendarClock, BadgeIndianRupee, Bell, Pencil, Layers, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatINR } from '../data/mockTransactions';
import PermissionGuard from './PermissionGuard';
import { PERMISSIONS } from '../services/auth/AuthService';

export default function TransactionList({
  transactions,
  totalCount = 0,
  onSelectTransaction,
  onDeleteRequest,
  onEditRequest,
  onMarkPaid,
  onFollowupClick,
  onCustomerClick,
  onResetFilters,
  onOpenAddModal,
  onBulkDelete,
  viewMode = "TABLE"
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const [selectedIds, setSelectedIds] = useState([]);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);

  // Reset to page 1 and clear selection when data or view mode changes
  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds([]);
  }, [transactions.length, viewMode]);

  const totalPages = Math.max(1, Math.ceil(transactions.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedTransactions = transactions.slice(startIndex, startIndex + pageSize);

  const getTxId = (tx) => tx.id || tx._id;
  const isAllSelected = paginatedTransactions.length > 0 && paginatedTransactions.every(tx => selectedIds.includes(getTxId(tx)));
  const isIndeterminate = selectedIds.length > 0 && !isAllSelected;

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedTransactions.map(tx => getTxId(tx)));
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleConfirmBulkDelete = async () => {
    if (onBulkDelete) {
      await onBulkDelete(selectedIds);
      setSelectedIds([]);
      setShowBulkDeleteModal(false);
    }
  };

  if (transactions.length === 0) {
    if (totalCount === 0) {
      return (
        <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-16 flex flex-col items-center justify-center text-center animate-slide-in shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-4 shadow-sm">
            <FolderOpen className="w-8 h-8" />
          </div>
          <h4 className="font-heading text-lg font-bold text-slate-800 mb-1">
            No transactions created yet
          </h4>
          <p className="text-sm text-slate-500 max-w-md mb-6">
            All auto-filled mock values have been removed. Click the button below to manually create and add your new Indian money (₹ INR) payment records!
          </p>
          <PermissionGuard permission={PERMISSIONS.PAYMENTS_CREATE}>
            <button
              onClick={onOpenAddModal}
              className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white text-sm font-bold rounded-xl transition-all shadow-md cursor-pointer inline-flex items-center gap-2"
            >
              <span>+ Create New Transaction</span>
            </button>
          </PermissionGuard>
        </div>
      );
    }

    return (
      <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-16 flex flex-col items-center justify-center text-center animate-slide-in shadow-sm">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-4 shadow-sm">
          <FolderOpen className="w-8 h-8" />
        </div>
        <h4 className="font-heading text-lg font-bold text-slate-800 mb-1">
          No matching transactions found
        </h4>
        <p className="text-sm text-slate-500 max-w-md mb-6">
          We couldn't find any Indian money transactions matching your active tabs, search query, or filters.
        </p>
        <button
          onClick={onResetFilters}
          className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold rounded-xl transition-all shadow-md cursor-pointer"
        >
          Clear Filters & Search
        </button>
      </div>
    );
  }

  // Status badge helper for Table View
  const getStatusBadge = (status) => {
    const st = status?.toLowerCase() || "";
    if (st === "completed" || st === "success") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60 shadow-2xs">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Completed
        </span>
      );
    }
    if (st.includes("partial")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200/60 shadow-2xs">
          <PieChart className="w-3 h-3 text-purple-600" />
          {status}
        </span>
      );
    }
    if (st === "pending") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/60 shadow-2xs">
          <Clock className="w-3 h-3 text-amber-600 animate-spin" />
          Pending
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200/60 shadow-2xs">
        <XCircle className="w-3 h-3 text-rose-600" />
        {status}
      </span>
    );
  };

  // Method pill helper for Table View
  const getMethodBadge = (method) => {
    const styles = {
      UPI: "bg-amber-50 text-amber-800 border-amber-200/70",
      MasterCard: "bg-blue-50 text-blue-800 border-blue-200/70",
      RuPay: "bg-emerald-50 text-emerald-800 border-emerald-200/70",
      NetBanking: "bg-purple-50 text-purple-800 border-purple-200/70",
      "Amazon Pay": "bg-orange-50 text-orange-800 border-orange-200/70"
    };
    return (
      <span className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border shadow-2xs ${styles[method] || "bg-slate-100 text-slate-700 border-slate-200"}`}>
        {method}
      </span>
    );
  };

  // Render Table View — clean & modern redesign
  if (viewMode === "TABLE") {
    return (
      <div className="space-y-4">
        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="bg-slate-900 text-white px-4 sm:px-5 py-3 rounded-2xl shadow-xl flex items-center justify-between animate-in fade-in slide-in-from-top-2 border border-slate-800">
            <div className="flex items-center gap-3">
              <span className="text-xs sm:text-sm font-bold bg-[#FB1E01] text-white px-2.5 py-1 rounded-xl shadow-xs">
                {selectedIds.length} Selected
              </span>
              <span className="text-xs text-slate-300 hidden sm:inline">
                {selectedIds.length === paginatedTransactions.length ? 'All items on page selected' : `${selectedIds.length} of ${paginatedTransactions.length} items selected`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedIds([])}
                className="px-3 py-1.5 text-xs text-slate-300 hover:text-white font-semibold transition cursor-pointer"
              >
                Deselect
              </button>
              <PermissionGuard permission={PERMISSIONS.PAYMENTS_DELETE}>
                <button
                  onClick={() => setShowBulkDeleteModal(true)}
                  className="px-3.5 py-1.5 bg-[#FB1E01] hover:bg-red-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Selected ({selectedIds.length})</span>
                </button>
              </PermissionGuard>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden animate-slide-in min-h-155 flex flex-col justify-between">
          <div className="overflow-x-auto scrollbar-thin flex-1">
            <table className="w-full text-left border-collapse min-w-160 sm:min-w-full">
              {/* Header */}
              <thead>
                <tr className="border-b-2 border-slate-100 text-xs font-black uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-3 sm:px-4 text-center w-10">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      ref={el => { if (el) el.indeterminate = isIndeterminate; }}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 text-[#FB1E01] focus:ring-[#FB1E01] cursor-pointer"
                      title="Select All"
                    />
                  </th>
                  <th className="py-3.5 px-3 sm:px-4 text-center">Seq No</th>
                  <th className="py-3.5 px-3 sm:px-4 text-left">Category</th>
                  {/* <th className="py-3.5 px-5 hidden md:table-cell">Payment Method</th> */}
                  <th className="py-3.5 px-5 hidden lg:table-cell text-left">Date</th>
                  <th className="py-3.5 px-3 sm:px-4 text-center">Status</th>
                  <th className="py-3.5 px-3 sm:px-4 text-center">Followup</th>
                  <th className="py-3.5 px-3 sm:px-4 text-center">Amount</th>
                  <th className="py-3.5 px-3 sm:px-4 text-center">Actions</th>
                </tr>
              </thead>

              <tbody>
                {paginatedTransactions.map((tx, idx) => {
                  const isCredit = tx.type === "CREDIT";
                  const txId = getTxId(tx);
                  const isSelected = selectedIds.includes(txId);

                  return (
                    <tr
                      key={txId || idx}
                      onClick={() => onSelectTransaction(tx)}
                      className={`border-b border-slate-100 last:border-0 transition-colors cursor-pointer group ${isSelected ? 'bg-red-50/50' : 'hover:bg-slate-50/70'}`}
                    >
                      {/* Checkbox */}
                      <td className="py-4 px-3 sm:px-4 text-center w-10" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(txId)}
                          className="w-4 h-4 rounded border-slate-300 text-[#FB1E01] focus:ring-[#FB1E01] cursor-pointer"
                        />
                      </td>

                      {/* Sequence Number */}
                      <td className="py-4 px-3 sm:px-4 text-center">
                        <span className="text-sm font-bold text-slate-400 group-hover:text-[#FB1E01] transition-colors">
                          {startIndex + idx + 1}
                        </span>
                      </td>

                    {/* Party + Category */}
                    <td className="py-4 px-3 sm:px-4">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5">
                          <span 
                            onClick={(e) => { e.stopPropagation(); onCustomerClick && onCustomerClick(tx); }}
                            className="font-heading text-[15px] font-extrabold text-slate-800 leading-tight hover:text-[#FB1E01] cursor-pointer transition-colors"
                          >
                            {tx.name}
                          </span>
                          {tx.billCount > 1 && (
                            <span className="text-[10px] font-bold bg-blue-50 text-blue-600 border border-blue-100 px-1.5 py-0.5 rounded-md whitespace-nowrap">
                              {tx.billCount} Bills
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Method + Bank — hidden on mobile (Removed per request) */}
                    {/*
                    <td className="py-4 px-5 hidden md:table-cell">
                      <div className="flex items-center gap-2">
                        {getMethodBadge(tx.method)}
                        <span className="text-xs text-slate-500 truncate max-w-25">{tx.bank}</span>
                      </div>
                    </td>
                    */}

                    {/* Date + Time + Aging — hidden on tablet & below */}
                    <td className="py-4 px-5 hidden lg:table-cell">
                      <div className="text-sm font-semibold text-slate-700">{tx.dateGroup}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{tx.time}</div>
                      {tx.agingDays > 0 && (
                        <div className="mt-1 flex items-center">
                          <span className="bg-red-50 text-red-600 border border-red-100 px-1.5 py-0.5 rounded text-[10px] font-bold">Aging: {tx.agingDays}d</span>
                        </div>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-4 px-3 sm:px-4 text-center">
                      {getStatusBadge(tx.status)}
                    </td>

                    {/* Followup Date */}
                    <td className="py-4 px-3 sm:px-4 text-center" onClick={(e) => e.stopPropagation()}>
                      {tx.followupDate ? (
                        (() => {
                          const isDue = tx.followupDateISO ? new Date(tx.followupDateISO) <= new Date() : false;
                          return (
                            <button 
                              onClick={() => onFollowupClick && onFollowupClick(tx)}
                              className={`relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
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
                              {isDue ? <Bell className="w-3 h-3 shrink-0 animate-[wiggle_1s_ease-in-out_infinite]" /> : <CalendarClock className="w-3 h-3 shrink-0" />}
                              <span className="text-[11px] font-bold whitespace-nowrap">{tx.followupDate}</span>
                            </button>
                          );
                        })()
                      ) : (
                        <span className="text-xs text-slate-300 font-medium">—</span>
                      )}
                    </td>

                    {/* Amount */}
                    <td className="py-4 px-3 sm:px-4 text-center">
                      <div className="flex flex-col items-center gap-0.5">
                        <span className={`text-base font-black tracking-tight ${isCredit ? "text-emerald-600" : "text-rose-600"}`}>
                          {formatINR(tx.amount)}
                        </span>
                        {tx.amountPaid > 0 && (
                          <div className="flex flex-col items-end">
                            <span className={`text-[11px] font-bold flex items-center ${tx.amountPaid >= tx.amount ? 'text-emerald-600' : 'text-slate-500'}`}>
                              <span>Paid: {formatINR(tx.amountPaid)}</span>
                              {tx.amount > tx.amountPaid && (
                                <span className="text-rose-500 ml-1.5 border-l border-slate-300 pl-1.5">
                                  Rem: {formatINR(tx.amount - tx.amountPaid)}
                                </span>
                              )}
                            </span>
                            {/* Payment history date removed per request */}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-3 sm:px-4 text-center" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-2">
                        {/* Payment / Mark Paid button — only for non-completed */}
                        {tx.status?.toLowerCase() !== "completed" && tx.status?.toLowerCase() !== "success" && (
                          <PermissionGuard permission={PERMISSIONS.PAYMENTS_EDIT}>
                            <button
                              onClick={(e) => { e.stopPropagation(); onMarkPaid && onMarkPaid(tx); }}
                              className="h-7 px-2.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1 text-[11px] font-bold transition-all cursor-pointer shadow-2xs"
                              title="Pay / Update Payment"
                            >
                              <BadgeIndianRupee className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Pay</span>
                            </button>
                          </PermissionGuard>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); onSelectTransaction(tx); }}
                          className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 inline-flex items-center justify-center transition-all cursor-pointer"
                          title="View"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <PermissionGuard permission={PERMISSIONS.PAYMENTS_EDIT}>
                          <button
                            onClick={(e) => { e.stopPropagation(); onEditRequest && onEditRequest(tx); }}
                            className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 inline-flex items-center justify-center transition-all cursor-pointer"
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </PermissionGuard>
                        <a
                          href={`tel:${tx.phone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="w-7 h-7 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-600 hover:text-blue-800 inline-flex items-center justify-center transition-all cursor-pointer"
                          title="Call Customer"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                        <PermissionGuard permission={PERMISSIONS.PAYMENTS_DELETE}>
                          <button
                            onClick={(e) => { e.stopPropagation(); onDeleteRequest && onDeleteRequest(tx); }}
                            className="w-7 h-7 rounded-lg border border-red-100 bg-red-50 hover:bg-red-100 text-red-500 hover:text-red-700 inline-flex items-center justify-center transition-all cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </PermissionGuard>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Table Footer with Pagination */}
        <div className="bg-slate-50 border-t border-slate-100 px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-slate-500 font-semibold">
            Showing <strong className="text-slate-800 font-bold">{transactions.length > 0 ? startIndex + 1 : 0}</strong>–<strong className="text-slate-800 font-bold">{Math.min(startIndex + pageSize, transactions.length)}</strong> of <strong className="text-slate-800 font-bold">{transactions.length}</strong> transactions
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                disabled={safePage <= 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-slate-700 transition shadow-2xs flex items-center gap-1 cursor-pointer"
                title="Previous Page"
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Prev</span>
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(p => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                  .map((p, idx, arr) => (
                    <React.Fragment key={p}>
                      {idx > 0 && arr[idx - 1] !== p - 1 && (
                        <span className="px-1 text-xs text-slate-400 font-bold">…</span>
                      )}
                      <button
                        onClick={() => setCurrentPage(p)}
                        className={`w-8 h-8 rounded-xl text-xs font-bold transition shadow-2xs cursor-pointer ${
                          safePage === p
                            ? 'bg-[#FB1E01] text-white shadow-[#FB1E01]/20 shadow-sm'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {p}
                      </button>
                    </React.Fragment>
                  ))}
              </div>

              <button
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                className="p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-slate-700 transition shadow-2xs flex items-center gap-1 cursor-pointer"
                title="Next Page"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bulk Delete Modal Dialog */}
      {showBulkDeleteModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-red-100 flex items-center justify-center mb-4">
              <Trash2 className="w-6 h-6 text-red-600" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-2">Delete {selectedIds.length} Transactions</h3>
            <p className="text-sm text-slate-600 mb-5">
              Are you sure you want to delete {selectedIds.length} selected transaction(s)? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowBulkDeleteModal(false)}
                className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmBulkDelete}
                className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Delete ({selectedIds.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  }

  // Render Grouped Card List View ("list ah")
  const groups = {};
  const groupOrder = ["Today", "Yesterday", "12 July 2026"];

  paginatedTransactions.forEach(tx => {
    if (!groups[tx.dateGroup]) {
      groups[tx.dateGroup] = [];
    }
    groups[tx.dateGroup].push(tx);
  });

  const sortedGroupKeys = Object.keys(groups).sort((a, b) => {
    const indexA = groupOrder.indexOf(a);
    const indexB = groupOrder.indexOf(b);
    if (indexA !== -1 && indexB !== -1) return indexA - indexB;
    if (indexA !== -1) return -1;
    if (indexB !== -1) return 1;
    return b.localeCompare(a);
  });

  return (
    <div className="flex flex-col gap-6 animate-slide-in min-h-155 justify-between">
      <div className="flex flex-col gap-8">
        {sortedGroupKeys.map((dateLabel) => {
          const items = groups[dateLabel];
          return (
            <div key={dateLabel} className="flex flex-col gap-3.5">
              <div className="flex justify-between items-center px-2">
                <div className="flex items-center gap-2">
                  <span className="font-heading text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                    {dateLabel}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700 text-[11px] font-bold">
                    {items.length}
                  </span>
                </div>
                <span className="text-xs font-semibold text-slate-400">
                  Sorted by time & volume
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3.5">
                {items.map((tx) => (
                  <TransactionCard 
                    key={tx.id || tx._id} 
                    tx={tx} 
                    onSelect={onSelectTransaction} 
                    onDeleteRequest={onDeleteRequest}
                    onEditRequest={onEditRequest}
                    onMarkPaid={onMarkPaid}
                    onFollowupClick={onFollowupClick}
                    onCustomerClick={onCustomerClick}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Cards View Pagination Footer */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="text-xs sm:text-sm text-slate-500 font-semibold">
          Showing <strong className="text-slate-800 font-bold">{transactions.length > 0 ? startIndex + 1 : 0}</strong>–<strong className="text-slate-800 font-bold">{Math.min(startIndex + pageSize, transactions.length)}</strong> of <strong className="text-slate-800 font-bold">{transactions.length}</strong> transactions
        </div>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              disabled={safePage <= 1}
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              className="p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-slate-700 transition shadow-2xs flex items-center gap-1 cursor-pointer"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Prev</span>
            </button>

            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                .map((p, idx, arr) => (
                  <React.Fragment key={p}>
                    {idx > 0 && arr[idx - 1] !== p - 1 && (
                      <span className="px-1 text-xs text-slate-400 font-bold">…</span>
                    )}
                    <button
                      onClick={() => setCurrentPage(p)}
                      className={`w-8 h-8 rounded-xl text-xs font-bold transition shadow-2xs cursor-pointer ${
                        safePage === p
                          ? 'bg-[#FB1E01] text-white shadow-[#FB1E01]/20 shadow-sm'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {p}
                    </button>
                  </React.Fragment>
                ))}
            </div>

            <button
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              className="p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-slate-700 transition shadow-2xs flex items-center gap-1 cursor-pointer"
              title="Next Page"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
