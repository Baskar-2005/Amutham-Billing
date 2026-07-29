import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

function fmt(n: number) {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function generateBillPdf(bill: any, action: 'download' | 'print' = 'print') {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210;
  const margin = 14;
  let y = 0;

  // ── HEADER BAND ────────────────────────────────────────────────────────────
  doc.setFillColor(15, 15, 17); // near-black
  doc.rect(0, 0, W, 38, 'F');

  // Company name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(251, 191, 36); // amber-400
  doc.text('AMUTHAM CRACKERS', margin, 15);

  // Tagline
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(161, 161, 170); // zinc-400
  doc.text('Premium Firecrackers Retail & Wholesale  |  Tamil Nadu', margin, 21);

  // GST label (right side)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(161, 161, 170);
  doc.text('TAX INVOICE', W - margin, 12, { align: 'right' });

  // Bill number (right)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(251, 191, 36);
  doc.text(bill.billNumber, W - margin, 19, { align: 'right' });

  // Date (right)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(161, 161, 170);
  const dateStr = new Date(bill.createdAt).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
  doc.text(dateStr, W - margin, 26, { align: 'right' });

  // Status badge area
  const statusColors: Record<string, [number, number, number]> = {
    paid: [16, 185, 129],
    pending: [245, 158, 11],
    cancelled: [239, 68, 68],
    hold: [113, 113, 122],
  };
  const sColor = statusColors[bill.status] ?? statusColors.hold!;
  doc.setFillColor(...sColor);
  doc.roundedRect(W - margin - 22, 28, 22, 7, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(255, 255, 255);
  doc.text(bill.status.toUpperCase(), W - margin - 11, 33.2, { align: 'center' });

  y = 46;

  // ── BILLING INFO SECTION ───────────────────────────────────────────────────
  // Light divider
  doc.setDrawColor(39, 39, 42);
  doc.setLineWidth(0.3);

  // Bill To box
  doc.setFillColor(24, 24, 27);
  doc.roundedRect(margin, y, 86, 28, 2, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(113, 113, 122);
  doc.text('BILLED TO', margin + 4, y + 7);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(244, 244, 245);
  doc.text(bill.customerName || 'Walk-in Customer', margin + 4, y + 14);

  if (bill.customerPhone) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(161, 161, 170);
    doc.text(bill.customerPhone, margin + 4, y + 20);
  }

  // Payment box (right)
  doc.setFillColor(24, 24, 27);
  doc.roundedRect(W - margin - 86, y, 86, 28, 2, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(113, 113, 122);
  doc.text('PAYMENT MODE', W - margin - 82, y + 7);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(244, 244, 245);
  doc.text(bill.paymentMode.toUpperCase(), W - margin - 82, y + 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(113, 113, 122);
  doc.text('Bill No: ' + bill.billNumber, W - margin - 82, y + 20);

  y += 36;

  // ── ITEMS TABLE ────────────────────────────────────────────────────────────
  const items: any[] = bill.items ?? [];

  const tableRows = items.map((item: any, i: number) => [
    String(i + 1),
    item.productName,
    String(item.quantity),
    '₹' + fmt(item.unitPrice),
    item.discount > 0 ? item.discount.toFixed(1) + '%' : '—',
    item.gstPercent + '%',
    '₹' + fmt(item.amount),
  ]);

  autoTable(doc, {
    startY: y,
    head: [['#', 'Product', 'Qty', 'Unit Price', 'Disc%', 'GST%', 'Amount']],
    body: tableRows,
    margin: { left: margin, right: margin },
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 3.5,
      textColor: [228, 228, 231],
      fillColor: [24, 24, 27],
      lineColor: [39, 39, 42],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 15, 17],
      textColor: [113, 113, 122],
      fontStyle: 'bold',
      fontSize: 7.5,
      halign: 'left',
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center', textColor: [113, 113, 122] },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 14, halign: 'center', fontStyle: 'bold' },
      3: { cellWidth: 26, halign: 'right' },
      4: { cellWidth: 18, halign: 'center', textColor: [245, 158, 11] },
      5: { cellWidth: 16, halign: 'center' },
      6: { cellWidth: 26, halign: 'right', textColor: [251, 191, 36], fontStyle: 'bold' },
    },
    alternateRowStyles: { fillColor: [20, 20, 23] },
    didParseCell: (data) => {
      if (data.section === 'head') {
        data.cell.styles.halign = data.column.index === 0 ? 'center' : data.column.index >= 2 ? 'right' : 'left';
        if (data.column.index === 1) data.cell.styles.halign = 'left';
      }
    },
  });

  // @ts-ignore
  y = (doc as any).lastAutoTable.finalY + 6;

  // ── TOTALS BOX ─────────────────────────────────────────────────────────────
  const boxW = 80;
  const boxX = W - margin - boxW;

  doc.setFillColor(24, 24, 27);
  doc.roundedRect(boxX, y, boxW, bill.discountAmount > 0 ? 36 : 30, 2, 2, 'F');

  let ry = y + 8;
  const labelX = boxX + 5;
  const valueX = boxX + boxW - 5;

  const row = (label: string, value: string, color: [number, number, number] = [228, 228, 231], bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 10 : 8.5);
    doc.setTextColor(113, 113, 122);
    doc.text(label, labelX, ry);
    doc.setTextColor(...color);
    doc.text(value, valueX, ry, { align: 'right' });
    ry += 7;
  };

  row('Subtotal', '₹' + fmt(bill.subtotal));
  if (bill.discountAmount > 0) {
    row('Discount', '−₹' + fmt(bill.discountAmount), [239, 68, 68]);
  }
  row('GST / Tax', '₹' + fmt(bill.taxAmount));

  // divider line
  doc.setDrawColor(39, 39, 42);
  doc.setLineWidth(0.3);
  doc.line(boxX + 4, ry - 2, boxX + boxW - 4, ry - 2);

  ry += 1;
  doc.setFillColor(251, 191, 36);
  doc.roundedRect(boxX + 3, ry - 5, boxW - 6, 10, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 15, 17);
  doc.text('Grand Total', labelX + 1, ry + 2);
  doc.text('₹' + fmt(bill.grandTotal), valueX - 1, ry + 2, { align: 'right' });

  y = ry + 14;

  // ── FOOTER ─────────────────────────────────────────────────────────────────
  const pageH = 297;
  doc.setFillColor(15, 15, 17);
  doc.rect(0, pageH - 18, W, 18, 'F');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(113, 113, 122);
  doc.text('Thank you for shopping at Amutham Crackers! For queries contact us.', W / 2, pageH - 10, { align: 'center' });
  doc.text('This is a computer-generated invoice — no signature required.', W / 2, pageH - 5, { align: 'center' });

  // ── OUTPUT ─────────────────────────────────────────────────────────────────
  const filename = `${bill.billNumber}.pdf`;
  if (action === 'download') {
    doc.save(filename);
  } else {
    // Open in new tab → user can print with Ctrl+P
    const blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank');
    if (win) {
      win.onload = () => {
        setTimeout(() => win.print(), 300);
      };
    }
  }
}
