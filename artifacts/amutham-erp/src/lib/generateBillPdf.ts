// ── Number to Indian Words ───────────────────────────────────────────────────
const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen'];
const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function numToWords(n: number): string {
  if (n === 0) return 'Zero';
  const intPart = Math.floor(n);
  const decPart = Math.round((n - intPart) * 100);
  function convert(num: number): string {
    if (num === 0) return '';
    if (num < 20) return ones[num]! + ' ';
    if (num < 100) return tens[Math.floor(num / 10)]! + (num % 10 ? ' ' + ones[num % 10]! : '') + ' ';
    if (num < 1000) return ones[Math.floor(num / 100)]! + ' Hundred ' + convert(num % 100);
    if (num < 100000) return convert(Math.floor(num / 1000)) + 'Thousand ' + convert(num % 1000);
    if (num < 10000000) return convert(Math.floor(num / 100000)) + 'Lakh ' + convert(num % 100000);
    return convert(Math.floor(num / 10000000)) + 'Crore ' + convert(num % 10000000);
  }
  let result = convert(intPart).trim();
  if (decPart > 0) result += ' and ' + convert(decPart).trim() + ' Paise';
  return 'Rupees ' + result + ' Only';
}

function fmt(n: number) {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ── Settings type ─────────────────────────────────────────────────────────────
interface BillSettings {
  businessName?: string;
  businessAddress?: string;
  phone?: string;
  email?: string | null;
  gstNumber?: string | null;
  invoiceFooter?: string | null;
}

// ── HTML Builder ─────────────────────────────────────────────────────────────
function buildBillHtml(bill: any, settings?: BillSettings): string {
  const bizName    = settings?.businessName    ?? 'AMUTHAN CRACKERS';
  const bizAddr    = settings?.businessAddress ?? '14, Bazaar Street, Sivakasi – 626 123, Tamil Nadu';
  const bizPhone   = settings?.phone           ?? '9843099000';
  const bizEmail   = settings?.email           ?? 'info@amuthancrackers.com';
  const bizGst     = settings?.gstNumber       ?? 'TN33ZZ0001Z1Z1';
  const bizFooter  = settings?.invoiceFooter   ?? 'Thank you for shopping at Amuthan Crackers!';

  // Format business name for display: last word gets amber colour
  const nameParts  = bizName.trim().split(/\s+/);
  const nameMain   = nameParts.slice(0, -1).join(' ');
  const nameLast   = nameParts[nameParts.length - 1] ?? '';
  const bizNameHtml = nameMain
    ? `${nameMain.toUpperCase()} <span>${nameLast.toUpperCase()}</span>`
    : `<span>${nameLast.toUpperCase()}</span>`;

  const contactLine = [bizPhone ? `+91-${bizPhone}` : null, bizEmail].filter(Boolean).join(' &nbsp;·&nbsp; ');
  const items: any[] = bill.items ?? [];
  const hasDiscount = items.some((it: any) => it.discount > 0);

  const cgstTotal = bill.taxAmount / 2;
  const sgstTotal = bill.taxAmount / 2;

  const itemRows = items.map((item: any, i: number) => {
    const grossAmt   = item.quantity * item.unitPrice;
    const discAmt    = item.discount > 0 ? grossAmt * (item.discount / 100) : 0;
    const taxable    = item.amount; // after discount, before GST
    const itemTax    = taxable * (item.gstPercent / 100);
    const cgst       = itemTax / 2;
    const sgst       = itemTax / 2;
    const total      = taxable + itemTax;

    const discCell = hasDiscount
      ? `<td class="r">${item.discount > 0
          ? `<span class="disc-pct">${item.discount.toFixed(1)}%</span><br/>₹${fmt(discAmt)}`
          : `<span class="muted">—</span>`}</td>`
      : '';

    return `
    <tr>
      <td class="c idx">${i + 1}</td>
      <td class="l desc">${item.productName}</td>
      <td class="c">3604</td>
      <td class="c">${item.quantity}</td>
      <td class="r">₹${fmt(item.unitPrice)}</td>
      ${discCell}
      <td class="r">₹${fmt(taxable)}</td>
      <td class="c gst-pct">${item.gstPercent / 2}%</td>
      <td class="r">₹${fmt(cgst)}</td>
      <td class="c gst-pct">${item.gstPercent / 2}%</td>
      <td class="r">₹${fmt(sgst)}</td>
      <td class="r bold">₹${fmt(total)}</td>
    </tr>`;
  }).join('');

  const totalQty      = items.reduce((s, it) => s + it.quantity, 0);
  const totalTaxable  = items.reduce((s, it) => s + it.amount, 0);
  const totalDiscAmt  = items.reduce((s, it) => {
    const gross = it.quantity * it.unitPrice;
    return s + (it.discount > 0 ? gross * (it.discount / 100) : 0);
  }, 0);
  const grandTotal    = bill.grandTotal;

  const dateStr = new Date(bill.createdAt).toLocaleDateString('en-IN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  });

  const discColHeader = hasDiscount
    ? `<th rowspan="2" style="text-align:right;">Discount<br/>(% / Amt)</th>`
    : '';
  const discFooter = hasDiscount
    ? `<td class="r" style="font-weight:700;">₹${fmt(totalDiscAmt)}</td>`
    : '';
  const discSumRow = (bill.discountAmount > 0 || totalDiscAmt > 0)
    ? `<div class="sum-row"><span>Discount</span><span class="red">− ₹${fmt(totalDiscAmt || bill.discountAmount)}</span></div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>${bill.billNumber}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet"/>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
html,body{
  background:#e5e7eb;
  display:flex;justify-content:center;
  padding:24px 0 40px;
  font-family:'Poppins',sans-serif;
  -webkit-print-color-adjust:exact;
  print-color-adjust:exact;
}

.invoice{
  width:210mm;
  background:#fff;
  color:#111;
  border:1px solid #d1d5db;
  border-radius:10px;
  overflow:hidden;
  box-shadow:0 8px 40px rgba(0,0,0,0.13);
}

/* ── TOP BAR ── */
.top-bar{
  background:#f9fafb;
  border-bottom:1.5px solid #e5e7eb;
  padding:7px 20px;
  display:flex;justify-content:space-between;align-items:center;
}
.top-bar-center{font-size:10px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:#374151;}
.top-bar-right{font-size:8px;font-weight:500;color:#9ca3af;letter-spacing:1px;}
.gstin{font-weight:700;color:#6b7280;font-size:8.5px;letter-spacing:0.5px;}

/* ── COMPANY HEADER ── */
.co-header{
  background:#fff;
  border-bottom:1.5px solid #e5e7eb;
  padding:18px 20px 16px;
  display:flex;gap:16px;align-items:center;
}
.logo-box{
  width:52px;height:52px;
  border:1.5px solid #e5e7eb;
  border-radius:10px;
  display:flex;align-items:center;justify-content:center;
  flex-shrink:0;
  background:#fafafa;
}
.co-name{font-size:22px;font-weight:900;color:#111;letter-spacing:-0.5px;line-height:1.1;}
.co-name span{color:#d97706;}
.co-addr{font-size:8.5px;color:#6b7280;font-weight:400;margin-top:4px;line-height:1.6;}
.co-contact{font-size:8.5px;color:#9ca3af;margin-top:2px;}

/* ── AMBER LINE ── */
.amber-line{height:3px;background:linear-gradient(90deg,#f59e0b 0%,#fbbf24 40%,#f3f4f6 100%);}

/* ── BILL INFO GRID ── */
.bill-info-grid{
  display:grid;grid-template-columns:1fr 1fr;
  border-bottom:1.5px solid #e5e7eb;
}
.info-col{padding:14px 20px;}
.info-col+.info-col{border-left:1.5px solid #e5e7eb;}
.sec-label{
  font-size:7px;font-weight:700;letter-spacing:2.5px;text-transform:uppercase;
  color:#9ca3af;margin-bottom:8px;padding-bottom:5px;
  border-bottom:1px solid #f3f4f6;
}
.info-row{display:flex;gap:4px;margin-bottom:3px;font-size:9px;}
.info-key{color:#9ca3af;font-weight:500;min-width:90px;flex-shrink:0;}
.info-val{color:#374151;font-weight:600;}
.info-val.amber{color:#d97706;font-weight:700;}
.info-val.big{font-size:14px;font-weight:800;color:#111;}

/* ── ITEMS TABLE ── */
.tbl{width:100%;border-collapse:collapse;}
.tbl thead tr:first-child{background:#111;}
.tbl thead tr:nth-child(2){background:#1f2937;}

.tbl thead th{
  font-size:7.5px;font-weight:700;letter-spacing:1px;text-transform:uppercase;
  color:#e5e7eb;padding:8px 7px;
  border:1px solid #374151;
  white-space:nowrap;
}
.tbl th.gst-grp{background:#92400e;color:#fde68a;text-align:center;}
.tbl th.disc-grp{background:#064e3b;color:#6ee7b7;text-align:right;}

.tbl tbody td{
  font-size:9px;padding:8px 7px;
  border:1px solid #e5e7eb;
  color:#374151;vertical-align:middle;
}
.tbl tbody tr:nth-child(even) td{background:#f9fafb;}
.tbl tbody tr:hover td{background:#fffbeb;}

td.idx{color:#9ca3af;font-size:8px;text-align:center;width:22px;}
td.desc{font-weight:600;color:#111;font-size:9.5px;}
td.l{text-align:left;}
td.c{text-align:center;}
td.r{text-align:right;}
td.gst-pct{color:#b45309;font-size:8.5px;font-weight:600;}
td.bold{font-weight:700;color:#111;}
.disc-pct{color:#065f46;font-weight:700;font-size:8px;}
.muted{color:#d1d5db;}

/* tfoot */
.tbl tfoot td{
  font-size:9px;font-weight:700;color:#374151;
  padding:8px 7px;background:#f3f4f6;
  border:1px solid #d1d5db;
}
.tbl tfoot td.r{text-align:right;}
.tbl tfoot td.c{text-align:center;}

/* ── BOTTOM SECTION ── */
.bottom-grid{
  display:grid;grid-template-columns:1fr 230px;
  border-top:1.5px solid #e5e7eb;
}
.words-col{padding:16px 20px;border-right:1.5px solid #e5e7eb;}
.words-label{font-size:7px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;margin-bottom:6px;}
.words-text{font-size:9px;font-weight:600;color:#374151;font-style:italic;line-height:1.6;}

.summary-col{padding:14px 16px;}
.sum-row{
  display:flex;justify-content:space-between;align-items:center;
  padding:4px 0;font-size:9px;color:#6b7280;
  border-bottom:1px solid #f3f4f6;
}
.sum-row span:last-child{font-weight:600;color:#374151;}
.sum-row.cgst span:last-child{color:#92400e;}
.sum-row.sgst span:last-child{color:#78350f;}
.red{color:#dc2626!important;}

.grand-row{
  margin-top:8px;background:#111;border-radius:6px;
  padding:11px 12px;display:flex;justify-content:space-between;align-items:center;
}
.grand-row .gl{font-size:9px;font-weight:800;color:#fff;letter-spacing:0.5px;text-transform:uppercase;}
.grand-row .gv{font-size:15px;font-weight:900;color:#f59e0b;}

/* ── DECLARATION ── */
.decl-grid{
  display:grid;grid-template-columns:1fr 1fr;
  border-top:1.5px solid #e5e7eb;
  background:#f9fafb;
}
.decl-col{padding:14px 20px;}
.decl-col+.decl-col{border-left:1.5px solid #e5e7eb;}
.decl-title{font-size:7.5px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#9ca3af;margin-bottom:6px;}
.decl-text{font-size:8px;color:#6b7280;line-height:1.9;}
.sign-area{margin-top:26px;border-top:1px dashed #d1d5db;padding-top:6px;font-size:8px;font-weight:600;color:#6b7280;text-align:right;}
.co-name-sign{font-size:9px;font-weight:800;color:#374151;margin-bottom:2px;text-align:right;}

/* ── FOOTER ── */
.footer{
  background:#111;padding:11px 20px;
  text-align:center;
  font-size:9px;font-weight:700;color:#fbbf24;letter-spacing:0.5px;
}

/* ── PRINT ── */
@media print{
  html,body{background:#fff;padding:0;}
  .invoice{width:100%;border:none;border-radius:0;box-shadow:none;}
  @page{margin:0;size:A4;}
  .tbl thead tr:first-child{-webkit-print-color-adjust:exact;background:#111!important;}
  .grand-row{-webkit-print-color-adjust:exact;background:#111!important;}
  .footer{-webkit-print-color-adjust:exact;background:#111!important;}
}
</style>
</head>
<body>
<div class="invoice">

  <!-- TOP BAR -->
  <div class="top-bar">
    <div><span class="gstin">GSTIN : ${bizGst}</span></div>
    <div class="top-bar-center">Tax Invoice</div>
    <div class="top-bar-right">Original / Duplicate Bill</div>
  </div>

  <!-- COMPANY HEADER -->
  <div class="co-header">
    <div class="logo-box">
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="14" fill="#fef3c7" stroke="#f59e0b" stroke-width="1.5"/>
        <path d="M16 5 L17.6 13 L25 9.5 L19.5 15.5 L27 17 L19.5 18.5 L25 24.5 L17.6 20 L16 28 L14.4 20 L7 24.5 L12.5 18.5 L5 17 L12.5 15.5 L7 9.5 L14.4 13 Z" fill="#f59e0b"/>
        <circle cx="16" cy="17" r="3" fill="#fff"/>
      </svg>
    </div>
    <div>
      <div class="co-name">${bizNameHtml}</div>
      <div class="co-addr">${bizAddr}</div>
      <div class="co-contact">Contact : ${contactLine}</div>
    </div>
  </div>

  <div class="amber-line"></div>

  <!-- BILL INFO GRID -->
  <div class="bill-info-grid">
    <div class="info-col">
      <div class="sec-label">Bill To</div>
      <div class="info-val big">${bill.customerName || 'Walk-in Customer'}</div>
      ${bill.customerPhone ? `<div class="info-row" style="margin-top:5px;"><span class="info-key">Contact</span><span class="info-val">${bill.customerPhone}</span></div>` : ''}
    </div>
    <div class="info-col">
      <div class="sec-label">Invoice Details</div>
      <div class="info-row"><span class="info-key"># Inv. No.</span><span class="info-val amber">${bill.billNumber}</span></div>
      <div class="info-row"><span class="info-key">Inv. Date</span><span class="info-val">${dateStr}</span></div>
      <div class="info-row"><span class="info-key">Payment Mode</span><span class="info-val">${(bill.paymentMode ?? '').toUpperCase()}</span></div>
      <div class="info-row"><span class="info-key">Status</span><span class="info-val">${(bill.status ?? '').toUpperCase()}</span></div>
    </div>
  </div>

  <!-- ITEMS TABLE -->
  <table class="tbl">
    <thead>
      <tr>
        <th rowspan="2" style="width:22px;">Sr</th>
        <th rowspan="2" style="text-align:left;">Goods &amp; Service Description</th>
        <th rowspan="2">HSN</th>
        <th rowspan="2">Qty</th>
        <th rowspan="2" style="text-align:right;">Rate</th>
        ${discColHeader}
        <th rowspan="2" style="text-align:right;">Taxable Amt</th>
        <th colspan="2" class="gst-grp">CGST</th>
        <th colspan="2" class="gst-grp">SGST</th>
        <th rowspan="2" style="text-align:right;">Total</th>
      </tr>
      <tr>
        <th class="gst-grp" style="text-align:center;">%</th>
        <th class="gst-grp" style="text-align:right;">Amt</th>
        <th class="gst-grp" style="text-align:center;">%</th>
        <th class="gst-grp" style="text-align:right;">Amt</th>
      </tr>
    </thead>
    <tbody>
      ${itemRows}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="3" style="color:#9ca3af;font-size:8px;font-style:italic;text-align:center;">Sub-Total</td>
        <td class="c">${totalQty}</td>
        <td></td>
        ${hasDiscount ? `<td class="r">₹${fmt(totalDiscAmt)}</td>` : ''}
        <td class="r">₹${fmt(totalTaxable)}</td>
        <td class="c"></td>
        <td class="r">₹${fmt(cgstTotal)}</td>
        <td class="c"></td>
        <td class="r">₹${fmt(sgstTotal)}</td>
        <td class="r" style="color:#d97706;font-size:10px;">₹${fmt(grandTotal)}</td>
      </tr>
    </tfoot>
  </table>

  <!-- BOTTOM: WORDS + SUMMARY -->
  <div class="bottom-grid">
    <div class="words-col">
      <div class="words-label">Invoice Total in Words</div>
      <div class="words-text">${numToWords(grandTotal)}</div>
      ${bill.notes ? `<div style="margin-top:10px;"><div class="words-label">Notes</div><div class="words-text">${bill.notes}</div></div>` : ''}
    </div>
    <div class="summary-col">
      <div class="sum-row"><span>Subtotal</span><span>₹${fmt(bill.subtotal)}</span></div>
      ${discSumRow}
      <div class="sum-row cgst"><span>CGST Amt</span><span>₹${fmt(cgstTotal)}</span></div>
      <div class="sum-row sgst"><span>SGST Amt</span><span>₹${fmt(sgstTotal)}</span></div>
      <div class="sum-row"><span>IGST Amt</span><span style="color:#d1d5db;">—</span></div>
      <div class="grand-row">
        <span class="gl">Total Amount</span>
        <span class="gv">₹${fmt(grandTotal)}</span>
      </div>
    </div>
  </div>

  <!-- DECLARATION -->
  <div class="decl-grid">
    <div class="decl-col">
      <div class="decl-title">Declaration</div>
      <div class="decl-text">
        1. All disputes subject to Sivakasi jurisdiction.<br/>
        2. Goods once sold will not be taken back or exchanged.<br/>
        3. Our risk &amp; responsibility ceases after delivery of goods.<br/>
        4. E. &amp; O.E.
      </div>
    </div>
    <div class="decl-col" style="text-align:right;">
      <div class="decl-title" style="text-align:right;">For, ${bizName}</div>
      <div class="sign-area">
        <div style="height:32px;"></div>
        <div class="co-name-sign">${bizName.toUpperCase()}</div>
        Authorised Signatory
      </div>
    </div>
  </div>

  <!-- FOOTER -->
  <div class="footer">${bizFooter}</div>

</div>
</body>
</html>`;
}

// ── Public API ────────────────────────────────────────────────────────────────
export function generateBillPdf(bill: any, _action: 'download' | 'print' = 'print', settings?: BillSettings) {
  const html = buildBillHtml(bill, settings);
  const blob = new Blob([html], { type: 'text/html' });
  const url  = URL.createObjectURL(blob);
  const win  = window.open(url, '_blank');
  if (win) {
    win.addEventListener('load', () => {
      setTimeout(() => { win.focus(); win.print(); }, 900);
    });
  }
}
