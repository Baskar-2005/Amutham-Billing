import { useState, useRef, useEffect } from 'react';
import {
  useGetProducts,
  useGetProductCategories,
  useGetCustomers,
  useCreateBill,
  getGetRecentBillsQueryKey,
  getGetDashboardStatsQueryKey,
} from '@workspace/api-client-react';
import {
  Search, Plus, Minus, Trash2, CheckCircle2,
  User, FileText, CreditCard, Banknote,
  Smartphone, SplitSquareHorizontal, X,
  ChevronDown, Package, Zap, AlertCircle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import type { BillItemInput } from '@workspace/api-client-react';

interface BillItem extends BillItemInput {
  productName: string;
  amount: number;
  category: string;
}

const BILL_NUMBER = () =>
  `INV-${String(Date.now()).slice(-6)}`;

type PaymentMode = 'cash' | 'upi' | 'card' | 'credit' | 'split';

const paymentModes: { id: PaymentMode; label: string; icon: React.ReactNode }[] = [
  { id: 'cash',   label: 'Cash',   icon: <Banknote className="w-4 h-4" /> },
  { id: 'upi',    label: 'UPI',    icon: <Smartphone className="w-4 h-4" /> },
  { id: 'card',   label: 'Card',   icon: <CreditCard className="w-4 h-4" /> },
  { id: 'credit', label: 'Credit', icon: <FileText className="w-4 h-4" /> },
  { id: 'split',  label: 'Split',  icon: <SplitSquareHorizontal className="w-4 h-4" /> },
];

export default function Billing() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const billNumberRef = useRef(BILL_NUMBER());

  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [billItems, setBillItems] = useState<BillItem[]>([]);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('cash');
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<{ id: number; name: string; phone: string } | null>(null);
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState('');

  const { data: productsData, isLoading: productsLoading } = useGetProducts({ limit: 100 });
  const { data: categoriesData } = useGetProductCategories();
  const { data: customersData } = useGetCustomers({ search: customerSearch, limit: 8 });

  const categories = ['All', ...(categoriesData ?? [])];

  const filteredProducts = (productsData?.products ?? []).filter((p) => {
    const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch && p.status === 'active';
  });

  const createBillMutation = useCreateBill({
    mutation: {
      onSuccess: (bill) => {
        toast({
          title: 'Bill generated',
          description: `${bill.billNumber} · ₹${Number(bill.grandTotal).toFixed(2)}`,
        });
        queryClient.invalidateQueries({ queryKey: getGetRecentBillsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        setBillItems([]);
        setSelectedCustomer(null);
        setCustomerName('Walk-in Customer');
        setCustomerPhone('');
        billNumberRef.current = BILL_NUMBER();
      },
      onError: () => {
        toast({ title: 'Failed to generate bill', variant: 'destructive' });
      },
    },
  });

  const addProduct = (product: any) => {
    const existing = billItems.find((i) => i.productId === product.id);
    if (existing) {
      setBillItems(billItems.map((i) =>
        i.productId === product.id
          ? { ...i, quantity: i.quantity + 1, amount: (i.unitPrice - i.discount) * (i.quantity + 1) }
          : i,
      ));
    } else {
      const price = Number(product.sellingPrice);
      setBillItems([...billItems, {
        productId: product.id,
        productName: product.name,
        quantity: 1,
        unitPrice: price,
        discount: 0,
        gstPercent: Number(product.gstPercent),
        amount: price,
        category: product.category,
      }]);
    }
  };

  const updateQty = (productId: number, qty: number) => {
    if (qty <= 0) {
      setBillItems(billItems.filter((i) => i.productId !== productId));
    } else {
      setBillItems(billItems.map((i) =>
        i.productId === productId
          ? { ...i, quantity: qty, amount: (i.unitPrice - i.discount) * qty }
          : i,
      ));
    }
  };

  const updateDiscount = (productId: number, discount: number) => {
    setBillItems(billItems.map((i) =>
      i.productId === productId
        ? { ...i, discount, amount: (i.unitPrice - discount) * i.quantity }
        : i,
    ));
  };

  const removeItem = (productId: number) => {
    setBillItems(billItems.filter((i) => i.productId !== productId));
  };

  const subtotal = billItems.reduce((s, i) => s + i.amount, 0);
  const taxAmount = billItems.reduce((s, i) => s + i.amount * (i.gstPercent / 100), 0);
  const grandTotal = subtotal + taxAmount;

  const handleGenerate = () => {
    if (billItems.length === 0) {
      toast({ title: 'Add products to the bill first', variant: 'destructive' });
      return;
    }
    createBillMutation.mutate({
      data: {
        customerId: selectedCustomer?.id ?? undefined,
        customerName: customerName || 'Walk-in Customer',
        customerPhone: customerPhone || undefined,
        // API calculates subtotal/tax/grandTotal itself; discount is a % (0–100)
        items: billItems.map(({ productId, quantity, unitPrice, discount, gstPercent }) => ({
          productId,
          quantity,
          unitPrice,
          // convert flat ₹ discount to percentage; clamp 0–100
          discount: unitPrice > 0 ? Math.min(100, Math.max(0, (discount / unitPrice) * 100)) : 0,
          gstPercent,
        })),
        discountAmount: 0,
        paymentMode,
      },
    });
  };

  const stockBadge = (stock: number) => {
    if (stock <= 0) return { label: 'Out', cls: 'bg-red-500/20 text-red-400' };
    if (stock <= 15) return { label: `${stock} left`, cls: 'bg-amber-500/20 text-amber-400' };
    return { label: `${stock}`, cls: 'bg-emerald-500/20 text-emerald-400' };
  };

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden select-none">
      {/* ── LEFT: Product Panel ─────────────────────────────────── */}
      <section className="w-[340px] flex-shrink-0 flex flex-col border-r border-border">
        {/* Header */}
        <div className="px-4 pt-4 pb-3 border-b border-border bg-card">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20 flex-shrink-0">
              <span className="text-zinc-950 text-xs font-black">A</span>
            </div>
            <span className="text-amber-400 font-bold tracking-widest text-sm">AMUTHAM POS</span>
            <div className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground bg-card px-2 py-1 rounded-full border border-border">
              <FileText className="w-3 h-3 text-amber-500" />
              <span className="font-mono text-muted-foreground">{billNumberRef.current}</span>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search products…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-card border border-border rounded-xl pl-9 pr-3 py-2.5 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all"
            />
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex gap-1.5 px-3 py-2 overflow-x-auto scrollbar-hide border-b border-border bg-card">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-all ${
                activeCategory === cat
                  ? 'bg-amber-500 text-zinc-950'
                  : 'bg-card text-muted-foreground hover:bg-secondary hover:text-foreground border border-border'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-3 grid grid-cols-2 gap-2 content-start">
          {productsLoading && (
            <div className="col-span-2 flex items-center justify-center py-16 text-muted-foreground/60">
              <Zap className="w-5 h-5 mr-2 animate-pulse" /> Loading…
            </div>
          )}
          {!productsLoading && filteredProducts.length === 0 && (
            <div className="col-span-2 flex flex-col items-center justify-center py-16 text-muted-foreground/60">
              <Package className="w-8 h-8 mb-2" />
              <p className="text-sm">No products found</p>
            </div>
          )}
          {filteredProducts.map((product) => {
            const badge = stockBadge(product.stock);
            const inBill = billItems.find((i) => i.productId === product.id);
            return (
              <button
                key={product.id}
                onClick={() => addProduct(product)}
                disabled={product.stock <= 0}
                className={`relative flex flex-col items-start p-3 rounded-xl border text-left transition-all active:scale-[0.97] ${
                  inBill
                    ? 'bg-amber-500/10 border-amber-500/50 shadow-[0_0_12px_rgba(245,165,36,0.1)]'
                    : 'bg-card border-border hover:bg-secondary hover:border-border'
                } ${product.stock <= 0 ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                {inBill && (
                  <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-amber-500 text-zinc-950 text-[10px] font-black flex items-center justify-center">
                    {inBill.quantity}
                  </span>
                )}
                <span className="text-[11px] text-muted-foreground mb-1 truncate w-full">{product.category}</span>
                <span className="text-sm font-semibold text-foreground leading-snug mb-2 line-clamp-2 min-h-[2.5rem]">{product.name}</span>
                <div className="flex items-end justify-between w-full mt-auto">
                  <span className="text-amber-400 font-bold text-base">₹{Number(product.sellingPrice).toLocaleString()}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${badge.cls}`}>{badge.label}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ── CENTER: Bill Items ───────────────────────────────────── */}
      <section className="flex-1 flex flex-col border-r border-border min-w-0">
        {/* Column Header */}
        <div className="px-5 py-3.5 border-b border-border bg-card flex items-center justify-between">
          <span className="font-semibold text-foreground tracking-wide text-sm">Bill Items</span>
          {billItems.length > 0 && (
            <button
              onClick={() => setBillItems([])}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-red-400 transition-colors"
              data-testid="button-clear-bill"
            >
              <X className="w-3.5 h-3.5" /> Clear all
            </button>
          )}
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar px-4 py-3 space-y-2">
          {billItems.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground/40 py-20">
              <div className="w-16 h-16 rounded-2xl border-2 border-dashed border-border flex items-center justify-center mb-4">
                <Plus className="w-7 h-7" />
              </div>
              <p className="text-sm font-medium">No items added yet</p>
              <p className="text-xs mt-1">Select products from the left panel</p>
            </div>
          )}
          {billItems.map((item, idx) => (
            <div
              key={item.productId}
              className="bg-card border border-border rounded-xl p-3 group hover:border-border transition-all"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="min-w-0 pr-2">
                  <p className="text-sm font-semibold text-foreground truncate">{item.productName}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{item.category} · GST {item.gstPercent}%</p>
                </div>
                <button
                  onClick={() => removeItem(item.productId)}
                  className="opacity-0 group-hover:opacity-100 text-muted-foreground/60 hover:text-red-400 transition-all flex-shrink-0"
                  data-testid={`remove-item-${item.productId}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                {/* Qty Controls */}
                <div className="flex items-center gap-1 bg-secondary rounded-lg p-0.5">
                  <button
                    onClick={() => updateQty(item.productId, item.quantity - 1)}
                    className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-secondary/70 text-muted-foreground hover:text-foreground transition-all"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-bold text-foreground">{item.quantity}</span>
                  <button
                    onClick={() => updateQty(item.productId, item.quantity + 1)}
                    className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-secondary/70 text-muted-foreground hover:text-foreground transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Unit price */}
                <span className="text-xs text-muted-foreground">₹{item.unitPrice.toLocaleString()} × {item.quantity}</span>

                {/* Discount */}
                <div className="flex items-center gap-1 ml-auto">
                  <span className="text-[11px] text-muted-foreground/60">Disc ₹</span>
                  <input
                    type="number"
                    value={item.discount || ''}
                    onChange={(e) => updateDiscount(item.productId, Number(e.target.value))}
                    placeholder="0"
                    min={0}
                    max={item.unitPrice}
                    className="w-14 bg-secondary border border-border rounded-lg px-2 py-1 text-xs text-foreground text-right focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20"
                  />
                </div>

                {/* Line total */}
                <span className="text-sm font-bold text-amber-400 w-20 text-right flex-shrink-0">
                  ₹{item.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Bill Footer Totals */}
        {billItems.length > 0 && (
          <div className="border-t border-border px-5 py-4 bg-card space-y-1.5">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Subtotal ({billItems.length} item{billItems.length !== 1 ? 's' : ''})</span>
              <span>₹{subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>GST</span>
              <span>₹{taxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-amber-400 pt-1.5 border-t border-border">
              <span>Grand Total</span>
              <span>₹{grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        )}
      </section>

      {/* ── RIGHT: Customer + Payment ────────────────────────────── */}
      <section className="w-[300px] flex-shrink-0 flex flex-col bg-card">
        {/* Customer */}
        <div className="p-4 border-b border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">Customer</p>

          {/* Customer Search */}
          <div className="relative mb-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground/60" />
            <input
              type="text"
              placeholder="Search by name or phone…"
              value={customerSearch}
              onChange={(e) => { setCustomerSearch(e.target.value); setShowCustomerDropdown(e.target.value.trim().length > 0); }}
              className="w-full bg-card border border-border rounded-xl pl-8 pr-3 py-2 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all"
            />
            {showCustomerDropdown && (customersData?.customers ?? []).length > 0 && (
              <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
                {(customersData?.customers ?? []).map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      setSelectedCustomer({ id: c.id, name: c.name, phone: c.phone });
                      setCustomerName(c.name);
                      setCustomerPhone(c.phone);
                      setCustomerSearch(c.name);
                      setShowCustomerDropdown(false);
                    }}
                    className="w-full flex items-start gap-2.5 px-3 py-2.5 hover:bg-secondary text-left transition-colors"
                  >
                    <div className="w-7 h-7 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <User className="w-3.5 h-3.5 text-amber-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{c.name}</p>
                      <p className="text-xs text-muted-foreground">{c.phone}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Manual fields */}
          {!selectedCustomer && (
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Customer name"
                value={customerName === 'Walk-in Customer' ? '' : customerName}
                onChange={(e) => setCustomerName(e.target.value || 'Walk-in Customer')}
                className="w-full bg-card border border-border rounded-xl px-3 py-2 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all"
              />
              <input
                type="tel"
                placeholder="Phone (optional)"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full bg-card border border-border rounded-xl px-3 py-2 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all"
              />
            </div>
          )}

          {/* Selected Customer pill */}
          {selectedCustomer && (
            <div className="flex items-center gap-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
              <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                <User className="w-4 h-4 text-amber-400" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{selectedCustomer.name}</p>
                <p className="text-xs text-muted-foreground">{selectedCustomer.phone}</p>
              </div>
              <button
                onClick={() => { setSelectedCustomer(null); setCustomerName('Walk-in Customer'); setCustomerPhone(''); setCustomerSearch(''); }}
                className="ml-auto text-muted-foreground/60 hover:text-foreground/80 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Bill Summary */}
        <div className="p-4 border-b border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">Bill Summary</p>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span className="font-medium text-foreground">₹{subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>GST</span>
              <span className="font-medium text-foreground">₹{taxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between text-base font-bold pt-2 border-t border-border">
              <span className="text-foreground">Grand Total</span>
              <span className="text-amber-400 text-lg">₹{grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>

        {/* Payment Mode */}
        <div className="p-4 border-b border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">Payment Mode</p>
          <div className="grid grid-cols-3 gap-1.5">
            {paymentModes.map((mode) => (
              <button
                key={mode.id}
                onClick={() => setPaymentMode(mode.id)}
                data-testid={`tab-${mode.id}`}
                className={`flex flex-col items-center gap-1.5 py-2.5 px-1 rounded-xl border text-xs font-medium transition-all ${
                  paymentMode === mode.id
                    ? 'bg-amber-500/10 border-amber-500 text-amber-400 shadow-[0_0_12px_rgba(245,165,36,0.1)]'
                    : 'bg-card border-border text-muted-foreground hover:bg-secondary hover:text-foreground/80 hover:border-border'
                }`}
              >
                {mode.icon}
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-4 space-y-2 mt-auto">
          {billItems.length > 0 && (
            <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2 mb-2">
              <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0" />
              <span className="text-xs text-muted-foreground">
                <span className="text-amber-400 font-semibold">{billItems.length}</span> item{billItems.length !== 1 ? 's' : ''} ·{' '}
                <span className="text-amber-400 font-semibold">₹{grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 0 })}</span> due
              </span>
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={billItems.length === 0 || createBillMutation.isPending}
            data-testid="button-save-bill"
            className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-base transition-all ${
              billItems.length === 0
                ? 'bg-secondary text-muted-foreground/60 cursor-not-allowed'
                : 'bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-zinc-950 shadow-[0_0_20px_rgba(245,165,36,0.3)] hover:shadow-[0_0_30px_rgba(245,165,36,0.4)] active:scale-[0.98]'
            }`}
          >
            <CheckCircle2 className="w-5 h-5" />
            {createBillMutation.isPending ? 'Generating…' : 'Generate Bill'}
          </button>

          <button
            onClick={() => setBillItems([])}
            data-testid="button-clear-bill"
            className="w-full py-2.5 rounded-xl border border-border text-muted-foreground hover:text-foreground/80 hover:border-border hover:bg-card text-sm font-medium transition-all"
          >
            Clear Bill
          </button>
        </div>
      </section>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
