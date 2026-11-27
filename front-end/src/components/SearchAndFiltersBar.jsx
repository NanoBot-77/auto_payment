import React from 'react';
import { Search, XCircle, SlidersHorizontal, Plus } from 'lucide-react';
import PermissionGuard from './PermissionGuard';
import { PERMISSIONS } from '../services/auth/AuthService';

export default function SearchAndFiltersBar({
  searchQuery,
  onSearchChange,
  onClearSearch,
  onOpenFilters,
  activeFilterCount,
  searchInputRef,
  onOpenAddModal
}) {
  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 mb-4 sm:mb-5">
      {/* Search — full width on mobile, flex-1 on desktop */}
      <div className="relative flex-1 flex items-center group min-w-0">
        <Search className="absolute left-3.5 w-4 h-4 text-slate-400 group-focus-within:text-[#FB1E01] transition-colors pointer-events-none shrink-0" />
        <input
          ref={searchInputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by name, Invoice ID..."
          className="w-full h-10 sm:h-11 pl-10 pr-9 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#FB1E01] focus:ring-2 focus:ring-[#FB1E01]/10 transition-all"
        />
        {searchQuery.length > 0 && (
          <button
            onClick={onClearSearch}
            className="absolute right-3 text-slate-400 hover:text-[#FB1E01] transition-colors cursor-pointer"
          >
            <XCircle className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Buttons row — always side-by-side, both grow equally on mobile */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Filters */}
        <button
          onClick={onOpenFilters}
          className="relative flex-1 sm:flex-none h-10 sm:h-11 px-4 bg-white border border-slate-200 hover:border-[#FB1E01]/50 text-slate-600 hover:text-[#FB1E01] text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
        >
          <SlidersHorizontal className="w-4 h-4 shrink-0" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-[#FB1E01] text-white text-[10px] font-black rounded-full flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* New Transaction */}
        {onOpenAddModal && (
          <PermissionGuard permission={PERMISSIONS.PAYMENTS_CREATE}>
            <button
              onClick={onOpenAddModal}
              className="flex-1 sm:flex-none h-10 sm:h-11 px-4 sm:px-5 bg-[#FB1E01] hover:bg-[#df1b01] text-white text-sm font-bold rounded-xl inline-flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-sm shadow-[#FB1E01]/20"
            >
              <Plus className="w-4 h-4 stroke-2 shrink-0" />
              <span className="whitespace-nowrap">New Transaction</span>
            </button>
          </PermissionGuard>
        )}
      </div>
    </div>
  );
}
