import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, User, Save, Edit2 } from 'lucide-react';

export default function ManageDriversModal({ isOpen, onClose, drivers = [], onAdd, onUpdate, onDelete }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    licenseNumber: "",
    merchantId: ""
  });

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      password: "",
      phone: "",
      licenseNumber: "",
      merchantId: ""
    });
    setEditingId(null);
  };

  const handleEdit = (driver) => {
    setEditingId(driver._id || driver.id);
    setFormData({
      name: driver.name || "",
      email: driver.email || "",
      password: "", // do not show password, but allow updating it if typed
      phone: driver.phone || "",
      licenseNumber: driver.licenseNumber || "",
      merchantId: driver.merchantId || ""
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim()) return;

    setIsSubmitting(true);
    try {
      if (editingId) {
        const updateData = { ...formData };
        if (!updateData.password) delete updateData.password; // only update password if provided
        await onUpdate(editingId, updateData);
      } else {
        await onAdd(formData);
      }
      resetForm();
    } catch (err) {
      console.error(err);
    }
    setIsSubmitting(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-2xl w-full flex flex-col shadow-2xl border border-slate-200/90 relative animate-in zoom-in-95 duration-200 overflow-hidden max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FB1E01]/10 text-[#FB1E01] flex items-center justify-center">
              <User className="w-5 h-5 stroke-2" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 leading-tight">Manage Drivers</h3>
              <p className="text-xs text-slate-500">Full control over driver records</p>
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

        <div className="flex flex-col md:flex-row flex-1 overflow-hidden min-h-100">
          {/* Driver List (Sidebar) */}
          <div className="w-full md:w-1/2 border-r border-slate-100 flex flex-col bg-slate-50/50">
            <div className="p-4 border-b border-slate-100 bg-white">
              <h4 className="text-sm font-bold text-slate-800">Existing Drivers</h4>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {drivers.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-sm font-medium">
                  No drivers found.
                </div>
              ) : (
                drivers.map((driver, idx) => {
                  const id = driver._id || driver.id;
                  const isEditing = editingId === id;
                  return (
                    <div 
                      key={id || idx} 
                      className={`flex flex-col p-3 border rounded-xl shadow-2xs transition-colors ${isEditing ? 'bg-red-50/50 border-[#FB1E01]/30' : 'bg-white border-slate-200'}`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-sm font-bold text-slate-800 block">
                            {driver.name}
                          </span>
                          <span className="text-xs text-slate-500 block">{driver.email}</span>
                          <span className="text-xs text-slate-500 block">{driver.phone}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleEdit(driver)}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${isEditing ? 'text-[#FB1E01] bg-[#FB1E01]/10' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'}`}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          {onDelete && (
                            <button
                              onClick={() => onDelete(id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Edit/Add Form (Main Panel) */}
          <div className="w-full md:w-1/2 flex flex-col bg-white overflow-y-auto">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-800">
                {editingId ? "Edit Driver" : "Add New Driver"}
              </h4>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-[#FB1E01] font-bold hover:underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>
            
            <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-[#FB1E01] focus:ring-2 focus:ring-[#FB1E01]/20 outline-none transition-all"
                  placeholder="John Doe"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-[#FB1E01] focus:ring-2 focus:ring-[#FB1E01]/20 outline-none transition-all"
                  placeholder="driver@example.com"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Phone *</label>
                <input
                  type="text"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-[#FB1E01] focus:ring-2 focus:ring-[#FB1E01]/20 outline-none transition-all"
                  placeholder="9876543210"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Password {editingId ? "(Leave blank to keep current)" : "*"}
                </label>
                <input
                  type="password"
                  required={!editingId}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-[#FB1E01] focus:ring-2 focus:ring-[#FB1E01]/20 outline-none transition-all"
                  placeholder="••••••••"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">License No.</label>
                  <input
                    type="text"
                    value={formData.licenseNumber}
                    onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-[#FB1E01] focus:ring-2 focus:ring-[#FB1E01]/20 outline-none transition-all"
                    placeholder="DL-XXXX"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Merchant ID</label>
                  <input
                    type="text"
                    value={formData.merchantId}
                    onChange={(e) => setFormData({ ...formData, merchantId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-[#FB1E01] focus:ring-2 focus:ring-[#FB1E01]/20 outline-none transition-all"
                    placeholder="M-XXXX"
                  />
                </div>
              </div>

              <div className="mt-2 pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 bg-[#FB1E01] hover:bg-[#e01b01] disabled:opacity-50 text-white text-sm font-bold rounded-xl shadow-md shadow-[#FB1E01]/25 transition-all flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : editingId ? (
                    <>
                      <Save className="w-4 h-4 stroke-[3]" />
                      <span>Save Changes</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 stroke-[3]" />
                      <span>Add Driver</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
}
