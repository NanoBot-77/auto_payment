import React, { useState, useMemo } from 'react';
import { X, Search, SlidersHorizontal, ArrowDownUp, CheckCircle, Clock, AlertCircle, PieChart, BadgeIndianRupee, Download, Share2, Calendar, FileText, Paperclip, Eye, Layers, Pencil } from 'lucide-react';
import { formatINR, calculateAgingDays, safeParseDate, toDisplayDate } from '../data/mockTransactions';
import PermissionGuard from './PermissionGuard';
import { PERMISSIONS } from '../services/auth/AuthService';

// Format any date value into date-month-year (DD-MM-YYYY)
const formatDateDMY = (dateVal) => {
  if (!dateVal) return '';
  const d = safeParseDate(dateVal);
  if (!d) return String(dateVal);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
};

const formatFollowupDate = (dateStr) => {
  if (!dateStr) return '';
  const str = String(dateStr).trim();
  const parts = str.split(/\s+(?=\d{1,2}:\d{2})/);
  if (parts.length === 2) {
    const dFormatted = formatDateDMY(parts[0]);
    return `${dFormatted} ${parts[1]}`.trim();
  }
  const d = safeParseDate(str);
  if (!d) return str;
  return formatDateDMY(d);
};

export default function CustomerLedgerDrawer({ isOpen, onClose, customer, allTransactions = [], onMarkPaid, onBulkPay, onEditBill, onViewBill }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL, COMPLETED, PENDING, PARTIAL, FAILED
  const [sortOrder, setSortOrder] = useState('DESC'); // DESC = Newest first, ASC = Oldest first
  const [previewReceipt, setPreviewReceipt] = useState(null);

  // Filter transactions belonging to this customer
  const customerBills = useMemo(() => {
    if (!customer) return [];
    const matched = allTransactions.filter((tx) => {
      const custId = customer.id || customer._id;
      if (custId && (tx.customerId === custId || tx.customer === custId)) return true;

      const custPhone = customer.phone && String(customer.phone).trim();
      const txPhone = tx.phone && String(tx.phone).trim();
      if (custPhone && custPhone !== "0000000000" && txPhone && txPhone !== "0000000000" && custPhone === txPhone) {
        return true;
      }

      if (customer.name && tx.name && customer.name.trim().toLowerCase() === tx.name.trim().toLowerCase()) {
        return true;
      }

      if (custId && (tx.id === custId || tx._id === custId)) {
        return true;
      }

      return false;
    });

    if (matched.length > 0) return matched;
    if (customer.bills && customer.bills.length > 0) return customer.bills;
    return [];
  }, [allTransactions, customer]);

  // Derived Summary Metrics
  const totalLifetimeValue = customerBills.reduce((acc, tx) => acc + (parseFloat(tx.amount) || 0), 0);
  const totalAmountPaid = customerBills.reduce((acc, tx) => acc + (tx.status === 'Completed' ? (parseFloat(tx.amount) || 0) : (parseFloat(tx.amountPaid) || 0)), 0);
  const totalOutstandingBalance = Math.max(0, totalLifetimeValue - totalAmountPaid);

  // Search, Filter, and Sort the bills
  const filteredBills = useMemo(() => {
    let result = [...customerBills];

    // Status Filter
    if (statusFilter !== 'ALL') {
      result = result.filter(tx => {
        const s = tx.status?.toLowerCase() || '';
        if (statusFilter === 'COMPLETED') return s === 'completed' || s === 'success';
        if (statusFilter === 'PENDING') return s === 'pending';
        if (statusFilter === 'PARTIAL') return s.includes('partial');
        if (statusFilter === 'FAILED') return s === 'failed';
        return true;
      });
    }

    // Search Query (Bill Number / ID)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(tx => tx.id.toLowerCase().includes(q));
    }

    // Sorting (Assume tx.id is relatively chronological or parse date)
    result.sort((a, b) => {
      if (sortOrder === 'DESC') {
        return b.id.localeCompare(a.id);
      } else {
        return a.id.localeCompare(b.id);
      }
    });

    return result;
  }, [customerBills, statusFilter, searchQuery, sortOrder]);

  if (!isOpen || !customer) return null;

  // Generate & download a styled receipt PNG using Canvas
  const downloadReceiptAsImage = (tx) => {
    const canvas = document.createElement('canvas');
    const W = 600, H = 880;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const isCredit = tx.type === 'CREDIT';
    const accentColor = isCredit ? '#059669' : '#DC2626';
    const brand = '#FB1E01';

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = brand;
    ctx.fillRect(0, 0, W, 120);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(60, 60, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = brand;
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('₹', 60, 67);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('Payment Details', 105, 52);
    ctx.font = '13px Arial';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText('Official Transaction Receipt', 105, 74);
    ctx.fillText(`Generated: ${new Date().toLocaleString('en-IN')}`, 105, 92);

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(30, 140, W - 60, 130);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.strokeRect(30, 140, W - 60, 130);

    const descText = tx.description || tx.notes || (tx.notesHistory && tx.notesHistory.length > 0 ? tx.notesHistory[tx.notesHistory.length - 1].text : '') || 'INVOICE RECEIPT';
    ctx.fillStyle = '#64748b';
    ctx.font = '13px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(descText.length > 35 ? descText.substring(0, 32) + '...' : descText, W / 2, 172);

    ctx.fillStyle = accentColor;
    ctx.font = 'bold 42px Arial';
    const amtText = formatINR(tx.amount);
    ctx.fillText(amtText, W / 2, 226);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px Arial';
    ctx.fillText('Total Bill Amount', W / 2, 252);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 290, W, 30);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 13px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`Invoice: ${tx.id}`, 42, 310);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748b';
    ctx.font = '12px Arial';
    ctx.fillText(`${formatDateDMY(tx.billDate) || formatDateDMY(tx.dateGroup) || tx.billDate || tx.dateGroup || 'Today'}`, W - 42, 310);

    const aging = calculateAgingDays(tx);
    const rows = [
      ['Customer Name', customer.name || tx.name || '—'],
      ['Mobile Number', customer.phone || tx.phone || '—'],
      ['Aging', `${aging} ${aging === 1 ? 'Day' : 'Days'}`],
      ['Payment Method', `${tx.method || 'UPI'} (${tx.bank || 'Default'})`],
      ['Total Invoice Amount', formatINR(tx.amount)],
      ['Balance Due', formatINR(Math.max(0, (parseFloat(tx.amount) || 0) - (parseFloat(tx.amountPaid) || 0)))],
    ];

    const startY = 335;
    const rowH = 58;
    rows.forEach((row, i) => {
      const y = startY + i * rowH;
      ctx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#ffffff';
      ctx.fillRect(30, y, W - 60, rowH);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.strokeRect(30, y, W - 60, rowH);

      ctx.fillStyle = '#64748b';
      ctx.font = '12px Arial';
      ctx.textAlign = 'left';
      ctx.fillText(row[0], 50, y + 33);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 13px Arial';
      ctx.textAlign = 'right';
      ctx.fillText(row[1], W - 50, y + 33);
    });

    const footerY = startY + rows.length * rowH + 20;
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, footerY, W, H - footerY);
    ctx.fillStyle = brand;
    ctx.font = 'bold 13px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Payment Details — PCI-DSS Level 1 Secured', W / 2, footerY + 30);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px Arial';
    ctx.fillText('This is a computer-generated receipt. No signature required.', W / 2, footerY + 52);

    const link = document.createElement('a');
    link.download = `Receipt-${tx.id}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const shareInvoice = (tx) => {
    const amt = parseFloat(tx.amount) || 0;
    const paid = tx.status === 'Completed' ? amt : (parseFloat(tx.amountPaid) || 0);
    const balance = Math.max(0, amt - paid);
    const desc = tx.description || tx.notes || (tx.notesHistory && tx.notesHistory.length > 0 ? tx.notesHistory[tx.notesHistory.length - 1].text : '');
    const aging = calculateAgingDays(tx);
    const billDateFormatted = formatDateDMY(tx.billDate) || formatDateDMY(tx.dateGroup);
    
    const shareText = `*Invoice Bill Details*\nBill No: ${tx.id}${billDateFormatted ? `\nDate: ${billDateFormatted}` : ''}\nCustomer: ${customer.name}\nPhone: ${customer.phone}\nAging: ${aging} ${aging === 1 ? 'Day' : 'Days'}\nTotal Amount: ${formatINR(amt)}\nBalance Due: ${balance === 0 ? 'Cleared (Paid)' : formatINR(balance)}${desc ? `\nDescription: ${desc}` : ''}`;

    if (navigator.share) {
      navigator.share({
        title: `Invoice ${tx.id} - ${customer.name}`,
        text: shareText,
      }).catch((err) => {
        const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
        window.open(waUrl, '_blank');
      });
    } else {
      const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
      window.open(waUrl, '_blank');
    }
  };

  // Generate & download unpaid/outstanding customer statement receipt PNG
  const downloadFullStatementAsImage = () => {
    const pendingBills = customerBills.filter((tx) => {
      const amt = parseFloat(tx.amount) || 0;
      const isCompleted = tx.status?.toLowerCase() === 'completed' || tx.status?.toLowerCase() === 'success';
      const paid = isCompleted ? amt : (parseFloat(tx.amountPaid) || 0);
      return Math.max(0, amt - paid) > 0;
    });

    const statementTotalAmount = pendingBills.reduce((acc, tx) => acc + (parseFloat(tx.amount) || 0), 0);
    const statementTotalPaid = pendingBills.reduce((acc, tx) => acc + (parseFloat(tx.amountPaid) || 0), 0);
    const statementOutstanding = Math.max(0, statementTotalAmount - statementTotalPaid);

    const canvas = document.createElement('canvas');
    const W = 780;
    const headerH = 140;
    const summaryH = 90;
    const rowH = 45;
    const tableHeaderH = 40;
    const footerH = 80;
    const rowCount = Math.max(1, pendingBills.length);
    const H = headerH + summaryH + tableHeaderH + (rowCount * rowH) + footerH + 40;

    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const brand = '#FB1E01';

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = brand;
    ctx.fillRect(0, 0, W, 120);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`Customer Statement: ${customer.name}`, 30, 52);
    ctx.font = '14px Arial';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText(`Phone: ${customer.phone}  •  Total Bills: ${pendingBills.length}`, 30, 78);
    ctx.fillText(`Generated On: ${new Date().toLocaleString('en-IN')}`, 30, 98);

    const sumY = 135;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(30, sumY, W - 60, 80);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.strokeRect(30, sumY, W - 60, 80);

    const colW = (W - 60) / 3;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 11px Arial';
    ctx.fillText('TOTAL AMOUNT', 30 + colW * 0.5, sumY + 28);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 18px Arial';
    ctx.fillText(formatINR(statementTotalAmount), 30 + colW * 0.5, sumY + 56);

    ctx.fillStyle = '#059669';
    ctx.font = 'bold 11px Arial';
    ctx.fillText('TOTAL PAID', 30 + colW * 1.5, sumY + 28);
    ctx.font = 'bold 18px Arial';
    ctx.fillText(formatINR(statementTotalPaid), 30 + colW * 1.5, sumY + 56);

    ctx.fillStyle = statementOutstanding > 0 ? '#dc2626' : '#64748b';
    ctx.font = 'bold 11px Arial';
    ctx.fillText('OUTSTANDING', 30 + colW * 2.5, sumY + 28);
    ctx.font = 'bold 18px Arial';
    ctx.fillText(formatINR(statementOutstanding), 30 + colW * 2.5, sumY + 56);

    const tHeadY = sumY + 100;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(30, tHeadY, W - 60, 36);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('Bill No', 45, tHeadY + 22);
    ctx.fillText('Date', 150, tHeadY + 22);
    ctx.fillText('Aging', 245, tHeadY + 22);
    ctx.fillText('Description', 325, tHeadY + 22);
    ctx.textAlign = 'right';
    ctx.fillText('Total Amount', 610, tHeadY + 22);
    ctx.fillText('Balance Due', W - 45, tHeadY + 22);

    const startRowY = tHeadY + 36;
    if (pendingBills.length === 0) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(30, startRowY, W - 60, rowH);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.strokeRect(30, startRowY, W - 60, rowH);

      ctx.fillStyle = '#059669';
      ctx.font = 'bold 13px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('All bills are cleared — no pending balance.', W / 2, startRowY + 27);
    } else {
      pendingBills.forEach((tx, idx) => {
        const y = startRowY + idx * rowH;
        ctx.fillStyle = idx % 2 === 0 ? '#f8fafc' : '#ffffff';
        ctx.fillRect(30, y, W - 60, rowH);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.strokeRect(30, y, W - 60, rowH);

        const amt = parseFloat(tx.amount) || 0;
        const paid = parseFloat(tx.amountPaid) || 0;
        const bal = Math.max(0, amt - paid);
        const desc = tx.description || tx.notes || (tx.notesHistory && tx.notesHistory.length > 0 ? tx.notesHistory[tx.notesHistory.length - 1].text : '') || '—';
        const truncatedDesc = desc.length > 25 ? desc.substring(0, 22) + '...' : desc;
        const agingDays = calculateAgingDays(tx);

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'left';
        ctx.fillText(String(tx.id ?? '—'), 45, y + 26);

        ctx.fillStyle = '#64748b';
        ctx.font = '12px Arial';
        ctx.fillText(formatDateDMY(tx.billDate) || formatDateDMY(tx.dateGroup) || tx.billDate || tx.dateGroup || '—', 150, y + 26);

        ctx.fillStyle = agingDays > 60 ? '#dc2626' : (agingDays > 30 ? '#d97706' : '#64748b');
        ctx.font = 'bold 11px Arial';
        ctx.fillText(`${agingDays} ${agingDays === 1 ? 'day' : 'days'}`, 245, y + 26);

        ctx.fillStyle = '#64748b';
        ctx.font = '11px Arial';
        ctx.fillText(truncatedDesc, 325, y + 26);

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'right';
        ctx.fillText(formatINR(amt), 610, y + 26);

        ctx.fillStyle = '#dc2626';
        ctx.fillText(formatINR(bal), W - 45, y + 26);
      });
    }

    const endY = startRowY + rowCount * rowH + 20;
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, endY, W, H - endY);
    ctx.fillStyle = brand;
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Official Customer Statement — PCI-DSS Level 1 Secured', W / 2, endY + 28);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px Arial';
    ctx.fillText('Computer generated full ledger report.', W / 2, endY + 48);

    const link = document.createElement('a');
    link.download = `Statement_${customer.name.replace(/\s+/g, '_')}_${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const getStatusColor = (status) => {
    const s = status?.toLowerCase() || '';
    if (s === 'completed' || s === 'success') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (s.includes('partial')) return 'bg-purple-50 text-purple-700 border-purple-200';
    if (s === 'pending') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-rose-50 text-rose-700 border-rose-200';
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end bg-slate-900/40 backdrop-blur-xs animate-slide-in">
      {/* Drawer Container */}
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col justify-between">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-200 bg-white z-10 flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-heading text-lg sm:text-xl font-black text-slate-900 leading-tight hover:text-[#FB1E01] transition-colors truncate">
              {customer.name}
            </h3>
            <div className="text-xs font-semibold text-slate-500 tracking-tight mt-0.5 flex items-center gap-1.5 flex-wrap">
              <span className="font-mono text-slate-600">{customer.phone}</span>
              <span className="text-[10px] sm:text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100 whitespace-nowrap">
                {customerBills.length} {customerBills.length === 1 ? 'Bill' : 'Bills'}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {totalOutstandingBalance > 0 && (
              <PermissionGuard permission={PERMISSIONS.PAYMENTS_EDIT}>
                <button
                  onClick={() => onBulkPay && onBulkPay(customerBills)}
                  className="h-8 sm:h-9 px-2.5 sm:px-3.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-[11px] sm:text-xs flex items-center gap-1 sm:gap-1.5 shadow-sm shadow-purple-600/20 transition-all cursor-pointer whitespace-nowrap"
                  title="Make a Bulk Payment"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Bulk Pay</span>
                </button>
              </PermissionGuard>
            )}
            <button
              onClick={downloadFullStatementAsImage}
              className="h-8 sm:h-9 px-2.5 sm:px-3.5 bg-[#FB1E01] hover:bg-[#E01A01] text-white rounded-xl font-bold text-[11px] sm:text-xs flex items-center gap-1 sm:gap-1.5 shadow-sm shadow-[#FB1E01]/20 transition-all cursor-pointer whitespace-nowrap"
              title="Download Full Customer Statement / Ledger"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Full Statement</span>
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto bg-slate-50/50">
          
          {/* Summary Cards */}
          <div className="p-3 sm:p-6 grid grid-cols-3 gap-2 sm:gap-4 border-b border-slate-200 bg-white">
            <div className="bg-slate-50 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 border border-slate-100 min-w-0">
              <div className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">Total Amount</div>
              <div className="text-xs sm:text-xl font-black text-slate-800 mt-0.5 sm:mt-1 truncate">{formatINR(totalLifetimeValue)}</div>
            </div>
            <div className="bg-emerald-50 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 border border-emerald-100 min-w-0">
              <div className="text-[9px] sm:text-[10px] font-bold text-emerald-500 uppercase tracking-wider truncate">Total Paid</div>
              <div className="text-xs sm:text-xl font-black text-emerald-700 mt-0.5 sm:mt-1 truncate">{formatINR(totalAmountPaid)}</div>
            </div>
            <div className={`rounded-xl sm:rounded-2xl p-2.5 sm:p-4 border min-w-0 ${totalOutstandingBalance > 0 ? 'bg-rose-50 border-rose-100' : 'bg-slate-50 border-slate-100'}`}>
              <div className={`text-[9px] sm:text-[10px] font-bold uppercase tracking-wider truncate ${totalOutstandingBalance > 0 ? 'text-rose-400' : 'text-slate-400'}`}>Outstanding</div>
              <div className={`text-xs sm:text-xl font-black mt-0.5 sm:mt-1 truncate ${totalOutstandingBalance > 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                {formatINR(totalOutstandingBalance)}
              </div>
            </div>
          </div>

          {/* Controls: Search, Filter, Sort */}
          <div className="px-4 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row gap-2.5 sm:gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search Bill No..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 sm:py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus:border-[#FB1E01] focus:ring-1 focus:ring-[#FB1E01] transition-all"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="flex-1 sm:flex-none px-2.5 py-2 sm:py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 focus:outline-none focus:border-[#FB1E01] cursor-pointer"
              >
                <option value="ALL">All Status</option>
                <option value="PENDING">Pending</option>
                <option value="PARTIAL">Partial</option>
                <option value="COMPLETED">Completed</option>
                <option value="FAILED">Failed</option>
              </select>
              <button
                onClick={() => setSortOrder(sortOrder === 'DESC' ? 'ASC' : 'DESC')}
                className="px-2.5 py-2 sm:py-2.5 bg-white border border-slate-200 rounded-xl text-slate-700 hover:text-[#FB1E01] hover:border-[#FB1E01] transition-colors flex items-center gap-1 cursor-pointer"
                title="Toggle Chronological Order"
              >
                <ArrowDownUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="text-xs sm:text-sm font-semibold">{sortOrder === 'DESC' ? 'Newest' : 'Oldest'}</span>
              </button>
            </div>
          </div>

          {/* Ledger List */}
          <div className="px-4 sm:px-6 pb-6 space-y-3">
            {filteredBills.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-sm font-semibold text-slate-500">No matching bills found.</p>
              </div>
            ) : (
              filteredBills.map((tx) => {
                const isPaid = tx.status?.toLowerCase() === 'completed';
                const amt = parseFloat(tx.amount) || 0;
                const paid = isPaid ? amt : (parseFloat(tx.amountPaid) || 0);
                const balance = Math.max(0, amt - paid);
                const agingDays = calculateAgingDays(tx);
                const paymentHistory = tx.paymentHistory || [];
                const lastPayment = paymentHistory.length > 0 ? paymentHistory[paymentHistory.length - 1].date : 'N/A';
                const hasNotes = Boolean((tx.notesHistory && tx.notesHistory.length > 0) || tx.notes || tx.description);
                const hasReceipts = Boolean(tx.receipts && tx.receipts.length > 0);
                const followupDateStr = formatFollowupDate(tx.followupDate || tx.followUpDate);

                return (
                  <div key={tx.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs hover:shadow-sm transition-all">
                    {/* Top Section: Side-by-side Bill No & Ageing */}
                    <div className="flex justify-between items-start mb-2.5 gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-500">Bill No:</span>
                            <span className="font-heading font-black text-slate-900 text-sm">{tx.id}</span>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border font-mono ${
                            balance === 0
                              ? 'bg-slate-50 text-slate-500 border-slate-200'
                              : agingDays > 60
                                ? 'bg-rose-100 text-rose-700 border-rose-200'
                                : agingDays > 30
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-red-50 text-red-600 border-red-100'
                          }`}>
                            Ageing: {agingDays} {agingDays === 1 ? 'Day' : 'Days'}
                          </span>
                        </div>
                        <p className="text-[11px] font-medium text-slate-500 mt-0.5 flex items-center gap-1">
                          <span className="font-bold text-slate-400">Bill Date:</span>
                          <span className="text-slate-700 font-semibold">{formatDateDMY(tx.billDate) || formatDateDMY(tx.dateGroup) || tx.billDate || tx.dateGroup || '—'}</span>
                        </p>
                      </div>
                    </div>

                    {/* Amount Grid */}
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 block mb-0.5">Total Amount</span>
                        <span className="text-sm font-black text-slate-800">{formatINR(tx.amount)}</span>
                      </div>
                      <div className={`p-2.5 rounded-xl border ${balance > 0 ? 'bg-rose-50/50 border-rose-100' : 'bg-emerald-50/50 border-emerald-100'}`}>
                        <span className="text-[10px] font-bold text-slate-400 block mb-0.5">Balance Due</span>
                        <span className={`text-sm font-black ${balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {balance === 0 ? 'Cleared' : formatINR(balance)}
                        </span>
                      </div>
                    </div>

                    {/* Followup Date Info Bar (If scheduled) */}
                    {followupDateStr && (
                      <div className="mb-3 p-2 bg-amber-50/80 border border-amber-200/80 rounded-xl flex items-center justify-between text-xs text-amber-900">
                        <div className="flex items-center gap-1.5 font-semibold">
                          <Calendar className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>Follow-up: <strong>{followupDateStr}</strong>{tx.followUpTime && !followupDateStr.toLowerCase().includes(tx.followUpTime.toLowerCase()) ? ` at ${tx.followUpTime}` : ''}</span>
                        </div>
                        <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded">Scheduled</span>
                      </div>
                    )}

                    {/* Details Panel (Directly Shown) */}
                    {(paymentHistory.length > 0 || hasNotes || hasReceipts) && (
                      <div className="space-y-3 my-3 pt-3 border-t border-slate-100">
                        {/* Payment History */}
                        {paymentHistory.length > 0 && (
                          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-2">
                            <div className="flex justify-between items-center text-xs font-bold text-slate-800">
                              <span className="flex items-center gap-1 text-emerald-600">
                                <Clock className="w-3.5 h-3.5" /> Payment History ({paymentHistory.length})
                              </span>
                            </div>
                            <div className="space-y-1.5">
                              {paymentHistory.map((ph, pIdx) => (
                                <div key={pIdx} className="flex justify-between items-center text-xs bg-white p-2 rounded-lg border border-slate-200">
                                  <div>
                                    <span className="font-bold text-slate-800">₹{parseFloat(ph.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                                    <span className="text-[10px] text-slate-400 block">Via {ph.method || 'Payment'}</span>
                                  </div>
                                  <div className="text-right">
                                    <span className="text-slate-600 font-medium">{formatDateDMY(ph.date) || ph.date}</span>
                                    {ph.time && <span className="text-[10px] text-slate-400 block">{ph.time}</span>}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Notes / Description */}
                        {hasNotes && (
                          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1.5">
                            <div className="flex items-center gap-1 text-xs font-bold text-slate-800">
                              <FileText className="w-3.5 h-3.5 text-[#FB1E01]" />
                              <span>Description</span>
                            </div>
                            <div className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200 whitespace-pre-wrap">
                              {(tx.notesHistory && tx.notesHistory.length > 0)
                                ? tx.notesHistory.map((n, ni) => (
                                    <div key={ni} className="border-b border-slate-100 last:border-0 pb-1 last:pb-0 mb-1 last:mb-0">
                                      <p>{n.text}</p>
                                      {(n.date || n.time) && <span className="text-[10px] text-slate-400 block">{formatDateDMY(n.date) || n.date} {n.time || ''}</span>}
                                    </div>
                                  ))
                                : (tx.description || tx.notes)}
                            </div>
                          </div>
                        )}

                        {/* Attached Receipts */}
                        {hasReceipts && (
                          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-2">
                            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                              <span className="flex items-center gap-1">
                                <Paperclip className="w-3.5 h-3.5 text-[#FB1E01]" />
                                <span>Attached Receipts & Invoices</span>
                              </span>
                              <span className="text-[10px] bg-red-50 text-[#FB1E01] px-2 py-0.5 rounded font-bold">
                                {tx.receipts.length} file(s)
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {tx.receipts.map((file) => (
                                <div key={file.id} className="flex items-center justify-between p-2 bg-white rounded-lg border border-slate-200">
                                  <div className="flex items-center gap-2 min-w-0 flex-1">
                                    {file.type?.includes('image') ? (
                                      <div
                                        onClick={() => setPreviewReceipt(file)}
                                        className="w-8 h-8 rounded bg-slate-100 overflow-hidden shrink-0 cursor-pointer border border-slate-200 flex items-center justify-center relative group"
                                        title="View full preview"
                                      >
                                        <img src={file.dataUrl} alt="rcp" className="w-full h-full object-cover" />
                                      </div>
                                    ) : (
                                      <div className="w-8 h-8 rounded bg-red-50 text-[#FB1E01] font-bold text-[10px] flex items-center justify-center shrink-0">
                                        PDF
                                      </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <p className="text-xs font-semibold text-slate-800 truncate" title={file.name}>{file.name}</p>
                                      <span className="text-[10px] text-slate-400">{file.size}</span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    {file.type?.includes('image') && (
                                      <button
                                        type="button"
                                        onClick={() => setPreviewReceipt(file)}
                                        className="p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                                        title="View image"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const link = document.createElement("a");
                                        link.href = file.dataUrl;
                                        link.download = file.name || `Receipt_${Date.now()}`;
                                        link.click();
                                      }}
                                      className="p-1 text-slate-500 hover:text-[#FB1E01] rounded cursor-pointer"
                                      title="Download file"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action Footer */}
                    <div className="flex items-center justify-end pt-3 border-t border-slate-100 gap-1.5 sm:gap-2 flex-wrap">
                      <button
                        onClick={() => downloadReceiptAsImage(tx)}
                        className="h-7 px-2 sm:px-2.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold transition-all cursor-pointer border border-slate-200"
                        title="Download Receipt Image"
                      >
                        <Download className="w-3.5 h-3.5 text-slate-600" />
                        <span>Download</span>
                      </button>
                      <button
                        onClick={() => shareInvoice(tx)}
                        className="h-7 px-2 sm:px-2.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold transition-all cursor-pointer border border-blue-200"
                        title="Share Bill via WhatsApp / Native Share"
                      >
                        <Share2 className="w-3.5 h-3.5 text-blue-600" />
                        <span>Share</span>
                      </button>
                      <button
                        onClick={() => onViewBill && onViewBill(tx)}
                        className="h-7 px-2 sm:px-2.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold transition-all cursor-pointer"
                        title="View Bill Details"
                      >
                        <Eye className="w-3.5 h-3.5 text-slate-500" />
                        <span>View</span>
                      </button>
                      <PermissionGuard permission={PERMISSIONS.PAYMENTS_EDIT}>
                        <button
                          onClick={() => onEditBill && onEditBill(tx)}
                          className="h-7 px-2 sm:px-2.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold transition-all cursor-pointer"
                          title="Edit Bill Details"
                        >
                          <Pencil className="w-3.5 h-3.5 text-slate-500" />
                          <span>Edit</span>
                        </button>
                      </PermissionGuard>
                      {!isPaid && (
                        <PermissionGuard permission={PERMISSIONS.PAYMENTS_EDIT}>
                          <button
                            onClick={() => onMarkPaid && onMarkPaid(tx)}
                            className="h-7 px-2.5 sm:px-3 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold transition-all cursor-pointer"
                          >
                            <BadgeIndianRupee className="w-3.5 h-3.5" />
                            <span>Pay</span>
                          </button>
                        </PermissionGuard>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

        </div>
      </div>

      {/* Receipt Image Zoom Preview Modal */}
      {previewReceipt && (
        <div 
          className="fixed inset-0 z-60 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewReceipt(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-xl w-full p-4 shadow-2xl border border-slate-200 flex flex-col relative animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-3">
              <span className="font-bold text-sm text-slate-800 truncate flex items-center gap-2" title={previewReceipt.name}>
                <FileText className="w-4 h-4 text-[#FB1E01]" />
                <span>{previewReceipt.name} ({previewReceipt.size})</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const link = document.createElement("a");
                    link.href = previewReceipt.dataUrl;
                    link.download = previewReceipt.name || "Receipt.png";
                    link.click();
                  }}
                  className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
                <button
                  onClick={() => setPreviewReceipt(null)}
                  className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="max-h-[70vh] overflow-auto flex items-center justify-center bg-slate-100 rounded-xl p-2">
              <img src={previewReceipt.dataUrl} alt="Receipt preview" className="max-w-full max-h-full object-contain rounded-lg shadow-xs" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
