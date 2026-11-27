import React, { useState } from 'react';
import { X, Plus, Trash2, Car, User } from 'lucide-react';

export default function ManageEntitiesModal({ isOpen, onClose, type, data = [], onAdd, onDelete }) {
  const [newValue, setNewValue] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const isVehicle = type === "Vehicles";
  const Icon = isVehicle ? Car : User;
  const title = isVehicle ? "Manage Vehicles" : "Manage Drivers";
  const placeholder = isVehicle ? "Enter new vehicle number..." : "Enter new driver name...";

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newValue.trim()) return;
    setIsSubmitting(true);
    await onAdd(newValue.trim());
    setNewValue("");
    setIsSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-md w-full flex flex-col shadow-2xl border border-slate-200/90 relative animate-in zoom-in-95 duration-200 overflow-hidden max-h-[80vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FB1E01]/10 text-[#FB1E01] flex items-center justify-center">
              <Icon className="w-5 h-5 stroke-2" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 leading-tight">{title}</h3>
              <p className="text-xs text-slate-500">Add or view your {type.toLowerCase()}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-2 bg-slate-50/50">
          {data.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm font-medium">
              No {type.toLowerCase()} found.
            </div>
          ) : (
            data.map((item, idx) => (
              <div key={item._id || item.id || idx} className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl shadow-2xs">
                <span className="text-sm font-bold text-slate-800">
                  {isVehicle ? item.vehicleNumber : item.name}
                </span>
                {onDelete && (
                  <button
                    onClick={() => onDelete(item._id || item.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {/* Add Form */}
        <div className="p-5 border-t border-slate-100 bg-white shrink-0">
          <form onSubmit={handleAdd} className="flex gap-2">
            <input
              type="text"
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              placeholder={placeholder}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900 focus:bg-white focus:border-[#FB1E01] focus:ring-2 focus:ring-[#FB1E01]/20 outline-none"
            />
            <button
              type="submit"
              disabled={isSubmitting || !newValue.trim()}
              className="px-4 py-2.5 bg-[#FB1E01] hover:bg-[#e01b01] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold rounded-xl shadow-md shadow-[#FB1E01]/25 transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Add</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
