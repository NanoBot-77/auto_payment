/**
 * Indian State Master Dataset
 * Source: GST Council / CBIC official state codes
 */

export interface StateEntry {
  name: string;
  code: string; // 2-digit GST state code
  tinCode: string; // legacy TIN prefix (same as GST code)
}

export const INDIAN_STATES: StateEntry[] = [
  { name: "Jammu & Kashmir", code: "01", tinCode: "01" },
  { name: "Himachal Pradesh", code: "02", tinCode: "02" },
  { name: "Punjab", code: "03", tinCode: "03" },
  { name: "Chandigarh", code: "04", tinCode: "04" },
  { name: "Uttarakhand", code: "05", tinCode: "05" },
  { name: "Haryana", code: "06", tinCode: "06" },
  { name: "Delhi", code: "07", tinCode: "07" },
  { name: "Rajasthan", code: "08", tinCode: "08" },
  { name: "Uttar Pradesh", code: "09", tinCode: "09" },
  { name: "Bihar", code: "10", tinCode: "10" },
  { name: "Sikkim", code: "11", tinCode: "11" },
  { name: "Arunachal Pradesh", code: "12", tinCode: "12" },
  { name: "Nagaland", code: "13", tinCode: "13" },
  { name: "Manipur", code: "14", tinCode: "14" },
  { name: "Mizoram", code: "15", tinCode: "15" },
  { name: "Tripura", code: "16", tinCode: "16" },
  { name: "Meghalaya", code: "17", tinCode: "17" },
  { name: "Assam", code: "18", tinCode: "18" },
  { name: "West Bengal", code: "19", tinCode: "19" },
  { name: "Jharkhand", code: "20", tinCode: "20" },
  { name: "Odisha", code: "21", tinCode: "21" },
  { name: "Chhattisgarh", code: "22", tinCode: "22" },
  { name: "Madhya Pradesh", code: "23", tinCode: "23" },
  { name: "Gujarat", code: "24", tinCode: "24" },
  { name: "Dadra & Nagar Haveli and Daman & Diu", code: "26", tinCode: "26" },
  { name: "Maharashtra", code: "27", tinCode: "27" },
  { name: "Karnataka", code: "29", tinCode: "29" },
  { name: "Goa", code: "30", tinCode: "30" },
  { name: "Lakshadweep", code: "31", tinCode: "31" },
  { name: "Kerala", code: "32", tinCode: "32" },
  { name: "Tamil Nadu", code: "33", tinCode: "33" },
  { name: "Puducherry", code: "34", tinCode: "34" },
  { name: "Andaman & Nicobar Islands", code: "35", tinCode: "35" },
  { name: "Telangana", code: "36", tinCode: "36" },
  { name: "Andhra Pradesh", code: "37", tinCode: "37" },
  { name: "Ladakh", code: "38", tinCode: "38" },
  { name: "Other Territory", code: "97", tinCode: "97" },
];

/** Normalise state name for comparison (lowercase, remove punctuation) */
function normaliseName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
}

/** Look up a StateEntry by state name (case-insensitive, punctuation-tolerant) */
export function findStateByName(name: string): StateEntry | undefined {
  const key = normaliseName(name);
  return INDIAN_STATES.find((s) => normaliseName(s.name) === key);
}

/** Look up a StateEntry by 2-digit state code */
export function findStateByCode(code: string): StateEntry | undefined {
  return INDIAN_STATES.find((s) => s.code === code.padStart(2, "0"));
}

/** Extract the 2-digit state code from a 15-char GSTIN (positions 0-1) */
export function stateCodeFromGstin(gstin: string): string | undefined {
  if (!gstin || gstin.length < 2) return undefined;
  return gstin.substring(0, 2);
}

/** Return all states as a list (for dropdowns) */
export function getAllStates(): StateEntry[] {
  return INDIAN_STATES;
}
