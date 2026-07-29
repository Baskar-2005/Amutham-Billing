function fmt(n: number) {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function buildBillHtml(bill: any): string {
  const items: any[] = bill.items ?? [];

  const itemRows = items
    .map(
      (item: any, i: number) => `
      <tr>
        <td class="idx">${i + 1}</td>
        <td class="product-name">
          <span class="pname">${item.productName}</span>
        </td>
        <td class="num">${item.quantity}</td>
        <td class="num">₹${fmt(item.unitPrice)}</td>
        <td class="num ${item.discount > 0 ? 'disc' : 'muted'}">${item.discount > 0 ? item.discount.toFixed(1) + '%' : '—'}</td>
        <td class="num">${item.gstPercent}%</td>
        <td class="num amount">₹${fmt(item.amount)}</td>
      </tr>`,
    )
    .join('');

  const dateStr = new Date(bill.createdAt).toLocaleString('en-IN', {
    day: '2-digit', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  const statusMap: Record<string, string> = {
    paid: 'PAID', pending: 'PENDING', cancelled: 'CANCELLED', hold: 'ON HOLD',
  };
  const statusLabel = statusMap[bill.status] ?? bill.status.toUpperCase();

  const discountRow = bill.discountAmount > 0
    ? `<div class="summary-row"><span>Discount</span><span class="deduct">− ₹${fmt(bill.discountAmount)}</span></div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${bill.billNumber}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: 'Poppins', sans-serif;
      background: #fff;
      color: #111;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .page {
      width: 210mm;
      min-height: 297mm;
      margin: 0 auto;
      padding: 0;
      position: relative;
      background: #fff;
    }

    /* ── HEADER ── */
    .header {
      background: #111;
      padding: 28px 32px 24px;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
    }

    .brand-col {}

    .brand-name {
      font-size: 26px;
      font-weight: 900;
      color: #fff;
      letter-spacing: -0.5px;
      line-height: 1;
      margin-bottom: 4px;
    }

    .brand-name span {
      color: #f59e0b;
    }

    .brand-tagline {
      font-size: 9px;
      font-weight: 400;
      color: #9ca3af;
      letter-spacing: 1.5px;
      text-transform: uppercase;
    }

    .bill-meta {
      text-align: right;
    }

    .bill-label {
      font-size: 8px;
      font-weight: 600;
      letter-spacing: 3px;
      text-transform: uppercase;
      color: #6b7280;
      margin-bottom: 4px;
    }

    .bill-number {
      font-size: 10px;
      font-weight: 700;
      color: #f59e0b;
      font-variant-numeric: tabular-nums;
      margin-bottom: 3px;
    }

    .bill-date {
      font-size: 8.5px;
      color: #9ca3af;
      font-weight: 400;
    }

    .status-badge {
      display: inline-block;
      margin-top: 7px;
      padding: 3px 10px;
      border-radius: 20px;
      font-size: 8px;
      font-weight: 700;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      background: #fff;
      color: #111;
    }

    /* ── DIVIDER LINE ── */
    .accent-bar {
      height: 3px;
      background: linear-gradient(90deg, #f59e0b 0%, #fbbf24 40%, #111 100%);
    }

    /* ── INFO GRID ── */
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0;
      border-bottom: 1px solid #e5e7eb;
    }

    .info-box {
      padding: 20px 32px;
    }

    .info-box + .info-box {
      border-left: 1px solid #e5e7eb;
    }

    .info-label {
      font-size: 7.5px;
      font-weight: 600;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: #9ca3af;
      margin-bottom: 6px;
    }

    .info-value {
      font-size: 15px;
      font-weight: 700;
      color: #111;
      line-height: 1.2;
    }

    .info-sub {
      font-size: 9.5px;
      color: #6b7280;
      font-weight: 400;
      margin-top: 3px;
    }

    /* ── ITEMS TABLE ── */
    .table-section {
      padding: 0 32px;
    }

    .table-title {
      font-size: 8px;
      font-weight: 600;
      letter-spacing: 2.5px;
      text-transform: uppercase;
      color: #9ca3af;
      padding: 16px 0 10px;
      border-bottom: 2px solid #111;
    }

    table {
      width: 100%;
      border-collapse: collapse;
    }

    thead tr {
      background: #111;
    }

    thead th {
      font-size: 8px;
      font-weight: 600;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      color: #d1d5db;
      padding: 9px 10px;
      text-align: left;
    }

    thead th.num { text-align: right; }

    tbody tr {
      border-bottom: 1px solid #f3f4f6;
      transition: background 0.1s;
    }

    tbody tr:nth-child(even) {
      background: #fafafa;
    }

    tbody td {
      font-size: 9.5px;
      padding: 10px 10px;
      color: #374151;
      vertical-align: middle;
    }

    tbody td.idx {
      color: #d1d5db;
      font-size: 8px;
      font-weight: 500;
      text-align: center;
      width: 26px;
    }

    tbody td.product-name { min-width: 120px; }

    .pname {
      font-size: 10px;
      font-weight: 600;
      color: #111;
      display: block;
    }

    td.num { text-align: right; }
    td.disc { color: #d97706; font-weight: 600; }
    td.muted { color: #d1d5db; }
    td.amount {
      font-size: 10.5px;
      font-weight: 700;
      color: #111;
    }

    /* ── TOTALS ── */
    .totals-section {
      padding: 0 32px 24px;
      display: flex;
      justify-content: flex-end;
      margin-top: 18px;
    }

    .totals-box {
      width: 220px;
    }

    .summary-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 5px 0;
      font-size: 9.5px;
      color: #6b7280;
      border-bottom: 1px solid #f3f4f6;
    }

    .summary-row span:last-child {
      font-weight: 600;
      color: #374151;
    }

    .summary-row .deduct { color: #dc2626; }

    .grand-total-row {
      margin-top: 8px;
      background: #111;
      border-radius: 8px;
      padding: 12px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .grand-total-row .gt-label {
      font-size: 10px;
      font-weight: 700;
      color: #fff;
      letter-spacing: 0.5px;
    }

    .grand-total-row .gt-value {
      font-size: 15px;
      font-weight: 800;
      color: #f59e0b;
    }

    /* ── NOTES ── */
    .notes-section {
      padding: 0 32px 20px;
    }

    .notes-label {
      font-size: 7.5px;
      font-weight: 600;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: #9ca3af;
      margin-bottom: 4px;
    }

    .notes-text {
      font-size: 9px;
      color: #6b7280;
      border-left: 2px solid #e5e7eb;
      padding-left: 8px;
    }

    /* ── FOOTER ── */
    .footer {
      background: #111;
      padding: 14px 32px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: fixed;
      bottom: 0;
      width: 210mm;
    }

    .footer-left {
      font-size: 8px;
      color: #6b7280;
      font-weight: 400;
    }

    .footer-left strong { color: #9ca3af; }

    .footer-right {
      font-size: 7.5px;
      color: #4b5563;
      letter-spacing: 1px;
    }

    /* watermark */
    .watermark {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(-30deg);
      font-size: 80px;
      font-weight: 900;
      color: rgba(0,0,0,0.025);
      letter-spacing: -3px;
      pointer-events: none;
      user-select: none;
      white-space: nowrap;
    }

    @media print {
      body { margin: 0; }
      .page { width: 100%; margin: 0; }
      .footer { position: fixed; bottom: 0; width: 100%; }
      @page { margin: 0; size: A4; }
    }
  </style>
</head>
<body>
  <div class="page">

    <div class="watermark">AMUTHAM</div>

    <!-- HEADER -->
    <div class="header">
      <div class="brand-col">
        <div class="brand-name">AMUTHAM <span>CRACKERS</span></div>
        <div class="brand-tagline">Premium Firecrackers Retail &amp; Wholesale &nbsp;·&nbsp; Tamil Nadu</div>
      </div>
      <div class="bill-meta">
        <div class="bill-label">Tax Invoice</div>
        <div class="bill-number">${bill.billNumber}</div>
        <div class="bill-date">${dateStr}</div>
        <div class="status-badge">${statusLabel}</div>
      </div>
    </div>

    <div class="accent-bar"></div>

    <!-- INFO GRID -->
    <div class="info-grid">
      <div class="info-box">
        <div class="info-label">Billed To</div>
        <div class="info-value">${bill.customerName || 'Walk-in Customer'}</div>
        ${bill.customerPhone ? `<div class="info-sub">${bill.customerPhone}</div>` : ''}
      </div>
      <div class="info-box">
        <div class="info-label">Payment Mode</div>
        <div class="info-value">${(bill.paymentMode ?? '').toUpperCase()}</div>
        <div class="info-sub">${bill.billNumber}</div>
      </div>
    </div>

    <!-- ITEMS TABLE -->
    <div class="table-section">
      <div class="table-title">Purchased Items</div>
      <table>
        <thead>
          <tr>
            <th style="width:26px; text-align:center;">#</th>
            <th>Product</th>
            <th class="num" style="width:40px;">Qty</th>
            <th class="num" style="width:72px;">Unit Price</th>
            <th class="num" style="width:48px;">Disc %</th>
            <th class="num" style="width:44px;">GST %</th>
            <th class="num" style="width:72px;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemRows}
        </tbody>
      </table>
    </div>

    <!-- TOTALS -->
    <div class="totals-section">
      <div class="totals-box">
        <div class="summary-row"><span>Subtotal</span><span>₹${fmt(bill.subtotal)}</span></div>
        ${discountRow}
        <div class="summary-row"><span>GST / Tax</span><span>₹${fmt(bill.taxAmount)}</span></div>
        <div class="grand-total-row">
          <span class="gt-label">Grand Total</span>
          <span class="gt-value">₹${fmt(bill.grandTotal)}</span>
        </div>
      </div>
    </div>

    ${bill.notes ? `
    <div class="notes-section">
      <div class="notes-label">Notes</div>
      <div class="notes-text">${bill.notes}</div>
    </div>` : ''}

    <!-- FOOTER -->
    <div class="footer">
      <div class="footer-left">
        <strong>Amutham Crackers</strong> &nbsp;·&nbsp; Tamil Nadu &nbsp;·&nbsp; Premium Firecrackers
      </div>
      <div class="footer-right">Computer generated · No signature required</div>
    </div>

  </div>
</body>
</html>`;
}

export function generateBillPdf(bill: any, action: 'download' | 'print' = 'print') {
  const html = buildBillHtml(bill);
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);

  if (action === 'print') {
    const win = window.open(url, '_blank');
    if (win) {
      win.addEventListener('load', () => {
        // Give fonts time to load, then print
        setTimeout(() => {
          win.focus();
          win.print();
        }, 800);
      });
    }
  } else {
    // Download: open in new tab so user can Print → Save as PDF
    const win = window.open(url, '_blank');
    if (win) {
      win.addEventListener('load', () => {
        setTimeout(() => {
          win.focus();
          win.print();
        }, 800);
      });
    }
  }
}
