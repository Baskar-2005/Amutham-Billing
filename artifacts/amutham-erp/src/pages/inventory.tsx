import { useState } from 'react';
import {
  useGetInventory,
  useGetInventoryStats,
  useAdjustStock,
  getGetInventoryQueryKey,
  getGetInventoryStatsQueryKey,
} from '@workspace/api-client-react';
import {
  Search, Package, TrendingUp, AlertTriangle, XCircle,
  Plus, Minus, RefreshCw, Layers, BarChart3, X, Check,
  ArrowUpCircle, ArrowDownCircle, Clock,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

// ── helpers ────────────────────────────────────────────────────────────────

function fmtCurrency(n: number) {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function stockConfig(stock: number, min: number) {
  if (stock === 0)  return { label: 'Out of Stock', cls: 'bg-red-500/15 text-red-400 border-red-500/30',    bar: 'bg-red-500',   pct: 2 };
  if (stock <= min) return { label: 'Low Stock',    cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30', bar: 'bg-amber-400', pct: Math.max(Math.min((stock / (min * 2)) * 100, 50), 8) };
  return              { label: 'Normal',       cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', bar: 'bg-emerald-400', pct: Math.min((stock / (min * 3)) * 100, 100) };
}

// ── Adjust Stock Modal ─────────────────────────────────────────────────────

interface AdjustItem { productId: number; productName: string; stock: number; unit: string; }

function AdjustModal({
  item,
  onClose,
  onSubmit,
  loading,
}: {
  item: AdjustItem;
  onClose: () => void;
  onSubmit: (adjustment: number, reason: string) => void;
  loading: boolean;
}) {
  const [qty, setQty] = useState(0);
  const [reason, setReason] = useState('');
  const newStock = item.stock + qty;
  const isAdd = qty > 0;
  const isSub = qty < 0;

  const QUICK_REASONS = ['New purchase', 'Damaged goods', 'Stock correction', 'Return from sale'];

  return (
    <>
      <div className="fixed inset-0 bg-black/70 z-40 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-card border border-border rounded-2xl shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-amber-500/10 flex items-center justify-center">
                <RefreshCw className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <h2 className="font-bold text-foreground text-sm">Adjust Stock</h2>
                <p className="text-xs text-muted-foreground truncate max-w-40">{item.productName}</p>
              </div>
            </div>
            <button onClick={onClose} className="w-7 h-7 rounded-lg bg-secondary hover:bg-secondary/70 flex items-center justify-center transition-colors">
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>

          <div className="px-5 py-5 space-y-5">
            {/* Current → New stock display */}
            <div className="flex items-center justify-between bg-card border border-border rounded-xl px-4 py-3">
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-0.5">Current</p>
                <p className="text-2xl font-bold text-foreground/80">{item.stock}</p>
                <p className="text-xs text-muted-foreground/60">{item.unit}</p>
              </div>
              <div className="flex flex-col items-center">
                {qty !== 0 ? (
                  <>
                    {isAdd
                      ? <ArrowUpCircle className="w-6 h-6 text-emerald-400" />
                      : <ArrowDownCircle className="w-6 h-6 text-red-400" />}
                    <span className={`text-xs font-bold mt-0.5 ${isAdd ? 'text-emerald-400' : 'text-red-400'}`}>
                      {isAdd ? '+' : ''}{qty}
                    </span>
                  </>
                ) : (
                  <RefreshCw className="w-5 h-5 text-muted-foreground/40" />
                )}
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-0.5">New</p>
                <p className={`text-2xl font-bold ${newStock < 0 ? 'text-red-400' : newStock === item.stock ? 'text-foreground/80' : isAdd ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {Math.max(newStock, 0)}
                </p>
                <p className="text-xs text-muted-foreground/60">{item.unit}</p>
              </div>
            </div>

            {/* Qty stepper */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Adjustment</label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setQty(q => q - 1)}
                  className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 hover:bg-red-500/25 flex items-center justify-center transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  value={qty}
                  onChange={e => setQty(Number(e.target.value))}
                  className="flex-1 bg-card border border-border rounded-xl px-3 py-2.5 text-center text-lg font-bold text-foreground focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setQty(q => q + 1)}
                  className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25 flex items-center justify-center transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {/* Quick qty chips */}
              <div className="flex gap-2 flex-wrap">
                {[5, 10, 25, 50, 100].map(n => (
                  <button key={n} type="button" onClick={() => setQty(n)}
                    className="text-xs px-2.5 py-1 rounded-lg bg-secondary text-muted-foreground hover:bg-secondary/70 hover:text-foreground border border-border transition-colors">
                    +{n}
                  </button>
                ))}
              </div>
            </div>

            {/* Reason */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Reason</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {QUICK_REASONS.map(r => (
                  <button key={r} type="button" onClick={() => setReason(r)}
                    className={`text-xs px-2.5 py-1 rounded-lg border transition-all ${reason === r ? 'bg-amber-500 border-amber-500 text-black font-medium' : 'bg-secondary border-border text-muted-foreground hover:border-border'}`}>
                    {r}
                  </button>
                ))}
              </div>
              <input
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="or type your reason…"
                className="w-full bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all"
              />
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-1">
              <button type="button" onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:border-border text-sm font-medium transition-colors">
                Cancel
              </button>
              <button
                onClick={() => qty !== 0 && reason.trim() && onSubmit(qty, reason)}
                disabled={loading || qty === 0 || !reason.trim() || newStock < 0}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-sm font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                data-testid="button-save-adjustment"
              >
                {loading ? <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : <Check className="w-4 h-4" />}
                Save
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Inventory Row ──────────────────────────────────────────────────────────

function InventoryRow({ item, onAdjust }: { item: any; onAdjust: (item: AdjustItem) => void }) {
  const sc = stockConfig(item.stock, item.minStock);
  const pct = sc.pct;

  return (
    <div
      className="flex items-center gap-4 px-5 py-4 bg-card border border-border rounded-2xl hover:border-border transition-all"
      data-testid={`inventory-row-${item.id}`}
    >
      {/* Icon */}
      <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center flex-shrink-0">
        <Package className="w-5 h-5 text-muted-foreground" />
      </div>

      {/* Name + category */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-foreground text-sm truncate">{item.productName}</p>
        <p className="text-xs text-muted-foreground/60 mt-0.5">{item.category}</p>
      </div>

      {/* Stock bar */}
      <div className="w-36 flex-shrink-0">
        <div className="flex items-center justify-between mb-1">
          <span className={`text-xs font-bold ${item.stock <= item.minStock ? 'text-amber-400' : 'text-foreground'}`}>
            {item.stock} <span className="font-normal text-muted-foreground/60">{item.unit}</span>
          </span>
          <span className="text-xs text-muted-foreground/60">min {item.minStock}</span>
        </div>
        <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all ${sc.bar}`} style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Status */}
      <div className="w-28 flex-shrink-0">
        <span className={`inline-flex items-center text-xs px-2.5 py-1 rounded-full border font-medium ${sc.cls}`}>
          {sc.label}
        </span>
      </div>

      {/* Value */}
      <div className="w-24 text-right flex-shrink-0">
        <p className="text-sm font-bold text-foreground">₹{fmtCurrency(item.stockValue)}</p>
        <p className="text-xs text-muted-foreground/60 flex items-center justify-end gap-1 mt-0.5">
          <Clock className="w-2.5 h-2.5" />{fmtDate(item.lastUpdated)}
        </p>
      </div>

      {/* Adjust button */}
      <button
        onClick={() => onAdjust({ productId: item.productId, productName: item.productName, stock: item.stock, unit: item.unit })}
        className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-secondary hover:bg-amber-500/15 hover:border-amber-500/30 hover:text-amber-400 border border-border text-muted-foreground text-xs font-medium transition-all"
        data-testid={`button-adjust-${item.id}`}
      >
        <RefreshCw className="w-3.5 h-3.5" /> Adjust
      </button>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────

export default function Inventory() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [adjustItem, setAdjustItem] = useState<AdjustItem | null>(null);

  const { data: inventory, isLoading } = useGetInventory({ search, category: categoryFilter || undefined });
  const { data: stats, isLoading: statsLoading } = useGetInventoryStats();

  const adjustStockMutation = useAdjustStock({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Stock adjusted successfully' });
        queryClient.invalidateQueries({ queryKey: getGetInventoryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetInventoryStatsQueryKey() });
        setAdjustItem(null);
      },
    },
  });

  const handleAdjust = (adjustment: number, reason: string) => {
    if (!adjustItem) return;
    adjustStockMutation.mutate({ data: { productId: adjustItem.productId, adjustment, reason } });
  };

  const items = inventory ?? [];

  // Derive categories from items for filter chips
  const allCategories = Array.from(new Set(items.map((i: any) => i.category as string)));

  return (
    <div className="min-h-screen bg-background text-foreground p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Inventory</h1>
        <p className="text-muted-foreground text-sm mt-1">Real-time stock levels · click Adjust on any row to update</p>
      </div>

      {/* Stats cards */}
      {statsLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="h-24 bg-card rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              label: 'Total Products', val: stats?.totalProducts ?? 0,
              icon: Layers, cls: 'text-foreground', bg: 'bg-zinc-700/60', border: 'border-border',
              sub: 'in catalog',
            },
            {
              label: 'Stock Value', val: `₹${fmtCurrency(Number(stats?.totalStockValue ?? 0))}`,
              icon: BarChart3, cls: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20',
              sub: 'total inventory value',
            },
            {
              label: 'Low Stock', val: stats?.lowStockCount ?? 0,
              icon: AlertTriangle, cls: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20',
              sub: 'below minimum',
            },
            {
              label: 'Out of Stock', val: stats?.outOfStockCount ?? 0,
              icon: XCircle, cls: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20',
              sub: 'needs restocking',
            },
            {
              label: 'Fast Moving', val: stats?.fastMovingCount ?? 0,
              icon: TrendingUp, cls: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/20',
              sub: 'high velocity items',
            },
            {
              label: 'Dead Stock', val: stats?.deadStockCount ?? 0,
              icon: Package, cls: 'text-muted-foreground', bg: 'bg-secondary', border: 'border-border',
              sub: 'not moving',
            },
          ].map(s => (
            <div key={s.label} className={`bg-card border ${s.border} rounded-2xl px-5 py-4 flex items-center gap-4`}>
              <div className={`w-11 h-11 rounded-2xl ${s.bg} flex items-center justify-center flex-shrink-0`}>
                <s.icon className={`w-5 h-5 ${s.cls}`} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className={`text-2xl font-bold leading-tight ${s.cls}`}>{s.val}</p>
                <p className="text-xs text-muted-foreground/60">{s.sub}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3 items-center flex-wrap">
        <div className="relative flex-1 min-w-52 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
          <input
            placeholder="Search inventory…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-card border border-border rounded-xl pl-9 pr-3 py-2.5 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all"
            data-testid="input-search-inventory"
          />
        </div>
        {/* Category chips */}
        <div className="flex items-center gap-2 flex-wrap">
          {['', ...allCategories].map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-all ${
                categoryFilter === cat
                  ? 'bg-amber-500 border-amber-500 text-black'
                  : 'bg-card border-border text-muted-foreground hover:border-border'
              }`}
            >
              {cat || 'All'}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <div key={i} className="h-20 bg-card rounded-2xl animate-pulse" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mb-4">
            <Package className="w-7 h-7 text-muted-foreground/60" />
          </div>
          <p className="text-muted-foreground font-medium">No inventory items found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {/* Column header */}
          <div className="flex items-center gap-4 px-5 py-2 text-xs font-semibold text-muted-foreground/60 uppercase tracking-wider">
            <div className="w-10 flex-shrink-0" />
            <div className="flex-1">Product</div>
            <div className="w-36 flex-shrink-0">Stock Level</div>
            <div className="w-28 flex-shrink-0">Status</div>
            <div className="w-24 text-right flex-shrink-0">Value</div>
            <div className="w-20 flex-shrink-0" />
          </div>
          {items.map((item: any) => (
            <InventoryRow key={item.id} item={item} onAdjust={setAdjustItem} />
          ))}
        </div>
      )}

      {/* Adjust modal */}
      {adjustItem && (
        <AdjustModal
          item={adjustItem}
          onClose={() => setAdjustItem(null)}
          onSubmit={handleAdjust}
          loading={adjustStockMutation.isPending}
        />
      )}
    </div>
  );
}
