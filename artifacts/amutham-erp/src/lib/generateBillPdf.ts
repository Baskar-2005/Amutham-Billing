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

// ── HTML Builder ─────────────────────────────────────────────────────────────
function buildBillHtml(bill: any): string {
  const items: any[] = bill.items ?? [];

  // GST split: intra-state → CGST 50% + SGST 50%
  const cgstTotal = bill.taxAmount / 2;
  const sgstTotal = bill.taxAmount / 2;

  const itemRows = items.map((item: any, i: number) => {
    const taxable = item.amount;                       // after discount, before GST
    const itemTax = taxable * (item.gstPercent / 100);
    const cgst = itemTax / 2;
    const sgst = itemTax / 2;
    const total = taxable + itemTax;
    return `
    <tr>
      <td class="c idx">${i + 1}</td>
      <td class="l desc">${item.productName}</td>
      <td class="c">3604</td>
      <td class="c">${item.quantity} ${item.unit ?? 'Box'}</td>
      <td class="r">₹${fmt(item.unitPrice)}</td>
      <td class="r">₹${fmt(taxable)}</td>
      <td class="c gst-pct">${item.gstPercent / 2}%</td>
      <td class="r">₹${fmt(cgst)}</td>
      <td class="c gst-pct">${item.gstPercent / 2}%</td>
      <td class="r">₹${fmt(sgst)}</td>
      <td class="r bold">₹${fmt(total)}</td>
    </tr>`;
  }).join('');

  const totalTaxable = items.reduce((s, it) => s + it.amount, 0);
  const grandTotal = bill.grandTotal;

  const dateStr = new Date(bill.createdAt).toLocaleDateString('en-IN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  });

  const discountRow = bill.discountAmount > 0
    ? `<div class="sum-row"><span>Discount</span><span class="red">− ₹${fmt(bill.discountAmount)}</span></div>`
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
html,body{background:#18181b;display:flex;justify-content:center;padding:24px 0 40px;}
body{font-family:'Poppins',sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact;}

.invoice{
  width:210mm;
  background:#0f0f11;
  color:#e4e4e7;
  border:1px solid #27272a;
  border-radius:12px;
  overflow:hidden;
  box-shadow:0 24px 80px rgba(0,0,0,0.7);
}

/* ── TOP BAR ── */
.top-bar{
  background:#0a0a0c;
  border-bottom:1px solid #27272a;
  padding:8px 20px;
  display:flex;
  justify-content:space-between;
  align-items:center;
}
.top-bar-center{
  font-size:11px;
  font-weight:600;
  letter-spacing:3px;
  text-transform:uppercase;
  color:#a1a1aa;
}
.top-bar-right{
  font-size:8.5px;
  font-weight:500;
  color:#52525b;
  letter-spacing:1px;
}
.top-bar-left{
  font-size:8.5px;
  color:#52525b;
}
.gstin{font-weight:700;color:#71717a;font-size:9px;letter-spacing:0.5px;}

/* ── COMPANY HEADER ── */
.co-header{
  background:#111113;
  border-bottom:1px solid #27272a;
  padding:18px 20px 16px;
  display:flex;
  gap:16px;
  align-items:center;
}
.logo-box{
  width:52px;height:52px;
  background:#1c1c1f;
  border:1.5px solid #27272a;
  border-radius:10px;
  display:flex;align-items:center;justify-content:center;
  flex-shrink:0;
}
.logo-box svg{width:28px;height:28px;}
.co-name{
  font-size:22px;font-weight:900;
  color:#fafafa;letter-spacing:-0.5px;line-height:1.1;
}
.co-name span{color:#f59e0b;}
.co-addr{font-size:8.5px;color:#71717a;font-weight:400;margin-top:4px;line-height:1.6;}
.co-contact{font-size:8.5px;color:#52525b;margin-top:2px;}

/* ── SECTION DIVIDER ── */
.amber-line{height:2px;background:linear-gradient(90deg,#f59e0b,#fbbf24 30%,#27272a 100%);}

/* ── BILL INFO GRID ── */
.bill-info-grid{
  display:grid;
  grid-template-columns:1fr 1fr;
  border-bottom:1px solid #27272a;
}
.info-col{padding:14px 20px;}
.info-col+.info-col{border-left:1px solid #27272a;}
.sec-label{
  font-size:7px;font-weight:700;letter-spacing:2.5px;text-transform:uppercase;
  color:#52525b;margin-bottom:8px;
  padding-bottom:5px;
  border-bottom:1px solid #1f1f23;
}
.info-row{display:flex;gap:4px;margin-bottom:3px;font-size:9px;}
.info-key{color:#71717a;font-weight:500;min-width:80px;flex-shrink:0;}
.info-val{color:#d4d4d8;font-weight:600;}
.info-val.amber{color:#f59e0b;}
.info-val.big{font-size:12px;font-weight:800;color:#fafafa;}

/* ── ITEMS TABLE ── */
.table-wrap{padding:0 16px 0;}

.tbl{width:100%;border-collapse:collapse;margin-top:0;}

.tbl thead tr{background:#0a0a0c;}
.tbl thead th{
  font-size:7.5px;font-weight:700;letter-spacing:1px;text-transform:uppercase;
  color:#71717a;padding:9px 7px;border:1px solid #1f1f23;
  white-space:nowrap;
}
.tbl th.gst-group{background:#131316;color:#f59e0b;text-align:center;}

.tbl tbody td{
  font-size:9px;padding:8px 7px;
  border:1px solid #1f1f23;
  color:#d4d4d8;vertical-align:middle;
}
.tbl tbody tr:nth-child(even) td{background:#0d0d10;}
.tbl tbody tr:hover td{background:#141418;}

td.idx{color:#52525b;font-size:8px;text-align:center;width:22px;}
td.desc{font-weight:600;color:#fafafa;font-size:9.5px;}
td.l{text-align:left;}
td.c{text-align:center;}
td.r{text-align:right;}
td.gst-pct{color:#a78bfa;font-size:8.5px;}
td.bold{font-weight:700;color:#fafafa;}

/* subtotal row */
.tbl tfoot td{
  font-size:9px;font-weight:700;
  color:#a1a1aa;padding:8px 7px;
  background:#0a0a0c;
  border:1px solid #1f1f23;
}
.tbl tfoot td.r{text-align:right;}
.tbl tfoot td.c{text-align:center;}

/* ── BOTTOM SECTION ── */
.bottom-grid{
  display:grid;
  grid-template-columns:1fr 220px;
  border-top:1px solid #27272a;
}

.words-col{padding:16px 20px;border-right:1px solid #27272a;}
.words-label{font-size:7px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#52525b;margin-bottom:6px;}
.words-text{font-size:9px;font-weight:600;color:#a1a1aa;font-style:italic;line-height:1.5;}

.summary-col{padding:14px 16px;}
.sum-row{
  display:flex;justify-content:space-between;align-items:center;
  padding:4px 0;font-size:9px;color:#71717a;
  border-bottom:1px solid #1a1a1e;
}
.sum-row span:last-child{font-weight:600;color:#d4d4d8;}
.sum-row.cgst span:last-child{color:#818cf8;}
.sum-row.sgst span:last-child{color:#a78bfa;}
.red{color:#f87171!important;}

.grand-row{
  margin-top:8px;
  background:#f59e0b;
  border-radius:6px;
  padding:10px 12px;
  display:flex;justify-content:space-between;align-items:center;
}
.grand-row .gl{font-size:9px;font-weight:800;color:#0a0a0c;letter-spacing:0.5px;text-transform:uppercase;}
.grand-row .gv{font-size:14px;font-weight:900;color:#0a0a0c;}

/* ── DECLARATION / SIGNATORY ── */
.decl-grid{
  display:grid;
  grid-template-columns:1fr 1fr;
  border-top:1px solid #27272a;
  background:#0a0a0c;
}
.decl-col{padding:14px 20px;}
.decl-col+.decl-col{border-left:1px solid #27272a;}
.decl-title{font-size:7.5px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#52525b;margin-bottom:6px;}
.decl-text{font-size:8px;color:#52525b;line-height:1.8;}
.sign-area{
  margin-top:28px;
  border-top:1px dashed #27272a;
  padding-top:6px;
  font-size:8px;font-weight:600;color:#71717a;text-align:right;
}
.co-name-sign{font-size:9px;font-weight:700;color:#a1a1aa;margin-bottom:2px;text-align:right;}

/* ── FOOTER ── */
.footer{
  background:#f59e0b;
  padding:10px 20px;
  text-align:center;
  font-size:9px;font-weight:700;
  color:#0a0a0c;
  letter-spacing:0.5px;
}

@media print{
  html,body{background:#fff;padding:0;}
  .invoice{width:100%;border:none;border-radius:0;box-shadow:none;}
  @page{margin:0;size:A4;}
}
</style>
</head>
<body>
<div class="invoice">

  <!-- TOP BAR -->
  <div class="top-bar">
    <div class="top-bar-left"><span class="gstin">GSTIN : TN33ZZ0001Z1Z1</span></div>
    <div class="top-bar-center">Tax Invoice</div>
    <div class="top-bar-right">Original / Duplicate Bill</div>
  </div>

  <!-- COMPANY HEADER -->
  <div class="co-header">
    <div class="logo-box">
      <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="16" cy="16" r="14" fill="#1c1c1f" stroke="#f59e0b" stroke-width="1.5"/>
        <path d="M16 6 L17.5 13 L24 10 L19 15.5 L26 17 L19 18.5 L24 24 L17.5 20 L16 27 L14.5 20 L8 24 L13 18.5 L6 17 L13 15.5 L8 10 L14.5 13 Z" fill="#f59e0b"/>
        <circle cx="16" cy="17" r="3" fill="#0a0a0c"/>
      </svg>
    </div>
    <div>
      <div class="co-name">AMUTHAM <span>CRACKERS</span></div>
      <div class="co-addr">14, Bazaar Street, Sivakasi – 626 123, Tamil Nadu</div>
      <div class="co-contact">Contact : +91-9843099000 &nbsp;·&nbsp; info@amuthamcrackers.com</div>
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
  <div class="table-wrap" style="padding:0;">
    <table class="tbl">
      <thead>
        <tr>
          <th rowspan="2" style="width:22px;">Sr</th>
          <th rowspan="2" style="text-align:left;">Goods &amp; Service Description</th>
          <th rowspan="2">HSN</th>
          <th rowspan="2">Quantity</th>
          <th rowspan="2">Rate</th>
          <th rowspan="2">Taxable Amt</th>
          <th colspan="2" class="gst-group">CGST</th>
          <th colspan="2" class="gst-group">SGST</th>
          <th rowspan="2">Total</th>
        </tr>
        <tr>
          <th class="gst-group">%</th>
          <th class="gst-group">Amt</th>
          <th class="gst-group">%</th>
          <th class="gst-group">Amt</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows}
      </tbody>
      <tfoot>
        <tr>
          <td colspan="3" class="c" style="color:#52525b;font-size:8px;font-style:italic;"></td>
          <td class="c">${items.reduce((s, it) => s + it.quantity, 0)}</td>
          <td></td>
          <td class="r">₹${fmt(totalTaxable)}</td>
          <td class="c"></td>
          <td class="r">₹${fmt(cgstTotal)}</td>
          <td class="c"></td>
          <td class="r">₹${fmt(sgstTotal)}</td>
          <td class="r" style="color:#f59e0b;">₹${fmt(grandTotal)}</td>
        </tr>
      </tfoot>
    </table>
  </div>

  <!-- BOTTOM: WORDS + SUMMARY -->
  <div class="bottom-grid">
    <div class="words-col">
      <div class="words-label">Invoice Total in Words</div>
      <div class="words-text">${numToWords(grandTotal)}</div>
      ${bill.notes ? `<div style="margin-top:10px;"><div class="words-label">Notes</div><div class="words-text">${bill.notes}</div></div>` : ''}
    </div>
    <div class="summary-col">
      <div class="sum-row"><span>Subtotal</span><span>₹${fmt(bill.subtotal)}</span></div>
      ${discountRow}
      <div class="sum-row cgst"><span>CGST Amt</span><span>₹${fmt(cgstTotal)}</span></div>
      <div class="sum-row sgst"><span>SGST Amt</span><span>₹${fmt(sgstTotal)}</span></div>
      <div class="sum-row"><span>IGST Amt</span><span style="color:#52525b;">—</span></div>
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
      <div class="decl-title" style="text-align:right;">For, Amutham Crackers</div>
      <div class="sign-area">
        <div style="height:32px;"></div>
        <div class="co-name-sign">AMUTHAM CRACKERS</div>
        Authorised Signatory
      </div>
    </div>
  </div>

  <!-- FOOTER -->
  <div class="footer">${'Thank you for shopping at Amutham Crackers! Happy Diwali! 🎆'}</div>

</div>
</body>
</html>`;
}

// ── Public API ────────────────────────────────────────────────────────────────
export function generateBillPdf(bill: any, _action: 'download' | 'print' = 'print') {
  const html = buildBillHtml(bill);
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  if (win) {
    win.addEventListener('load', () => {
      setTimeout(() => { win.focus(); win.print(); }, 900);
    });
  }
}
