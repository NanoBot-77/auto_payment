import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Wallet, Truck, User, List, Package, FileText, Receipt, Settings, Plus, X, LayoutGrid, ChevronRight } from 'lucide-react';
import ProductsPage from './components/ProductsPage';
import QuotationsPage from './components/QuotationsPage';
import InvoicesPage from './components/InvoicesPage';
import CompanySettingsPage from './components/CompanySettingsPage';
import { initialTransactions, safeParseDate, calculateAgingDays } from './data/mockTransactions';
import Header from './components/Header';
import SummaryCardsGrid from './components/SummaryCardsGrid';
import SearchAndFiltersBar from './components/SearchAndFiltersBar';
import StatusTabs from './components/StatusTabs';
import TransactionList from './components/TransactionList';
import TransactionDetailDrawer from './components/TransactionDetailDrawer';
import AddTransactionModal from './components/AddTransactionModal';
import FilterDrawer from './components/FilterDrawer';
import Toast from './components/Toast';
import LoginPage from './components/LoginPage';
import ProfileModal from './components/ProfileModal';
import DeleteConfirmModal from './components/DeleteConfirmModal';
import FollowupHistoryModal from './components/FollowupHistoryModal';
import UpdatePaymentModal from './components/UpdatePaymentModal';
import BulkPaymentModal from './components/BulkPaymentModal';
import CustomerLedgerDrawer from './components/CustomerLedgerDrawer';
import ManageEntitiesModal from './components/ManageEntitiesModal';
import ManageDriversModal from './components/ManageDriversModal';
import ManageCustomersModal from './components/ManageCustomersModal';
import NotificationPermissionBanner from './components/NotificationPermissionBanner';
import { useFollowupNotifications } from './hooks/useFollowupNotifications';
import { smsService } from './services/sms';
import { authService, PERMISSIONS, ROLES } from './services/auth/AuthService';
import { apiService } from './services/apiService';
export default function App() {
  const [transactions, setTransactions] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return !!authService.getCurrentUser();
  });
  const currentUser = authService.getCurrentUser();
  const isDriver = currentUser?.role === ROLES.DRIVER;

  // ── Main page routing ──────────────────────────────────────────────────────
  // "TRANSACTIONS" | "VEHICLE_PAYMENTS" | "PRODUCTS" | "QUOTATIONS" | "INVOICES" | "SETTINGS"
  const [activePage, setActivePage] = useState("TRANSACTIONS");
  const [isNavMenuOpen, setIsNavMenuOpen] = useState(false);

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [mainTab, setMainTab] = useState("TRANSACTIONS"); // "TRANSACTIONS" or "VEHICLE_PAYMENTS"
  const [currentTab, setCurrentTab] = useState("ALL");
  const [viewMode, setViewMode] = useState("TABLE"); // "TABLE" or "LIST"
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("DESC");
  const [activeFilters, setActiveFilters] = useState({
    methods: ["UPI", "MasterCard", "RuPay", "NetBanking", "Amazon Pay", "Online Payment", "Cash", "Check", "Bank Transfer"],
    minAmount: null,
    maxAmount: null,
    timePeriod: "ALL"
  });

  // Modal / Drawer states
  const [selectedTx, setSelectedTx] = useState(null);
  const [txToDelete, setTxToDelete] = useState(null);
  const [txToEdit, setTxToEdit] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalType, setAddModalType] = useState('normal');
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [isManageDriversOpen, setIsManageDriversOpen] = useState(false);
  const [isManageVehiclesOpen, setIsManageVehiclesOpen] = useState(false);
  const [isManageCustomersOpen, setIsManageCustomersOpen] = useState(false);
  const [followupHistoryTx, setFollowupHistoryTx] = useState(null);
  const [updatePaymentTx, setUpdatePaymentTx] = useState(null);
  const [isBulkPaymentModalOpen, setIsBulkPaymentModalOpen] = useState(false);
  const [bulkPaymentCustomer, setBulkPaymentCustomer] = useState(null);
  const [selectedCustomerLedger, setSelectedCustomerLedger] = useState(null);
  const [toasts, setToasts] = useState([]);

  const searchInputRef = useRef(null);

  // In-app notification list — follow-up alerts pushed here by the hook
  const [inAppNotifications, setInAppNotifications] = useState([]);

  // 🔔 Follow-up notification engine — fires browser alerts + in-app bell entries
  useFollowupNotifications(
    transactions,
    (tx) => setSelectedTx(tx),
    (notif) => setInAppNotifications((prev) => [notif, ...prev])
  );

  // Fetch data from backend on mount
  useEffect(() => {
    if (isLoggedIn) {
      setIsLoading(true);
      Promise.all([
        apiService.getTransactions().catch(e => {
          console.error("Failed to fetch transactions:", e);
          return [];
        }),
        apiService.getCustomers().catch(e => {
          console.error("Failed to fetch customers:", e);
          return [];
        }),
        apiService.getDrivers().catch(e => {
          console.error("Failed to fetch drivers:", e);
          return [];
        }),
        apiService.getVehicles().catch(e => {
          console.error("Failed to fetch vehicles:", e);
          return [];
        })
      ]).then(([txs, custs, drvs, vehs]) => {
        setTransactions(txs);
        setCustomers(custs);
        setDrivers(drvs);
        setVehicles(vehs);
        setIsLoading(false);
      });
    }
  }, [isLoggedIn]);

  // Silent Migration logic removed as we use backend directly

  const handleAddCustomer = async (newCustomer) => {
    if (!authService.hasPermission(PERMISSIONS.CUSTOMERS_CREATE)) {
      showToast("Unauthorized Request: Access Denied", "error");
      return;
    }
    try {
      // Send to backend
      await apiService.createCustomer(newCustomer);
      setCustomers((prev) => {
        if (prev.some(c => c.phone === newCustomer.phone)) return prev;
        return [...prev, newCustomer];
      });
    } catch (error) {
      showToast("Failed to create customer on server.", "error");
    }
  };

  const handleDeleteCustomer = async (customerId) => {
    if (!authService.hasPermission(PERMISSIONS.CUSTOMERS_DELETE)) return;
    try {
      // assuming apiService.deleteCustomer exists, we didn't add it in apiService yet, but we will soon
      await apiService.deleteCustomer(customerId);
      setCustomers(prev => prev.filter(c => c._id !== customerId && c.id !== customerId));
      showToast("Customer deleted successfully", "success");
    } catch (error) {
      showToast("Failed to delete customer.", "error");
    }
  };

  const handleUpdateCustomer = async (customerId, updatedData) => {
    if (!authService.hasPermission(PERMISSIONS.CUSTOMERS_EDIT)) return;
    try {
      const res = await apiService.updateCustomer(customerId, updatedData);
      setCustomers(prev => prev.map(c => (c._id === customerId || c.id === customerId ? res : c)));
      showToast("Customer updated successfully", "success");
      return res;
    } catch (error) {
      showToast("Failed to update customer.", "error");
    }
  };

  const handleAddDriver = async (newDriverData) => {
    if (!authService.hasPermission(PERMISSIONS.CUSTOMERS_CREATE)) return; // reusing permission or create a new one
    try {
      const payload = typeof newDriverData === 'string'
        ? { name: newDriverData, phone: "0000000000" }
        : newDriverData;

      const res = await apiService.createDriver(payload);
      setDrivers(prev => [...prev, res]);
      showToast("Driver added successfully", "success");
      return res;
    } catch (error) {
      showToast("Failed to add driver.", "error");
    }
  };

  const handleUpdateDriver = async (driverId, updatedData) => {
    if (!authService.hasPermission(PERMISSIONS.CUSTOMERS_EDIT)) return;
    try {
      const res = await apiService.updateDriver(driverId, updatedData);
      setDrivers(prev => prev.map(d => (d._id === driverId || d.id === driverId ? res : d)));
      showToast("Driver updated successfully", "success");
      return res;
    } catch (error) {
      showToast("Failed to update driver.", "error");
    }
  };

  const handleAddVehicle = async (newVehicleNumber) => {
    if (!authService.hasPermission(PERMISSIONS.CUSTOMERS_CREATE)) return;
    try {
      const newVehicle = { vehicleNumber: newVehicleNumber, vehicleType: "Truck" };
      const res = await apiService.createVehicle(newVehicle);
      setVehicles(prev => [...prev, res]);
      showToast("Vehicle added successfully", "success");
      return res;
    } catch (error) {
      showToast("Failed to add vehicle.", "error");
    }
  };

  const handleDeleteDriver = async (driverId) => {
    if (!authService.hasPermission(PERMISSIONS.CUSTOMERS_DELETE)) return;
    try {
      await apiService.deleteDriver(driverId);
      setDrivers(prev => prev.filter(d => d._id !== driverId && d.id !== driverId));
      showToast("Driver deleted successfully", "success");
    } catch (error) {
      showToast("Failed to delete driver.", "error");
    }
  };

  const handleDeleteVehicle = async (vehicleId) => {
    if (!authService.hasPermission(PERMISSIONS.CUSTOMERS_DELETE)) return;
    try {
      await apiService.deleteVehicle(vehicleId);
      setVehicles(prev => prev.filter(v => v._id !== vehicleId && v.id !== vehicleId));
      showToast("Vehicle deleted successfully", "success");
    } catch (error) {
      showToast("Failed to delete vehicle.", "error");
    }
  };

  const handleCustomerClick = (tx) => {
    if (!tx) return;
    const hasValidPhone = tx.phone && String(tx.phone).trim() !== "" && String(tx.phone).trim() !== "0000000000";
    const foundCust = customers.find(c => (tx.customerId && (c.id === tx.customerId || c._id === tx.customerId))) ||
                      (hasValidPhone ? customers.find(c => c.phone === tx.phone) : null) ||
                      (tx.name ? customers.find(c => c.name && c.name.trim().toLowerCase() === tx.name.trim().toLowerCase()) : null);

    const custObj = foundCust ? {
      ...foundCust,
      name: foundCust.name || tx.name,
      phone: foundCust.phone || tx.phone || '',
      bills: tx.bills || (tx.id ? [tx] : [])
    } : {
      id: tx.customerId || `CUST-${tx.phone || tx.id || tx._id}`,
      name: tx.name,
      phone: tx.phone || '',
      bills: tx.bills || (tx.id ? [tx] : [])
    };

    if (authService.hasPermission(PERMISSIONS.CUSTOMERS_VIEW)) {
      setSelectedCustomerLedger(custObj);
    } else {
      showToast("Unauthorized: Cannot view customer history.", "error");
    }
  };

  const handleSelectTransaction = (tx) => {
    if (!tx) return;
    // Open CustomerLedgerDrawer (for single bills and multi bills) with the correct customer details and bills
    handleCustomerClick(tx);
  };

  const showToast = (message, type = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  // Compute active filter badge count
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (activeFilters.methods.length < 9) count++;
    if (activeFilters.minAmount !== null || activeFilters.maxAmount !== null) count++;
    if (activeFilters.timePeriod !== "ALL") count++;
    return count;
  }, [activeFilters]);

  // Filter & Sort Transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      // Driver restriction: drivers can only see their own assigned payments
      if (isDriver && tx.driver !== currentUser?.name && tx.driver !== currentUser?.id) {
        return false;
      }

      // Main Tab Filter (Drivers only see vehicle payments)
      if (isDriver) {
        if (!tx.vehicle) return false;
      } else {
        if (mainTab === "TRANSACTIONS" && tx.vehicle) return false;
        if (mainTab === "VEHICLE_PAYMENTS" && !tx.vehicle) return false;
      }

      // Status Tab Filter
      if (currentTab !== "ALL") {
        if (currentTab === "TODAY" && tx.dateGroup !== "Today") return false;
        if (currentTab === "PARTIAL" && !tx.status.toLowerCase().includes("partial")) return false;
        if (currentTab === "PENDING" && tx.status.toLowerCase() !== "pending") return false;
        if (currentTab === "COMPLETED" && tx.status.toLowerCase() !== "completed") return false;
        if (currentTab === "FAILED" && tx.status.toLowerCase() !== "failed") return false;

        if (currentTab === "OVERDUE") {
          const now = new Date();
          const pad = (n) => String(n).padStart(2, '0');
          const nowISO = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
          // Overdue = has a followup date in the past, and not completed
          if (!tx.followupDateISO || tx.followupDateISO >= nowISO || tx.status === "Completed") {
            return false;
          }
        }
      }

      // Search Query Filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = tx.name.toLowerCase().includes(q);
        const matchId = tx.id.toLowerCase().includes(q);
        const matchUtr = (tx.utr || "").toLowerCase().includes(q);
        const matchBank = tx.bank.toLowerCase().includes(q);
        const matchUpi = (tx.upiId || "").toLowerCase().includes(q);
        if (!matchName && !matchId && !matchUtr && !matchBank && !matchUpi) return false;
      }

      // Advanced Drawer Filters
      if (activeFilters.methods.length > 0) {
        const isMethodMatch = activeFilters.methods.some(m => tx.method.includes(m) || tx.bank.includes(m));
        if (!isMethodMatch) return false;
      }

      if (activeFilters.minAmount !== null && tx.amount < activeFilters.minAmount) return false;
      if (activeFilters.maxAmount !== null && tx.amount > activeFilters.maxAmount) return false;

      if (activeFilters.timePeriod !== "ALL") {
        if (activeFilters.timePeriod === "TODAY" && tx.dateGroup !== "Today") return false;
        if (activeFilters.timePeriod === "YESTERDAY" && tx.dateGroup !== "Yesterday") return false;
        if (activeFilters.timePeriod === "THIS_MONTH" && !tx.dateGroup.includes("July 2026") && tx.dateGroup !== "Today" && tx.dateGroup !== "Yesterday") return false;
      }

      return true;
    });
  }, [transactions, currentTab, searchQuery, activeFilters, mainTab]);

  // Consolidate transactions by customer (phone number or ID) so each customer appears only ONCE in the list
  const consolidatedTransactions = useMemo(() => {
    // In VEHICLE_PAYMENTS tab, do NOT group by customer so each vehicle payment is distinct
    if (mainTab === "VEHICLE_PAYMENTS") {
      return filteredTransactions.map(tx => ({
        ...tx,
        bills: [tx],
        billCount: 1,
        remaining: Math.max(0, (parseFloat(tx.amount) || 0) - (tx.status === 'Completed' ? (parseFloat(tx.amount) || 0) : (parseFloat(tx.amountPaid) || 0))),
        agingDays: calculateAgingDays(tx),
        isGrouped: false
      }));
    }

    const map = new Map();

    filteredTransactions.forEach((tx) => {
      const hasValidPhone = tx.phone && String(tx.phone).trim() !== "" && String(tx.phone).trim() !== "0000000000";
      const key = hasValidPhone ? String(tx.phone).trim() : (tx.customerId || tx.id || tx._id);
      if (!map.has(key)) {
        map.set(key, {
          ...tx,
          id: tx.id,
          name: tx.name,
          phone: tx.phone,
          customerId: tx.customerId,
          dateGroup: tx.dateGroup,
          time: tx.time,
          amount: 0,
          amountPaid: 0,
          bills: [],
          followupDate: tx.followupDate || '',
          followupDateISO: tx.followupDateISO || '',
          type: tx.type || 'CREDIT',
          method: tx.method,
          bank: tx.bank,
        });
      }

      const custGroup = map.get(key);
      custGroup.bills.push(tx);
      custGroup.amount += parseFloat(tx.amount) || 0;
      custGroup.amountPaid += parseFloat(tx.amountPaid) || (tx.status === 'Completed' ? parseFloat(tx.amount) || 0 : 0);
      if (tx.followupDate && !custGroup.followupDate) {
        custGroup.followupDate = tx.followupDate;
        custGroup.followupDateISO = tx.followupDateISO;
      }
    });

    return Array.from(map.values()).map((cust) => {
      const totalAmount = cust.amount;
      const totalPaid = cust.amountPaid;
      const remaining = Math.max(0, totalAmount - totalPaid);

      const maxAging = Math.max(0, ...cust.bills.map(b => calculateAgingDays(b)));

      return {
        ...cust,
        status: cust.bills.length === 1 ? cust.bills[0].status : (remaining <= 0 ? 'Completed' : (totalPaid > 0 ? 'Partially Paid' : 'Pending')),
        remaining,
        agingDays: maxAging,
        isGrouped: cust.bills.length > 1,
        billCount: cust.bills.length,
      };
    }).sort((a, b) => b.agingDays - a.agingDays);
  }, [filteredTransactions, mainTab]);

  // Quick sort toggle handler
  const handleQuickSort = () => {
    const nextOrder = sortOrder === "DESC" ? "ASC" : "DESC";
    setSortOrder(nextOrder);
    setTransactions((prev) => {
      const copy = [...prev];
      copy.sort((a, b) => nextOrder === "ASC" ? a.amount - b.amount : b.amount - a.amount);
      return copy;
    });
    showToast(`Sorted by Amount: ${nextOrder === "DESC" ? "Highest first" : "Lowest first"}`, "info");
  };

  // Add transaction handler (Appends to bottom of the list for sequential flow)
  const handleAddTransaction = async (newTx) => {
    if (!authService.hasPermission(PERMISSIONS.PAYMENTS_CREATE)) {
      showToast("Unauthorized Request: Access Denied", "error");
      return;
    }

    // Backend validation for follow-up date and time
    if (!newTx.followUpDate || !newTx.followUpTime) {
      showToast("Server Validation Failed: Follow-up Date and Time are mandatory.", "error");
      return;
    }

    try {
      let requestData = newTx;
      if (newTx.receipts && newTx.receipts.some(r => r.file)) {
        requestData = new FormData();
        Object.keys(newTx).forEach(key => {
          if (key !== 'receipts') {
            requestData.append(key, typeof newTx[key] === 'object' ? JSON.stringify(newTx[key]) : newTx[key]);
          }
        });
        // Append all the valid files under the 'receipt' key
        newTx.receipts.forEach(r => {
          if (r.file) requestData.append('receipt', r.file);
        });
        // You could also preserve old non-file receipts URLs if needed by JSON stringifying them, 
        // but for new transactions, all receipts are new files.
      }

      await apiService.createTransaction(requestData);

      // Clean up the file objects from receipts before saving to local state to avoid issues
      const localTx = { ...newTx };
      if (localTx.receipts) {
        localTx.receipts = localTx.receipts.map(r => ({ ...r, file: undefined }));
      }
      setTransactions((prev) => [...prev, localTx]);
      showToast(`Transaction ${newTx.id} created (₹${newTx.amount.toLocaleString('en-IN')}) and added to bottom!`, "success");

      // Fire-and-forget SMS notification
      if (newTx.status === "Completed") {
        smsService.sendPaymentReceipt(newTx);
      } else if (newTx.status === "Pending" || newTx.status === "Partially Paid") {
        smsService.sendBalanceDue(newTx, newTx.amount);
      }
    } catch (error) {
      showToast("Failed to create transaction on server.", "error");
    }
  };

  // Delete transaction handler (called only after warning confirmation)
  const handleDeleteTransaction = async (txId) => {
    if (!authService.hasPermission(PERMISSIONS.PAYMENTS_DELETE)) {
      showToast("Unauthorized Request: Access Denied", "error");
      return;
    }
    try {
      await apiService.deleteTransaction(txId);
      setTransactions((prev) => prev.filter((t) => t.id !== txId));
      if (selectedTx?.id === txId) {
        setSelectedTx(null);
      }
      setTxToDelete(null);
      showToast("Transaction deleted successfully!", "success");
    } catch (error) {
      showToast("Failed to delete transaction on server.", "error");
    }
  };

  const handleBulkDeleteTransactions = async (txIds) => {
    if (!authService.hasPermission(PERMISSIONS.PAYMENTS_DELETE)) {
      showToast("Unauthorized Request: Access Denied", "error");
      return;
    }
    try {
      await apiService.bulkDeleteTransactions(txIds);
      setTransactions((prev) => prev.filter((t) => !txIds.includes(t.id) && !txIds.includes(t._id)));
      showToast(`${txIds.length} transactions deleted successfully!`, "success");
    } catch (error) {
      showToast(error.message || "Failed to bulk delete transactions.", "error");
    }
  };

  // Mark transaction as Completed / Paid
  const handleMarkPaid = async (txId) => {
    if (!authService.hasPermission(PERMISSIONS.PAYMENTS_EDIT)) {
      showToast("Unauthorized Request: Access Denied", "error");
      return;
    }
    let updatedTxObj = null;

    try {
      await apiService.updateTransaction(txId, { status: "Completed" });
      setTransactions((prev) =>
        prev.map((t) => {
          if (t.id === txId) {
            const updated = { ...t, status: "Completed" };
            updatedTxObj = updated;
            if (selectedTx?.id === txId) setSelectedTx(updated);
            return updated;
          }
          return t;
        })
      );
      showToast(`Transaction ${txId} marked as Completed!`, "success");

      if (updatedTxObj) {
        smsService.sendPaymentReceipt(updatedTxObj);
      }
    } catch (error) {
      showToast("Failed to mark transaction as completed on server.", "error");
    }
  };

  const handleBulkPayment = async (paymentDetails) => {
    if (!authService.hasPermission(PERMISSIONS.PAYMENTS_EDIT)) {
      showToast("Unauthorized Request: Access Denied", "error");
      return;
    }
    const { amount, method, notes, receipts } = paymentDetails;
    let remainingAmount = amount;
    
    // Safely get bills from bulkPaymentCustomer or fallback from all transactions
    const customerBills = bulkPaymentCustomer?.bills || transactions.filter(
      (tx) => (bulkPaymentCustomer?.id && tx.customerId === bulkPaymentCustomer.id) || (!tx.customerId && tx.phone === bulkPaymentCustomer?.phone) || (tx.phone && bulkPaymentCustomer?.phone && tx.phone === bulkPaymentCustomer.phone)
    );

    // Filter unpaid bills and optionally by selectedBillIds
    const unpaidBills = [...customerBills]
      .filter(b => b.status !== 'Completed' && b.status !== 'Success')
      .filter(b => !paymentDetails.selectedBillIds || paymentDetails.selectedBillIds.length === 0 || paymentDetails.selectedBillIds.includes(String(b.id || b._id)))
      .sort((a, b) => {
        const dateA = a.billDate || a.createdAt || "";
        const dateB = b.billDate || b.createdAt || "";
        const da = safeParseDate(dateA);
        const db = safeParseDate(dateB);
        return (da ? da.getTime() : 0) - (db ? db.getTime() : 0);
      });

    setIsLoading(true);
    let anyFailed = false;

    for (let bill of unpaidBills) {
      if (remainingAmount <= 0) break;
      
      const billTotal = parseFloat(bill.amount) || 0;
      const billPaid = parseFloat(bill.amountPaid) || 0;
      const billRemaining = Math.max(0, billTotal - billPaid);
      
      const payingNow = Math.min(billRemaining, remainingAmount);
      const newAmountPaid = billPaid + payingNow;
      
      const newHistoryEntry = {
        date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '/'),
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        amount: payingNow,
        method: method
      };
      const updatedHistory = [...(bill.paymentHistory || []), newHistoryEntry];
      
      let finalStatus = "Pending";
      if (newAmountPaid >= billTotal) {
        finalStatus = "Completed";
      } else if (newAmountPaid > 0) {
        finalStatus = "Partially Paid";
      }

      const updatedData = {
        ...bill,
        status: finalStatus,
        amountPaid: newAmountPaid,
        paymentHistory: updatedHistory,
        method: method,
        receipts: receipts && receipts.length > 0 ? [...(bill.receipts || []), ...receipts] : (bill.receipts || []),
        notesHistory: notes?.trim()
        ? [
            ...(bill.notesHistory || (bill.notes ? [{ text: bill.notes, date: 'Earlier', time: '' }] : [])),
            {
              text: notes.trim(),
              date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }),
              time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
            }
          ]
        : (bill.notesHistory || (bill.notes ? [{ text: bill.notes, date: 'Earlier', time: '' }] : [])),
      };

      try {
        await apiService.updateTransaction(bill.id || bill._id, updatedData);
        remainingAmount -= payingNow;
        
        setTransactions((prev) =>
          prev.map((t) => (t.id === bill.id || t._id === bill._id ? { ...t, ...updatedData } : t))
        );
      } catch (e) {
        console.error("Failed to update bill during bulk payment:", e);
        anyFailed = true;
        break; // Stop processing if one fails
      }
    }
    
    setIsLoading(false);
    
    if (anyFailed) {
      showToast("Bulk payment partially failed. Please check ledger.", "error");
    } else {
      showToast("Bulk payment processed successfully!", "success");
    }
    
    setIsBulkPaymentModalOpen(false);
    setBulkPaymentCustomer(null);
  };

  // Update payment handler (from modal)
  const handleUpdatePayment = async (updatedTx) => {
    if (!authService.hasPermission(PERMISSIONS.PAYMENTS_EDIT)) {
      showToast("Unauthorized Request: Access Denied", "error");
      return;
    }

    // Backend validation for follow-up date and time (for pending balances)
    if (updatedTx.status !== "Completed" && (!updatedTx.followUpDate || !updatedTx.followUpTime)) {
      showToast("Server Validation Failed: Follow-up Date and Time are mandatory for pending balances.", "error");
      return;
    }

    try {
      let requestData = updatedTx;
      if (updatedTx.receipts && updatedTx.receipts.some(r => r.file)) {
        requestData = new FormData();
        Object.keys(updatedTx).forEach(key => {
          if (key !== 'receipts') {
            requestData.append(key, typeof updatedTx[key] === 'object' ? JSON.stringify(updatedTx[key]) : updatedTx[key]);
          }
        });

        updatedTx.receipts.forEach(r => {
          if (r.file) requestData.append('receipt', r.file);
        });
      }

      await apiService.updateTransaction(updatedTx.id, requestData);

      // Clean up file objects from receipts for local state
      const localTx = { ...updatedTx };
      if (localTx.receipts) {
        localTx.receipts = localTx.receipts.map(r => ({ ...r, file: undefined }));
      }

      setTransactions((prev) =>
        prev.map((t) => (t.id === localTx.id ? localTx : t))
      );
      if (selectedTx?.id === localTx.id) {
        setSelectedTx(localTx);
      }
      showToast(`Payment details updated for ${localTx.id}!`, "success");

      // Fire-and-forget SMS notification
      if (updatedTx.status === "Completed") {
        smsService.sendPaymentReceipt(updatedTx);
      } else if (updatedTx.status === "Pending" || updatedTx.status === "Partially Paid") {
        const balance = updatedTx.balance || updatedTx.amount;
        smsService.sendBalanceDue(updatedTx, balance);
      }
    } catch (error) {
      showToast("Failed to update payment details on server.", "error");
    }
  };

  // Attach receipts handler
  const handleAttachReceipts = (txId, newReceipts) => {
    setTransactions((prev) =>
      prev.map((t) => {
        if (t.id === txId) {
          const updatedReceipts = [...(t.receipts || []), ...newReceipts];
          const updatedTx = { ...t, receipts: updatedReceipts };
          if (selectedTx?.id === txId) setSelectedTx(updatedTx);
          return updatedTx;
        }
        return t;
      })
    );
    showToast(`Attached ${newReceipts.length} receipt(s) to ${txId} successfully!`, "success");
  };

  // Delete attached receipt handler
  const handleDeleteAttachedReceipt = (txId, receiptId) => {
    setTransactions((prev) =>
      prev.map((t) => {
        if (t.id === txId) {
          const updatedReceipts = (t.receipts || []).filter((r) => r.id !== receiptId);
          const updatedTx = { ...t, receipts: updatedReceipts };
          if (selectedTx?.id === txId) setSelectedTx(updatedTx);
          return updatedTx;
        }
        return t;
      })
    );
    showToast("Receipt removed successfully!", "info");
  };


  // Export CSV handler
  const handleExportCsv = () => {
    if (!authService.hasPermission(PERMISSIONS.REPORTS_VIEW)) {
      showToast("Unauthorized Request: Access Denied", "error");
      return;
    }
    if (filteredTransactions.length === 0) {
      showToast("No transactions to export!", "info");
      return;
    }

    let csvContent = "Invoice ID,Date Group,Time,Party Name,Type,Category,Amount (INR),Status,Payment Method,Bank/Provider,UTR Number,UPI ID\n";

    filteredTransactions.forEach((tx) => {
      const row = [
        tx.id,
        tx.dateGroup,
        tx.time,
        `"${tx.name}"`,
        tx.type,
        tx.category,
        tx.amount.toFixed(2),
        tx.status,
        tx.method,
        `"${tx.bank}"`,
        tx.utr || "",
        tx.upiId || ""
      ];
      csvContent += row.join(",") + "\n";
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Indian_Transactions_Report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast(`Exported ${filteredTransactions.length} transactions to CSV!`, "success");
  };

  // Reset filters
  const handleResetFilters = () => {
    setCurrentTab("ALL");
    setSearchQuery("");
    setActiveFilters({
      methods: ["UPI", "MasterCard", "RuPay", "NetBanking", "Amazon Pay"],
      minAmount: null,
      maxAmount: null,
      timePeriod: "ALL"
    });
    showToast("All filters and search reset.", "info");
  };

  if (!isLoggedIn) {
    return (
      <>
        <LoginPage
          onLogin={() => {
            setIsLoggedIn(true);
            const user = authService.getCurrentUser();
            showToast(`Welcome back, ${user.name}!`, "success");
          }}
        />
        <Toast toasts={toasts} />
      </>
    );
  }

  return (
    <div className="max-w-350 mx-auto px-3 sm:px-5 lg:px-8 py-4 sm:py-6 pb-36">
      {/* Top Header */}
      <Header
        transactions={transactions}
        onOpenSearch={() => searchInputRef.current && searchInputRef.current.focus()}
        onQuickSort={handleQuickSort}
        onExportCsv={handleExportCsv}
        onOpenAddModal={() => { setAddModalType(isDriver ? 'vehicle' : 'normal'); setIsAddModalOpen(true); }}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onManageDrivers={() => setIsManageDriversOpen(true)}
        onManageVehicles={() => setIsManageVehiclesOpen(true)}
        onManageCustomers={() => setIsManageCustomersOpen(true)}
        onSelectTransaction={(tx) => setSelectedTx(tx)}
        extraNotifications={inAppNotifications}
        onLogout={() => {
          authService.logout();
          setIsLoggedIn(false);
          showToast("Logged out of merchant portal successfully.", "info");
        }}
      />

      {/* 🔔 Notification permission prompt (Commented Out) */}
      {/* <NotificationPermissionBanner /> */}

      {/* ── Page Router ─────────────────────────────────────────────────────── */}
      {activePage === 'PRODUCTS' && !isDriver && (
        <ProductsPage showToast={showToast} />
      )}

      {activePage === 'QUOTATIONS' && !isDriver && (
        <QuotationsPage showToast={showToast} onConvertToInvoice={() => setActivePage('INVOICES')} />
      )}

      {activePage === 'INVOICES' && !isDriver && (
        <InvoicesPage showToast={showToast} />
      )}

      {activePage === 'SETTINGS' && !isDriver && (
        <CompanySettingsPage showToast={showToast} onBack={() => setActivePage('TRANSACTIONS')} />
      )}

      {(activePage === 'TRANSACTIONS' || activePage === 'VEHICLE_PAYMENTS' || isDriver) && (<>

      {/* Summary Cards Grid */}
      {!isDriver && <SummaryCardsGrid transactions={transactions} />}

      {/* Search and Advanced Filters Bar */}
      <SearchAndFiltersBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onClearSearch={() => setSearchQuery("")}
        onOpenFilters={() => setIsFilterDrawerOpen(true)}
        activeFilterCount={activeFilterCount}
        searchInputRef={searchInputRef}
        onOpenAddModal={() => { setAddModalType(isDriver ? 'vehicle' : 'normal'); setIsAddModalOpen(true); }}
      />

      {/* Main Type Tabs */}
      {!isDriver && (
        <div className="flex items-center gap-2 mb-4 bg-slate-100/50 p-1 rounded-2xl w-max border border-slate-200">
          <button
            onClick={() => setMainTab("TRANSACTIONS")}
            className={`px-5 py-2 rounded-xl text-sm font-bold transition-all ${
              mainTab === "TRANSACTIONS"
                ? "bg-white text-slate-900 shadow-sm border border-slate-200/60"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Transactions
          </button>
          <button
            onClick={() => setMainTab("VEHICLE_PAYMENTS")}
            className={`px-5 py-2 rounded-xl text-sm font-bold transition-all ${
              mainTab === "VEHICLE_PAYMENTS"
                ? "bg-white text-slate-900 shadow-sm border border-slate-200/60"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Vehicle Payments
          </button>
        </div>
      )}

      {/* Status Filter Tabs & View Switcher */}
      {!isDriver && (
        <StatusTabs
          currentTab={currentTab}
          onTabChange={setCurrentTab}
          visibleCount={filteredTransactions.length}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
        />
      )}

      {/* Transaction List or Table */}
      <main className="mt-4">
        <TransactionList
          transactions={consolidatedTransactions}
          totalCount={transactions.length}
          onSelectTransaction={handleSelectTransaction}
          onDeleteRequest={(tx) => {
            if (tx.bills && tx.bills.length > 0) {
              setTxToDelete(tx.bills[tx.bills.length - 1]);
            } else {
              setTxToDelete(tx);
            }
          }}
          onMarkPaid={(tx) => {
            const customerBills = tx.bills && tx.bills.length > 0
              ? tx.bills
              : transactions.filter(t => (tx.id && t.customerId === tx.id) || (tx.phone && t.phone === tx.phone) || (tx.name && t.name === tx.name));
            
            setBulkPaymentCustomer({
              ...tx,
              bills: customerBills && customerBills.length > 0 ? customerBills : [tx]
            });
            setIsBulkPaymentModalOpen(true);
          }}
          onFollowupClick={(tx) => setFollowupHistoryTx(tx.bills ? tx.bills[0] : tx)}
          onCustomerClick={handleCustomerClick}
          onResetFilters={handleResetFilters}
          onEditRequest={(tx) => {
            const targetTx = (tx.bills && tx.bills.length === 1) ? tx.bills[0] : ((tx.bills && tx.bills.length > 0) ? tx.bills[tx.bills.length - 1] : tx);
            const fullTx = transactions.find(t => (t.id && t.id === targetTx.id) || (t._id && t._id === targetTx._id)) || targetTx;
            setTxToEdit(fullTx);
          }}
          onOpenAddModal={() => { setAddModalType(isDriver ? 'vehicle' : 'normal'); setIsAddModalOpen(true); }}
          onBulkDelete={handleBulkDeleteTransactions}
          viewMode={viewMode}
        />
      </main>
      </>)}

      {/* Customer Ledger Drawer */}
      <CustomerLedgerDrawer
        isOpen={!!selectedCustomerLedger}
        onClose={() => setSelectedCustomerLedger(null)}
        customer={selectedCustomerLedger}
        allTransactions={transactions}
        onViewBill={(tx) => {
          const fullTx = transactions.find(t => (t.id && t.id === tx.id) || (t._id && t._id === tx._id)) || tx;
          setSelectedTx(fullTx);
        }}
        onMarkPaid={(tx) => {
          setSelectedCustomerLedger(null);
          const customerBills = selectedCustomerLedger?.bills || transactions.filter(
            (t) => (selectedCustomerLedger?.id && t.customerId === selectedCustomerLedger.id) || (t.phone && selectedCustomerLedger?.phone && t.phone === selectedCustomerLedger.phone) || (t.name && selectedCustomerLedger?.name && t.name === selectedCustomerLedger.name)
          );
          setBulkPaymentCustomer({
            ...(selectedCustomerLedger || tx),
            bills: customerBills && customerBills.length > 0 ? customerBills : [tx]
          });
          setIsBulkPaymentModalOpen(true);
        }}
        onBulkPay={(bills) => {
          const customerBills = bills && bills.length > 0 ? bills : transactions.filter(
            (tx) => (selectedCustomerLedger?.id && tx.customerId === selectedCustomerLedger.id) || (!tx.customerId && tx.phone === selectedCustomerLedger?.phone) || (tx.phone && selectedCustomerLedger?.phone && tx.phone === selectedCustomerLedger.phone)
          );
          setBulkPaymentCustomer({
            ...selectedCustomerLedger,
            bills: customerBills
          });
          setIsBulkPaymentModalOpen(true);
        }}
        onEditBill={(tx) => {
          const fullTx = transactions.find(t => (t.id && t.id === tx.id) || (t._id && t._id === tx._id)) || tx;
          setTxToEdit(fullTx);
        }}
      />

      <BulkPaymentModal
        isOpen={isBulkPaymentModalOpen}
        onClose={() => {
          setIsBulkPaymentModalOpen(false);
          setBulkPaymentCustomer(null);
        }}
        customer={bulkPaymentCustomer}
        onBulkPaymentSubmit={handleBulkPayment}
      />

      {/* Slide-over Detail Drawer */}
      <TransactionDetailDrawer
        isOpen={!!selectedTx}
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
        onDownloadReceipt={(tx) => showToast(`Downloading receipt for ${tx.id}...`, "success")}
        onDeleteRequest={(tx) => {
          setSelectedTx(null);
          setTxToDelete(tx);
        }}
        onEditRequest={(tx) => {
          setSelectedTx(null);
          setTxToEdit(tx);
        }}
        onAttachReceipts={handleAttachReceipts}
        onDeleteAttachedReceipt={handleDeleteAttachedReceipt}
      />

      {/* Add New Transaction Modal */}
      <ManageCustomersModal
        isOpen={isManageCustomersOpen}
        onClose={() => setIsManageCustomersOpen(false)}
        customers={customers}
        onAdd={handleAddCustomer}
        onUpdate={handleUpdateCustomer}
        onDelete={handleDeleteCustomer}
      />

      <AddTransactionModal
        isOpen={isAddModalOpen || !!txToEdit}
        modalType={txToEdit ? 'complex' : addModalType}
        initialData={txToEdit}
        onClose={() => {
          setIsAddModalOpen(false);
          setTxToEdit(null);
        }}
        onAddTransaction={handleAddTransaction}
        onUpdateTransaction={handleUpdatePayment}
        transactions={transactions}
        customers={customers}
        drivers={drivers}
        vehicles={vehicles}
        onAddCustomer={handleAddCustomer}
        onAddDriver={handleAddDriver}
        onAddVehicle={handleAddVehicle}
      />

      {/* Profile Details Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />

      {/* Advanced Filters Drawer */}
      <FilterDrawer
        isOpen={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        activeFilters={activeFilters}
        onApplyFilters={(newFilters) => {
          setActiveFilters(newFilters);
          showToast("Filters applied successfully.", "success");
        }}
        onResetFilters={handleResetFilters}
      />

      <DeleteConfirmModal
        isOpen={Boolean(txToDelete)}
        onClose={() => setTxToDelete(null)}
        onConfirm={() => txToDelete && handleDeleteTransaction(txToDelete.id)}
        transaction={txToDelete}
      />

      {/* Followup History Modal */}
      <FollowupHistoryModal
        isOpen={Boolean(followupHistoryTx)}
        onClose={() => setFollowupHistoryTx(null)}
        transaction={followupHistoryTx}
      />

      {/* Update Payment Modal */}
      <UpdatePaymentModal
        isOpen={Boolean(updatePaymentTx)}
        onClose={() => setUpdatePaymentTx(null)}
        transaction={updatePaymentTx}
        allTransactions={transactions}
        onUpdateTransaction={handleUpdatePayment}
        onSwitchToBulkPay={(customer) => {
          setUpdatePaymentTx(null);
          setBulkPaymentCustomer(customer);
          setIsBulkPaymentModalOpen(true);
        }}
      />

      <ManageDriversModal
        isOpen={isManageDriversOpen}
        onClose={() => setIsManageDriversOpen(false)}
        drivers={drivers}
        onAdd={handleAddDriver}
        onUpdate={handleUpdateDriver}
        onDelete={handleDeleteDriver}
      />

      <ManageEntitiesModal
        isOpen={isManageVehiclesOpen}
        onClose={() => setIsManageVehiclesOpen(false)}
        type="Vehicles"
        data={vehicles}
        onAdd={handleAddVehicle}
        onDelete={handleDeleteVehicle}
      />

      {/* ── Center Quick-Menu Backdrop & Popup Sheet ── */}
      {isNavMenuOpen && (
        <>
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 transition-opacity animate-in fade-in duration-200"
            onClick={() => setIsNavMenuOpen(false)}
          />
          <div className="fixed bottom-20 sm:bottom-24 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-100 p-4 sm:p-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <LayoutGrid className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-800">Quick Modules & Actions</h3>
              </div>
              <button
                onClick={() => setIsNavMenuOpen(false)}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {/* Products */}
              <button
                onClick={() => { setActivePage('PRODUCTS'); setIsNavMenuOpen(false); }}
                className={`flex items-center gap-2.5 p-3 rounded-2xl border transition-all text-left cursor-pointer group ${
                  activePage === 'PRODUCTS'
                    ? 'bg-orange-100 border-orange-300'
                    : 'bg-orange-50/70 hover:bg-orange-100/70 border-orange-100/80'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-orange-500 text-white flex items-center justify-center shadow-sm shadow-orange-500/20 group-hover:scale-105 transition-transform shrink-0">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Products</div>
                  <div className="text-[10px] text-slate-500">Items Catalog</div>
                </div>
              </button>

              {/* Quotations */}
              <button
                onClick={() => { setActivePage('QUOTATIONS'); setIsNavMenuOpen(false); }}
                className={`flex items-center gap-2.5 p-3 rounded-2xl border transition-all text-left cursor-pointer group ${
                  activePage === 'QUOTATIONS'
                    ? 'bg-violet-100 border-violet-300'
                    : 'bg-violet-50/70 hover:bg-violet-100/70 border-violet-100/80'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-violet-600 text-white flex items-center justify-center shadow-sm shadow-violet-600/20 group-hover:scale-105 transition-transform shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Quotations</div>
                  <div className="text-[10px] text-slate-500">Estimates</div>
                </div>
              </button>

              {/* Invoices */}
              <button
                onClick={() => { setActivePage('INVOICES'); setIsNavMenuOpen(false); }}
                className={`flex items-center gap-2.5 p-3 rounded-2xl border transition-all text-left cursor-pointer group ${
                  activePage === 'INVOICES'
                    ? 'bg-teal-100 border-teal-300'
                    : 'bg-teal-50/70 hover:bg-teal-100/70 border-teal-100/80'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm shadow-teal-600/20 group-hover:scale-105 transition-transform shrink-0">
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Invoices</div>
                  <div className="text-[10px] text-slate-500">Sales & Bills</div>
                </div>
              </button>

              {/* Settings / Setup */}
              <button
                onClick={() => { setActivePage('SETTINGS'); setIsNavMenuOpen(false); }}
                className={`flex items-center gap-2.5 p-3 rounded-2xl border transition-all text-left cursor-pointer group ${
                  activePage === 'SETTINGS'
                    ? 'bg-blue-100 border-blue-300'
                    : 'bg-blue-50/70 hover:bg-blue-100/70 border-blue-100/80'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm shadow-blue-600/20 group-hover:scale-105 transition-transform shrink-0">
                  <Settings className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Setup</div>
                  <div className="text-[10px] text-slate-500">GST & Company</div>
                </div>
              </button>

              {/* Record Payment */}
              <button
                onClick={() => { setActivePage('TRANSACTIONS'); setAddModalType('normal'); setIsAddModalOpen(true); setIsNavMenuOpen(false); }}
                className="flex items-center gap-2.5 p-3 rounded-2xl bg-emerald-50/70 hover:bg-emerald-100/70 border border-emerald-100/80 transition-all text-left cursor-pointer group"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shadow-emerald-600/20 group-hover:scale-105 transition-transform shrink-0">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Add Payment</div>
                  <div className="text-[10px] text-slate-500">New Receipt</div>
                </div>
              </button>

              {/* Vehicle Payment */}
              <button
                onClick={() => { setActivePage('TRANSACTIONS'); setMainTab('VEHICLE_PAYMENTS'); setIsNavMenuOpen(false); }}
                className="flex items-center gap-2.5 p-3 rounded-2xl bg-amber-50/70 hover:bg-amber-100/70 border border-amber-100/80 transition-all text-left cursor-pointer group"
              >
                <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-sm shadow-amber-600/20 group-hover:scale-105 transition-transform shrink-0">
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Vehicle</div>
                  <div className="text-[10px] text-slate-500">Trip Expenses</div>
                </div>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Floating Bottom Nav Dock */}
      <div className="fixed bottom-0 sm:bottom-4 left-0 sm:left-1/2 sm:-translate-x-1/2 z-40 w-full sm:w-auto">
        <div className="bg-white/95 backdrop-blur-md sm:shadow-2xl sm:rounded-2xl border-t sm:border border-slate-200/80 px-4 sm:px-6 py-2 sm:py-2 flex items-center justify-between sm:justify-center sm:gap-6 w-full pb-safe sm:pb-2">
          
          {/* Left: Transactions */}
          <button
            onClick={() => { setActivePage('TRANSACTIONS'); setMainTab('TRANSACTIONS'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl text-[10px] sm:text-xs font-bold transition-all cursor-pointer ${
              activePage === 'TRANSACTIONS' && mainTab === 'TRANSACTIONS'
                ? 'bg-blue-100 text-blue-700'
                : 'text-slate-500 hover:text-blue-700 hover:bg-slate-50'
            }`}
          >
            <List className="w-4 h-4" />
            <span>Txns</span>
          </button>

          {/* Left: Vehicle */}
          <button
            onClick={() => { setActivePage('TRANSACTIONS'); setMainTab('VEHICLE_PAYMENTS'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl text-[10px] sm:text-xs font-bold transition-all cursor-pointer ${
              activePage === 'TRANSACTIONS' && mainTab === 'VEHICLE_PAYMENTS'
                ? 'bg-emerald-100 text-emerald-700'
                : 'text-slate-500 hover:text-emerald-700 hover:bg-slate-50'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>Veh</span>
          </button>

          {/* ⭕ CENTER ELEVATED CIRCULAR BUTTON (Open/Close FAB) */}
          <div className="relative -mt-6 flex flex-col items-center">
            <button
              onClick={() => setIsNavMenuOpen(!isNavMenuOpen)}
              className={`w-13 h-13 rounded-full flex items-center justify-center shadow-xl border-4 border-slate-50 transition-all duration-300 cursor-pointer ${
                isNavMenuOpen
                  ? 'bg-slate-900 text-white rotate-45 scale-105 shadow-slate-900/30'
                  : 'bg-linear-to-tr from-blue-600 via-indigo-600 to-blue-700 text-white hover:scale-105 shadow-blue-500/40 active:scale-95'
              }`}
              title="Open Modules Menu"
            >
              <Plus className="w-6 h-6 transition-transform duration-300" />
            </button>
            <span className="text-[9px] font-bold text-slate-500 mt-0.5">
              {isNavMenuOpen ? 'Close' : 'Menu'}
            </span>
          </div>

          {/* Right: Invoices */}
          <button
            onClick={() => setActivePage('INVOICES')}
            className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl text-[10px] sm:text-xs font-bold transition-all cursor-pointer ${
              activePage === 'INVOICES'
                ? 'bg-teal-100 text-teal-700'
                : 'text-slate-500 hover:text-teal-700 hover:bg-slate-50'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>Invoices</span>
          </button>

          {/* Right: Profile */}
          <button
            onClick={() => setIsProfileModalOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl text-[10px] sm:text-xs font-bold text-slate-500 hover:text-purple-700 hover:bg-slate-50 transition-all cursor-pointer"
          >
            <User className="w-4 h-4" />
            <span className="truncate max-w-12">{currentUser?.name?.split(' ')[0] || 'Me'}</span>
          </button>

        </div>
      </div>

      {/* Toast Notifications */}
      <Toast toasts={toasts} />
    </div>
  );
}
