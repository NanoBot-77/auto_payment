import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Bell, X, Check, User, LogOut, WalletCards,
  CalendarClock, CheckCircle2, Clock, AlertCircle, Car, Truck, Users
} from 'lucide-react';
import { authService } from '../services/auth/AuthService';

export default function Header({
  transactions = [],
  onOpenSearch,
  onQuickSort,
  onExportCsv,
  onOpenAddModal,
  onOpenProfile,
  onManageDrivers,
  onManageVehicles,
  onManageCustomers,
  onLogout,
  onSelectTransaction,           // NEW: open detail drawer from notification click
  extraNotifications = [],       // NEW: follow-up notifications from the hook
}) {
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  const [profile, setProfile] = useState(() => {
    const currentUser = authService.getCurrentUser();
    return authService.getUserProfile(currentUser?.email);
  });

  useEffect(() => {
    const handleProfileUpdate = () => {
      const currentUser = authService.getCurrentUser();
      if (currentUser) {
        setProfile(authService.getUserProfile(currentUser.email));
      }
    };
    handleProfileUpdate();
    window.addEventListener("profile_updated", handleProfileUpdate);
    return () => window.removeEventListener("profile_updated", handleProfileUpdate);
  }, []);

  // ── In-app notification list — only follow-up reminders ──────────────────
  // Starts empty; populated exclusively by the follow-up notification hook
  const [notifications, setNotifications] = useState([]);

  // Merge incoming follow-up notifications (from hook) into local list
  useEffect(() => {
    if (!extraNotifications || extraNotifications.length === 0) return;
    setNotifications((prev) => {
      const existingIds = new Set(prev.map((n) => n.id));
      const fresh = extraNotifications.filter((n) => !existingIds.has(n.id));
      if (fresh.length === 0) return prev;
      return [...fresh, ...prev];
    });
  }, [extraNotifications]);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setIsNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setIsProfileMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = () => setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  const handleClearAll = () => setNotifications([]);
  const handleToggleRead = (id) =>
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));

  const handleNotifClick = useCallback((notif) => {
    handleToggleRead(notif.id);
    if (notif.tx && onSelectTransaction) {
      setIsNotifOpen(false);
      onSelectTransaction(notif.tx);
    }
  }, [onSelectTransaction]);

  // Icon & colour per notification type — unified with site palette (#FB1E01 + slate)
  const getNotifMeta = (type) => {
    switch (type) {
      case 'followup':  return { icon: <CalendarClock className="w-4 h-4" />, bg: 'bg-[#FB1E01]/10', text: 'text-[#FB1E01]', dot: 'bg-[#FB1E01]' };
      case 'success':   return { icon: <CheckCircle2 className="w-4 h-4" />, bg: 'bg-[#FB1E01]/10', text: 'text-[#FB1E01]', dot: 'bg-[#FB1E01]' };
      case 'warning':   return { icon: <Clock className="w-4 h-4" />, bg: 'bg-slate-100', text: 'text-slate-600', dot: 'bg-slate-500' };
      case 'shield':    return { icon: <ShieldCheck className="w-4 h-4" />, bg: 'bg-slate-100', text: 'text-slate-600', dot: 'bg-slate-400' };
      default:          return { icon: <Info className="w-4 h-4" />, bg: 'bg-slate-100', text: 'text-slate-500', dot: 'bg-slate-400' };
    }
  };

  // Sort: unread first, then by createdAt descending
  const sortedNotifs = [...notifications].sort((a, b) => {
    if (a.read !== b.read) return a.read ? 1 : -1;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  return (
    <header className="bg-white border border-slate-200/90 rounded-2xl px-4 py-3 sm:px-5 sm:py-4 mb-4 sm:mb-5 shadow-xs flex flex-row items-center justify-between gap-3 relative z-30">
      {/* Brand */}
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-[#FB1E01] text-white flex items-center justify-center shadow-md shadow-[#FB1E01]/25 shrink-0 group">
          <WalletCards className="w-6 h-6 stroke-2 group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300" />
        </div>
        <div>
          <h1 className="text-2xl md:text-[26px] font-extrabold text-slate-900 tracking-tight leading-none">
            Followup
          </h1>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2.5 shrink-0">

        {/* ── Profile Avatar ──────────────────────────────────────────────── */}
        <div className="relative shrink-0" ref={profileRef}>
          <button
            onClick={() => { setIsProfileMenuOpen(!isProfileMenuOpen); setIsNotifOpen(false); }}
            title="Profile"
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full p-0.5 border-2 transition-all shadow-xs hover:shadow-sm cursor-pointer relative group flex items-center justify-center ${
              isProfileMenuOpen
                ? 'border-[#FB1E01] ring-4 ring-[#FB1E01]/10 bg-white scale-105'
                : 'border-slate-200 hover:border-[#FB1E01] bg-slate-50 hover:bg-white'
            }`}
          >
            <img
              src={profile.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(profile.name)}&backgroundColor=f8fafc`}
              alt="User Profile"
              className="w-full h-full rounded-full object-cover group-hover:scale-105 transition-transform"
            />
            <span className="w-3 h-3 bg-emerald-500 rounded-full border-2 border-white absolute bottom-0 right-0 shadow-2xs" />
          </button>

          {/* Profile Dropdown */}
          {isProfileMenuOpen && (
            <div className="absolute right-0 mt-3 w-64 bg-white border border-slate-200/90 rounded-2xl shadow-xl z-50 overflow-hidden"
              style={{ animation: 'slideDown 0.15s ease-out' }}
            >
              <div className="p-4 bg-[#FB1E01] text-white">
                <div className="flex items-center gap-3">
                  <img
                    src={profile.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(profile.name)}&backgroundColor=f8fafc`}
                    alt={profile.name}
                    className="w-10 h-10 rounded-full bg-white p-0.5 border border-white/80 object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-extrabold tracking-tight truncate leading-tight">{profile.name}</h4>
                    <p className="text-[11px] text-white/90 font-bold truncate mt-0.5">{profile.role}</p>
                    <p className="text-[10px] text-white/75 truncate font-mono">{profile.email}</p>
                  </div>
                </div>
              </div>

              <div className="p-2 space-y-1 bg-white">
                <button
                  onClick={() => { setIsProfileMenuOpen(false); if (onOpenProfile) onOpenProfile(); }}
                  className="w-full px-3 py-2 rounded-xl text-left flex items-center gap-3 text-xs font-bold text-slate-700 hover:text-[#FB1E01] hover:bg-slate-50 transition-all cursor-pointer group"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-[#FB1E01]/10 text-slate-600 group-hover:text-[#FB1E01] flex items-center justify-center transition-colors shrink-0">
                    <User className="w-4 h-4 stroke-2" />
                  </div>
                  <div className="flex flex-col">
                    <span>View Profile</span>
                    <span className="text-[10px] text-slate-400 font-medium">Account & gateway info</span>
                  </div>
                </button>

                {profile?.role !== 'Driver' && (
                  <>
                    <button
                      onClick={() => { setIsProfileMenuOpen(false); if (onManageDrivers) onManageDrivers(); }}
                      className="w-full px-3 py-2 rounded-xl text-left flex items-center gap-3 text-xs font-bold text-slate-700 hover:text-[#FB1E01] hover:bg-slate-50 transition-all cursor-pointer group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-[#FB1E01]/10 text-slate-600 group-hover:text-[#FB1E01] flex items-center justify-center transition-colors shrink-0">
                        <Truck className="w-4 h-4 stroke-2" />
                      </div>
                      <div className="flex flex-col">
                        <span>Manage Drivers</span>
                        <span className="text-[10px] text-slate-400 font-medium">View and add drivers</span>
                      </div>
                    </button>

                    <button
                      onClick={() => { setIsProfileMenuOpen(false); if (onManageVehicles) onManageVehicles(); }}
                      className="w-full px-3 py-2 rounded-xl text-left flex items-center gap-3 text-xs font-bold text-slate-700 hover:text-[#FB1E01] hover:bg-slate-50 transition-all cursor-pointer group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-[#FB1E01]/10 text-slate-600 group-hover:text-[#FB1E01] flex items-center justify-center transition-colors shrink-0">
                        <Car className="w-4 h-4 stroke-2" />
                      </div>
                      <div className="flex flex-col">
                        <span>Manage Vehicles</span>
                        <span className="text-[10px] text-slate-400 font-medium">View and add vehicles</span>
                      </div>
                    </button>
                  </>
                )}

                {profile?.role !== 'Driver' && (
                  <button
                    onClick={() => { setIsProfileMenuOpen(false); if (onManageCustomers) onManageCustomers(); }}
                    className="w-full px-3 py-2 rounded-xl text-left flex items-center gap-3 text-xs font-bold text-slate-700 hover:text-[#FB1E01] hover:bg-slate-50 transition-all cursor-pointer group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-[#FB1E01]/10 text-slate-600 group-hover:text-[#FB1E01] flex items-center justify-center transition-colors shrink-0">
                      <Users className="w-4 h-4 stroke-2" />
                    </div>
                    <div className="flex flex-col">
                      <span>Manage Customers</span>
                      <span className="text-[10px] text-slate-400 font-medium">View and add customers</span>
                    </div>
                  </button>
                )}

                <div className="h-px bg-slate-100 my-1" />

                <button
                  onClick={() => { setIsProfileMenuOpen(false); if (onLogout) onLogout(); }}
                  className="w-full px-3 py-2 rounded-xl text-left flex items-center gap-3 text-xs font-bold text-red-600 hover:bg-red-50 transition-all cursor-pointer group"
                >
                  <div className="w-8 h-8 rounded-lg bg-red-50 group-hover:bg-red-100 text-red-600 flex items-center justify-center transition-colors shrink-0">
                    <LogOut className="w-4 h-4 stroke-2" />
                  </div>
                  <div className="flex flex-col">
                    <span>Logout</span>
                    <span className="text-[10px] text-red-400 font-medium">Return to login screen</span>
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Keyframe for dropdown slide-in animation */}
      <style>{`
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-8px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0)   scale(1); }
        }
        @keyframes wiggle {
          0%,100% { transform: rotate(0deg); }
          20%     { transform: rotate(-15deg); }
          40%     { transform: rotate(15deg); }
          60%     { transform: rotate(-10deg); }
          80%     { transform: rotate(10deg); }
        }
      `}</style>
    </header>
  );
}
