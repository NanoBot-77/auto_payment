/**
 * Automated Verification Script for GST Engine, State Master & Company Settings Rules
 * Runs via ts-node directly.
 */

import {
  determineTaxType,
  calculateGst,
  calculateLineItemTax,
  calculateDocumentTotals,
  validateGstin,
  validateGstinStateMatch,
  validatePlaceOfSupply,
  getCompanyGstRegistration,
  round2,
} from "../services/gst/gstService";
import {
  findStateByName,
  findStateByCode,
  stateCodeFromGstin,
  getAllStates,
} from "../services/gst/stateMaster";
import { buildCompanySnapshot } from "../controllers/quotation.controller";

let passed = 0;
let failed = 0;

function assert(description: string, condition: boolean, extraInfo?: any) {
  if (condition) {
    passed++;
    console.log(`  ✓ ${description}`);
  } else {
    failed++;
    console.error(`  ✗ FAIL: ${description}`);
    if (extraInfo) console.error("    Details:", extraInfo);
  }
}

async function runTests() {
  console.log("\n=======================================================");
  console.log("RUNNING AUTOMATED GST ENGINE & COMPANY SETTINGS TESTS");
  console.log("=======================================================\n");

  // ── TEST 1: State Master Lookups ──────────────────────────────────────────
  console.log("1. State Master & Code Lookups:");
  const tn = findStateByName("Tamil Nadu");
  assert("Finds Tamil Nadu by name (code 33)", tn?.code === "33");
  const ka = findStateByName("Karnataka");
  assert("Finds Karnataka by name (code 29)", ka?.code === "29");
  const dl = findStateByCode("07");
  assert("Finds Delhi by code 07", dl?.name === "Delhi");
  const gstinCode = stateCodeFromGstin("33AABCT1332L1Z5");
  assert("Extracts state code 33 from GSTIN", gstinCode === "33");
  assert("All states dataset has >= 36 entries", getAllStates().length >= 36);

  // ── TEST 2: GSTIN Validation ──────────────────────────────────────────────
  console.log("\n2. GSTIN Validation & State Code Match:");
  const validGstinRes = validateGstin("33AABCT1332L1Z5");
  assert("Validates correct GSTIN format", validGstinRes.valid === true);

  const invalidGstinRes = validateGstin("INVALID_GSTIN_123");
  assert("Rejects invalid GSTIN format", invalidGstinRes.valid === false);

  const matchedState = validateGstinStateMatch("33AABCT1332L1Z5", "Tamil Nadu");
  assert("Matches 33 GSTIN with Tamil Nadu", matchedState.valid === true);

  const mismatchedState = validateGstinStateMatch("33AABCT1332L1Z5", "Karnataka");
  assert("Rejects 33 GSTIN with Karnataka (mismatch)", mismatchedState.valid === false);

  // ── TEST 3: Place of Supply Validation ────────────────────────────────────
  console.log("\n3. Place of Supply Validation:");
  const posValid = validatePlaceOfSupply("Maharashtra");
  assert("Validates Maharashtra place of supply", posValid.valid === true && posValid.stateCode === "27");
  const posEmpty = validatePlaceOfSupply("");
  assert("Rejects empty place of supply", posEmpty.valid === false);

  // ── TEST 4: Intra-state vs Inter-state Determination ──────────────────────
  console.log("\n4. Intra-State vs Inter-State Tax Type Determination:");
  const intraTax = determineTaxType("Tamil Nadu", "Tamil Nadu");
  assert("Tamil Nadu -> Tamil Nadu is Intra-State (CGST_SGST)", !intraTax.isInterState && intraTax.type === "CGST_SGST");

  const interTax = determineTaxType("Tamil Nadu", "Karnataka");
  assert("Tamil Nadu -> Karnataka is Inter-State (IGST)", interTax.isInterState && interTax.type === "IGST");

  const caseInsensitive = determineTaxType("tamil nadu", "TAMIL NADU");
  assert("Tax determination is case-insensitive", !caseInsensitive.isInterState);

  // ── TEST 5: Standalone calculateGst ───────────────────────────────────────
  console.log("\n5. Standalone calculateGst helper:");
  // Taxable: 10,000, 18% GST intra-state
  const gstIntra = calculateGst(10000, 18, false);
  assert("Intra-state 18% on ₹10,000: CGST = 900", gstIntra.cgst === 900);
  assert("Intra-state 18% on ₹10,000: SGST = 900", gstIntra.sgst === 900);
  assert("Intra-state 18% on ₹10,000: IGST = 0", gstIntra.igst === 0);
  assert("Intra-state 18% on ₹10,000: Total GST = 1800", gstIntra.totalGst === 1800);

  // Taxable: 10,000, 18% GST inter-state
  const gstInter = calculateGst(10000, 18, true);
  assert("Inter-state 18% on ₹10,000: CGST = 0", gstInter.cgst === 0);
  assert("Inter-state 18% on ₹10,000: SGST = 0", gstInter.sgst === 0);
  assert("Inter-state 18% on ₹10,000: IGST = 1800", gstInter.igst === 1800);
  assert("Inter-state 18% on ₹10,000: Total GST = 1800", gstInter.totalGst === 1800);

  // ── TEST 6: GST Rates Support (0%, 5%, 12%, 18%, 28%) ─────────────────────
  console.log("\n6. GST Rates Support (0%, 5%, 12%, 18%, 28%):");
  assert("0% rate calculates 0 GST", calculateGst(1000, 0, false).totalGst === 0);
  assert("5% rate calculates ₹50 GST on ₹1,000", calculateGst(1000, 5, true).totalGst === 50);
  assert("12% rate calculates ₹120 GST on ₹1,000", calculateGst(1000, 12, true).totalGst === 120);
  assert("18% rate calculates ₹180 GST on ₹1,000", calculateGst(1000, 18, true).totalGst === 180);
  assert("28% rate calculates ₹280 GST on ₹1,000", calculateGst(1000, 28, true).totalGst === 280);

  // ── TEST 7: GST-Exclusive Line Item Calculation ───────────────────────────
  console.log("\n7. GST-Exclusive Line Item Pricing:");
  const exclusiveItem = calculateLineItemTax(
    {
      productName: "Solar Panel 400W",
      quantity: 2,
      unitPrice: 5000,
      discountPercent: 10, // Gross 10,000 -> 1,000 disc -> Taxable 9,000
      gstApplicable: true,
      gstRate: 18,
      isTaxInclusive: false,
    },
    false // intra-state
  );
  assert("Exclusive Taxable Amount is ₹9,000", exclusiveItem.taxableAmount === 9000);
  assert("Exclusive CGST is ₹810 (9% of 9000)", exclusiveItem.cgst === 810);
  assert("Exclusive SGST is ₹810 (9% of 9000)", exclusiveItem.sgst === 810);
  assert("Exclusive Line Total is ₹10,620", exclusiveItem.lineTotal === 10620);

  // ── TEST 8: GST-Inclusive Line Item Calculation ───────────────────────────
  console.log("\n8. GST-Inclusive Line Item Pricing:");
  // Gross: 11,800 with 18% GST included -> Taxable = 11,800 / 1.18 = 10,000. GST = 1,800.
  const inclusiveItem = calculateLineItemTax(
    {
      productName: "LED TV",
      quantity: 1,
      unitPrice: 11800,
      discountPercent: 0,
      gstApplicable: true,
      gstRate: 18,
      isTaxInclusive: true,
    },
    true // inter-state
  );
  assert("Inclusive Taxable Amount is extracted to ₹10,000", inclusiveItem.taxableAmount === 10000);
  assert("Inclusive IGST is ₹1,800", inclusiveItem.igst === 1800);
  assert("Inclusive Line Total matches original gross ₹11,800", inclusiveItem.lineTotal === 11800);

  // ── TEST 9: Exempt / Non-Taxable Products ─────────────────────────────────
  console.log("\n9. Exempt / Non-Taxable Line Items:");
  const exemptItem = calculateLineItemTax(
    {
      productName: "Fresh Milk",
      quantity: 10,
      unitPrice: 50,
      gstApplicable: false,
      gstRate: 0,
    },
    false
  );
  assert("Exempt Taxable Amount is ₹500", exemptItem.taxableAmount === 500);
  assert("Exempt Total GST is ₹0", exemptItem.gstAmount === 0);
  assert("Exempt Tax Type is EXEMPT", exemptItem.taxType === "EXEMPT");
  assert("Exempt Line Total is ₹500", exemptItem.lineTotal === 500);

  // ── TEST 10: Multi-product Document Totals with Round-off ─────────────────
  console.log("\n10. Multi-Product Document Totals Calculation:");
  const docResult = calculateDocumentTotals(
    [
      {
        productName: "Item A (18%)",
        quantity: 1,
        unitPrice: 1000,
        gstRate: 18,
        gstApplicable: true,
      },
      {
        productName: "Item B (5%)",
        quantity: 2,
        unitPrice: 200,
        gstRate: 5,
        gstApplicable: true,
      },
      {
        productName: "Item C (Exempt)",
        quantity: 1,
        unitPrice: 300,
        gstApplicable: false,
        gstRate: 0,
      },
    ],
    false // intra-state
  );

  assert("Multi-product Subtotal is ₹1,700", docResult.totals.subtotal === 1700);
  assert("Multi-product Taxable Value is ₹1,700", docResult.totals.taxableValue === 1700);
  // Item A: 1000 * 18% = 180. Item B: 400 * 5% = 20. Total GST = 200. CGST = 100, SGST = 100.
  assert("CGST Total is ₹100", docResult.totals.cgstTotal === 100);
  assert("SGST Total is ₹100", docResult.totals.sgstTotal === 100);
  assert("GST Total is ₹200", docResult.totals.gstTotal === 200);
  assert("Grand Total is ₹1,900", docResult.totals.grandTotal === 1900);

  // ── TEST 11: Company Snapshot Immutability Builder ────────────────────────
  console.log("\n11. Company Snapshot Immutability:");
  const mockSettings = {
    companyName: "Acme Power Tech",
    gstin: "33AABCT1332L1Z5",
    registeredState: "Tamil Nadu",
    stateCode: "33",
    logoUrl: "https://example.com/logo.png",
    signatureUrl: "https://example.com/sig.png",
    authorizedPerson: "John Doe",
  };
  const snapshot = buildCompanySnapshot(mockSettings);
  assert("Snapshot captures companyName", snapshot.companyName === "Acme Power Tech");
  assert("Snapshot captures GSTIN", snapshot.gstin === "33AABCT1332L1Z5");
  assert("Snapshot captures logoUrl", snapshot.logoUrl === "https://example.com/logo.png");
  assert("Snapshot captures authorizedPerson", snapshot.authorizedPerson === "John Doe");

  // Verify mutating original settings does NOT mutate already extracted snapshot
  mockSettings.companyName = "Changed Future Name";
  assert("Snapshot remains unchanged when settings later change", snapshot.companyName === "Acme Power Tech");

  console.log("\n=======================================================");
  console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log("=======================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
