/**
 * End-to-End Workflow Integration Test:
 * Product -> Quotation -> Conversion to Invoice -> Partial & Full Payment Recording
 */

const BASE_URL = "http://localhost:8080/api/v1";
const API_KEY = "dyUIT372362iljkmsd,9zjs812`@@32389nmidhscjsdnhsuxe4e5rc67ivhjkp9,.,";
const MERCHANT_ID = "MID-TEST-WORKFLOW";

const headers: Record<string, string> = {
  "Content-Type": "application/json",
  "x-api-key": API_KEY,
  "x-merchant-id": MERCHANT_ID,
  "x-user-role": "Super Admin",
};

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

async function request(path: string, options: RequestInit = {}) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      ...headers,
      ...(options.headers || {}),
    },
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, body: json };
}

async function runWorkflowTest() {
  console.log("\n=======================================================");
  console.log("STARTING FULL END-TO-END WORKFLOW INTEGRATION TEST");
  console.log("=======================================================\n");

  const timestamp = Date.now();

  // ── STEP 1: Setup Company Settings ───────────────────────────────────────
  console.log("Step 1: Verify & Update Company Settings");
  const settingsRes = await request("/company-settings", {
    method: "PUT",
    body: JSON.stringify({
      companyName: "Auto Pay Tech Solutions",
      registeredState: "Tamil Nadu",
      stateCode: "33",
      gstin: "33AABCT1332L1Z5",
      quotationPrefix: "QT-TEST",
      invoicePrefix: "INV-TEST",
    }),
  });
  assert("Company Settings updated successfully (status 200)", settingsRes.status === 200, settingsRes.body);
  const settings = settingsRes.body.data;
  assert("Company Settings has registeredState = 'Tamil Nadu'", settings?.registeredState === "Tamil Nadu");

  // ── STEP 2: Create Product Category ──────────────────────────────────────
  console.log("\nStep 2: Create Product Category");
  const catRes = await request("/product-categories", {
    method: "POST",
    body: JSON.stringify({
      name: `Workflow Category ${timestamp}`,
      description: "Category for automated workflow verification",
    }),
  });
  assert("Product Category created (status 201)", catRes.status === 201, catRes.body);
  const categoryId = catRes.body.data?._id;

  // ── STEP 3: Create Products ──────────────────────────────────────────────
  console.log("\nStep 3: Create Product");
  const sku = `PROD-${timestamp}`;
  const prodRes = await request("/products", {
    method: "POST",
    body: JSON.stringify({
      name: `GPS Tracker Device ${timestamp}`,
      sku,
      category: categoryId,
      productType: "Goods",
      hsnSacCode: "85269190",
      unit: "Pcs",
      sellingPrice: 5000,
      gstApplicable: true,
      gstRate: 18,
      isActive: true,
    }),
  });
  assert("Product created successfully (status 201)", prodRes.status === 201, prodRes.body);
  const product = prodRes.body.data;
  assert("Product sellingPrice is 5000", product?.sellingPrice === 5000);
  assert("Product gstRate is 18%", product?.gstRate === 18);

  // ── STEP 4: Create Intra-State Quotation (Tamil Nadu -> Tamil Nadu) ──────
  console.log("\nStep 4: Create Intra-State Quotation (CGST + SGST)");
  const quoteRes = await request("/quotations", {
    method: "POST",
    body: JSON.stringify({
      customerType: "B2B",
      customerName: "Apex Logistics India",
      customerPhone: "9876543210",
      customerEmail: "accounts@apexlogistics.in",
      gstin: "33AAACA1234A1Z1",
      placeOfSupply: "Tamil Nadu",
      projectName: "Fleet Upgrade 2026",
      status: "Draft",
      lineItems: [
        {
          productId: product._id,
          productName: product.name,
          productCode: product.sku,
          hsnSacCode: product.hsnSacCode,
          unit: product.unit,
          quantity: 2,
          unitPrice: 5000,
          discountPercent: 10, // 10% discount -> taxable = 9000
          gstApplicable: true,
          gstRate: 18, // 18% of 9000 = 1620 (810 CGST + 810 SGST)
        },
      ],
    }),
  });

  assert("Quotation created successfully (status 201)", quoteRes.status === 201, quoteRes.body);
  const quotation = quoteRes.body.data;
  assert("Quotation isInterState is false", quotation?.isInterState === false);
  assert("Quotation subtotal is 10000", quotation?.subtotal === 10000);
  assert("Quotation totalDiscount is 1000", quotation?.totalDiscount === 1000);
  assert("Quotation taxableValue is 9000", quotation?.taxableValue === 9000);
  assert("Quotation cgstTotal is 810", quotation?.cgstTotal === 810);
  assert("Quotation sgstTotal is 810", quotation?.sgstTotal === 810);
  assert("Quotation igstTotal is 0", quotation?.igstTotal === 0);
  assert("Quotation grandTotal is 10620", quotation?.grandTotal === 10620);
  assert("Quotation status is 'Draft'", quotation?.status === "Draft");

  // ── STEP 5: Update Quotation Status to 'Accepted' ─────────────────────────
  console.log("\nStep 5: Accept Quotation");
  const acceptRes = await request(`/quotations/${quotation._id}`, {
    method: "PUT",
    body: JSON.stringify({
      ...quotation,
      status: "Accepted",
    }),
  });
  assert("Quotation accepted (status 200)", acceptRes.status === 200, acceptRes.body);
  assert("Quotation updated status is 'Accepted'", acceptRes.body.data?.status === "Accepted");

  // ── STEP 6: Convert Quotation to Invoice ──────────────────────────────────
  console.log("\nStep 6: Convert Quotation to Invoice");
  const convertRes = await request(`/quotations/${quotation._id}/convert`, {
    method: "POST",
  });
  assert("Quotation converted to invoice (status 201)", convertRes.status === 201, convertRes.body);
  const invoice = convertRes.body.data?.invoice;
  const convertedQuotation = convertRes.body.data?.quotation;

  assert("Invoice was created with status 'Issued'", invoice?.status === "Issued");
  assert("Invoice quotationNumber matches quotation", invoice?.quotationNumber === quotation.quotationNumber);
  assert("Invoice grandTotal matches quotation (10620)", invoice?.grandTotal === 10620);
  assert("Invoice initial amountPaid is 0", invoice?.amountPaid === 0);
  assert("Invoice initial amountDue is 10620", invoice?.amountDue === 10620);
  assert("Invoice has frozen companySnapshot", Boolean(invoice?.companySnapshot?.companyName));
  assert("Quotation marked convertedToInvoice: true", convertedQuotation?.convertedToInvoice === true);
  assert("Quotation status updated to 'Converted'", convertedQuotation?.status === "Converted");

  // Verify duplicate conversion is rejected
  const dupConvertRes = await request(`/quotations/${quotation._id}/convert`, {
    method: "POST",
  });
  assert("Duplicate conversion returns 409 Conflict", dupConvertRes.status === 409);

  // Verify quotation can be deleted by user
  const deleteQuoteRes = await request(`/quotations/${quotation._id}`, {
    method: "DELETE",
  });
  assert("Quotation can be deleted successfully (status 200)", deleteQuoteRes.status === 200);

  // ── STEP 7: Record Partial Payment on Invoice ─────────────────────────────
  console.log("\nStep 7: Record Partial Payment (₹4,000)");
  const partialPayRes = await request(`/invoices/${invoice._id}/payments`, {
    method: "POST",
    body: JSON.stringify({
      paymentDate: "2026-11-26",
      amount: 4000,
      method: "UPI",
      reference: "UPI-TEST-001",
      notes: "First installment",
    }),
  });

  assert("Partial payment recorded (status 200)", partialPayRes.status === 200, partialPayRes.body);
  const afterPartial = partialPayRes.body.data;
  assert("Invoice status changed to 'Partially Paid'", afterPartial?.status === "Partially Paid");
  assert("Invoice amountPaid is 4000", afterPartial?.amountPaid === 4000);
  assert("Invoice amountDue is 6620 (10620 - 4000)", afterPartial?.amountDue === 6620);
  assert("Invoice payments array has 1 entry", afterPartial?.payments?.length === 1);

  // Verify overpayment is rejected
  console.log("\nStep 8: Verify Overpayment Rejection");
  const overpayRes = await request(`/invoices/${invoice._id}/payments`, {
    method: "POST",
    body: JSON.stringify({
      paymentDate: "2026-11-26",
      amount: 7000, // exceeds 6620
      method: "NEFT",
    }),
  });
  assert("Overpayment exceeds due amount and returns 400 Bad Request", overpayRes.status === 400);

  // ── STEP 9: Record Remaining Balance Payment ──────────────────────────────
  console.log("\nStep 9: Record Final Payment (₹6,620)");
  const finalPayRes = await request(`/invoices/${invoice._id}/payments`, {
    method: "POST",
    body: JSON.stringify({
      paymentDate: "2026-11-26",
      amount: 6620,
      method: "Bank Transfer",
      reference: "NEFT-TEST-002",
      notes: "Full and final settlement",
    }),
  });

  assert("Final payment recorded (status 200)", finalPayRes.status === 200, finalPayRes.body);
  const afterFinal = finalPayRes.body.data;
  assert("Invoice status transitioned to 'Paid'", afterFinal?.status === "Paid");
  assert("Invoice amountPaid equals grandTotal (10620)", afterFinal?.amountPaid === 10620);
  assert("Invoice amountDue is 0", afterFinal?.amountDue === 0);
  assert("Invoice payments array has 2 entries", afterFinal?.payments?.length === 2);

  // Verify cancelling paid invoice is rejected
  console.log("\nStep 10: Verify Paid Invoice Cancellation Rejection");
  const cancelRes = await request(`/invoices/${invoice._id}/cancel`, {
    method: "PUT",
    body: JSON.stringify({ cancelReason: "Test cancel" }),
  });
  assert("Cannot cancel a fully paid invoice (status 409)", cancelRes.status === 409);

  // Verify payment history endpoint
  console.log("\nStep 11: Get Invoice Payment History");
  const historyRes = await request(`/invoices/${invoice._id}/payments`);
  assert("Payment history retrieved (status 200)", historyRes.status === 200, historyRes.body);
  assert("Payment history has 2 transactions", historyRes.body.data?.payments?.length === 2);

  // ── STEP 12: Inter-State Quotation (Tamil Nadu -> Karnataka => IGST) ─────
  console.log("\nStep 12: Create Inter-State Quotation (Tamil Nadu -> Karnataka => IGST)");
  const interStateQuoteRes = await request("/quotations", {
    method: "POST",
    body: JSON.stringify({
      customerType: "B2B",
      customerName: "Bengaluru Tech Hub Pvt Ltd",
      customerPhone: "9876500000",
      customerEmail: "finance@bangaloretech.com",
      gstin: "29AABCB1234B1Z2",
      placeOfSupply: "Karnataka",
      projectName: "Cross Border Hardware Delivery",
      status: "Accepted",
      lineItems: [
        {
          productId: product._id,
          productName: product.name,
          quantity: 1,
          unitPrice: 10000,
          discountPercent: 0,
          gstApplicable: true,
          gstRate: 18,
        },
      ],
    }),
  });
  assert("Inter-state quotation created (status 201)", interStateQuoteRes.status === 201, interStateQuoteRes.body);
  const interQuote = interStateQuoteRes.body.data;
  assert("Inter-state quotation isInterState is true", interQuote?.isInterState === true);
  assert("Inter-state cgstTotal is 0", interQuote?.cgstTotal === 0);
  assert("Inter-state sgstTotal is 0", interQuote?.sgstTotal === 0);
  assert("Inter-state igstTotal is 1800 (18% of 10000)", interQuote?.igstTotal === 1800);
  assert("Inter-state grandTotal is 11800", interQuote?.grandTotal === 11800);

  // Convert inter-state quotation to invoice
  const interConvertRes = await request(`/quotations/${interQuote._id}/convert-to-invoice`, {
    method: "POST",
  });
  assert("Inter-state quotation converted to invoice", interConvertRes.status === 201, interConvertRes.body);
  const interInvoice = interConvertRes.body.data?.invoice;
  assert("Inter-state invoice isInterState is true", interInvoice?.isInterState === true);
  assert("Inter-state invoice igstTotal is 1800", interInvoice?.igstTotal === 1800);
  assert("Inter-state invoice grandTotal is 11800", interInvoice?.grandTotal === 11800);

  // ── STEP 13: Delete Invoice Verification ─────────────────────────────────
  console.log("\nStep 13: Delete Invoice Verification");
  const deleteInvRes = await request(`/invoices/${interInvoice._id}`, {
    method: "DELETE",
  });
  assert("Invoice can be deleted successfully (status 200)", deleteInvRes.status === 200);

  // ── SUMMARY ──────────────────────────────────────────────────────────────
  console.log("\n=======================================================");
  console.log(`WORKFLOW TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("=======================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runWorkflowTest().catch((err) => {
  console.error("Workflow test fatal error:", err);
  process.exit(1);
});
