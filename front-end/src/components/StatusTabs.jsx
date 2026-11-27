import React from 'react';
import { Calendar, PieChart, CheckCircle2, Clock, LayoutGrid, Table2, LayoutList, AlertCircle, Star } from 'lucide-react';

export default function StatusTabs({ currentTab, onTabChange, visibleCount, viewMode, onViewModeChange }) {
  const tabs = [
    { id: "ALL",       label: "All",       icon: LayoutGrid,   color: "text-slate-500"   },
    { id: "TODAY",     label: "Today",     icon: Calendar,     color: "text-blue-500"    },
    { id: "OVERDUE",   label: "Overdue",   icon: AlertCircle,  color: "text-red-500"     },
    { id: "PARTIAL",   label: "Partial",   icon: PieChart,     color: "text-purple-500"  },
    { id: "PENDING",   label: "Pending",   icon: Clock,        color: "text-amber-500"   },
    { id: "COMPLETED", label: "Completed", icon: CheckCircle2, color: "text-emerald-500" },
  ];

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 sm:mb-5 w-full">
      {/* Status Filter Tabs — Horizontal scroll on mobile without breaking page width */}
      <div className="w-full sm:w-auto overflow-x-auto scrollbar-none pb-1 -mb-1">
        <div className="flex items-center gap-1.5 w-max">
          {tabs.map(({ id, label, icon: Icon, color }) => {
            const active = currentTab === id;
            return (
              <button
                key={id}
                onClick={() => onTabChange(id)}
                className={`inline-flex items-center gap-1.5 h-9 px-3 sm:px-3.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-all border shrink-0 ${
                  active
                    ? "bg-[#FB1E01] border-[#FB1E01] text-white shadow-sm shadow-[#FB1E01]/20"
                    : "bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-800"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 stroke-2 shrink-0 ${active ? "text-white" : color}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: View toggle + count */}
      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 w-full sm:w-auto mt-1 sm:mt-0">
        {/* View Switcher */}
        {onViewModeChange && (
          <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200/80">
            <button
              onClick={() => onViewModeChange("TABLE")}
              title="Table View"
              className={`h-8 px-2.5 sm:px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === "TABLE" ? "bg-white text-slate-900 shadow-xs" : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <Table2 className="w-3.5 h-3.5 text-[#FB1E01]" />
              <span className="hidden sm:inline">Table</span>
            </button>
            <button
              onClick={() => onViewModeChange("LIST")}
              title="List View"
              className={`h-8 px-2.5 sm:px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === "LIST" ? "bg-white text-slate-900 shadow-xs" : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <LayoutList className="w-3.5 h-3.5 text-[#FB1E01]" />
              <span className="hidden sm:inline">Cards</span>
            </button>
          </div>
        )}

        {/* Record Count */}
        <div className="h-9 px-3 sm:px-3.5 bg-white border border-slate-200 rounded-xl flex items-center text-xs sm:text-sm font-bold text-slate-600 shrink-0 whitespace-nowrap">
          <span className="text-[#FB1E01] font-extrabold mr-1">{visibleCount}</span>
          <span>Records</span>
        </div>
      </div>
    </div>
  );
}
