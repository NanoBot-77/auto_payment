/**
 * PdfGenerator.js
 * Generates professional PDF/print documents for Quotations and Invoices.
 * Uses window.print() with a hidden printable div for PDF download.
 * Prefers frozen companySnapshot saved in the document, ensuring historical integrity.
 */

function fmt(n) {
  return (Number(n) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function amountInWords(amount) {
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const tens = [
    '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'
  ];

  function toWords(n) {
    if (n === 0) return '';
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + ones[n % 10] : '');
    if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' ' + toWords(n % 100) : '');
    if (n < 100000) return toWords(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 !== 0 ? ' ' + toWords(n % 1000) : '');
    if (n < 10000000) return toWords(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 !== 0 ? ' ' + toWords(n % 100000) : '');
    return toWords(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 !== 0 ? ' ' + toWords(n % 10000000) : '');
  }

  const rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);
  let result = toWords(rupees) + ' Rupees';
  if (paise > 0) result += ' and ' + toWords(paise) + ' Paise';
  return result + ' Only';
}

function buildDocHTML(doc, fallbackSettings, type) {
  const isQuotation = type === 'quotation';
  const docNumber = isQuotation ? doc.quotationNumber : doc.invoiceNumber;
  const docDate = isQuotation ? doc.quotationDate : doc.invoiceDate;
  const title = isQuotation ? 'QUOTATION' : 'TAX INVOICE';

  // Use frozen companySnapshot saved in doc first! If not present, fall back to current settings
  const company = doc.companySnapshot || fallbackSettings || {};
  const bank = company.bankDetails || company;

  const lineItemRows = (doc.lineItems || []).map((item, i) => `
    <tr>
      <td style="padding:8px;border:1px solid #e2e8f0;text-align:center">${i + 1}</td>
      <td style="padding:8px;border:1px solid #e2e8f0">
        <strong>${item.productName}</strong><br>
        ${item.description ? `<span style="color:#64748b;font-size:11px">${item.description}</span>` : ''}
      </td>
      <td style="padding:8px;border:1px solid #e2e8f0;text-align:center">${item.hsnSacCode || '-'}</td>
      <td style="padding:8px;border:1px solid #e2e8f0;text-align:center">${item.quantity} ${item.unit || ''}</td>
      <td style="padding:8px;border:1px solid #e2e8f0;text-align:right">₹${fmt(item.unitPrice)}</td>
      <td style="padding:8px;border:1px solid #e2e8f0;text-align:center">${item.discountPercent || 0}%</td>
      <td style="padding:8px;border:1px solid #e2e8f0;text-align:right">₹${fmt(item.taxableAmount)}</td>
      <td style="padding:8px;border:1px solid #e2e8f0;text-align:center">${item.gstApplicable ? (item.gstRate || 0) + '%' : 'N/A'}</td>
      <td style="padding:8px;border:1px solid #e2e8f0;text-align:right">₹${fmt(item.gstAmount)}</td>
      <td style="padding:8px;border:1px solid #e2e8f0;text-align:right"><strong>₹${fmt(item.lineTotal)}</strong></td>
    </tr>
  `).join('');

  const paymentRows = !isQuotation && doc.payments?.length ? doc.payments.map(p => `
    <tr>
      <td style="padding:6px;border:1px solid #e2e8f0">${new Date(p.paymentDate).toLocaleDateString('en-IN')}</td>
      <td style="padding:6px;border:1px solid #e2e8f0">₹${fmt(p.amount)}</td>
      <td style="padding:6px;border:1px solid #e2e8f0">${p.method}</td>
      <td style="padding:6px;border:1px solid #e2e8f0">${p.reference || '-'}</td>
    </tr>
  `).join('') : '';

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${title} - ${docNumber}</title>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family:'Segoe UI',Arial,sans-serif; color:#1e293b; background:#fff; font-size:13px; line-height:1.5; }
    .doc { max-width:900px; margin:0 auto; padding:24px; }
    .header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:24px; padding-bottom:16px; border-bottom:2px solid #e2e8f0; }
    .company-logo { max-height:60px; max-width:180px; object-fit:contain; margin-bottom:8px; }
    .company-name { font-size:22px; font-weight:800; color:#1e293b; }
    .company-info { color:#64748b; font-size:12px; }
    .doc-title { font-size:28px; font-weight:800; color:#2563eb; text-align:right; }
    .doc-meta { text-align:right; color:#64748b; font-size:12px; }
    .doc-number { font-size:14px; font-weight:700; color:#1e293b; }
    .parties { display:grid; grid-template-columns:1fr 1fr; gap:24px; margin-bottom:20px; }
    .party-box { background:#f8fafc; border-radius:8px; padding:14px; border:1px solid #e2e8f0; }
    .party-label { font-size:10px; font-weight:700; color:#64748b; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:6px; }
    .party-name { font-size:15px; font-weight:700; color:#1e293b; }
    table { width:100%; border-collapse:collapse; margin-bottom:16px; font-size:12px; }
    thead th { background:#f1f5f9; padding:10px 8px; border:1px solid #e2e8f0; font-weight:700; color:#374151; text-align:center; }
    .totals-table { margin-left:auto; width:300px; }
    .totals-table td { padding:6px 10px; }
    .totals-table .label { color:#64748b; }
    .totals-table .grand { font-weight:800; font-size:14px; color:#1e293b; border-top:2px solid #e2e8f0; padding-top:10px; }
    .amount-words { background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px; margin-bottom:16px; font-size:12px; color:#374151; }
    .footer { display:grid; grid-template-columns:1fr 1fr; gap:24px; margin-top:24px; padding-top:16px; border-top:1px solid #e2e8f0; font-size:12px; }
    .signature-img { max-height:48px; max-width:140px; object-fit:contain; margin-bottom:4px; }
    .signature-box { border-top:1px dashed #94a3b8; margin-top:16px; padding-top:8px; color:#64748b; font-size:11px; text-align:center; }
    .gst-badge { display:inline-block; background:#eff6ff; color:#2563eb; padding:2px 8px; border-radius:20px; font-size:11px; font-weight:600; margin-bottom:8px; }
    .invoice-footer-note { text-align:center; color:#94a3b8; font-size:11px; margin-top:24px; padding-top:12px; border-top:1px solid #f1f5f9; }
    @media print { body{-webkit-print-color-adjust:exact;print-color-adjust:exact} }
  </style>
</head>
<body>
<div class="doc">
  <div class="header">
    <div>
      ${company.logoUrl ? `<img src="${company.logoUrl}" class="company-logo" alt="Logo" /><br>` : ''}
      <div class="company-name">${company.companyName || 'Company Name'}</div>
      <div class="company-info">
        ${company.businessType ? '<em>' + company.businessType + '</em><br>' : ''}
        ${company.address ? company.address + '<br>' : ''}
        ${company.city ? company.city + (company.pincode ? ' - ' + company.pincode : '') + (company.registeredState ? ', ' + company.registeredState : '') + '<br>' : ''}
        ${company.phone ? 'Phone: ' + company.phone + '<br>' : ''}
        ${company.email ? 'Email: ' + company.email + '<br>' : ''}
        ${company.website ? 'Web: ' + company.website + '<br>' : ''}
        ${company.gstin ? '<strong>GSTIN:</strong> ' + company.gstin : ''}
      </div>
    </div>
    <div>
      <div class="doc-title">${title}</div>
      <div class="doc-meta">
        <div class="doc-number">${docNumber}</div>
        <div>Date: ${new Date(docDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
        ${!isQuotation && doc.dueDate ? '<div>Due: ' + new Date(doc.dueDate).toLocaleDateString('en-IN') + '</div>' : ''}
        ${!isQuotation && doc.paymentTerms ? '<div>Terms: ' + doc.paymentTerms + '</div>' : ''}
        ${isQuotation && doc.validUntil ? '<div>Valid Until: ' + new Date(doc.validUntil).toLocaleDateString('en-IN') + '</div>' : ''}
      </div>
    </div>
  </div>

  <div class="parties">
    <div class="party-box">
      <div class="party-label">Bill To / Customer</div>
      <div class="party-name">${doc.customerName}</div>
      ${doc.customerPhone ? '<div>' + doc.customerPhone + '</div>' : ''}
      ${doc.customerEmail ? '<div>' + doc.customerEmail + '</div>' : ''}
      ${doc.gstin ? '<div><strong>GSTIN:</strong> ' + doc.gstin + '</div>' : ''}
      ${doc.placeOfSupply ? '<div>Place of Supply: ' + doc.placeOfSupply + (doc.placeOfSupplyCode ? ' (' + doc.placeOfSupplyCode + ')' : '') + '</div>' : ''}
    </div>
    <div class="party-box">
      <div class="party-label">Site / Shipping Address</div>
      ${doc.siteAddress ? '<div>' + doc.siteAddress.replace(/\n/g, '<br>') + '</div>' : '<div style="color:#94a3b8">Not specified</div>'}
      ${!doc.billingSameAsSite && doc.billingAddress ? '<br><div class="party-label">Billing Address</div><div>' + doc.billingAddress.replace(/\n/g, '<br>') + '</div>' : ''}
    </div>
  </div>

  <div style="margin-bottom:4px">
    <span class="gst-badge">${doc.isInterState ? 'Inter-State (IGST Applicable)' : 'Intra-State (CGST + SGST Applicable)'}</span>
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th>
        <th style="text-align:left">Item & Description</th>
        <th>HSN/SAC</th>
        <th>Qty</th>
        <th>Unit Price</th>
        <th>Disc%</th>
        <th>Taxable</th>
        <th>GST%</th>
        <th>GST Amt</th>
        <th>Total</th>
      </tr>
    </thead>
    <tbody>${lineItemRows}</tbody>
  </table>

  <div style="display:flex;justify-content:space-between;gap:24px;margin-bottom:16px">
    <div style="flex:1">
      ${doc.notes ? '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px;font-size:12px"><strong>Notes:</strong><br>' + doc.notes + '</div>' : ''}
    </div>
    <table class="totals-table">
      <tr><td class="label">Subtotal</td><td style="text-align:right">₹${fmt(doc.subtotal)}</td></tr>
      ${doc.totalDiscount > 0 ? '<tr><td class="label">Discount</td><td style="text-align:right">-₹' + fmt(doc.totalDiscount) + '</td></tr>' : ''}
      <tr><td class="label">Taxable Value</td><td style="text-align:right">₹${fmt(doc.taxableValue)}</td></tr>
      ${!doc.isInterState && doc.cgstTotal > 0 ? '<tr><td class="label">CGST</td><td style="text-align:right">₹' + fmt(doc.cgstTotal) + '</td></tr><tr><td class="label">SGST</td><td style="text-align:right">₹' + fmt(doc.sgstTotal) + '</td></tr>' : ''}
      ${doc.isInterState && doc.igstTotal > 0 ? '<tr><td class="label">IGST</td><td style="text-align:right">₹' + fmt(doc.igstTotal) + '</td></tr>' : ''}
      ${Math.abs(doc.roundOff || 0) > 0 ? '<tr><td class="label">Round Off</td><td style="text-align:right">₹' + fmt(doc.roundOff) + '</td></tr>' : ''}
      <tr><td class="grand">Grand Total</td><td class="grand" style="text-align:right">₹${fmt(doc.grandTotal)}</td></tr>
      ${!isQuotation ? '<tr><td style="color:#16a34a;font-weight:600">Amount Paid</td><td style="text-align:right;color:#16a34a;font-weight:600">₹' + fmt(doc.amountPaid) + '</td></tr><tr><td style="color:#dc2626;font-weight:700">Amount Due</td><td style="text-align:right;color:#dc2626;font-weight:700">₹' + fmt(doc.amountDue) + '</td></tr>' : ''}
    </table>
  </div>

  <div class="amount-words"><strong>Amount in Words:</strong> ${amountInWords(doc.grandTotal)}</div>

  ${!isQuotation && paymentRows ? `<div style="margin-bottom:16px"><strong style="font-size:13px">Payment History</strong><table style="margin-top:8px"><thead><tr><th style="text-align:left;padding:6px;border:1px solid #e2e8f0;background:#f1f5f9">Date</th><th style="padding:6px;border:1px solid #e2e8f0;background:#f1f5f9">Amount</th><th style="padding:6px;border:1px solid #e2e8f0;background:#f1f5f9">Method</th><th style="padding:6px;border:1px solid #e2e8f0;background:#f1f5f9">Reference</th></tr></thead><tbody>${paymentRows}</tbody></table></div>` : ''}

  <div class="footer">
    <div>
      ${doc.termsAndConditions ? '<strong>Terms & Conditions:</strong><br><div style="color:#64748b;font-size:11px">' + doc.termsAndConditions + '</div>' : ''}
      ${bank.bankName ? '<div style="margin-top:12px"><strong>Bank Details:</strong><br><div style="color:#64748b;font-size:11px">Bank: ' + bank.bankName + (bank.accountNumber ? '<br>A/C: ' + bank.accountNumber : '') + (bank.ifscCode ? '<br>IFSC: ' + bank.ifscCode : '') + (bank.branchName ? '<br>Branch: ' + bank.branchName : '') + (bank.upiId ? '<br>UPI: ' + bank.upiId : '') + '</div></div>' : ''}
    </div>
    <div style="text-align:right">
      <div style="font-size:12px;color:#64748b;margin-bottom:12px">For ${company.companyName || 'Company'}</div>
      ${company.signatureUrl ? `<img src="${company.signatureUrl}" class="signature-img" alt="Authorized Signature" /><br>` : '<div style="height:36px"></div>'}
      <div class="signature-box">
        Authorized Signatory
        ${company.authorizedPerson ? `<br><span style="font-weight:700;color:#1e293b">${company.authorizedPerson}</span>` : ''}
      </div>
    </div>
  </div>

  ${company.invoiceFooter ? `<div class="invoice-footer-note">${company.invoiceFooter}</div>` : ''}
</div>
</body>
</html>`;
}

export async function generateQuotationPDF(doc, settings) {
  const html = buildDocHTML(doc, settings, 'quotation');
  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 500);
  }
}

export async function generateInvoicePDF(doc, settings) {
  const html = buildDocHTML(doc, settings, 'invoice');
  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 500);
  }
}

export function printDocument(doc, settings, type) {
  if (type === 'invoice') {
    generateInvoicePDF(doc, settings);
  } else {
    generateQuotationPDF(doc, settings);
  }
}
