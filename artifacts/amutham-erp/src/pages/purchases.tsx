import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  useGetPurchases, useCreatePurchase, useUpdatePurchase,
  useGetSuppliers, useGetProducts,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { getGetPurchasesQueryKey } from '@workspace/api-client-react';
import {
  Search, Plus, ChevronDown, ChevronUp, Truck, Wallet,
  PackageCheck, PackageX, CheckCircle2, Clock, AlertCircle,
  ShoppingCart, X, Trash2, Package, Building2, FileText,
  TrendingUp, ArrowUpRight, Hash, Calendar, StickyNote,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';

// ── Helpers ──────────────────────────────────────────────────────────────────
function fmt(n: number) {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}
function fmtDec(n: number) {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function fmtShort(n: number) {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n.toFixed(0)}`;
}

// ── Badge configs ─────────────────────────────────────────────────────────────
const paymentCfg: Record<string, { label: string; cls: string; dot: string }> = {
  paid:    { label: 'Paid',    cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', dot: 'bg-emerald-400' },
  pending: { label: 'Pending', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30',       dot: 'bg-amber-400' },
  partial: { label: 'Partial', cls: 'bg-blue-500/15 text-blue-400 border-blue-500/30',          dot: 'bg-blue-400' },
};
const deliveryCfg: Record<string, { label: string; cls: string; icon: any }> = {
  received: { label: 'Received', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', icon: PackageCheck },
  pending:  { label: 'Pending',  cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30',       icon: PackageX },
  partial:  { label: 'Partial',  cls: 'bg-blue-500/15 text-blue-400 border-blue-500/30',          icon: Truck },
};

function PayBadge({ status }: { status: string }) {
  const c = paymentCfg[status] ?? paymentCfg.pending!;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${c.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {c.label.toUpperCase()}
    </span>
  );
}
function DelBadge({ status }: { status: string }) {
  const c = deliveryCfg[status] ?? deliveryCfg.pending!;
  const Icon = c.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${c.cls}`}>
      <Icon className="w-3 h-3" /> {c.label.toUpperCase()}
    </span>
  );
}

// ── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, icon: Icon, accent, delay }: {
  label: string; value: string; sub?: string; icon: any; accent: string; delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="bg-card border border-border rounded-2xl p-5 flex items-start gap-4 relative overflow-hidden group hover:border-border transition-colors"
    >
      <div className={`w-11 h-11 rounded-xl ${accent} flex items-center justify-center flex-shrink-0`}>
        <Icon className="w-5 h-5 text-zinc-950" />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] text-muted-foreground font-medium mb-0.5 uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-bold text-foreground leading-none">{value}</p>
        {sub && <p className="text-[11px] text-muted-foreground/60 mt-1">{sub}</p>}
      </div>
      <div className={`absolute -right-4 -top-4 w-20 h-20 rounded-full opacity-5 ${accent}`} />
    </motion.div>
  );
}

// ── Expanded Purchase Detail ──────────────────────────────────────────────────
function PurchaseDetail({ purchase, onMarkPaid, onMarkReceived, updating }: {
  purchase: any; onMarkPaid: () => void; onMarkReceived: () => void; updating: boolean;
}) {
  const items: any[] = purchase.items ?? [];
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.25, ease: 'easeInOut' }}
      className="overflow-hidden"
    >
      <div className="border-t border-border bg-muted/40 px-4 pb-4 pt-3">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Items */}
          <div className="lg:col-span-2">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5" /> Ordered Items
            </p>
            <div className="rounded-xl border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-card text-muted-foreground text-xs">
                    <th className="px-3 py-2 text-left font-semibold">#</th>
                    <th className="px-3 py-2 text-left font-semibold">Product</th>
                    <th className="px-3 py-2 text-right font-semibold">Qty</th>
                    <th className="px-3 py-2 text-right font-semibold">Unit Cost</th>
                    <th className="px-3 py-2 text-right font-semibold">GST%</th>
                    <th className="px-3 py-2 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((it: any, i: number) => (
                    <tr key={i} className="hover:bg-muted/20 transition-colors">
                      <td className="px-3 py-2.5 text-muted-foreground/60 text-xs">{i + 1}</td>
                      <td className="px-3 py-2.5 font-semibold text-foreground">{it.productName}</td>
                      <td className="px-3 py-2.5 text-right font-bold text-foreground">{it.quantity}</td>
                      <td className="px-3 py-2.5 text-right text-foreground/80">₹{fmtDec(it.unitCost)}</td>
                      <td className="px-3 py-2.5 text-right text-muted-foreground">{it.gstPercent}%</td>
                      <td className="px-3 py-2.5 text-right font-bold text-amber-400">₹{fmtDec(it.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Side panel */}
          <div className="space-y-3">
            {/* Financials */}
            <div className="bg-card border border-border rounded-xl p-3.5">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-3 flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5" /> Summary
              </p>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span className="font-medium text-foreground">₹{fmtDec(purchase.subtotal)}</span></div>
                <div className="flex justify-between text-muted-foreground"><span>GST / Tax</span><span className="font-medium text-foreground">₹{fmtDec(purchase.taxAmount)}</span></div>
                <div className="flex justify-between font-bold text-base pt-2 border-t border-border mt-2">
                  <span className="text-foreground">Grand Total</span>
                  <span className="text-amber-400">₹{fmtDec(purchase.grandTotal)}</span>
                </div>
              </div>
            </div>

            {/* Meta */}
            <div className="bg-card border border-border rounded-xl p-3.5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground"><Hash className="w-3 h-3" /><span className="font-mono text-muted-foreground">{purchase.purchaseNumber}</span></div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground"><Building2 className="w-3 h-3" /><span className="text-foreground/80 font-medium">{purchase.supplierName}</span></div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground"><Calendar className="w-3 h-3" /><span>{new Date(purchase.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div>
              {purchase.notes && <div className="flex items-start gap-2 text-xs text-muted-foreground"><StickyNote className="w-3 h-3 mt-0.5 flex-shrink-0" /><span className="text-muted-foreground italic">{purchase.notes}</span></div>}
            </div>

            {/* Quick Actions */}
            <div className="space-y-2">
              {purchase.paymentStatus !== 'paid' && (
                <button
                  disabled={updating}
                  onClick={onMarkPaid}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 hover:border-emerald-500/60 text-emerald-400 text-xs font-semibold transition-all disabled:opacity-50"
                >
                  {updating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  Mark as Paid
                </button>
              )}
              {purchase.deliveryStatus !== 'received' && (
                <button
                  disabled={updating}
                  onClick={onMarkReceived}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 hover:border-blue-500/60 text-blue-400 text-xs font-semibold transition-all disabled:opacity-50"
                >
                  {updating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Truck className="w-3.5 h-3.5" />}
                  Mark as Received
                </button>
              )}
              {purchase.paymentStatus === 'paid' && purchase.deliveryStatus === 'received' && (
                <div className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-muted/60 border border-border text-muted-foreground text-xs font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Fully Completed
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ── New Purchase Modal ────────────────────────────────────────────────────────
type NewItem = { productId: number; quantity: number; unitCost: number; gstPercent: number };

function NewPurchaseModal({ onClose }: { onClose: () => void }) {
  const [supplierId, setSupplierId] = useState<number | ''>('');
  const [items, setItems] = useState<NewItem[]>([{ productId: 0, quantity: 1, unitCost: 0, gstPercent: 28 }]);
  const [notes, setNotes] = useState('');
  const qc = useQueryClient();
  const { data: suppliersData } = useGetSuppliers({});
  const { data: productsData } = useGetProducts({ limit: 100 });
  const { mutate: createPurchase, isPending } = useCreatePurchase({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetPurchasesQueryKey() });
        toast.success('Purchase order created!');
        onClose();
      },
      onError: () => toast.error('Failed to create purchase order'),
    },
  });

  const addItem = () => setItems(p => [...p, { productId: 0, quantity: 1, unitCost: 0, gstPercent: 28 }]);
  const removeItem = (i: number) => setItems(p => p.filter((_, idx) => idx !== i));
  const updateItem = (i: number, field: keyof NewItem, val: number) =>
    setItems(p => p.map((it, idx) => idx === i ? { ...it, [field]: val } : it));

  const subtotal = items.reduce((s, it) => s + it.quantity * it.unitCost, 0);
  const tax = items.reduce((s, it) => s + it.quantity * it.unitCost * it.gstPercent / 100, 0);
  const total = subtotal + tax;

  const valid = supplierId !== '' && items.every(it => it.productId > 0 && it.quantity > 0 && it.unitCost > 0);

  const handleSubmit = () => {
    if (!valid) return;
    createPurchase({ data: { supplierId: supplierId as number, items, notes: notes || undefined } });
  };

  const products = productsData?.products ?? [];
  const suppliers = suppliersData ?? [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 16 }}
        transition={{ duration: 0.2 }}
        className="bg-card border border-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
              <ShoppingCart className="w-4.5 h-4.5 text-amber-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">New Purchase Order</h2>
              <p className="text-[11px] text-muted-foreground">Add supplier & items to create a PO</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-4 space-y-5">
          {/* Supplier */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Supplier</label>
            <select
              value={supplierId}
              onChange={e => setSupplierId(Number(e.target.value))}
              className="w-full bg-secondary border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/20 transition-all"
            >
              <option value="">Select supplier…</option>
              {suppliers.map((s: any) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          {/* Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Items</label>
              <button onClick={addItem} className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-semibold transition-colors">
                <Plus className="w-3.5 h-3.5" /> Add Item
              </button>
            </div>
            <div className="space-y-2">
              {items.map((it, i) => (
                <div key={i} className="grid grid-cols-[1fr_60px_80px_60px_32px] gap-2 items-start">
                  <select
                    value={it.productId || ''}
                    onChange={e => {
                      const p = products.find((p: any) => p.id === Number(e.target.value));
                      updateItem(i, 'productId', Number(e.target.value));
                      if (p) updateItem(i, 'unitCost', Number(p.mrp));
                    }}
                    className="bg-secondary border border-border rounded-lg px-2.5 py-2 text-xs text-foreground focus:outline-none focus:border-amber-500/60 transition-all"
                  >
                    <option value="">Select product…</option>
                    {products.map((p: any) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                  <input type="number" min={1} value={it.quantity} onChange={e => updateItem(i, 'quantity', Number(e.target.value))}
                    placeholder="Qty" className="bg-secondary border border-border rounded-lg px-2.5 py-2 text-xs text-foreground focus:outline-none focus:border-amber-500/60 transition-all text-center" />
                  <input type="number" min={0} value={it.unitCost} onChange={e => updateItem(i, 'unitCost', Number(e.target.value))}
                    placeholder="Cost" className="bg-secondary border border-border rounded-lg px-2.5 py-2 text-xs text-foreground focus:outline-none focus:border-amber-500/60 transition-all text-right" />
                  <input type="number" min={0} max={100} value={it.gstPercent} onChange={e => updateItem(i, 'gstPercent', Number(e.target.value))}
                    placeholder="GST%" className="bg-secondary border border-border rounded-lg px-2.5 py-2 text-xs text-foreground focus:outline-none focus:border-amber-500/60 transition-all text-center" />
                  <button onClick={() => items.length > 1 && removeItem(i)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-500/15 text-muted-foreground/60 hover:text-red-400 transition-colors disabled:opacity-30" disabled={items.length <= 1}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <div className="grid grid-cols-[1fr_60px_80px_60px_32px] gap-2 text-[10px] text-muted-foreground/60 px-0.5 mt-0.5">
                <span>Product name</span><span className="text-center">Qty</span><span className="text-right">Unit cost ₹</span><span className="text-center">GST %</span><span></span>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Notes (optional)</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
              placeholder="Add notes about this order…"
              className="w-full bg-secondary border border-border rounded-xl px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/20 transition-all resize-none" />
          </div>

          {/* Total preview */}
          {total > 0 && (
            <div className="bg-muted/60 border border-border/60 rounded-xl p-3.5 flex items-center justify-between">
              <div className="text-xs text-muted-foreground space-y-0.5">
                <div>Subtotal: <span className="text-foreground/80 font-medium">₹{fmtDec(subtotal)}</span></div>
                <div>GST: <span className="text-foreground/80 font-medium">₹{fmtDec(tax)}</span></div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Grand Total</div>
                <div className="text-xl font-bold text-amber-400">₹{fmt(total)}</div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl bg-secondary hover:bg-secondary/70 border border-border text-foreground/80 text-sm font-semibold transition-colors">
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={!valid || isPending}
            className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-sm font-bold transition-colors disabled:opacity-40 flex items-center justify-center gap-2">
            {isPending ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShoppingCart className="w-4 h-4" />}
            {isPending ? 'Creating…' : 'Create Purchase Order'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function Purchases() {
  const [search, setSearch] = useState('');
  const [payFilter, setPayFilter] = useState('');
  const [delFilter, setDelFilter] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const qc = useQueryClient();

  const { data: purchasesData, isLoading } = useGetPurchases({ search: search || undefined, limit: 50 });
  const { mutate: updatePurchase } = useUpdatePurchase({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetPurchasesQueryKey() });
        toast.success('Purchase updated!');
        setUpdatingId(null);
      },
      onError: () => { toast.error('Update failed'); setUpdatingId(null); },
    },
  });

  const allPurchases = purchasesData?.purchases ?? [];

  // Client-side filter for payment/delivery status
  const purchases = allPurchases.filter(p => {
    if (payFilter && p.paymentStatus !== payFilter) return false;
    if (delFilter && p.deliveryStatus !== delFilter) return false;
    return true;
  });

  // Stats
  const totalSpent = allPurchases.reduce((s, p) => s + p.grandTotal, 0);
  const pendingPay  = allPurchases.filter(p => p.paymentStatus !== 'paid').length;
  const pendingDel  = allPurchases.filter(p => p.deliveryStatus !== 'received').length;
  const pendingAmt  = allPurchases.filter(p => p.paymentStatus !== 'paid').reduce((s, p) => s + p.grandTotal, 0);

  const handleMarkPaid = useCallback((id: number) => {
    setUpdatingId(id);
    updatePurchase({ id, data: { paymentStatus: 'paid' } });
  }, [updatePurchase]);

  const handleMarkReceived = useCallback((id: number) => {
    setUpdatingId(id);
    updatePurchase({ id, data: { deliveryStatus: 'received' } });
  }, [updatePurchase]);

  return (
    <div className="min-h-screen bg-background text-foreground p-6 space-y-6">
      {/* Modal */}
      <AnimatePresence>
        {showModal && <NewPurchaseModal onClose={() => setShowModal(false)} />}
      </AnimatePresence>

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Purchase Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Track supplier orders, deliveries and payments</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-sm font-bold shadow-lg shadow-amber-500/20 transition-all hover:scale-105 active:scale-95"
        >
          <Plus className="w-4 h-4" /> New Purchase Order
        </button>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Orders"    value={String(allPurchases.length)} sub={`${purchasesData?.total ?? 0} in total`} icon={FileText}    accent="bg-amber-500"   delay={0} />
        <StatCard label="Total Spent"     value={fmtShort(totalSpent)}        sub="incl. GST"                               icon={TrendingUp}   accent="bg-emerald-500" delay={0.05} />
        <StatCard label="Pending Payment" value={String(pendingPay)}          sub={`₹${fmtShort(pendingAmt).replace('₹','')} outstanding`}     icon={Wallet}          accent="bg-orange-500" delay={0.1} />
        <StatCard label="Pending Delivery"value={String(pendingDel)}          sub="awaiting stock arrival"                  icon={Truck}        accent="bg-blue-500"    delay={0.15} />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-48 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search purchase #…"
            className="w-full bg-card border border-border rounded-xl pl-9 pr-4 py-2.5 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all" />
        </div>

        {/* Payment filter */}
        <select value={payFilter} onChange={e => setPayFilter(e.target.value)}
          className="bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground/80 focus:outline-none focus:border-amber-500/50 transition-all">
          <option value="">All Payments</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="partial">Partial</option>
        </select>

        {/* Delivery filter */}
        <select value={delFilter} onChange={e => setDelFilter(e.target.value)}
          className="bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground/80 focus:outline-none focus:border-amber-500/50 transition-all">
          <option value="">All Deliveries</option>
          <option value="received">Received</option>
          <option value="pending">Pending</option>
          <option value="partial">Partial</option>
        </select>

        {/* Clear */}
        {(payFilter || delFilter || search) && (
          <button onClick={() => { setPayFilter(''); setDelFilter(''); setSearch(''); }}
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-secondary hover:bg-secondary/70 border border-border text-muted-foreground text-sm transition-colors">
            <X className="w-3.5 h-3.5" /> Clear
          </button>
        )}
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-card border border-border rounded-xl animate-pulse" />
          ))}
        </div>
      ) : purchases.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-24 text-muted-foreground/40">
          <ShoppingCart className="w-12 h-12 mb-3" />
          <p className="font-semibold text-muted-foreground">No purchases found</p>
          <p className="text-sm mt-1">Create your first purchase order above</p>
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-background border border-border rounded-2xl overflow-hidden">
          {/* Header */}
          <div className="grid grid-cols-[auto_1fr_1.2fr_auto_auto_auto_auto_auto_auto] gap-0 bg-card border-b border-border px-4 py-3 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
            <div className="w-10">#</div>
            <div>Purchase Order</div>
            <div>Supplier</div>
            <div className="w-24 text-center">Date</div>
            <div className="w-14 text-center">Items</div>
            <div className="w-28 text-right">Amount</div>
            <div className="w-24 text-center">Payment</div>
            <div className="w-24 text-center">Delivery</div>
            <div className="w-8" />
          </div>

          <div className="divide-y divide-border">
            {purchases.map((p, index) => {
              const isOpen = expandedId === p.id;
              return (
                <motion.div key={p.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                  className={`transition-colors ${isOpen ? 'bg-muted/20' : 'hover:bg-muted/10'}`}>
                  <button
                    onClick={() => setExpandedId(prev => prev === p.id ? null : p.id)}
                    className="w-full grid grid-cols-[auto_1fr_1.2fr_auto_auto_auto_auto_auto_auto] gap-0 px-4 py-3.5 items-center text-left"
                  >
                    {/* Index */}
                    <div className="w-10">
                      <span className="text-xs text-muted-foreground/60 font-mono">{String(index + 1).padStart(2, '0')}</span>
                    </div>

                    {/* PO Number */}
                    <div className="min-w-0 pr-2">
                      <p className="text-xs font-mono font-bold text-amber-400">{p.purchaseNumber}</p>
                      {p.notes && <p className="text-[10px] text-muted-foreground/60 truncate mt-0.5 max-w-[140px]">{p.notes}</p>}
                    </div>

                    {/* Supplier */}
                    <div className="min-w-0 pr-4 flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-secondary border border-border flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground truncate">{p.supplierName}</p>
                      </div>
                    </div>

                    {/* Date */}
                    <div className="w-24 text-center">
                      <p className="text-xs text-muted-foreground">{new Date(p.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}</p>
                      <p className="text-[10px] text-muted-foreground/60">{new Date(p.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>

                    {/* Items */}
                    <div className="w-14 flex justify-center">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-secondary border border-border text-xs font-bold text-foreground">
                        {p.items.length}
                      </span>
                    </div>

                    {/* Amount */}
                    <div className="w-28 text-right">
                      <p className="text-base font-bold text-amber-400">₹{fmt(p.grandTotal)}</p>
                      <p className="text-[10px] text-muted-foreground/60">+₹{fmt(p.taxAmount)} GST</p>
                    </div>

                    {/* Payment badge */}
                    <div className="w-24 flex justify-center"><PayBadge status={p.paymentStatus} /></div>

                    {/* Delivery badge */}
                    <div className="w-24 flex justify-center"><DelBadge status={p.deliveryStatus} /></div>

                    {/* Expand */}
                    <div className="w-8 flex justify-center text-muted-foreground/60">
                      {isOpen ? <ChevronUp className="w-4 h-4 text-amber-500" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </button>

                  <AnimatePresence>
                    {isOpen && (
                      <PurchaseDetail
                        purchase={p}
                        updating={updatingId === p.id}
                        onMarkPaid={() => handleMarkPaid(p.id)}
                        onMarkReceived={() => handleMarkReceived(p.id)}
                      />
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>

          {/* Footer */}
          <div className="border-t border-border px-4 py-3 flex items-center justify-between text-xs text-muted-foreground/60 bg-muted/50">
            <span className="flex items-center gap-1.5">
              <ArrowUpRight className="w-3.5 h-3.5" />
              {purchases.length} order{purchases.length !== 1 ? 's' : ''} shown
            </span>
            <span className="font-semibold text-muted-foreground">
              Total: ₹{fmtDec(purchases.reduce((s, p) => s + p.grandTotal, 0))}
            </span>
          </div>
        </motion.div>
      )}
    </div>
  );
}
