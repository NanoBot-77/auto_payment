import React, { useState, useEffect, useRef } from 'react';
import { X, Mail, Lock, CheckCircle2, Edit3, Save, Phone, User, Award, Camera, Trash2, Building2, CreditCard, ShieldCheck } from 'lucide-react';
import { authService } from '../services/auth/AuthService';

export default function ProfileModal({ isOpen, onClose }) {
  const [profile, setProfile] = useState(() => {
    const currentUser = authService.getCurrentUser();
    return authService.getUserProfile(currentUser?.email);
  });

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(profile);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      const currentUser = authService.getCurrentUser();
      const userProf = authService.getUserProfile(currentUser?.email);
      setProfile(userProf);
      setFormData(userProf);
      setIsEditing(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    setProfile(formData);
    const currentUser = authService.getCurrentUser();
    authService.saveUserProfile(currentUser?.email, formData);
    setIsEditing(false);
  };

  // Profile Picture Upload Handler ("upload pana profile perfect ha fit ah set agnu")
  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64Url = event.target.result;
      const updated = { ...formData, avatar: base64Url };
      setFormData(updated);
      setProfile(updated);
      const currentUser = authService.getCurrentUser();
      authService.saveUserProfile(currentUser?.email, updated);
    };
    reader.readAsDataURL(file);
  };

  // Profile Picture Delete/Reset Handler ("main profile pictue upload or delete option set panu")
  const handleDeletePhoto = () => {
    const updated = { ...formData, avatar: null };
    setFormData(updated);
    setProfile(updated);
    const currentUser = authService.getCurrentUser();
    authService.saveUserProfile(currentUser?.email, updated);
  };

  const currentAvatarSrc = profile.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(profile.name)}&backgroundColor=f8fafc`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200/90 overflow-y-auto max-h-full transform animate-in zoom-in-95 duration-200 hide-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Hidden File Input for Picture Upload */}
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />

        {/* Simple Clean White Header Row with Edit & Picture Options */}
        <div className="p-4 sm:p-6 pb-4 sm:pb-5 border-b border-slate-100">
          <div className="flex items-start justify-between gap-2.5 sm:gap-4">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
              <div className="relative shrink-0">
                <img
                  src={currentAvatarSrc}
                  alt={profile.name}
                  className="w-13 h-13 sm:w-16 sm:h-16 rounded-2xl bg-slate-50 border border-slate-200/90 object-cover p-0.5 shadow-xs"
                />
                <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 bg-emerald-500 rounded-full border-2 border-white absolute -bottom-1 -right-1 shadow-2xs flex items-center justify-center">
                  <CheckCircle2 className="w-2.5 h-2.5 text-white stroke-3" />
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {isEditing ? (
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleChange("name", e.target.value)}
                      placeholder="Full Name"
                      className="text-sm sm:text-base font-black text-slate-900 px-2 py-1 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#FB1E01] w-full"
                    />
                  ) : (
                    <h3 className="text-sm sm:text-lg font-black text-slate-900 tracking-tight leading-tight">
                      {profile.name}
                    </h3>
                  )}
                  {!isEditing && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase tracking-wider shrink-0">
                      Verified
                    </span>
                  )}
                </div>

                {isEditing ? (
                  <input
                    type="text"
                    value={formData.role}
                    onChange={(e) => handleChange("role", e.target.value)}
                    placeholder="Role / Title"
                    className="text-xs font-bold text-[#FB1E01] px-2 py-1 mt-1 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#FB1E01] w-full"
                  />
                ) : (
                  <p className="text-xs font-bold text-[#FB1E01] mt-0.5 leading-tight">{profile.role}</p>
                )}
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">{profile.merchantId}</p>

                {/* Photo Upload & Delete Action Buttons */}
                {isEditing && (
                  <div className="flex items-center gap-2 mt-2.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#FB1E01]/10 text-slate-700 hover:text-[#FB1E01] text-[11px] font-extrabold border border-slate-200/80 transition-all cursor-pointer"
                      title="Upload new profile photo"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Upload Photo</span>
                    </button>
                    {profile.avatar && (
                      <button
                        type="button"
                        onClick={handleDeletePhoto}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-[11px] font-bold transition-all cursor-pointer"
                        title="Remove custom photo and reset to default avatar"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right Controls: Edit Button & Close Button */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {!isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-slate-100 hover:bg-[#FB1E01]/10 text-slate-700 hover:text-[#FB1E01] border border-slate-200/80 text-xs font-bold transition-all cursor-pointer"
                  title="Edit Profile"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              )}

              <button
                onClick={onClose}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-all cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4 stroke-2" />
              </button>
            </div>
          </div>
        </div>

        {/* Clean Simple Details Section */}
        <div className="p-4 sm:p-6 space-y-4">
          {/* Account Credentials & Details List */}
          <div className="space-y-3.5">
            {/* Email Field */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs pb-3 border-b border-slate-100 gap-1 sm:gap-2">
              <span className="flex items-center gap-2 text-slate-500 font-medium shrink-0">
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Email Address</span>
              </span>
              {isEditing ? (
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  className="font-mono font-bold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 text-left sm:text-right focus:outline-none focus:border-[#FB1E01] w-full sm:w-52"
                />
              ) : (
                <span className="font-bold text-slate-800 font-mono text-left sm:text-right break-all sm:break-normal">{profile.email}</span>
              )}
            </div>

            {/* Phone Field */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs pb-1 gap-1 sm:gap-2">
              <span className="flex items-center gap-2 text-slate-500 font-medium shrink-0">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Contact Number</span>
              </span>
              {isEditing ? (
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => handleChange("phone", e.target.value)}
                  className="font-mono font-bold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 text-left sm:text-right focus:outline-none focus:border-[#FB1E01] w-full sm:w-44"
                />
              ) : (
                <span className="font-bold text-slate-800 font-mono text-left sm:text-right">{profile.phone}</span>
              )}
            </div>

            {/* Commented out as requested: "Settlement Bank, UPI Settlement VPA, 2FA Security Shield command this fields" */}
            {/*
            <div className="flex items-center justify-between text-xs pb-3 border-b border-slate-100">
              <span className="flex items-center gap-2.5 text-slate-500 font-medium shrink-0">
                <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Settlement Bank</span>
              </span>
              {isEditing ? (
                <input
                  type="text"
                  value={formData.bank}
                  onChange={(e) => handleChange("bank", e.target.value)}
                  className="font-bold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 text-right focus:outline-none focus:border-[#FB1E01] w-52"
                />
              ) : (
                <span className="font-bold text-slate-800 truncate max-w-52.5">{profile.bank}</span>
              )}
            </div>

            <div className="flex items-center justify-between text-xs pb-3 border-b border-slate-100">
              <span className="flex items-center gap-2.5 text-slate-500 font-medium shrink-0">
                <CreditCard className="w-4 h-4 text-slate-400 shrink-0" />
                <span>UPI Settlement VPA</span>
              </span>
              {isEditing ? (
                <input
                  type="text"
                  value={formData.vpa}
                  onChange={(e) => handleChange("vpa", e.target.value)}
                  className="font-mono font-bold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 text-right focus:outline-none focus:border-[#FB1E01] w-48"
                />
              ) : (
                <span className="font-bold text-slate-800 font-mono">{profile.vpa}</span>
              )}
            </div>

            <div className="flex items-center justify-between text-xs pt-0.5">
              <span className="flex items-center gap-2.5 text-slate-500 font-medium shrink-0">
                <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                <span>2FA Security Shield</span>
              </span>
              <span className="font-bold text-emerald-600 text-xs">
                Enabled (Biometric/OTP)
              </span>
            </div>
            */}
          </div>
        </div>

        {/* Footer with Save / Cancel Controls when editing */}
        <div className="p-4 px-6 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
          {/*
          <span className="text-[11px] text-slate-400 font-medium">
            {isEditing ? "Editing profile details" : "PCI-DSS Level 1 Encrypted"}
          </span>
          */}

          <div className="flex items-center gap-2">
            {isEditing ? (
              <>
                <button
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#FB1E01] hover:bg-[#df1b01] text-white font-extrabold text-xs rounded-xl shadow-md shadow-[#FB1E01]/25 transition-all cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              </>
            ) : (
              <button
                onClick={onClose}
                className="px-6 py-2 bg-[#FB1E01] hover:bg-[#df1b01] text-white font-extrabold text-xs rounded-xl shadow-md shadow-[#FB1E01]/25 transition-all cursor-pointer"
              >
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
