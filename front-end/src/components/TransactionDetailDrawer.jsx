import React, { useState } from 'react';
import { X, Download, CheckCircle, AlertCircle, Clock, Trash2, Paperclip, UploadCloud, Eye, FileText, Phone, Pencil } from 'lucide-react';
import { formatINR } from '../data/mockTransactions';
import PermissionGuard from './PermissionGuard';
import { PERMISSIONS } from '../services/auth/AuthService';

export default function TransactionDetailDrawer({ isOpen, onClose, transaction, onDownloadReceipt, onDeleteRequest, onEditRequest, onAttachReceipts, onDeleteAttachedReceipt }) {
  const [previewReceipt, setPreviewReceipt] = useState(null);

  // Generate & download a styled receipt PNG using Canvas
  const downloadReceiptAsImage = (tx) => {
    const canvas = document.createElement('canvas');
    const W = 600, H = 820;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const isCredit = tx.type === 'CREDIT';
    const accentColor = isCredit ? '#059669' : '#DC2626';
    const brand = '#FB1E01';

    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // Top red header bar
    ctx.fillStyle = brand;
    ctx.fillRect(0, 0, W, 120);

    // Brand logo circle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(60, 60, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = brand;
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('₹', 60, 67);

    // Header text
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('Payment Details', 105, 52);
    ctx.font = '13px Arial';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText('Official Transaction Receipt', 105, 74);
    ctx.fillText(`Generated: ${new Date().toLocaleString('en-IN')}`, 105, 92);

    // Amount hero section
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(30, 140, W - 60, 130);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.strokeRect(30, 140, W - 60, 130);

    ctx.fillStyle = '#64748b';
    ctx.font = '13px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(tx.status?.toUpperCase() || 'COMPLETED', W / 2, 172);

    ctx.fillStyle = accentColor;
    ctx.font = 'bold 42px Arial';
    const amtText = formatINR(tx.amount);
    ctx.fillText(amtText, W / 2, 226);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px Arial';
    ctx.fillText('Net Settlement Amount', W / 2, 252);

    // Divider line with invoice id
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 290, W, 30);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 13px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`Invoice: ${tx.id}`, 42, 310);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748b';
    ctx.font = '12px Arial';
    ctx.fillText(`${tx.dateGroup} • ${tx.time}`, W - 42, 310);

    // Detail rows
    const rows = [
      ['Name / Merchant', tx.name || '—'],
      // ['Transaction Type', isCredit ? 'Payment Received (Credit)' : 'Payment Sent / Refund (Debit)'],
      ['Payment Method', `${tx.method} (${tx.bank})`],
      ['Date & Timestamp', `${tx.dateGroup}, ${tx.time}`],
      ['Net Settlement', formatINR(tx.amount)],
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
      ctx.fillText(row[0], 50, y + 22);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 13px Arial';
      ctx.textAlign = 'right';
      // Wrap long value
      const val = row[1];
      ctx.fillText(val, W - 50, y + 22);
    });

    // Footer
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
    ctx.fillText('support@azerotech.com  •  Azero Payment Gateway', W / 2, footerY + 70);

    // Trigger download
    const link = document.createElement('a');
    link.download = `Receipt-${tx.id}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };


  if (!isOpen || !transaction) return null;

  const tx = transaction;
  const isCredit = tx.type === "CREDIT";
  const sign = isCredit ? "+ " : "- ";
  const amountClass = isCredit ? "text-emerald-600" : "text-red-600";

  let statusClass = "bg-emerald-50 text-emerald-700";
  let statusDescription = "Settled into your linked bank account.";
  if (tx.status === "Failed") {
    statusClass = "bg-red-50 text-red-700";
    statusDescription = "Transaction declined by customer's bank or payment gateway. No money debited.";
  } else if (tx.status === "Pending") {
    statusClass = "bg-orange-50 text-orange-700";
    statusDescription = "Awaiting bank response. Usually resolves within 2 hours or auto-refunded.";
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end bg-slate-900/40 backdrop-blur-xs animate-slide-in">
      {/* Drawer Container */}
      <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col justify-between">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-heading text-lg font-bold text-slate-900">
              Transaction Details
            </h3>
            <span className="text-xs text-slate-500 font-medium">
              {tx.id} • {tx.dateGroup}
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* Amount Hero */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center">
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${statusClass}`}>
              {tx.status}
            </span>
            <h2 className={`font-heading text-3xl font-extrabold tracking-tight mt-3 ${amountClass}`}>
              {formatINR(tx.amount)}
            </h2>
            <p className="text-xs text-slate-500 mt-2 max-w-sm mx-auto">
              {statusDescription}
            </p>
          </div>

          {/* Details Card — Name, Date & Amount merged */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4.5 space-y-3.5 shadow-xs">
            <div className="flex justify-between items-center text-sm py-1 border-b border-slate-100">
              <span className="text-slate-500">Name</span>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-900">{tx.name}</span>
              </div>
            </div>
            {tx.phone && (
              <div className="flex justify-between items-center text-sm py-1 border-b border-slate-100">
                <span className="text-slate-500">Mobile Number</span>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-slate-900 font-mono">{tx.phone}</span>
                  <a
                    href={`tel:${tx.phone}`}
                    onClick={(e) => e.stopPropagation()}
                    className="px-2.5 py-1 rounded-lg border border-blue-200/80 bg-blue-50/50 hover:bg-blue-100 text-blue-600 hover:text-blue-700 text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                    title="Call Customer"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call</span>
                  </a>
                </div>
              </div>
            )}
            
            {tx.vehicle && (
              <div className="flex justify-between items-center text-sm py-1 border-b border-slate-100">
                <span className="text-slate-500">Vehicle</span>
                <span className="font-semibold text-slate-900">{tx.vehicle}</span>
              </div>
            )}
            {tx.driver && (
              <div className="flex justify-between items-center text-sm py-1 border-b border-slate-100">
                <span className="text-slate-500">Driver</span>
                <span className="font-semibold text-slate-900">{tx.driver}</span>
              </div>
            )}
            {tx.from && (
              <div className="flex justify-between items-center text-sm py-1 border-b border-slate-100">
                <span className="text-slate-500">From</span>
                <span className="font-semibold text-slate-900">
                  {tx.from} {tx.fromKms && <span className="text-slate-500 font-normal ml-1">({tx.fromKms} KM)</span>}
                </span>
              </div>
            )}
            {tx.to && (
              <div className="flex justify-between items-center text-sm py-1 border-b border-slate-100">
                <span className="text-slate-500">To</span>
                <span className="font-semibold text-slate-900">
                  {tx.to} {tx.toKms && <span className="text-slate-500 font-normal ml-1">({tx.toKms} KM)</span>}
                </span>
              </div>
            )}
            {tx.fromKms && tx.toKms && !isNaN(Number(tx.toKms) - Number(tx.fromKms)) && (
              <div className="flex justify-between items-center text-sm py-1 border-b border-slate-100">
                <span className="text-slate-500">Total KMs</span>
                <span className="font-semibold text-slate-900">
                  {Number(tx.toKms) - Number(tx.fromKms)} KM
                </span>
              </div>
            )}
            {/* Payment Method — commented out per user request */}
            {/*
            <div className="flex justify-between items-center text-sm py-1 border-b border-slate-100">
              <span className="text-slate-500">Payment Method</span>
              <span className="font-semibold text-slate-900">
                {tx.method === "UPI" ? "UPI Payment" : tx.method}
              </span>
            </div>
            */}
            {/*
            <div className="flex justify-between items-center text-sm py-1 border-b border-slate-100">
              <span className="text-slate-500">Date & Timestamp</span>
              <span className="font-semibold text-slate-900">
                {tx.dateGroup}, {tx.time}
              </span>
            </div>
            */}
            {tx.followupDate && (
              <div className="flex justify-between items-center text-sm py-1 border-b border-slate-100">
                <span className="text-slate-500">Next Follow-up</span>
                <span className="font-semibold text-slate-900">
                  {tx.followupDate}
                </span>
              </div>
            )}
            <div className="flex justify-between items-baseline text-sm py-1">
              <span className="text-slate-500">Net Settlement Amount</span>
              <span className="font-heading font-bold text-slate-900 text-base">
                {formatINR(tx.amount)}
              </span>
            </div>
          </div>

          {/* Payment History Card */}
          {tx.paymentHistory && tx.paymentHistory.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-4.5 space-y-3.5 shadow-xs">
              <div className="flex justify-between items-center text-sm py-1 border-b border-slate-100">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  Payment History
                </span>
                <span className="text-xs font-bold bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-md">
                  {tx.paymentHistory.length} payments
                </span>
              </div>
              <div className="space-y-2 mt-2">
                {tx.paymentHistory.map((history, idx) => (
                  <div key={idx} className="flex justify-between items-center text-sm bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div>
                      <div className="font-semibold text-slate-800">₹{parseFloat(history.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                      <div className="text-[10px] font-medium text-slate-400 mt-0.5">Via {history.method === "UPI" ? "UPI Payment" : history.method}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-medium text-slate-700">{history.date}</div>
                      <div className="text-[10px] font-medium text-slate-400 mt-0.5">{history.time}</div>
                    </div>
                  </div>
                ))}
              </div>
              {/* Paid vs Remaining Summary */}
              {(() => {
                const total = parseFloat(tx.amount) || 0;
                const paid = parseFloat(tx.amountPaid) || 0;
                const remaining = Math.max(0, total - paid);
                return (
                  <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2">
                    <div className="bg-slate-50 rounded-xl p-2.5 text-center border border-slate-100">
                      <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Total</div>
                      <div className="text-xs font-black text-slate-800 mt-0.5">₹{total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                    </div>
                    <div className="bg-emerald-50 rounded-xl p-2.5 text-center border border-emerald-100">
                      <div className="text-[10px] font-semibold text-emerald-500 uppercase tracking-wide">Paid</div>
                      <div className="text-xs font-black text-emerald-700 mt-0.5">₹{paid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                    </div>
                    <div className={`rounded-xl p-2.5 text-center border ${remaining === 0 ? 'bg-emerald-50 border-emerald-100' : 'bg-rose-50 border-rose-100'}`}>
                      <div className={`text-[10px] font-semibold uppercase tracking-wide ${remaining === 0 ? 'text-emerald-500' : 'text-rose-400'}`}>Remaining</div>
                      <div className={`text-xs font-black mt-0.5 ${remaining === 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {remaining === 0 ? '✓ Cleared' : `₹${remaining.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Description / Notes History Card */}
          {((tx.notesHistory && tx.notesHistory.length > 0) || tx.notes) && (
            <div className="bg-white border border-slate-200 rounded-2xl p-4.5 space-y-3 shadow-xs">
              <div className="flex justify-between items-center text-sm py-1 border-b border-slate-100">
                <span className="font-bold text-slate-900">Description / Notes</span>
                <span className="text-xs font-bold bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-md">
                  {(tx.notesHistory?.length) || (tx.notes ? 1 : 0)} notes
                </span>
              </div>
              <div className="space-y-2 mt-1">
                {(tx.notesHistory && tx.notesHistory.length > 0
                  ? tx.notesHistory
                  : [{ text: tx.notes, date: 'Earlier', time: '' }]
                ).map((entry, idx) => (
                  <div key={idx} className="flex justify-between items-start gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed flex-1">{entry.text}</p>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-medium text-slate-500">{entry.date}</div>
                      {entry.time && <div className="text-[10px] font-medium text-slate-400 mt-0.5">{entry.time}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Attached Receipts & Invoices Card (View & Download Only) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4.5 space-y-3.5 shadow-xs">
            <div className="flex justify-between items-center text-sm py-1 border-b border-slate-100">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <Paperclip className="w-4 h-4 text-[#FB1E01]" />
                <span>Attached Receipts & Invoices</span>
              </span>
              <span className="text-xs font-bold bg-red-50 text-[#FB1E01] px-2.5 py-0.5 rounded-md">
                {(tx.receipts?.length || 0)} files
              </span>
            </div>

            {/* Existing Receipts List */}
            {tx.receipts && tx.receipts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-48 overflow-y-auto pr-1">
                {tx.receipts.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center justify-between p-2.5 bg-slate-50/80 border border-slate-200 rounded-xl shadow-2xs group hover:border-[#FB1E01]/50 transition-all"
                  >
                    <div 
                      onClick={() => {
                        if (file.type?.includes('image')) setPreviewReceipt(file);
                        else {
                          const link = document.createElement("a");
                          link.href = file.dataUrl;
                          link.download = file.name || "Document.pdf";
                          link.click();
                        }
                      }}
                      className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer"
                    >
                      {file.type?.includes('image') ? (
                        <div
                          className="w-9 h-9 rounded-lg bg-slate-200 border border-slate-300 overflow-hidden shrink-0 flex items-center justify-center relative group/img"
                          title="Click to zoom full preview"
                        >
                          <img src={file.dataUrl} alt="prev" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-opacity">
                            <Eye className="w-3.5 h-3.5 text-white" />
                          </div>
                        </div>
                      ) : (
                        <div className="w-9 h-9 rounded-lg bg-red-50 text-[#FB1E01] flex items-center justify-center shrink-0 font-bold text-[11px]">
                          PDF
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-800 truncate" title={file.name}>
                          {file.name}
                        </p>
                        <p className="text-[10px] font-semibold text-slate-400">
                          {file.size}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 ml-1">
                      {file.type?.includes('image') && (
                        <button
                          type="button"
                          onClick={() => setPreviewReceipt(file)}
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
                          title="View full image"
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
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                        }}
                        className="p-1.5 text-slate-500 hover:text-[#FB1E01] hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        title="Download file"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 text-center py-2 italic">
                No receipts or invoice bills attached.
              </p>
            )}
          </div>
        </div>

        {/* Receipt Image Zoom Preview Modal (Full View & Download Option) */}
        {previewReceipt && (
          <div 
            className="fixed inset-0 z-60 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
            onClick={() => setPreviewReceipt(null)}
          >
            <div 
              className="bg-white rounded-2xl max-w-2xl w-full p-4 shadow-2xl border border-slate-200 flex flex-col items-center relative"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full flex justify-between items-center pb-3 border-b border-slate-100 mb-3">
                <span className="font-bold text-sm text-slate-800 truncate flex items-center gap-2" title={previewReceipt.name}>
                  <FileText className="w-4 h-4 text-[#FB1E01]" />
                  <span>{previewReceipt.name} ({previewReceipt.size})</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const link = document.createElement("a");
                      link.href = previewReceipt.dataUrl;
                      link.download = previewReceipt.name || `Receipt_${Date.now()}.png`;
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                  <button
                    onClick={() => setPreviewReceipt(null)}
                    className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="w-full max-h-[75vh] overflow-auto flex items-center justify-center bg-slate-50 rounded-xl p-3">
                <img src={previewReceipt.dataUrl} alt={previewReceipt.name} className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-sm" />
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-3">
          <PermissionGuard permission={PERMISSIONS.PAYMENTS_DELETE}>
            <button
              onClick={() => onDeleteRequest && onDeleteRequest(tx)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 font-bold text-sm rounded-xl border border-red-200/80 transition-all cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete</span>
            </button>
          </PermissionGuard>
          <div className="flex items-center justify-end gap-3 w-full sm:w-auto">
            <PermissionGuard permission={PERMISSIONS.PAYMENTS_EDIT}>
              <button
                onClick={() => onEditRequest && onEditRequest(tx)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold text-sm rounded-xl transition-all shadow-xs cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
                <span>Edit</span>
              </button>
            </PermissionGuard>
            <button
              onClick={() => downloadReceiptAsImage(tx)}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold text-sm rounded-xl transition-all shadow-xs cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download</span>
            </button>
            <button
              onClick={onClose}
              className="flex-1 sm:flex-none px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white font-semibold text-sm rounded-xl shadow-md shadow-red-600/25 border border-transparent transition-all cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
