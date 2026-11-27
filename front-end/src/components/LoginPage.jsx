import React, { useState } from 'react';
import { WalletCards, ShieldCheck, Lock, Mail, ArrowRight, Eye, EyeOff, CheckCircle2, X, KeyRound, Check } from 'lucide-react';
import { authService } from '../services/auth/AuthService';
import { apiService } from '../services/apiService';

export default function LoginPage({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState(""); 
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // Change Password Modal State
  const [isChangePassOpen, setIsChangePassOpen] = useState(false);
  const [cpEmail, setCpEmail] = useState("");
  const [cpOldPassword, setCpOldPassword] = useState("");
  const [cpNewPassword, setCpNewPassword] = useState("");
  const [cpConfirmPassword, setCpConfirmPassword] = useState("");

  const [cpShowOld, setCpShowOld] = useState(false);
  const [cpShowNew, setCpShowNew] = useState(false);
  const [cpShowConfirm, setCpShowConfirm] = useState(false);

  const [cpError, setCpError] = useState("");
  const [cpSuccess, setCpSuccess] = useState("");
  const [cpIsSubmitting, setCpIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    setError("");
    setIsLoading(true);

    try {
      const user = await apiService.login({ email, password });
      authService.login(user);
      if (onLogin) onLogin();
    } catch (err) {
      setError(err.message || "Failed to login. Please check credentials.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChangePassword = () => {
    setCpEmail(email.trim() || "superadmin@azerotech.com");
    setCpOldPassword("");
    setCpNewPassword("");
    setCpConfirmPassword("");
    setCpError("");
    setCpSuccess("");
    setIsChangePassOpen(true);
  };

  const handlePassChangeSubmit = (e) => {
    e.preventDefault();
    setCpError("");
    setCpSuccess("");

    if (!cpEmail.trim()) {
      setCpError("Please enter your User ID / Email!");
      return;
    }
    if (!cpOldPassword) {
      setCpError("Please enter your Old Password!");
      return;
    }
    if (!cpNewPassword) {
      setCpError("Please enter your New Password!");
      return;
    }
    if (cpNewPassword !== cpConfirmPassword) {
      setCpError("New Password and Confirm Password do not match!");
      return;
    }

    setCpIsSubmitting(true);
    setTimeout(() => {
      setCpIsSubmitting(false);
      const res = authService.changePassword(cpEmail, cpOldPassword, cpNewPassword);
      if (!res.success) {
        setCpError(res.error);
      } else {
        setCpSuccess("Password updated successfully!");
        setEmail(cpEmail.trim().toLowerCase());
        setPassword(cpNewPassword);
        setTimeout(() => {
          setIsChangePassOpen(false);
          setCpSuccess("");
        }, 1200);
      }
    }, 400);
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden font-sans">
      {/* Subtle background accent glow */}
      <div className="absolute -top-32 -right-32 w-96 h-96 bg-[#FB1E01]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-[#FB1E01]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-md w-full relative z-10 animate-in fade-in zoom-in-95 duration-300">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#FB1E01] text-white shadow-xl shadow-[#FB1E01]/30 ring-4 ring-[#FB1E01]/10 mb-4 relative group">
            <WalletCards className="w-8 h-8 transform group-hover:scale-110 group-hover:-rotate-3 transition-all duration-300 stroke-2" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Followup Login</h1>
        </div>

        {/* Login Card - Simple White & #FB1E01 */}
        <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xl shadow-slate-200/50">
          <div className="mb-6">
            <h2 className="text-xl font-extrabold text-slate-900 leading-tight">Account Login</h2>
            <p className="text-xs text-slate-500 mt-1">Please sign in with your registered credentials.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4.5">
            {/* Email / User ID Input */}
            <div>
              <label className="flex items-center justify-between text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                <span>User ID</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4.5 h-4.5" />
                </div>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(""); }}
                  placeholder="User ID"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900 focus:bg-white focus:border-[#FB1E01] focus:ring-2 focus:ring-[#FB1E01]/20 transition-all outline-none"
                />
              </div>
            </div>

            {/* Password Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                  <span>Password</span>
                </label>
                <button
                  type="button"
                  onClick={handleOpenChangePassword}
                  className="text-[11px] font-bold text-[#FB1E01] hover:underline transition-colors cursor-pointer"
                >
                  Change Password?
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4.5 h-4.5" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(""); }}
                  placeholder="Password"
                  className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900 focus:bg-white focus:border-[#FB1E01] focus:ring-2 focus:ring-[#FB1E01]/20 transition-all outline-none font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="text-sm font-semibold text-[#FB1E01] bg-red-50 p-2.5 rounded-xl border border-red-100 text-center animate-in fade-in slide-in-from-top-1">
                {error}
              </div>
            )}

            {/* Submit Sign In Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 bg-[#FB1E01] hover:bg-[#e01b01] text-white font-extrabold text-sm rounded-xl shadow-lg shadow-[#FB1E01]/30 hover:shadow-xl hover:shadow-[#FB1E01]/40 transition-all duration-300 transform hover:-translate-y-0.5 active:scale-95 flex items-center justify-center gap-2 cursor-pointer mt-3"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4.5 h-4.5 stroke-2" />
                </>
              )}
            </button>
          </form>
          
          {/* Demo Accounts Credentials Box (Commented Out) */}
          {/*
          <div className="mt-4 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 space-y-2">
            <p className="font-bold text-slate-800">Demo Accounts Credentials:</p>
            <div className="space-y-1.5 font-mono text-[11px]">
              {Object.keys(MOCK_USERS).map((userEmail) => {
                const effectivePass = authService.getUserPassword(userEmail);
                return (
                  <div key={userEmail} className="flex justify-between items-center bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 shadow-2xs">
                    <span className="font-semibold text-slate-800">{userEmail}</span>
                    <span className="text-[#FB1E01] font-bold bg-red-50 px-2 py-0.5 rounded border border-red-100">{effectivePass}</span>
                  </div>
                );
              })}
            </div>
          </div>
          */}
        </div>
      </div>

      {/* ── Change Password Modal ────────────────────────────────────────── */}
      {isChangePassOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200/90 relative animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FB1E01]/10 text-[#FB1E01] flex items-center justify-center font-bold">
                  <KeyRound className="w-5 h-5 stroke-2" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 leading-tight">Change Password</h3>
                  <p className="text-xs text-slate-500">Update your security password</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsChangePassOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Change Password Form */}
            <form onSubmit={handlePassChangeSubmit} className="space-y-3.5 pt-4">
              {/* User ID / Email */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  User ID / Email
                </label>
                <input
                  type="text"
                  required
                  value={cpEmail}
                  onChange={(e) => setCpEmail(e.target.value)}
                  placeholder="e.g. superadmin@azerotech.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 focus:bg-white focus:border-[#FB1E01] focus:ring-2 focus:ring-[#FB1E01]/20 outline-none"
                />
              </div>

              {/* Old Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Old Password
                </label>
                <div className="relative">
                  <input
                    type={cpShowOld ? "text" : "password"}
                    required
                    value={cpOldPassword}
                    onChange={(e) => setCpOldPassword(e.target.value)}
                    placeholder="Enter old password"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 focus:bg-white focus:border-[#FB1E01] focus:ring-2 focus:ring-[#FB1E01]/20 outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setCpShowOld(!cpShowOld)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {cpShowOld ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={cpShowNew ? "text" : "password"}
                    required
                    value={cpNewPassword}
                    onChange={(e) => setCpNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 focus:bg-white focus:border-[#FB1E01] focus:ring-2 focus:ring-[#FB1E01]/20 outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setCpShowNew(!cpShowNew)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {cpShowNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={cpShowConfirm ? "text" : "password"}
                    required
                    value={cpConfirmPassword}
                    onChange={(e) => setCpConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 focus:bg-white focus:border-[#FB1E01] focus:ring-2 focus:ring-[#FB1E01]/20 outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setCpShowConfirm(!cpShowConfirm)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {cpShowConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Error Alert */}
              {cpError && (
                <div className="text-xs font-semibold text-[#FB1E01] bg-red-50 p-2.5 rounded-xl border border-red-100 text-center animate-in fade-in">
                  {cpError}
                </div>
              )}

              {/* Success Alert */}
              {cpSuccess && (
                <div className="text-xs font-extrabold text-emerald-700 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200 text-center flex items-center justify-center gap-1.5 animate-in fade-in">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>{cpSuccess}</span>
                </div>
              )}

              {/* Form Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsChangePassOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={cpIsSubmitting}
                  className="px-5 py-2 bg-[#FB1E01] hover:bg-[#e01b01] text-white text-xs font-extrabold rounded-xl shadow-md shadow-[#FB1E01]/25 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  {cpIsSubmitting ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <span>Update Password</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
