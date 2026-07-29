import { useState } from 'react';
import { useGetBills, useGetBillStats, useGetSettings } from '@workspace/api-client-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Search, FileText, TrendingUp, AlertCircle, ChevronDown, ChevronUp,
  Banknote, Smartphone, CreditCard, SplitSquareHorizontal, Clock,
  CheckCircle2, XCircle, PauseCircle, User, Calendar, Hash,
  ShoppingBag, Receipt, Printer, Download,
} from 'lucide-react';
import { generateBillPdf } from '@/lib/generateBillPdf';

// ── helpers ─────────────────────────────────────────────────────────────────

function fmt(n: number) {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtShort(n: number) {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n.toFixed(0)}`;
}

const paymentIcon: Record<string, React.ReactNode> = {
  cash:   <Banknote className="w-3.5 h-3.5" />,
  upi:    <Smartphone className="w-3.5 h-3.5" />,
  card:   <CreditCard className="w-3.5 h-3.5" />,
  credit: <FileText className="w-3.5 h-3.5" />,
  split:  <SplitSquareHorizontal className="w-3.5 h-3.5" />,
};

const statusCfg: Record<string, { icon: React.ReactNode; cls: string }> = {
  paid:      { icon: <CheckCircle2 className="w-3 h-3" />, cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  pending:   { icon: <Clock className="w-3 h-3" />,        cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  cancelled: { icon: <XCircle className="w-3 h-3" />,      cls: 'bg-red-500/15 text-red-400 border-red-500/30' },
  hold:      { icon: <PauseCircle className="w-3 h-3" />,  cls: 'bg-zinc-500/15 text-muted-foreground border-zinc-500/30' },
};

function StatusPill({ status }: { status: string }) {
  const cfg = statusCfg[status] ?? statusCfg.hold!;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${cfg.cls}`}>
      {cfg.icon}
      {status.toUpperCase()}
    </span>
  );
}

function PaymentPill({ mode }: { mode: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary border border-border text-foreground/80 text-[11px] font-semibold uppercase">
      {paymentIcon[mode] ?? <Banknote className="w-3.5 h-3.5" />}
      {mode}
    </span>
  );
}

// ── stat card ────────────────────────────────────────────────────────────────

function MiniStat({ label, value, icon: Icon, accent }: {
  label: string; value: string | number; icon: any; accent: string;
}) {
  return (
    <div className={`bg-card border border-border rounded-2xl p-5 flex items-start gap-4 relative overflow-hidden`}>
      <div className={`w-10 h-10 rounded-xl ${accent} flex items-center justify-center flex-shrink-0`}>
        <Icon className="w-5 h-5 text-zinc-950" />
      </div>
      <div>
        <p className="text-xs text-muted-foreground font-medium mb-0.5">{label}</p>
        <p className="text-2xl font-bold text-foreground">{value}</p>
      </div>
    </div>
  );
}

// ── expanded bill row ────────────────────────────────────────────────────────

function BillDetailRow({ bill, settings }: { bill: any; settings?: any }) {
  const items: any[] = bill.items ?? [];
  return (
    <div className="border-t border-border bg-muted/30 px-4 pb-4 pt-3">
      {/* PDF Actions */}
      <div className="flex gap-2 mb-3 justify-end">
        <button
          onClick={(e) => { e.stopPropagation(); generateBillPdf(bill, 'print', settings); }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary hover:bg-secondary/70 border border-border hover:border-amber-500/40 text-foreground/80 hover:text-amber-400 text-xs font-semibold transition-all"
        >
          <Printer className="w-3.5 h-3.5" /> Print Bill
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); generateBillPdf(bill, 'download', settings); }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 hover:border-amber-500/60 text-amber-400 text-xs font-semibold transition-all"
        >
          <Download className="w-3.5 h-3.5" /> Download PDF
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Items Table */}
        <div className="lg:col-span-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2 flex items-center gap-1.5">
            <ShoppingBag className="w-3.5 h-3.5" /> Purchased Items
          </p>
          <div className="rounded-xl border border-border overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-card text-muted-foreground text-xs">
                  <th className="px-3 py-2 text-left font-semibold">#</th>
                  <th className="px-3 py-2 text-left font-semibold">Product</th>
                  <th className="px-3 py-2 text-right font-semibold">Qty</th>
                  <th className="px-3 py-2 text-right font-semibold">Unit Price</th>
                  <th className="px-3 py-2 text-right font-semibold">Disc %</th>
                  <th className="px-3 py-2 text-right font-semibold">GST %</th>
                  <th className="px-3 py-2 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item: any, i: number) => (
                  <tr key={i} className="hover:bg-muted/20 transition-colors">
                    <td className="px-3 py-2.5 text-muted-foreground/60 text-xs">{i + 1}</td>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-foreground">{item.productName}</p>
                      <p className="text-[11px] text-muted-foreground/60">ID #{item.productId}</p>
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-foreground">{item.quantity}</td>
                    <td className="px-3 py-2.5 text-right text-foreground/80">₹{fmt(item.unitPrice)}</td>
                    <td className="px-3 py-2.5 text-right text-muted-foreground">
                      {item.discount > 0
                        ? <span className="text-amber-400 font-medium">{item.discount.toFixed(1)}%</span>
                        : <span className="text-muted-foreground/40">—</span>}
                    </td>
                    <td className="px-3 py-2.5 text-right text-muted-foreground">{item.gstPercent}%</td>
                    <td className="px-3 py-2.5 text-right font-bold text-amber-400">₹{fmt(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bill Summary + Customer */}
        <div className="space-y-3">
          {/* Customer */}
          <div className="bg-card border border-border rounded-xl p-3.5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" /> Customer
            </p>
            <p className="font-semibold text-foreground">{bill.customerName || 'Walk-in Customer'}</p>
            {bill.customerPhone && <p className="text-xs text-muted-foreground mt-0.5">{bill.customerPhone}</p>}
          </div>

          {/* Financials */}
          <div className="bg-card border border-border rounded-xl p-3.5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5" /> Bill Summary
            </p>
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span className="font-medium text-foreground">₹{fmt(bill.subtotal)}</span>
              </div>
              {bill.discountAmount > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span>Discount</span>
                  <span className="font-medium text-red-400">−₹{fmt(bill.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted-foreground">
                <span>GST / Tax</span>
                <span className="font-medium text-foreground">₹{fmt(bill.taxAmount)}</span>
              </div>
              <div className="flex justify-between font-bold text-base pt-2 border-t border-border mt-2">
                <span className="text-foreground">Grand Total</span>
                <span className="text-amber-400">₹{fmt(bill.grandTotal)}</span>
              </div>
            </div>
          </div>

          {/* Meta */}
          <div className="bg-card border border-border rounded-xl p-3.5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Hash className="w-3 h-3" />
              <span className="font-mono text-muted-foreground">{bill.billNumber}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Calendar className="w-3 h-3" />
              <span>{new Date(bill.createdAt).toLocaleString('en-IN', {
                day: '2-digit', month: 'short', year: 'numeric',
                hour: '2-digit', minute: '2-digit',
              })}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {paymentIcon[bill.paymentMode]}
              <span className="capitalize">{bill.paymentMode}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── main page ────────────────────────────────────────────────────────────────

export default function Bills() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const { data: billsData, isLoading } = useGetBills({
    search: search || undefined,
    status: statusFilter || undefined,
    limit: 50,
  });
  const { data: stats, isLoading: statsLoading } = useGetBillStats();
  const { data: settings } = useGetSettings();

  const bills = billsData?.bills ?? [];

  const toggleRow = (id: number) =>
    setExpandedId((prev) => (prev === id ? null : id));

  return (
    <div className="min-h-screen bg-background text-foreground p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Bills History</h1>
          <p className="text-muted-foreground text-sm mt-1">Full transaction records — click any row to expand details</p>
        </div>
        <div className="text-xs text-muted-foreground/60 bg-card border border-border px-3 py-1.5 rounded-full font-mono">
          {bills.length} record{bills.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Stats */}
      {!statsLoading && stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MiniStat label="Today's Bills" value={stats.todayCount} icon={FileText} accent="bg-amber-500" />
          <MiniStat label="Today's Revenue" value={fmtShort(Number(stats.todayRevenue))} icon={TrendingUp} accent="bg-emerald-500" />
          <MiniStat label="Pending Bills" value={stats.pendingCount} icon={AlertCircle} accent="bg-orange-500" />
          <MiniStat label="Pending Amount" value={fmtShort(Number(stats.pendingAmount))} icon={Clock} accent="bg-red-500" />
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
          <input
            type="text"
            placeholder="Search bill number…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-card border border-border rounded-xl pl-9 pr-4 py-2.5 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44 bg-card border-border text-foreground/80 rounded-xl focus:ring-amber-500/20 focus:border-amber-500/50">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent className="bg-card border-border text-foreground">
            <SelectItem value="">All Status</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
            <SelectItem value="hold">Hold</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-16 bg-card border border-border rounded-xl animate-pulse" />
          ))}
        </div>
      ) : bills.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-muted-foreground/40">
          <FileText className="w-12 h-12 mb-3" />
          <p className="font-semibold text-muted-foreground">No bills found</p>
          <p className="text-sm mt-1">Generate bills from the Billing terminal</p>
        </div>
      ) : (
        <div className="bg-background border border-border rounded-2xl overflow-hidden">
          {/* Table Header */}
          <div className="grid grid-cols-[1fr_1.2fr_auto_auto_auto_auto_auto_auto] gap-0 bg-card border-b border-border px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            <div>Bill No.</div>
            <div>Customer</div>
            <div className="text-center w-24">Date</div>
            <div className="text-center w-16">Items</div>
            <div className="text-center w-20">Payment</div>
            <div className="text-right w-24">Amount</div>
            <div className="text-center w-20">Status</div>
            <div className="w-8" />
          </div>

          {/* Rows */}
          <div className="divide-y divide-border">
            {bills.map((bill) => {
              const isOpen = expandedId === bill.id;
              const items: any[] = bill.items ?? [];
              return (
                <div key={bill.id} className={`transition-colors ${isOpen ? 'bg-muted/20' : 'hover:bg-muted/10'}`}>
                  {/* Summary Row */}
                  <button
                    onClick={() => toggleRow(bill.id)}
                    className="w-full grid grid-cols-[1fr_1.2fr_auto_auto_auto_auto_auto_auto] gap-0 px-4 py-3.5 items-center text-left"
                    data-testid={`bill-row-${bill.id}`}
                  >
                    {/* Bill number */}
                    <div className="min-w-0 pr-2">
                      <p className="text-xs font-mono font-bold text-amber-400 truncate">{bill.billNumber}</p>
                    </div>

                    {/* Customer */}
                    <div className="min-w-0 pr-4">
                      <p className="text-sm font-semibold text-foreground truncate">{bill.customerName || 'Walk-in Customer'}</p>
                      {bill.customerPhone && (
                        <p className="text-[11px] text-muted-foreground/60 truncate">{bill.customerPhone}</p>
                      )}
                    </div>

                    {/* Date */}
                    <div className="w-24 text-center">
                      <p className="text-xs text-muted-foreground">
                        {new Date(bill.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}
                      </p>
                      <p className="text-[10px] text-muted-foreground/60">
                        {new Date(bill.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>

                    {/* Items count */}
                    <div className="w-16 text-center">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-secondary border border-border text-xs font-bold text-foreground">
                        {items.length}
                      </span>
                    </div>

                    {/* Payment mode */}
                    <div className="w-20 flex justify-center">
                      <PaymentPill mode={bill.paymentMode} />
                    </div>

                    {/* Amount */}
                    <div className="w-24 text-right">
                      <p className="text-base font-bold text-amber-400">₹{bill.grandTotal.toLocaleString('en-IN')}</p>
                      {bill.taxAmount > 0 && (
                        <p className="text-[10px] text-muted-foreground/60">+₹{fmt(bill.taxAmount)} GST</p>
                      )}
                    </div>

                    {/* Status */}
                    <div className="w-20 flex justify-center">
                      <StatusPill status={bill.status} />
                    </div>

                    {/* Expand chevron */}
                    <div className="w-8 flex justify-center text-muted-foreground/60">
                      {isOpen
                        ? <ChevronUp className="w-4 h-4 text-amber-500" />
                        : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </button>

                  {/* Expanded Detail */}
                  {isOpen && <BillDetailRow bill={bill} settings={settings} />}
                </div>
              );
            })}
          </div>

          {/* Footer */}
          {bills.length > 0 && (
            <div className="border-t border-border px-4 py-3 flex items-center justify-between text-xs text-muted-foreground/60 bg-muted/50">
              <span>{bills.length} bill{bills.length !== 1 ? 's' : ''} shown</span>
              <span className="font-semibold text-muted-foreground">
                Total: ₹{bills.reduce((s, b) => s + b.grandTotal, 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
