/**
 * GST Calculation Service
 * Single source of truth for all GST logic.
 * Controllers must call these functions — do NOT duplicate logic in controllers.
 */

import { findStateByCode, findStateByName, stateCodeFromGstin } from "./stateMaster";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface GstRegistration {
  registeredState: string;
  stateCode: string;
  gstin?: string;
  gstApplicable: boolean;
  registrationType?: string;
}

export interface RawLineItem {
  productId?: string;
  productName?: string;
  productCode?: string;
  category?: string;
  hsnSacCode?: string;
  description?: string;
  quantity: number | string;
  unit?: string;
  unitPrice: number | string;
  discountPercent?: number | string;
  gstApplicable?: boolean | string;
  gstRate?: number | string; // 0 | 5 | 12 | 18 | 28
  isTaxInclusive?: boolean | string; // GST-inclusive pricing flag
}

export interface CalculatedLineItem {
  productId?: string;
  productName: string;
  productCode: string;
  category: string;
  hsnSacCode: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discountPercent: number;
  discountAmount: number;
  taxableAmount: number;
  gstApplicable: boolean;
  gstRate: number;
  isTaxInclusive: boolean;
  cgst: number;
  sgst: number;
  igst: number;
  gstAmount: number;
  lineTotal: number;
  taxType: "CGST_SGST" | "IGST" | "EXEMPT";
}

export interface DocumentTotals {
  subtotal: number;
  totalDiscount: number;
  taxableValue: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  gstTotal: number;
  roundOff: number;
  grandTotal: number;
}

export interface TaxType {
  isInterState: boolean;
  type: "CGST_SGST" | "IGST";
  supplierState: string;
  placeOfSupply: string;
}

// ─── Rounding ────────────────────────────────────────────────────────────────

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// ─── GSTIN Validation ────────────────────────────────────────────────────────

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export function validateGstin(gstin: string): { valid: boolean; error?: string } {
  if (!gstin) return { valid: false, error: "GSTIN is required" };
  const upper = gstin.trim().toUpperCase();
  if (!GSTIN_REGEX.test(upper)) {
    return {
      valid: false,
      error: "Invalid GSTIN format. Expected: 2 digits + 5 letters + 4 digits + letter + alphanumeric + Z + alphanumeric (e.g. 33AABCT1332L1Z5)",
    };
  }
  return { valid: true };
}

/** Validate that GSTIN state code matches the declared registered state */
export function validateGstinStateMatch(
  gstin: string,
  registeredState: string
): { valid: boolean; error?: string } {
  const gstinCode = stateCodeFromGstin(gstin.trim().toUpperCase());
  if (!gstinCode) return { valid: false, error: "Cannot extract state code from GSTIN" };

  const stateFromCode = findStateByCode(gstinCode);
  const stateByName = findStateByName(registeredState);

  if (!stateFromCode) {
    return { valid: false, error: `Unknown state code '${gstinCode}' in GSTIN` };
  }
  if (!stateByName) {
    return { valid: false, error: `Unknown registered state: '${registeredState}'` };
  }
  if (stateFromCode.code !== stateByName.code) {
    return {
      valid: false,
      error: `GSTIN state code '${gstinCode}' (${stateFromCode.name}) does not match registered state '${registeredState}' (${stateByName.code})`,
    };
  }
  return { valid: true };
}

// ─── Tax Type Determination ───────────────────────────────────────────────────

/**
 * Determine whether a transaction is intra-state (CGST+SGST) or inter-state (IGST).
 * Uses state name comparison (normalised, case-insensitive).
 */
export function determineTaxType(
  supplierState: string,
  placeOfSupply: string
): TaxType {
  const normalise = (s: string) =>
    (s || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();

  const isInterState = normalise(supplierState) !== normalise(placeOfSupply);
  return {
    isInterState,
    type: isInterState ? "IGST" : "CGST_SGST",
    supplierState: (supplierState || "").trim(),
    placeOfSupply: (placeOfSupply || "").trim(),
  };
}

// ─── Standalone GST Calculator ───────────────────────────────────────────────

/**
 * Calculates CGST, SGST, IGST for a given taxable amount and rate.
 */
export function calculateGst(
  taxableAmount: number,
  gstRate: number,
  isInterState: boolean
): { cgst: number; sgst: number; igst: number; totalGst: number } {
  const taxable = round2(taxableAmount);
  const rate = round2(gstRate);
  if (rate <= 0) {
    return { cgst: 0, sgst: 0, igst: 0, totalGst: 0 };
  }
  if (isInterState) {
    const igst = round2(taxable * (rate / 100));
    return { cgst: 0, sgst: 0, igst, totalGst: igst };
  } else {
    const cgst = round2(taxable * (rate / 2 / 100));
    const sgst = round2(taxable * (rate / 2 / 100));
    return { cgst, sgst, igst: 0, totalGst: round2(cgst + sgst) };
  }
}

// ─── Line Item Calculation ────────────────────────────────────────────────────

/**
 * Calculates tax and totals for a single line item.
 * Supports both GST-exclusive (default) and GST-inclusive pricing.
 */
export function calculateLineItemTax(
  item: RawLineItem,
  isInterState: boolean
): CalculatedLineItem {
  const qty = round2(parseFloat(String(item.quantity)) || 0);
  const unitPrice = round2(parseFloat(String(item.unitPrice)) || 0);
  const discountPct = round2(
    Math.max(0, Math.min(100, parseFloat(String(item.discountPercent ?? 0)) || 0))
  );
  const isTaxInclusive =
    item.isTaxInclusive === true || item.isTaxInclusive === "true";

  const lineGross = round2(qty * unitPrice);
  const discountAmount = round2(lineGross * (discountPct / 100));
  const discountedGross = round2(lineGross - discountAmount);

  const gstApplicable =
    item.gstApplicable !== false && item.gstApplicable !== "false";
  const gstRate = gstApplicable ? (parseFloat(String(item.gstRate ?? 0)) || 0) : 0;

  let taxableAmount = 0;
  let cgst = 0;
  let sgst = 0;
  let igst = 0;
  let gstAmount = 0;
  let taxType: "CGST_SGST" | "IGST" | "EXEMPT" = "EXEMPT";

  if (!gstApplicable || gstRate <= 0) {
    taxableAmount = discountedGross;
    taxType = "EXEMPT";
  } else if (isTaxInclusive) {
    // Price includes GST: Extract base taxable value and GST
    taxableAmount = round2(discountedGross / (1 + gstRate / 100));
    gstAmount = round2(discountedGross - taxableAmount);
    if (isInterState) {
      igst = gstAmount;
      taxType = "IGST";
    } else {
      cgst = round2(gstAmount / 2);
      sgst = round2(gstAmount - cgst);
      taxType = "CGST_SGST";
    }
  } else {
    // Price excludes GST (standard)
    taxableAmount = discountedGross;
    const taxes = calculateGst(taxableAmount, gstRate, isInterState);
    cgst = taxes.cgst;
    sgst = taxes.sgst;
    igst = taxes.igst;
    gstAmount = taxes.totalGst;
    taxType = isInterState ? "IGST" : "CGST_SGST";
  }

  const lineTotal = round2(taxableAmount + gstAmount);

  return {
    productId: item.productId,
    productName: item.productName || "",
    productCode: item.productCode || "",
    category: item.category || "",
    hsnSacCode: item.hsnSacCode || "",
    description: item.description || "",
    quantity: qty,
    unit: item.unit || "",
    unitPrice,
    discountPercent: discountPct,
    discountAmount,
    taxableAmount,
    gstApplicable,
    gstRate,
    isTaxInclusive,
    cgst,
    sgst,
    igst,
    gstAmount,
    lineTotal,
    taxType,
  };
}

// ─── Document Totals Calculation ─────────────────────────────────────────────

export function calculateDocumentTotals(
  rawItems: RawLineItem[],
  isInterState: boolean
): { lineItems: CalculatedLineItem[]; totals: DocumentTotals } {
  let subtotal = 0;
  let totalDiscount = 0;
  let taxableValue = 0;
  let cgstTotal = 0;
  let sgstTotal = 0;
  let igstTotal = 0;

  const lineItems = rawItems.map((item) => {
    const li = calculateLineItemTax(item, isInterState);
    subtotal = round2(subtotal + li.quantity * li.unitPrice);
    totalDiscount = round2(totalDiscount + li.discountAmount);
    taxableValue = round2(taxableValue + li.taxableAmount);
    cgstTotal = round2(cgstTotal + li.cgst);
    sgstTotal = round2(sgstTotal + li.sgst);
    igstTotal = round2(igstTotal + li.igst);
    return li;
  });

  const gstTotal = round2(cgstTotal + sgstTotal + igstTotal);
  const rawGrandTotal = round2(taxableValue + gstTotal);
  const roundOff = round2(Math.round(rawGrandTotal) - rawGrandTotal);
  const grandTotal = round2(rawGrandTotal + roundOff);

  return {
    lineItems,
    totals: {
      subtotal,
      totalDiscount,
      taxableValue,
      cgstTotal,
      sgstTotal,
      igstTotal,
      gstTotal,
      roundOff,
      grandTotal,
    },
  };
}

// ─── Place of Supply Validation ───────────────────────────────────────────────

export function validatePlaceOfSupply(placeOfSupply: string): {
  valid: boolean;
  error?: string;
  stateCode?: string;
  stateName?: string;
} {
  if (!placeOfSupply?.trim()) {
    return { valid: false, error: "Place of supply is required" };
  }
  const state = findStateByName(placeOfSupply.trim());
  if (!state) {
    return { valid: true, stateName: placeOfSupply.trim() };
  }
  return { valid: true, stateCode: state.code, stateName: state.name };
}

// ─── Company GST Registration helper ─────────────────────────────────────────

export function getCompanyGstRegistration(settings: {
  registeredState?: string;
  stateCode?: string;
  gstin?: string;
  gstApplicable?: boolean;
  registrationType?: string;
  gstRegistrations?: Array<{
    gstin?: string;
    registeredState?: string;
    stateCode?: string;
    registrationType?: string;
    isDefault?: boolean;
  }>;
}): GstRegistration {
  // If multi-registration exists, pick default or first
  if (settings.gstRegistrations && settings.gstRegistrations.length > 0) {
    const defaultReg =
      settings.gstRegistrations.find((r) => r.isDefault) ||
      settings.gstRegistrations[0];
    return {
      registeredState: defaultReg.registeredState || settings.registeredState || "",
      stateCode: defaultReg.stateCode || settings.stateCode || "",
      gstin: defaultReg.gstin || settings.gstin || "",
      gstApplicable: settings.gstApplicable !== false,
      registrationType: defaultReg.registrationType || settings.registrationType,
    };
  }

  return {
    registeredState: settings.registeredState || "",
    stateCode: settings.stateCode || "",
    gstin: settings.gstin || "",
    gstApplicable: settings.gstApplicable !== false,
    registrationType: settings.registrationType || "Regular",
  };
}
