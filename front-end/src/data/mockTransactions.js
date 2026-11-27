/**
 * Indian Transaction Dataset & Helper Functions
 * Exact match to screenshot items (`Davy Jones`, `Guy Hawkins`, `INV-240715 • Payment`)
 * plus realistic Indian Rupee (₹ INR) UPI, NetBanking, and Card transactions.
 */

export const initialTransactions = [];

/**
 * Format number into Indian Rupee (INR) representation
 * E.g., 245000 -> ₹2,45,000 or 12049 -> ₹12,049.00
 */
export function formatINR(amount, showDecimals = true) {
  const formatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0
  });
  return formatter.format(amount);
}

/**
 * Safely parse any date string into a Date object without day/year swap bugs
 */
export function safeParseDate(dateVal) {
  if (!dateVal) return null;
  if (dateVal instanceof Date) return isNaN(dateVal.getTime()) ? null : dateVal;
  
  const str = String(dateVal).trim();
  if (!str) return null;

  // Handle ISO format: YYYY-MM-DD or YYYY-MM-DDTHH:MM:SS
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    const [y, m, d] = str.split('T')[0].split('-').map(Number);
    const date = new Date(y, m - 1, d);
    return isNaN(date.getTime()) ? null : date;
  }

  // Handle DD/MM/YYYY or DD-MM-YYYY or YYYY/MM/DD
  const parts = str.split(/[ /:T-]/).filter(Boolean);
  if (parts.length >= 3) {
    if (parts[0].length === 4) {
      const [y, m, d] = parts.map(Number);
      const date = new Date(y, m - 1, d);
      return isNaN(date.getTime()) ? null : date;
    }
    if (parts[2].length === 4) {
      const d = Number(parts[0]);
      const m = Number(parts[1]);
      const y = Number(parts[2]);
      const date = new Date(y, m - 1, d);
      return isNaN(date.getTime()) ? null : date;
    }
  }

  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Convert any date value into YYYY-MM-DD for HTML5 <input type="date">
 */
export function toInputDate(dateVal) {
  if (!dateVal) return "";
  const d = safeParseDate(dateVal);
  if (!d) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Convert any date value into DD-MM-YYYY for UI display
 */
export function toDisplayDate(dateVal) {
  if (!dateVal) return "";
  const d = safeParseDate(dateVal);
  if (!d) return String(dateVal);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${day}-${m}-${y}`;
}

/**
 * Convert any time value into HH:MM (24-hour) for HTML5 <input type="time">
 */
export function toInputTime(timeVal) {
  if (!timeVal) return "";
  const str = String(timeVal).trim();
  if (/^\d{1,2}:\d{2}$/.test(str)) {
    const [h, m] = str.split(':');
    return `${h.padStart(2, '0')}:${m}`;
  }
  const match = str.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (match) {
    let hour = parseInt(match[1], 10);
    const minute = match[2].padStart(2, '0');
    const ampm = match[3] ? match[3].toUpperCase() : null;
    if (ampm === 'PM' && hour < 12) hour += 12;
    if (ampm === 'AM' && hour === 12) hour = 0;
    return `${String(hour).padStart(2, '0')}:${minute}`;
  }
  return "";
}

/**
 * Calculate aging in days safely
 */
export function calculateAgingDays(tx) {
  if (!tx) return 0;
  if (tx.agingDays !== undefined && tx.agingDays !== null && !isNaN(Number(tx.agingDays))) {
    return Number(tx.agingDays);
  }
  const rawDate = tx.billDate || tx.createdAt || tx.dateGroup;
  if (!rawDate) return 0;
  const d = safeParseDate(rawDate);
  if (!d) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  const diff = Math.floor((today.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}
