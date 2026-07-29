import React, { useState } from 'react';
import {
  useGetOrders, useCreateOrder, useUpdateOrder,
  useGetProducts, useGetCustomers,
  getGetOrdersQueryKey,
} from '@workspace/api-client-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/ui/stat-card';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Search, ShoppingCart, Clock, CheckCircle2, XCircle, TrendingUp,
  MoreVertical, RefreshCw, Plus, Trash2, ChevronDown, ChevronUp,
  Package, User, StickyNote, RotateCcw, Building2, Globe,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import type { Order } from '@workspace/api-client-react';

// ── Helpers ─────────────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, { label: string; cls: string }> = {
  pending:   { label: 'Pending',   cls: 'bg-amber-100 text-amber-700 border-amber-200' },
  delivered: { label: 'Delivered', cls: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  cancelled: { label: 'Cancelled', cls: 'bg-red-100 text-red-700 border-red-200' },
  returned:  { label: 'Returned',  cls: 'bg-zinc-100 text-zinc-600 border-zinc-200' },
};

const TYPE_CFG: Record<string, { label: string; cls: string; icon: any }> = {
  retail:    { label: 'Retail',    cls: 'bg-blue-100 text-blue-700 border-blue-200',   icon: ShoppingCart },
  wholesale: { label: 'Wholesale', cls: 'bg-purple-100 text-purple-700 border-purple-200', icon: Building2 },
  online:    { label: 'Online',    cls: 'bg-teal-100 text-teal-700 border-teal-200',   icon: Globe },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG.pending!;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

function TypeBadge({ type }: { type: string }) {
  const cfg = TYPE_CFG[type.toLowerCase()] ?? TYPE_CFG.retail!;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.cls}`}>
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

// ── Expanded Order Detail ────────────────────────────────────────────────────

function OrderDetail({ order }: { order: Order }) {
  const items = order.items ?? [];
  return (
    <div className="px-5 pb-4 pt-2 bg-muted/20 border-t border-border">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Items table */}
        <div className="lg:col-span-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5" /> Order Items
          </p>
          <div className="rounded-xl border border-border overflow-hidden bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold">#</th>
                  <th className="px-3 py-2 text-left font-semibold">Product</th>
                  <th className="px-3 py-2 text-right font-semibold">Qty</th>
                  <th className="px-3 py-2 text-right font-semibold">Unit Price</th>
                  <th className="px-3 py-2 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item: any, i: number) => (
                  <tr key={i} className="hover:bg-muted/20 transition-colors">
                    <td className="px-3 py-2.5 text-muted-foreground/60 text-xs">{i + 1}</td>
                    <td className="px-3 py-2.5 font-semibold text-foreground">{item.productName}</td>
                    <td className="px-3 py-2.5 text-right font-bold">{item.quantity}</td>
                    <td className="px-3 py-2.5 text-right text-muted-foreground">
                      ₹{Number(item.unitPrice).toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-primary">
                      ₹{Number(item.amount).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Side info */}
        <div className="space-y-3">
          <div className="bg-card border border-border rounded-xl p-3.5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" /> Customer
            </p>
            <p className="font-semibold text-foreground">{order.customerName}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{order.customerPhone}</p>
          </div>

          <div className="bg-card border border-border rounded-xl p-3.5">
            <div className="flex justify-between text-sm text-muted-foreground mb-1">
              <span>{items.length} item{items.length !== 1 ? 's' : ''}</span>
            </div>
            <div className="flex justify-between font-bold text-base pt-1 border-t border-border mt-1">
              <span className="text-foreground">Grand Total</span>
              <span className="text-primary">₹{Number(order.grandTotal).toLocaleString('en-IN')}</span>
            </div>
          </div>

          {order.notes && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5">
              <p className="text-xs font-semibold text-amber-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <StickyNote className="w-3.5 h-3.5" /> Notes
              </p>
              <p className="text-sm text-amber-800 italic">{order.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Notes Edit Modal ─────────────────────────────────────────────────────────

function NotesModal({ order, onClose, onSave, loading }: {
  order: Order;
  onClose: () => void;
  onSave: (notes: string) => void;
  loading: boolean;
}) {
  const [notes, setNotes] = useState(order.notes ?? '');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h2 className="font-bold text-foreground flex items-center gap-2">
            <StickyNote className="w-4 h-4 text-amber-500" /> Edit Notes
          </h2>
          <button onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-secondary flex items-center justify-center text-muted-foreground transition-colors">
            ✕
          </button>
        </div>
        <div className="p-5 space-y-3">
          <p className="text-xs text-muted-foreground">Order: <span className="font-mono font-semibold text-foreground">{order.orderNumber}</span></p>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={4}
            placeholder="Add notes about this order…"
            className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all resize-none"
          />
        </div>
        <div className="flex gap-3 px-5 pb-5">
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" disabled={loading} onClick={() => onSave(notes)}>
            {loading ? 'Saving…' : 'Save Notes'}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── New Order Modal ──────────────────────────────────────────────────────────

type NewItem = { productId: number; productName: string; quantity: number; unitPrice: number };

function NewOrderModal({ onClose }: { onClose: () => void }) {
  const { toast } = useToast();
  const qc = useQueryClient();

  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustDrop, setShowCustDrop] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [type, setType] = useState<'retail' | 'wholesale' | 'online'>('retail');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<NewItem[]>([
    { productId: 0, productName: '', quantity: 1, unitPrice: 0 },
  ]);
  const [productSearch, setProductSearch] = useState<Record<number, string>>({});
  const [showProdDrop, setShowProdDrop] = useState<number | null>(null);

  const { data: customersData } = useGetCustomers({ search: customerSearch, limit: 6 });
  const { data: productsData } = useGetProducts({ search: productSearch[showProdDrop ?? -1] ?? '', limit: 8 });

  const { mutate: createOrder, isPending } = useCreateOrder({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetOrdersQueryKey() });
        toast({ title: 'Order created successfully' });
        onClose();
      },
      onError: () => toast({ title: 'Failed to create order', variant: 'destructive' }),
    },
  });

  const addItem = () =>
    setItems(p => [...p, { productId: 0, productName: '', quantity: 1, unitPrice: 0 }]);

  const removeItem = (i: number) => setItems(p => p.filter((_, idx) => idx !== i));

  const updateItem = (i: number, field: keyof NewItem, val: any) =>
    setItems(p => p.map((it, idx) => idx === i ? { ...it, [field]: val } : it));

  const subtotal = items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
  const valid = customerName.trim() && customerPhone.trim() &&
    items.every(it => it.productId > 0 && it.quantity > 0 && it.unitPrice > 0);

  const handleSubmit = () => {
    if (!valid) return;
    createOrder({
      data: {
        customerName, customerPhone, type,
        items: items.map(it => ({ productId: it.productId, quantity: it.quantity, unitPrice: it.unitPrice })),
        notes: notes || undefined,
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-2xl max-h-[90vh] bg-card border border-border rounded-2xl shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <ShoppingCart className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="font-bold text-foreground">New Order</h2>
              <p className="text-xs text-muted-foreground">Create a retail, wholesale or online order</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-secondary text-muted-foreground flex items-center justify-center transition-colors">
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-5">
          {/* Customer */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Customer</p>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search existing customer…"
                value={customerSearch}
                onChange={e => { setCustomerSearch(e.target.value); setShowCustDrop(e.target.value.trim().length > 0); }}
                className="w-full bg-background border border-border rounded-xl pl-9 pr-3 py-2.5 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
              />
              {showCustDrop && (customersData?.customers ?? []).length > 0 && (
                <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-card border border-border rounded-xl shadow-xl overflow-hidden">
                  {(customersData?.customers ?? []).map(c => (
                    <button
                      key={c.id}
                      onClick={() => {
                        setCustomerName(c.name);
                        setCustomerPhone(c.phone);
                        setCustomerSearch(c.name);
                        setShowCustDrop(false);
                      }}
                      className="w-full flex items-start gap-2.5 px-3 py-2.5 hover:bg-muted/40 text-left transition-colors"
                    >
                      <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <User className="w-3.5 h-3.5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{c.name}</p>
                        <p className="text-xs text-muted-foreground">{c.phone}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Customer Name *</label>
                <input
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  placeholder="Customer / company name"
                  className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Phone *</label>
                <input
                  value={customerPhone}
                  onChange={e => setCustomerPhone(e.target.value)}
                  placeholder="Phone number"
                  className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
                />
              </div>
            </div>
          </div>

          {/* Order Type */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Order Type</p>
            <div className="flex gap-2">
              {(['retail', 'wholesale', 'online'] as const).map(t => {
                const cfg = TYPE_CFG[t]!;
                const Icon = cfg.icon;
                return (
                  <button
                    key={t}
                    onClick={() => setType(t)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border text-sm font-medium transition-all ${
                      type === t
                        ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                        : 'bg-background border-border text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Items *</p>
              <button
                onClick={addItem}
                className="text-xs text-primary hover:text-primary/80 flex items-center gap-1 font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add Item
              </button>
            </div>

            <div className="space-y-2">
              {items.map((item, i) => (
                <div key={i} className="grid grid-cols-[1fr_64px_88px_32px] gap-2 items-start">
                  {/* Product search */}
                  <div className="relative">
                    <input
                      value={item.productId > 0 ? item.productName : (productSearch[i] ?? '')}
                      onChange={e => {
                        setProductSearch(p => ({ ...p, [i]: e.target.value }));
                        if (item.productId > 0) updateItem(i, 'productId', 0);
                        setShowProdDrop(i);
                      }}
                      onFocus={() => setShowProdDrop(i)}
                      placeholder="Search product…"
                      className="w-full bg-background border border-border rounded-lg px-2.5 py-2 text-xs text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-primary/50 transition-all"
                    />
                    {showProdDrop === i && (productsData?.products ?? []).length > 0 && (
                      <div className="absolute z-50 top-full left-0 right-0 mt-0.5 bg-card border border-border rounded-xl shadow-xl overflow-hidden max-h-44 overflow-y-auto">
                        {(productsData?.products ?? []).map((p: any) => (
                          <button
                            key={p.id}
                            onClick={() => {
                              updateItem(i, 'productId', p.id);
                              updateItem(i, 'productName', p.name);
                              updateItem(i, 'unitPrice', Number(p.sellingPrice));
                              setProductSearch(prev => ({ ...prev, [i]: p.name }));
                              setShowProdDrop(null);
                            }}
                            className="w-full flex items-center justify-between px-3 py-2 hover:bg-muted/40 text-left transition-colors"
                          >
                            <span className="text-xs font-medium text-foreground truncate pr-2">{p.name}</span>
                            <span className="text-xs font-bold text-primary flex-shrink-0">₹{Number(p.sellingPrice).toLocaleString()}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <input
                    type="number" min={1}
                    value={item.quantity}
                    onChange={e => updateItem(i, 'quantity', Number(e.target.value))}
                    placeholder="Qty"
                    className="bg-background border border-border rounded-lg px-2.5 py-2 text-xs text-foreground focus:outline-none focus:border-primary/50 transition-all text-center"
                  />
                  <input
                    type="number" min={0}
                    value={item.unitPrice || ''}
                    onChange={e => updateItem(i, 'unitPrice', Number(e.target.value))}
                    placeholder="Price ₹"
                    className="bg-background border border-border rounded-lg px-2.5 py-2 text-xs text-foreground focus:outline-none focus:border-primary/50 transition-all text-right"
                  />
                  <button
                    onClick={() => items.length > 1 && removeItem(i)}
                    disabled={items.length <= 1}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-50 text-muted-foreground/60 hover:text-red-500 transition-colors disabled:opacity-30"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <div className="grid grid-cols-[1fr_64px_88px_32px] gap-2 text-[10px] text-muted-foreground/60 px-0.5 mt-0.5">
                <span>Product</span>
                <span className="text-center">Qty</span>
                <span className="text-right">Unit Price ₹</span>
                <span />
              </div>
            </div>

            {/* Running total */}
            {subtotal > 0 && (
              <div className="flex items-center justify-between bg-primary/5 border border-primary/20 rounded-xl px-4 py-3">
                <span className="text-sm text-muted-foreground">{items.length} item{items.length !== 1 ? 's' : ''}</span>
                <div className="text-right">
                  <span className="text-xs text-muted-foreground uppercase tracking-wider block">Grand Total</span>
                  <span className="text-xl font-bold text-primary">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Notes (optional)</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={2}
              placeholder="Delivery instructions, special requests…"
              className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all resize-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border flex gap-3 flex-shrink-0">
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button
            className="flex-1 gap-2"
            disabled={!valid || isPending}
            onClick={handleSubmit}
          >
            {isPending ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            {isPending ? 'Creating…' : 'Create Order'}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────

export default function Orders() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [notesOrder, setNotesOrder] = useState<Order | null>(null);

  const { data: ordersData, isLoading, refetch } = useGetOrders({
    search: search || undefined,
    status: statusFilter || undefined,
  });

  const updateMutation = useUpdateOrder({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Order updated' });
        queryClient.invalidateQueries({ queryKey: getGetOrdersQueryKey() });
        setNotesOrder(null);
      },
      onError: () => toast({ title: 'Failed to update order', variant: 'destructive' }),
    },
  });

  const orders: Order[] = ordersData?.orders ?? [];
  const filtered = typeFilter
    ? orders.filter(o => o.type.toLowerCase() === typeFilter.toLowerCase())
    : orders;

  const pending   = orders.filter(o => o.status === 'pending').length;
  const delivered = orders.filter(o => o.status === 'delivered').length;
  const cancelled = orders.filter(o => o.status === 'cancelled').length;
  const revenue   = orders.reduce((s, o) => s + Number(o.grandTotal), 0);

  const handleStatusChange = (order: Order, status: string) =>
    updateMutation.mutate({ id: order.id, data: { status: status as any } });

  const handleNotesSave = (notes: string) => {
    if (!notesOrder) return;
    updateMutation.mutate({ id: notesOrder.id, data: { notes } });
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      {/* Modals */}
      {showNewModal && <NewOrderModal onClose={() => setShowNewModal(false)} />}
      {notesOrder && (
        <NotesModal
          order={notesOrder}
          onClose={() => setNotesOrder(null)}
          onSave={handleNotesSave}
          loading={updateMutation.isPending}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Order Tracking</h1>
          <p className="text-muted-foreground mt-1">Create and track retail, wholesale & online orders</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
            <RefreshCw className="w-4 h-4" /> Refresh
          </Button>
          <Button size="sm" onClick={() => setShowNewModal(true)} className="gap-2">
            <Plus className="w-4 h-4" /> New Order
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Orders"  value={orders.length}  icon={ShoppingCart} iconBg="bg-blue-50"   iconColor="text-blue-600"   format="number" />
        <StatCard title="Pending"       value={pending}        icon={Clock}        iconBg="bg-amber-50"  iconColor="text-amber-600"  format="number" />
        <StatCard title="Delivered"     value={delivered}      icon={CheckCircle2} iconBg="bg-green-50"  iconColor="text-green-600"  format="number" />
        <StatCard title="Total Revenue" value={revenue}        icon={TrendingUp}   iconBg="bg-violet-50" iconColor="text-violet-600" format="currency" />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by order # or customer…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="delivered">Delivered</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
            <SelectItem value="returned">Returned</SelectItem>
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Types</SelectItem>
            <SelectItem value="retail">Retail</SelectItem>
            <SelectItem value="wholesale">Wholesale</SelectItem>
            <SelectItem value="online">Online</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-muted/50 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center rounded-2xl border border-dashed border-border">
          <ShoppingCart className="w-12 h-12 text-muted-foreground/40 mb-4" />
          <p className="text-lg font-semibold text-muted-foreground">No orders found</p>
          <p className="text-sm text-muted-foreground/60 mt-1">Try adjusting your search or create a new order.</p>
          <Button className="mt-4 gap-2" onClick={() => setShowNewModal(true)}>
            <Plus className="w-4 h-4" /> Create First Order
          </Button>
        </div>
      ) : (
        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Order #</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Customer</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Type</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Date</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Items</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Amount</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Status</th>
                  <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => {
                  const isOpen = expandedId === order.id;
                  return (
                    <React.Fragment key={order.id}>
                      <tr
                        onClick={() => setExpandedId(isOpen ? null : order.id)}
                        className={`border-b border-border cursor-pointer transition-colors group ${isOpen ? 'bg-muted/30' : 'hover:bg-muted/20'}`}
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            {isOpen
                              ? <ChevronUp className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                              : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground/40 flex-shrink-0 group-hover:text-muted-foreground transition-colors" />
                            }
                            <span className="font-mono text-sm font-semibold text-primary">{order.orderNumber}</span>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-semibold text-sm text-foreground">{order.customerName}</p>
                          <p className="text-xs text-muted-foreground">{order.customerPhone}</p>
                        </td>
                        <td className="px-5 py-4"><TypeBadge type={order.type} /></td>
                        <td className="px-5 py-4 text-sm text-muted-foreground">
                          {new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1 text-sm">
                            <span className="font-semibold text-foreground">{order.items.length}</span>
                            <span className="text-muted-foreground">items</span>
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span className="font-bold text-sm text-foreground">
                            ₹{Number(order.grandTotal).toLocaleString('en-IN')}
                          </span>
                        </td>
                        <td className="px-5 py-4"><StatusBadge status={order.status} /></td>
                        <td className="px-5 py-4 text-right" onClick={e => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              {order.status !== 'pending' && (
                                <DropdownMenuItem onClick={() => handleStatusChange(order, 'pending')}>
                                  <Clock className="w-4 h-4 mr-2 text-amber-500" /> Mark Pending
                                </DropdownMenuItem>
                              )}
                              {order.status !== 'delivered' && (
                                <DropdownMenuItem onClick={() => handleStatusChange(order, 'delivered')}>
                                  <CheckCircle2 className="w-4 h-4 mr-2 text-green-500" /> Mark Delivered
                                </DropdownMenuItem>
                              )}
                              {order.status !== 'returned' && (
                                <DropdownMenuItem onClick={() => handleStatusChange(order, 'returned')}>
                                  <RotateCcw className="w-4 h-4 mr-2 text-zinc-500" /> Mark Returned
                                </DropdownMenuItem>
                              )}
                              {order.status !== 'cancelled' && (
                                <DropdownMenuItem onClick={() => handleStatusChange(order, 'cancelled')} className="text-red-600 focus:text-red-600">
                                  <XCircle className="w-4 h-4 mr-2" /> Cancel Order
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => setNotesOrder(order)}>
                                <StickyNote className="w-4 h-4 mr-2 text-amber-500" /> Edit Notes
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr>
                          <td colSpan={8} className="p-0">
                            <OrderDetail order={order} />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 bg-muted/30 border-t border-border flex items-center justify-between text-sm text-muted-foreground">
            <span>Showing {filtered.length} of {orders.length} orders</span>
            <span className="font-semibold text-foreground">
              Total: ₹{filtered.reduce((s, o) => s + Number(o.grandTotal), 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
