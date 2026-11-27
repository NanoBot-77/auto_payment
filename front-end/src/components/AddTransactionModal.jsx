import React, { useState, useEffect, useRef, useMemo } from 'react';
import { X, Check, IndianRupee, UploadCloud, FileText, Trash2, Paperclip, Eye, Image as ImageIcon, Calendar, Clock, BookUser, Smartphone, Search, Users, Phone, ChevronRight } from 'lucide-react';
import { toInputDate, toDisplayDate, toInputTime } from '../data/mockTransactions';
import { authService, ROLES } from '../services/auth/AuthService';


export default function AddTransactionModal({ isOpen, modalType = 'normal', onClose, onAddTransaction, onUpdateTransaction, initialData, transactions = [], customers = [], drivers = [], vehicles = [], onAddCustomer, onAddDriver, onAddVehicle }) {
  const currentUser = authService.getCurrentUser();
  const isDriver = currentUser?.role === ROLES.DRIVER;
  const isSuperAdmin = currentUser?.role === ROLES.SUPER_ADMIN;


  const getTodayDate = () => {
    const today = new Date();
    return new Date(today.getTime() - (today.getTimezoneOffset() * 60000))
      .toISOString()
      .split("T")[0];
  };

  const getInitialFormState = () => ({
    type: "CREDIT",
    status: "Pending",
    name: "",
    amount: "",
    method: "UPI",
    bank: "Default",
    category: "",
    phone: "",
    billDate: getTodayDate(),
    followupDate: null,
    followupTime: null,
    vehicle: "",
    driver: isDriver ? currentUser?.name || "" : "",
    from: "",
    fromKms: "",
    to: "",
    toKms: ""
  });

  const [formData, setFormData] = useState(getInitialFormState());
  const [errors, setErrors] = useState({});
  const [customerFound, setCustomerFound] = useState(false);

  const [isAddingVehicle, setIsAddingVehicle] = useState(false);
  const [newVehicleNumber, setNewVehicleNumber] = useState("");
  const [isAddingDriver, setIsAddingDriver] = useState(false);
  const [newDriverName, setNewDriverName] = useState("");

  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [showContactPicker, setShowContactPicker] = useState(false);
  const [contactSearch, setContactSearch] = useState("");
  const phoneWrapperRef = useRef(null);

  // Check if native Web Contact Picker API is supported in this browser/device
  const isNativeContactSupported = typeof navigator !== 'undefined' && 'contacts' in navigator && typeof navigator.contacts?.select === 'function';

  // Helper to clean phone numbers (extract 10-digit mobile)
  const sanitizePhone = (raw) => {
    if (!raw) return "";
    const digits = String(raw).replace(/\D/g, "");
    if (digits.length === 12 && digits.startsWith("91")) {
      return digits.slice(2);
    }
    if (digits.length === 11 && digits.startsWith("0")) {
      return digits.slice(1);
    }
    if (digits.length > 10) {
      return digits.slice(-10);
    }
    return digits;
  };

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (phoneWrapperRef.current && !phoneWrapperRef.current.contains(e.target)) {
        setShowCustomerDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Aggregated directory of all saved customers and previous transaction contacts
  const allContactsDirectory = useMemo(() => {
    const map = new Map();
    customers?.forEach(c => {
      const cleanP = sanitizePhone(c.phone);
      if (cleanP && !map.has(cleanP)) {
        map.set(cleanP, {
          id: c._id || c.id,
          name: c.name || "Customer",
          phone: cleanP,
          source: "Customer"
        });
      }
    });

    transactions?.forEach(t => {
      const cleanP = sanitizePhone(t.phone);
      if (cleanP && !map.has(cleanP)) {
        map.set(cleanP, {
          id: t.customerId || t.id,
          name: t.name || "Customer",
          phone: cleanP,
          source: "Recent Transaction"
        });
      }
    });

    return Array.from(map.values());
  }, [customers, transactions]);

  const filteredDirectoryContacts = useMemo(() => {
    if (!contactSearch.trim()) return allContactsDirectory;
    const q = contactSearch.toLowerCase().trim();
    return allContactsDirectory.filter(c => 
      c.name.toLowerCase().includes(q) || c.phone.includes(q)
    );
  }, [allContactsDirectory, contactSearch]);

  const handlePickNativeContact = async () => {
    if (isNativeContactSupported) {
      try {
        const contacts = await navigator.contacts.select(['name', 'tel'], { multiple: false });
        if (contacts && contacts.length > 0) {
          const picked = contacts[0];
          const rawTel = (picked.tel && picked.tel.length > 0) ? picked.tel[0] : "";
          const rawName = (picked.name && picked.name.length > 0) ? picked.name[0] : "";
          const cleanedPhone = sanitizePhone(rawTel);

          if (cleanedPhone) {
            const existingCustomer = customers?.find(c => sanitizePhone(c.phone) === cleanedPhone);
            const existingTx = transactions?.find(t => sanitizePhone(t.phone) === cleanedPhone);
            const isExisting = !!(existingCustomer || existingTx);
            const finalName = existingCustomer?.name || existingTx?.name || rawName || formData.name;

            setFormData(prev => ({
              ...prev,
              phone: cleanedPhone,
              name: finalName
            }));
            setCustomerFound(isExisting);
            setErrors(prev => ({ ...prev, phone: "", name: "" }));
            setShowContactPicker(false);
          }
        }
      } catch (err) {
        console.log("Native contact selection cancelled or failed:", err);
      }
    } else {
      setShowContactPicker(true);
    }
  };

  const handleSelectContactItem = (contact) => {
    setFormData(prev => ({
      ...prev,
      phone: contact.phone,
      name: contact.name
    }));
    setCustomerFound(true);
    setErrors(prev => ({ ...prev, phone: "", name: "" }));
    setShowContactPicker(false);
    setShowCustomerDropdown(false);
  };

  const filteredCustomers = useMemo(() => {
    if (!formData.phone || formData.phone.length < 1) return [];
    const searchStr = formData.phone;

    const all = [];
    const seen = new Set();

    customers?.forEach(c => {
      const p = sanitizePhone(c.phone);
      if (p && !seen.has(p)) {
        seen.add(p);
        all.push({ name: c.name, phone: p });
      }
    });

    transactions?.forEach(t => {
      const p = sanitizePhone(t.phone);
      if (p && !seen.has(p)) {
        seen.add(p);
        all.push({ name: t.name, phone: p });
      }
    });

    return all.filter(c => c.phone.includes(searchStr)).slice(0, 5);
  }, [formData.phone, customers, transactions]);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        const rawFollowupDate = initialData.followUpDate || initialData.followupDateISO || initialData.followupDate;
        const rawFollowupTime = initialData.followUpTime || initialData.followupDateISO || initialData.followupDate;

        setFormData({
            type: initialData.type || "CREDIT",
            status: initialData.status || "Pending",
            name: initialData.name || "",
            amount: initialData.amount || "",
            method: initialData.method || "UPI",
            bank: initialData.bank || "Default",
            category: initialData.category || "",
            phone: initialData.phone || "",
            billDate: toInputDate(initialData.billDate) || getTodayDate(),
            followupDate: toInputDate(rawFollowupDate) || null,
            followupTime: toInputTime(rawFollowupTime) || null,
            vehicle: initialData.vehicle || "",
            driver: initialData.driver || "",
            from: initialData.from || "",
            fromKms: initialData.fromKms || "",
            to: initialData.to || "",
            toKms: initialData.toKms || "",
            notes: initialData.notes || ""
        });
        setCustomerFound(true);
      } else {
        setFormData(getInitialFormState());
        setCustomerFound(false);
      }
      setErrors({});
      setIsAddingVehicle(false);
      setNewVehicleNumber("");
      setIsAddingDriver(false);
      setNewDriverName("");
    }
  }, [isOpen, initialData]);

  const parseTime = (time24) => {
    if (!time24) return { hour: '12', minute: '00', ampm: 'AM' };
    let [h, m] = time24.split(':');
    h = parseInt(h, 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return { hour: h.toString().padStart(2, '0'), minute: m, ampm };
  };

  const formatTime = (hour, minute, ampm) => {
    let h = parseInt(hour, 10);
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    return `${h.toString().padStart(2, '0')}:${minute}`;
  };

  const handlePhoneChange = (e) => {
    const val = e.target.value.replace(/\D/g, "").slice(0, 10);

    let foundName = formData.name;
    let isFound = false;

    if (val.length === 10) {
      // Search from the new relational customers list first
      const existingCustomer = customers?.find(c => c.phone === val);
      if (existingCustomer) {
        foundName = existingCustomer.name;
        isFound = true;
      } else {
        // Fallback for older transactions if migration is still running
        const existingTx = transactions.find(t => t.phone === val);
        if (existingTx) {
          foundName = existingTx.name;
          isFound = true;
        }
      }
    } else {
      if (customerFound) {
        isFound = false;
        foundName = ""; // Clear the name if they backspace a found number
      }
    }

    setFormData(prev => ({
      ...prev,
      phone: val,
      name: isFound ? foundName : (customerFound && !isFound ? "" : prev.name)
    }));
    setCustomerFound(isFound);
    setErrors(p => ({ ...p, phone: "", name: isFound ? "" : p.name }));
    setShowCustomerDropdown(val.length > 0 && !isFound);
  };

  const handleTimeChange = (type, val) => {
    const current = parseTime(formData.followupTime);
    let newHour = current.hour;
    let newMinute = current.minute;
    let newAmpm = current.ampm;
    if (type === 'hour') newHour = val;
    if (type === 'minute') newMinute = val;
    if (type === 'ampm') newAmpm = val;

    const newTime = formatTime(newHour, newMinute, newAmpm);
    setFormData({ ...formData, followupTime: newTime });
    setErrors(p => ({ ...p, followupTime: '' }));
  };

  if (!isOpen) return null;

  // Calculate next sequential number (1, 2, 3...)
  const seqNums = (transactions || [])
    .map(t => {
      const m = (t.id || "").match(/^(?:INV-)?(\d+)$/i);
      return m ? parseInt(m[1], 10) : 0;
    })
    .filter(n => !isNaN(n) && n < 100000);
  const maxSeq = seqNums.length > 0 ? Math.max(...seqNums) : 0;
  const nextSeq = maxSeq + 1;
  const nextInvoiceId = `${nextSeq}`;

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = "Name is required.";
    if (!formData.phone.trim()) {
      errs.phone = "Phone number is required.";
    } else if (!/^[6-9]\d{9}$/.test(formData.phone.trim())) {
      errs.phone = "Enter a valid 10-digit Indian mobile number.";
    }
    const amountVal = parseFloat(formData.amount);
    if (!isDriver) {
      if (!formData.amount || isNaN(amountVal) || amountVal <= 0) {
        errs.amount = "Enter a valid amount greater than 0.";
      }
    }
    if (!isDriver) {
      if (!formData.billDate) errs.billDate = "Bill Date is required.";
      if (!formData.followupDate) {
        errs.followupDate = "Follow-up date is mandatory.";
      }
      if (!formData.followupTime) {
        errs.followupTime = "Follow-up time is mandatory.";
      }
    }
    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});

    const amountVal = isDriver ? 0 : parseFloat(formData.amount);

    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const randomUtr = `UTR${Date.now()}`;
    const cleanName = formData.name.trim();

    let followupDateStr = "";
    // ISO format for notification comparison: "YYYY-MM-DDTHH:MM"
    let followupDateISO = "";
    if (formData.followupDate) {
      const normalizedDate = toInputDate(formData.followupDate);
      const datePart = toDisplayDate(normalizedDate);
      const timePart = formData.followupTime ? toInputTime(formData.followupTime) : "";

      let formattedTime = "";
      if (timePart) {
        let [h, m] = timePart.split(':');
        let hour = parseInt(h, 10);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        hour = hour % 12;
        hour = hour ? hour : 12;
        formattedTime = `${hour.toString().padStart(2, '0')}:${m} ${ampm}`;
      }

      followupDateStr = `${datePart}${formattedTime ? ' ' + formattedTime : ''}`.trim();
      // Build ISO string for the notification engine
      followupDateISO = timePart
        ? `${normalizedDate}T${timePart}`
        : `${normalizedDate}T00:00`;
    }

    let billDateStr = "";
    if (formData.billDate) {
      billDateStr = toInputDate(formData.billDate);
    }

    let finalCustomerId = null;
    const existingCustomer = customers?.find(c => c.phone === formData.phone);
    if (existingCustomer) {
      finalCustomerId = existingCustomer.id;
    } else {
      finalCustomerId = `CUST-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
      if (onAddCustomer) {
        onAddCustomer({
          id: finalCustomerId,
          name: cleanName,
          phone: formData.phone,
          createdAt: new Date().toISOString()
        });
      }
    }

    const baseTx = initialData || {};
    
    const newTx = {
      ...baseTx,
      id: initialData ? initialData.id : nextInvoiceId,
      customerId: initialData ? initialData.customerId : finalCustomerId,
      name: cleanName,
      phone: formData.phone,
      billDate: billDateStr,
      followupDate: followupDateStr,
      followupDateISO: followupDateISO, // used by notification engine
      followUpDate: formData.followupDate ? toInputDate(formData.followupDate) : "", // keep normalized YYYY-MM-DD
      followUpTime: formData.followupTime ? toInputTime(formData.followupTime) : "",
      followupHistory: initialData ? initialData.followupHistory : (followupDateStr ? [{
        date: followupDateStr,
        note: `Initial followup scheduled`
      }] : []),
      type: formData.type,
      category: formData.category.trim() || (formData.type === "CREDIT" ? "Payment" : "Refund"),
      method: formData.method,
      bank: formData.bank.trim() || `${formData.method} • OkHDFC`,
      amount: amountVal,
      status: formData.status,
      amountPaid: initialData ? initialData.amountPaid : (formData.status === "Completed" ? amountVal : 0),
      paymentHistory: initialData ? initialData.paymentHistory : (formData.status === "Completed" ? [{
        date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '/'),
        time: timeString,
        amount: amountVal,
        method: formData.method
      }] : []),
      dateGroup: initialData ? initialData.dateGroup : "Today",
      time: initialData ? initialData.time : timeString,
      utr: initialData ? initialData.utr : randomUtr,
      upiId: initialData ? initialData.upiId : `${cleanName.toLowerCase().replace(/\s+/g, '')}@okicici`,
      avatar: initialData ? initialData.avatar : `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(cleanName)}`,
      receipts: initialData ? initialData.receipts : [],
      notes: formData.notes || "",
      notesHistory: initialData ? initialData.notesHistory : (formData.notes?.trim()
        ? [{ text: formData.notes.trim(), date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }), time: timeString }]
        : []),
      vehicle: formData.vehicle,
      driver: formData.driver,
      from: formData.from,
      fromKms: formData.fromKms,
      to: formData.to,
      toKms: formData.toKms
    };

    if (initialData && onUpdateTransaction) {
      onUpdateTransaction(newTx);
    } else {
      onAddTransaction(newTx);
    }
    onClose();
    // Reset form
    setFormData({
      type: "CREDIT",
      status: "Pending",
      name: "",
      amount: "",
      method: "UPI",
      bank: "Default",
      category: "",
      phone: "",
      billDate: null,
      followupDate: null,
      followupTime: null,
      notes: "",
      vehicle: "",
      driver: "",
      from: "",
      fromKms: "",
      to: "",
      toKms: ""
    });
    setCustomerFound(false);
    setErrors({});
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/40 backdrop-blur-xs animate-slide-in">
      <div id="datepicker-portal" className="absolute z-9999" />
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-full flex flex-col overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex-1 pr-2">
            <h3 className="font-heading text-lg font-bold text-slate-900 flex items-center flex-wrap gap-2">
              <span>{initialData ? "Edit Transaction" : "Create New Transaction"}</span>
              <span className="text-xs font-mono font-bold bg-red-50 text-[#FB1E01] px-2.5 py-0.5 rounded-lg border border-red-100 whitespace-nowrap">
                {initialData ? initialData.id : nextInvoiceId}
              </span>
            </h3>
            {!initialData && (
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Sequential Order ({nextInvoiceId}) • Appends to bottom of transaction list
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 shrink-0 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1 hide-scrollbar">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="relative" ref={phoneWrapperRef}>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (isNativeContactSupported) {
                      handlePickNativeContact();
                    } else {
                      setShowContactPicker(true);
                    }
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-2.5 py-0.5 rounded-lg border border-red-200/80 transition-all cursor-pointer active:scale-95"
                  title="Pick contact from phone contacts or saved directory"
                >
                  <BookUser className="w-3.5 h-3.5 text-red-600" />
                  <span>{isNativeContactSupported ? "Phone Contacts" : "Contacts"}</span>
                </button>
              </div>
              <div className="relative">
                <input
                  type="tel"
                  autoComplete="tel"
                  placeholder="e.g. 9876543210"
                  value={formData.phone}
                  maxLength={10}
                  onChange={handlePhoneChange}
                  onFocus={() => setShowCustomerDropdown(formData.phone.length > 0 && !customerFound)}
                  className={`w-full h-10.5 pl-3.5 pr-10 bg-white border rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 transition-colors ${errors.phone ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-slate-300 focus:border-red-600 focus:ring-red-600/10'}`}
                />
                <button
                  type="button"
                  onClick={() => setShowContactPicker(true)}
                  title="Select from contacts directory"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7.5 h-7.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-all cursor-pointer"
                >
                  <BookUser className="w-4 h-4" />
                </button>
              </div>
              {errors.phone && <p className="text-xs text-red-500 mt-1 font-medium">{errors.phone}</p>}

              {/* Dropdown list for matching customers */}
              {showCustomerDropdown && filteredCustomers.length > 0 && (
                <div className="absolute top-full left-0 right-0 z-100 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  {filteredCustomers.map(c => (
                    <div
                      key={c.phone}
                      className="px-4 py-2.5 hover:bg-[#FB1E01]/5 cursor-pointer border-b border-slate-100 last:border-0 flex justify-between items-center transition-colors"
                      onClick={() => {
                        setFormData(p => ({ ...p, phone: c.phone, name: c.name }));
                        setCustomerFound(true);
                        setErrors(p => ({ ...p, phone: "", name: "" }));
                        setShowCustomerDropdown(false);
                      }}
                    >
                      <span className="text-sm font-bold text-slate-800">{c.phone}</span>
                      <span className="text-xs font-semibold text-slate-500">{c.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="flex text-xs font-semibold text-slate-700 mb-1.5 items-center justify-between">
                <span>Name <span className="text-red-500">*</span></span>
                {customerFound && <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100">Existing Customer</span>}
              </label>
              <input
                type="text"
                required
                autoComplete="name"
                readOnly={customerFound}
                placeholder="e.g. Vikram Rathore"
                value={formData.name}
                onChange={(e) => { setFormData({ ...formData, name: e.target.value }); setErrors(p => ({ ...p, name: "" })); }}
                className={`w-full h-10.5 px-3.5 bg-white border rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 transition-colors ${customerFound ? 'bg-slate-50 text-slate-600 cursor-not-allowed' : ''} ${errors.name ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-slate-300 focus:border-red-600 focus:ring-red-600/10'}`}
              />
              {errors.name && <p className="text-xs text-red-500 mt-1 font-medium">{errors.name}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {modalType !== 'normal' && (
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Vehicle
                  </label>
                  {!isDriver && !isAddingVehicle && (
                    <button
                      type="button"
                      onClick={() => setIsAddingVehicle(true)}
                      className="text-[10px] font-bold text-red-600 hover:text-red-700 bg-red-50 px-1.5 py-0.5 rounded cursor-pointer"
                    >
                      + Add New
                    </button>
                  )}
                </div>
                {isAddingVehicle ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newVehicleNumber}
                      onChange={(e) => setNewVehicleNumber(e.target.value)}
                      placeholder="Vehicle Number"
                      className="w-full h-10.5 px-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-600/10 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (newVehicleNumber.trim() && onAddVehicle) {
                          const newV = await onAddVehicle(newVehicleNumber.trim());
                          if (newV) setFormData(p => ({ ...p, vehicle: newV.vehicleNumber }));
                        }
                        setIsAddingVehicle(false);
                        setNewVehicleNumber("");
                      }}
                      className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingVehicle(false);
                        setNewVehicleNumber("");
                      }}
                      className="px-3 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <select
                    value={formData.vehicle}
                    onChange={(e) => setFormData({ ...formData, vehicle: e.target.value })}
                    className="w-full h-10.5 px-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-600/10 transition-colors"
                  >
                    <option value="">Select Vehicle</option>
                    {vehicles?.map(v => (
                      <option key={v._id || v.id} value={v.vehicleNumber}>{v.vehicleNumber}</option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {modalType !== 'normal' && (
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Driver
                  </label>
                  {!isDriver && !isAddingDriver && (
                    <button
                      type="button"
                      onClick={() => setIsAddingDriver(true)}
                      className="text-[10px] font-bold text-red-600 hover:text-red-700 bg-red-50 px-1.5 py-0.5 rounded cursor-pointer"
                    >
                      + Add New
                    </button>
                  )}
                </div>
                {isDriver ? (
                  <input
                    type="text"
                    value={formData.driver}
                    readOnly
                    className="w-full h-10.5 px-3.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-600 cursor-not-allowed"
                  />
                ) : isAddingDriver ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newDriverName}
                      onChange={(e) => setNewDriverName(e.target.value)}
                      placeholder="Driver Name"
                      className="w-full h-10.5 px-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-600/10 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (newDriverName.trim() && onAddDriver) {
                          const newD = await onAddDriver(newDriverName.trim());
                          if (newD) setFormData(p => ({ ...p, driver: newD.name }));
                        }
                        setIsAddingDriver(false);
                        setNewDriverName("");
                      }}
                      className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingDriver(false);
                        setNewDriverName("");
                      }}
                      className="px-3 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <select
                    value={formData.driver}
                    onChange={(e) => setFormData({ ...formData, driver: e.target.value })}
                    className="w-full h-10.5 px-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-600/10 transition-colors"
                  >
                    <option value="">Select Driver</option>
                    {drivers?.map(d => (
                      <option key={d._id || d.id} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>

          {modalType !== 'normal' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    From
                  </label>
                  <input
                    type="text"
                    placeholder="Starting Location"
                    value={formData.from}
                    onChange={(e) => setFormData({ ...formData, from: e.target.value })}
                    className="w-full h-10.5 px-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-600/10 transition-colors"
                  />
                </div>
                <div className="w-24 shrink-0">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    KMs
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 50"
                    value={formData.fromKms || ""}
                    onChange={(e) => setFormData({ ...formData, fromKms: e.target.value })}
                    className="w-full h-10.5 px-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-600/10 transition-colors"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    To
                  </label>
                  <input
                    type="text"
                    placeholder="Destination"
                    value={formData.to}
                    onChange={(e) => setFormData({ ...formData, to: e.target.value })}
                    className="w-full h-10.5 px-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-600/10 transition-colors"
                  />
                </div>
                <div className="w-24 shrink-0">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    KMs
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 50"
                    value={formData.toKms || ""}
                    onChange={(e) => setFormData({ ...formData, toKms: e.target.value })}
                    className="w-full h-10.5 px-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-600/10 transition-colors"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Bill Date <span className="text-red-500">*</span>
              </label>
              <div className="relative z-0">
                <input
                  type="date"
                  value={formData.billDate || ""}
                  onChange={(e) => {
                    setFormData({ ...formData, billDate: e.target.value });
                    setErrors(p => ({ ...p, billDate: '' }));
                  }}
                  className={`w-full h-10.5 px-3 bg-white border rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 transition-colors ${errors.billDate ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-slate-300 focus:border-red-600 focus:ring-red-600/10'}`}
                />
              </div>
              {errors.billDate && <p className="text-xs text-red-500 mt-1 font-medium">{errors.billDate}</p>}
            </div>

            {!isDriver && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Amount <span className="text-red-500">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 font-bold text-slate-500">₹</span>
                  <input
                    type="number"
                    required
                    min="1"
                    step="0.01"
                    placeholder="1,000"
                    value={formData.amount}
                    onWheel={(e) => e.target.blur()}
                    onChange={(e) => { setFormData({ ...formData, amount: e.target.value }); setErrors(p => ({ ...p, amount: "" })); }}
                    className={`w-full h-10.5 pl-8 pr-3.5 bg-white border rounded-xl text-sm font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${errors.amount ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-slate-300 focus:border-red-600 focus:ring-red-600/10'}`}
                  />
                </div>
                {errors.amount && <p className="text-xs text-red-500 mt-1 font-medium">{errors.amount}</p>}
              </div>
            )}
          </div>

          {!isDriver && (
            <>
              <div className="relative">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Followup Date &amp; Time <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  {/* Date Picker */}
                  <div>
                    <div className="relative z-0">
                      <input
                        type="date"
                        min={new Date().toISOString().split('T')[0]}
                        value={formData.followupDate || ""}
                        onChange={(e) => {
                          setFormData({ ...formData, followupDate: e.target.value });
                          setErrors(p => ({ ...p, followupDate: '' }));
                        }}
                        className={`w-full h-10.5 px-3 bg-white border rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 transition-colors ${errors.followupDate ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-slate-300 focus:border-red-600 focus:ring-red-600/10'}`}
                      />
                    </div>
                    {errors.followupDate && <p className="text-xs text-red-500 mt-1 font-medium">{errors.followupDate}</p>}
                  </div>
                  {/* Time Picker */}
                  <div>
                    <div className="relative z-0">
                      <input
                        type="time"
                        value={formData.followupTime || ""}
                        onChange={(e) => {
                          setFormData({ ...formData, followupTime: e.target.value });
                          setErrors(p => ({ ...p, followupTime: '' }));
                        }}
                        className={`w-full h-10.5 px-3 bg-white border rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 transition-colors ${errors.followupTime ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-slate-300 focus:border-red-600 focus:ring-red-600/10'}`}
                      />
                    </div>
                    {errors.followupTime && <p className="text-xs text-red-500 mt-1 font-medium">{errors.followupTime}</p>}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Description / Notes
                </label>
                <textarea
                  placeholder="Add any notes or description here..."
                  value={formData.notes || ""}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full h-24 p-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/10 resize-none"
                />
              </div>

            </>
          )}

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-3 mt-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold text-sm rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white font-semibold text-sm rounded-xl shadow-md shadow-red-600/25 transition-all cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>{initialData ? "Save Changes" : "Add Transaction"}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Contact Picker Modal */}
      {showContactPicker && (
        <div className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md flex flex-col overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-150 max-h-[85vh]">
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center border border-red-100">
                  <BookUser className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-base">Select Contact</h4>
                  <p className="text-xs text-slate-500">Pick from phone or saved customers</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowContactPicker(false);
                  setContactSearch("");
                }}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-3.5 overflow-hidden flex flex-col flex-1">
              {/* Native Device Phone Contacts Button */}
              {isNativeContactSupported && (
                <button
                  type="button"
                  onClick={handlePickNativeContact}
                  className="w-full flex items-center justify-between p-3.5 bg-linear-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white rounded-2xl shadow-md shadow-red-500/20 transition-all cursor-pointer group shrink-0"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Smartphone className="w-5 h-5 text-white" />
                    </div>
                    <div className="text-left">
                      <div className="font-bold text-sm">Open Phone Contacts</div>
                      <div className="text-[11px] text-white/80">Choose directly from device address book</div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-white/80 group-hover:translate-x-0.5 transition-transform" />
                </button>
              )}

              {/* Search Bar */}
              <div className="relative shrink-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search customer name or mobile..."
                  value={contactSearch}
                  onChange={(e) => setContactSearch(e.target.value)}
                  className="w-full h-10 pl-9 pr-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/10 transition-colors"
                />
              </div>

              {/* Contacts List Header */}
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 px-1 pt-1">
                <span>Saved Contacts &amp; Customers</span>
                <span>{filteredDirectoryContacts.length} found</span>
              </div>

              {/* Contacts List */}
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 max-h-64 hide-scrollbar">
                {filteredDirectoryContacts.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-xs font-medium">
                    {contactSearch ? `No contacts match "${contactSearch}"` : "No saved customers found"}
                  </div>
                ) : (
                  filteredDirectoryContacts.map((contact) => (
                    <div
                      key={contact.phone}
                      onClick={() => handleSelectContactItem(contact)}
                      className="flex items-center justify-between p-2.5 rounded-xl hover:bg-red-50/60 border border-slate-100 hover:border-red-200/80 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8.5 h-8.5 rounded-full bg-slate-100 group-hover:bg-red-100 text-slate-700 group-hover:text-red-700 font-bold text-xs flex items-center justify-center shrink-0 transition-colors">
                          {contact.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-slate-800 truncate group-hover:text-red-600 transition-colors">
                            {contact.name}
                          </div>
                          <div className="text-xs text-slate-500 font-mono">
                            +91 {contact.phone}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md shrink-0">
                        {contact.source}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
