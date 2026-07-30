import { useState, useMemo } from 'react';
import {
  useGetCustomers,
  useCreateCustomer,
  useUpdateCustomer,
  useDeleteCustomer,
  useGetCustomerBills,
  useGetCustomerRepayments,
  useCreateRepayment,
  getGetCustomersQueryKey,
  getGetCustomerRepaymentsQueryKey,
} from '@workspace/api-client-react';
import type { Repayment } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Search, Plus, Edit, Trash2, Phone, Mail, MapPin,
  X, ShoppingBag, Calendar, CreditCard, Hash,
  CheckCircle2, Clock, XCircle, PauseCircle,
  Banknote, Smartphone, Receipt, ChevronDown, ChevronUp,
  TrendingUp, Package, Star, Copy, FileText,
  Users, AlertCircle, Coins, ArrowUpDown, Wallet, ArrowDownLeft,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { cn } from '@/lib/utils';
import type { Customer, CustomerInput } from '@workspace/api-client-react';

// ── helpers ────────────────────────────────────────────────────────────────

function fmt(n: number) {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function fmtShort(n: number) {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n.toLocaleString('en-IN')}`;
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

const AVATAR_COLORS = [
  'bg-blue-500', 'bg-violet-500', 'bg-emerald-500', 'bg-amber-500',
  'bg-rose-500', 'bg-cyan-500', 'bg-indigo-500', 'bg-orange-500',
];
function avatarColor(name: string) {
  return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
}
function initials(name: string) {
  return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
}

type LoyaltyTier = { label: string; color: string; bg: string; min: number };
const TIERS: LoyaltyTier[] = [
  { label: 'Gold',   color: 'text-amber-700',  bg: 'bg-amber-50 border-amber-200',   min: 1000 },
  { label: 'Silver', color: 'text-slate-600',   bg: 'bg-slate-50 border-slate-200',   min: 500  },
  { label: 'Bronze', color: 'text-orange-700',  bg: 'bg-orange-50 border-orange-200', min: 100  },
  { label: 'Member', color: 'text-gray-500',    bg: 'bg-gray-50 border-gray-200',     min: 0    },
];
function loyaltyTier(pts: number): LoyaltyTier {
  return TIERS.find(t => pts >= t.min)!;
}

const STATUS_CFG: Record<string, { icon: React.ReactNode; label: string; cls: string }> = {
  paid:      { icon: <CheckCircle2 className="w-3 h-3" />, label: 'Paid',      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  pending:   { icon: <Clock className="w-3 h-3" />,        label: 'Pending',   cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  cancelled: { icon: <XCircle className="w-3 h-3" />,      label: 'Cancelled', cls: 'bg-red-50 text-red-700 border-red-200' },
  hold:      { icon: <PauseCircle className="w-3 h-3" />,  label: 'Hold',      cls: 'bg-gray-50 text-gray-600 border-gray-200' },
};
const PAYMENT_LABEL: Record<string, { icon: React.ReactNode; label: string }> = {
  cash:   { icon: <Banknote className="w-3 h-3" />,   label: 'Cash' },
  upi:    { icon: <Smartphone className="w-3 h-3" />, label: 'UPI' },
  card:   { icon: <CreditCard className="w-3 h-3" />, label: 'Card' },
  credit: { icon: <Receipt className="w-3 h-3" />,    label: 'Credit' },
  split:  { icon: <CreditCard className="w-3 h-3" />, label: 'Split' },
};

type SortKey = 'name' | 'purchases' | 'outstanding' | 'loyalty';

// ── Repayment helpers ──────────────────────────────────────────────────────

const REPAY_MODE_CFG: Record<string, { icon: React.ReactNode; label: string }> = {
  cash: { icon: <Banknote className="w-3.5 h-3.5" />, label: 'Cash' },
  upi:  { icon: <Smartphone className="w-3.5 h-3.5" />, label: 'UPI' },
  card: { icon: <CreditCard className="w-3.5 h-3.5" />, label: 'Card' },
};

// ── Record Payment Dialog ──────────────────────────────────────────────────

function RecordPaymentDialog({
  customer,
  open,
  onClose,
}: {
  customer: Customer;
  open: boolean;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('cash');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const mutation = useCreateRepayment({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Payment recorded', description: `₹${parseFloat(amount).toLocaleString('en-IN')} received from ${customer.name}.` });
        queryClient.invalidateQueries({ queryKey: getGetCustomersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetCustomerRepaymentsQueryKey(customer.id) });
        setAmount(''); setNotes(''); setError('');
        onClose();
      },
      onError: () => {
        toast({ title: 'Failed to record payment', variant: 'destructive' });
      },
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!amount || isNaN(num) || num <= 0) { setError('Enter a valid positive amount'); return; }
    if (num > customer.outstandingAmount) { setError(`Amount cannot exceed outstanding balance ₹${fmt(customer.outstandingAmount)}`); return; }
    setError('');
    mutation.mutate({ id: customer.id, data: { amount: num, paymentMode: paymentMode as 'cash' | 'upi' | 'card', notes: notes || undefined } });
  };

  const handleOpenChange = (o: boolean) => { if (!o) { setAmount(''); setNotes(''); setError(''); onClose(); } };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
              <Wallet className="w-4 h-4 text-emerald-600" />
            </div>
            Record Payment
          </DialogTitle>
        </DialogHeader>

        {/* Customer & outstanding info */}
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-muted/50 border border-border">
          <div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0', avatarColor(customer.name))}>
            {initials(customer.name)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">{customer.name}</p>
            <p className="text-xs text-muted-foreground">{customer.phone}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Outstanding</p>
            <p className="text-sm font-bold text-red-600">₹{fmt(customer.outstandingAmount)}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-1">
          {/* Amount */}
          <div className="space-y-1.5">
            <Label htmlFor="repay-amount">Amount Received *</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium text-sm">₹</span>
              <Input
                id="repay-amount"
                type="number"
                min="1"
                step="0.01"
                placeholder="0.00"
                className="pl-7"
                value={amount}
                onChange={e => { setAmount(e.target.value); setError(''); }}
                autoFocus
              />
            </div>
            {/* Quick-fill buttons */}
            {customer.outstandingAmount > 0 && (
              <div className="flex gap-1.5 flex-wrap">
                {[customer.outstandingAmount, customer.outstandingAmount / 2, 1000, 500].filter((v, i, a) => v > 0 && a.indexOf(v) === i && v <= customer.outstandingAmount).slice(0, 3).map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAmount(String(v))}
                    className="text-[10px] px-2 py-1 rounded bg-muted hover:bg-muted/80 border border-border text-muted-foreground transition-colors cursor-pointer"
                  >
                    ₹{v.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>
            )}
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          {/* Payment mode */}
          <div className="space-y-1.5">
            <Label>Payment Mode</Label>
            <div className="grid grid-cols-3 gap-2">
              {(['cash', 'upi', 'card'] as const).map(mode => {
                const cfg = REPAY_MODE_CFG[mode]!;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPaymentMode(mode)}
                    className={cn(
                      'flex flex-col items-center gap-1 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer',
                      paymentMode === mode
                        ? 'bg-primary/10 border-primary/40 text-primary'
                        : 'bg-muted/40 border-border text-muted-foreground hover:bg-muted',
                    )}
                  >
                    {cfg.icon} {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="repay-notes">Notes <span className="text-muted-foreground font-normal">(optional)</span></Label>
            <Input
              id="repay-notes"
              placeholder="e.g. Paid via Google Pay"
              value={notes}
              onChange={e => setNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
              <ArrowDownLeft className="w-3.5 h-3.5" />
              {mutation.isPending ? 'Saving…' : 'Record Payment'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Repayment Row ──────────────────────────────────────────────────────────

function RepaymentRow({ repayment }: { repayment: Repayment }) {
  const cfg = REPAY_MODE_CFG[repayment.paymentMode] ?? REPAY_MODE_CFG.cash!;
  return (
    <div className="flex items-center gap-3 px-4 py-3 border border-border rounded-xl bg-emerald-50/60">
      <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
        <ArrowDownLeft className="w-4 h-4 text-emerald-700" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-emerald-800">Payment received</p>
        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
          <Calendar className="w-3 h-3" />
          {fmtDate(repayment.createdAt)} · {fmtTime(repayment.createdAt)}
        </p>
        {repayment.notes && <p className="text-xs text-muted-foreground italic mt-0.5">{repayment.notes}</p>}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-700">
          {cfg.icon} {cfg.label}
        </span>
        <span className="text-sm font-bold text-emerald-700">+₹{fmt(repayment.amount)}</span>
      </div>
    </div>
  );
}

// ── Bill types ─────────────────────────────────────────────────────────────

interface Bill {
  id: number;
  billNumber: string;
  items: { productId: number; productName: string; quantity: number; unitPrice: number; discount: number; gstPercent: number; amount: number }[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
  paymentMode: string;
  status: string;
  notes?: string | null;
  createdAt: string;
}

// ── Bill Row ───────────────────────────────────────────────────────────────

function BillRow({ bill }: { bill: Bill }) {
  const [open, setOpen] = useState(false);
  const sc = STATUS_CFG[bill.status] ?? STATUS_CFG.hold!;
  const pm = PAYMENT_LABEL[bill.paymentMode] ?? { icon: <CreditCard className="w-3 h-3" />, label: bill.paymentMode };

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/40 transition-colors text-left cursor-pointer"
      >
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          <ShoppingBag className="w-4 h-4 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-mono font-semibold text-foreground truncate">{bill.billNumber}</p>
          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
            <Calendar className="w-3 h-3" />
            {fmtDate(bill.createdAt)} · {fmtTime(bill.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className={cn('inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium border', sc.cls)}>
            {sc.icon} {sc.label}
          </span>
          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border">
            {pm.icon} {pm.label}
          </span>
          <span className="text-sm font-bold w-20 text-right text-foreground">₹{fmt(bill.grandTotal)}</span>
          {open ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />}
        </div>
      </button>

      {open && (
        <div className="border-t border-border bg-muted/30 px-4 py-3 space-y-3">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Package className="w-3 h-3" /> Items
            </p>
            <div className="space-y-1.5">
              {bill.items.map((item, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">{item.productName}</span>
                    <span className="text-xs text-muted-foreground">× {item.quantity}</span>
                    {item.discount > 0 && (
                      <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                        -{item.discount}%
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="font-medium">₹{fmt(item.amount)}</span>
                    <span className="text-xs text-muted-foreground ml-2">@₹{item.unitPrice}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="border-t border-border pt-3 space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Subtotal</span><span>₹{fmt(bill.subtotal)}</span>
            </div>
            {bill.discountAmount > 0 && (
              <div className="flex justify-between text-xs text-emerald-700">
                <span>Discount</span><span>-₹{fmt(bill.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>GST</span><span>₹{fmt(bill.taxAmount)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold pt-1 border-t border-border">
              <span>Grand Total</span><span>₹{fmt(bill.grandTotal)}</span>
            </div>
          </div>
          {bill.notes && (
            <p className="text-xs text-muted-foreground italic border-t border-border pt-2">Note: {bill.notes}</p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Purchase History Panel ─────────────────────────────────────────────────

function PurchaseHistoryPanel({
  customer,
  onClose,
  onRepay,
}: {
  customer: Customer;
  onClose: () => void;
  onRepay: (c: Customer) => void;
}) {
  const [tab, setTab] = useState<'bills' | 'payments'>('bills');

  const { data: bills, isLoading: billsLoading } = useGetCustomerBills(customer.id, {
    query: { enabled: true, queryKey: ['customerBills', customer.id] },
  });
  const { data: repayments, isLoading: repaysLoading } = useGetCustomerRepayments(customer.id, {
    query: { enabled: true, queryKey: getGetCustomerRepaymentsQueryKey(customer.id) },
  });

  const billList = (bills ?? []) as Bill[];
  const repayList = (repayments ?? []) as Repayment[];
  const totalSpend = billList.reduce((s, b) => s + b.grandTotal, 0);
  const paidCount = billList.filter(b => b.status === 'paid').length;
  const totalRepaid = repayList.reduce((s, r) => s + r.amount, 0);
  const tier = loyaltyTier(customer.loyaltyPoints);

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-lg bg-background border-l border-border z-50 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            <div className={cn('w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold', avatarColor(customer.name))}>
              {initials(customer.name)}
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">{customer.name}</h2>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Phone className="w-3 h-3" />{customer.phone}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-muted hover:bg-muted/80 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        {/* Summary strip */}
        <div className="grid grid-cols-4 divide-x divide-border border-b border-border shrink-0">
          {[
            { label: 'Total Spend', value: fmtShort(totalSpend), color: 'text-foreground' },
            { label: 'Total Bills', value: String(billList.length), color: 'text-foreground' },
            { label: 'Paid', value: String(paidCount), color: 'text-emerald-600' },
            { label: 'Loyalty', value: String(customer.loyaltyPoints), color: tier.color },
          ].map(s => (
            <div key={s.label} className="px-3 py-3 text-center">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide mb-1">{s.label}</p>
              <p className={cn('text-sm font-bold', s.color)}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Outstanding alert with repay button */}
        {customer.outstandingAmount > 0 && (
          <div className="mx-4 mt-3 px-3 py-2 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2 shrink-0">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-red-700 font-medium">
                Outstanding credit: ₹{fmt(customer.outstandingAmount)}
              </p>
              {totalRepaid > 0 && (
                <p className="text-[10px] text-red-500 mt-0.5">₹{fmt(totalRepaid)} already repaid</p>
              )}
            </div>
            <button
              onClick={() => onRepay(customer)}
              className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5" /> Record Payment
            </button>
          </div>
        )}

        {/* Tab switcher */}
        <div className="flex mx-4 mt-3 rounded-lg overflow-hidden border border-border shrink-0">
          {([
            { key: 'bills', label: `Bills (${billList.length})`, icon: <ShoppingBag className="w-3.5 h-3.5" /> },
            { key: 'payments', label: `Payments (${repayList.length})`, icon: <ArrowDownLeft className="w-3.5 h-3.5" /> },
          ] as const).map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                'flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors cursor-pointer',
                tab === t.key ? 'bg-primary text-primary-foreground' : 'bg-muted/40 text-muted-foreground hover:bg-muted',
              )}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
          {/* Bills tab */}
          {tab === 'bills' && (
            <>
              {billsLoading && [...Array(4)].map((_, i) => (
                <div key={i} className="h-16 bg-muted/50 rounded-xl animate-pulse" />
              ))}
              {!billsLoading && billList.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
                    <ShoppingBag className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <p className="font-medium text-foreground">No purchase history</p>
                  <p className="text-xs text-muted-foreground mt-1">Bills will appear here once created</p>
                </div>
              )}
              {!billsLoading && billList.length > 0 && (
                <>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 mb-1">
                    <TrendingUp className="w-3 h-3" /> {billList.length} bill{billList.length !== 1 ? 's' : ''} — tap any to expand
                  </p>
                  {billList.map(bill => <BillRow key={bill.id} bill={bill} />)}
                </>
              )}
            </>
          )}

          {/* Payments tab */}
          {tab === 'payments' && (
            <>
              {repaysLoading && [...Array(3)].map((_, i) => (
                <div key={i} className="h-16 bg-muted/50 rounded-xl animate-pulse" />
              ))}
              {!repaysLoading && repayList.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
                    <Wallet className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <p className="font-medium text-foreground">No repayments yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Payments received against credit bills appear here</p>
                  {customer.outstandingAmount > 0 && (
                    <button
                      onClick={() => onRepay(customer)}
                      className="mt-4 flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition-colors cursor-pointer"
                    >
                      <Wallet className="w-4 h-4" /> Record First Payment
                    </button>
                  )}
                </div>
              )}
              {!repaysLoading && repayList.length > 0 && (
                <>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                      <ArrowDownLeft className="w-3 h-3" /> {repayList.length} payment{repayList.length !== 1 ? 's' : ''}
                    </p>
                    <p className="text-xs font-bold text-emerald-700">Total: ₹{fmt(totalRepaid)}</p>
                  </div>
                  {repayList.map(r => <RepaymentRow key={r.id} repayment={r} />)}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

// ── Customer Form ─────────────────────────────────────────────────────────

function CustomerForm({
  editing,
  onSubmit,
  onCancel,
  isPending,
}: {
  editing: Customer | null;
  onSubmit: (data: CustomerInput) => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    onSubmit({
      name: fd.get('name') as string,
      phone: fd.get('phone') as string,
      email: (fd.get('email') as string) || undefined,
      gstNumber: (fd.get('gstNumber') as string) || undefined,
      address: (fd.get('address') as string) || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 mt-2">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="name">Name *</Label>
          <Input id="name" name="name" required placeholder="Customer name" defaultValue={editing?.name} data-testid="input-name" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone *</Label>
          <Input id="phone" name="phone" required placeholder="10-digit mobile" defaultValue={editing?.phone} data-testid="input-phone" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" placeholder="optional" defaultValue={editing?.email || ''} data-testid="input-email" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="gstNumber">GST Number</Label>
          <Input id="gstNumber" name="gstNumber" placeholder="optional" defaultValue={editing?.gstNumber || ''} data-testid="input-gst" />
        </div>
        <div className="space-y-1.5 col-span-2">
          <Label htmlFor="address">Address</Label>
          <Input id="address" name="address" placeholder="optional" defaultValue={editing?.address || ''} data-testid="input-address" />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={isPending} data-testid="button-save-customer">
          {isPending ? 'Saving…' : editing ? 'Update Customer' : 'Add Customer'}
        </Button>
      </div>
    </form>
  );
}

// ── Customer Card ─────────────────────────────────────────────────────────

function CustomerCard({
  customer,
  onEdit,
  onDelete,
  onHistory,
  onRepay,
}: {
  customer: Customer;
  onEdit: (c: Customer) => void;
  onDelete: (c: Customer) => void;
  onHistory: (c: Customer) => void;
  onRepay: (c: Customer) => void;
}) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const tier = loyaltyTier(customer.loyaltyPoints);
  const hasOutstanding = customer.outstandingAmount > 0;

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast({ title: `${label} copied!` });
    });
  };

  const startBilling = () => {
    localStorage.setItem('billing_customer', JSON.stringify({ id: customer.id, name: customer.name, phone: customer.phone }));
    setLocation('/billing');
  };

  return (
    <div
      className={cn(
        'bg-card rounded-xl border shadow-sm hover:shadow-md transition-all duration-200 flex flex-col',
        hasOutstanding ? 'border-red-200' : 'border-border',
      )}
      data-testid={`customer-card-${customer.id}`}
    >
      {/* Card header */}
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className={cn('w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0', avatarColor(customer.name))}>
              {initials(customer.name)}
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-foreground leading-snug truncate">{customer.name}</h3>
              <span className={cn('inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border mt-0.5', tier.bg, tier.color)}>
                <Star className="w-2.5 h-2.5" />{tier.label}
              </span>
            </div>
          </div>
          {hasOutstanding && (
            <div className="shrink-0 flex items-center gap-1 text-[10px] font-semibold text-red-700 bg-red-50 border border-red-200 px-2 py-1 rounded-full">
              <AlertCircle className="w-3 h-3" />Due
            </div>
          )}
        </div>
      </div>

      {/* Contact info */}
      <div className="px-4 space-y-1.5 pb-3">
        <div className="flex items-center justify-between group">
          <a
            href={`tel:${customer.phone}`}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" />
            <span>{customer.phone}</span>
          </a>
          <button
            onClick={() => copyToClipboard(customer.phone, 'Phone')}
            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-muted cursor-pointer"
            title="Copy phone"
          >
            <Copy className="w-3 h-3 text-muted-foreground" />
          </button>
        </div>
        {customer.email && (
          <div className="flex items-center justify-between group">
            <a
              href={`mailto:${customer.email}`}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors truncate"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{customer.email}</span>
            </a>
            <button
              onClick={() => copyToClipboard(customer.email!, 'Email')}
              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-muted cursor-pointer shrink-0"
              title="Copy email"
            >
              <Copy className="w-3 h-3 text-muted-foreground" />
            </button>
          </div>
        )}
        {customer.address && (
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <span className="line-clamp-1">{customer.address}</span>
          </p>
        )}
        {customer.gstNumber && (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Hash className="w-3.5 h-3.5 shrink-0" />GST: {customer.gstNumber}
          </p>
        )}
      </div>

      {/* Stats */}
      <div className="mx-4 rounded-lg bg-muted/40 border border-border p-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
        <div className="flex justify-between items-center">
          <span className="text-xs text-muted-foreground">Purchases</span>
          <span className="text-xs font-bold text-foreground">{fmtShort(customer.totalPurchases)}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-xs text-muted-foreground">Bills</span>
          <span className="text-xs font-bold text-foreground">{customer.totalBills}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-xs text-muted-foreground">Outstanding</span>
          <span className={cn('text-xs font-bold', hasOutstanding ? 'text-red-600' : 'text-muted-foreground')}>
            {hasOutstanding ? `₹${customer.outstandingAmount.toLocaleString('en-IN')}` : '—'}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-xs text-muted-foreground">Points</span>
          <span className={cn('text-xs font-bold', tier.color)}>{customer.loyaltyPoints}</span>
        </div>
      </div>

      {/* Outstanding / Record Payment banner */}
      {hasOutstanding && (
        <button
          onClick={() => onRepay(customer)}
          className="mx-3 mb-1 flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer w-[calc(100%-1.5rem)]"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Wallet className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span className="text-xs font-medium text-emerald-800 truncate">Record Payment</span>
          </div>
          <span className="text-xs font-bold text-red-600 shrink-0">₹{fmt(customer.outstandingAmount)} due</span>
        </button>
      )}

      {/* Actions */}
      <div className="p-3 pt-1 mt-auto space-y-2">
        {/* Primary actions */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            onClick={startBilling}
            className="flex flex-col items-center gap-1 px-2 py-2 rounded-lg bg-primary/5 hover:bg-primary/10 border border-primary/20 transition-colors cursor-pointer group"
            title="New Bill"
          >
            <FileText className="w-4 h-4 text-primary" />
            <span className="text-[10px] font-medium text-primary">New Bill</span>
          </button>
          <button
            onClick={() => onHistory(customer)}
            className="flex flex-col items-center gap-1 px-2 py-2 rounded-lg bg-muted/50 hover:bg-muted border border-border transition-colors cursor-pointer"
            data-testid={`button-view-bills-${customer.id}`}
            title="Purchase History"
          >
            <ShoppingBag className="w-4 h-4 text-muted-foreground" />
            <span className="text-[10px] font-medium text-muted-foreground">History</span>
          </button>
          <a
            href={`tel:${customer.phone}`}
            className="flex flex-col items-center gap-1 px-2 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors"
            title="Call customer"
          >
            <Phone className="w-4 h-4 text-emerald-700" />
            <span className="text-[10px] font-medium text-emerald-700">Call</span>
          </a>
        </div>

        {/* Secondary actions */}
        <div className="flex items-center gap-1.5">
          {customer.email && (
            <a
              href={`mailto:${customer.email}`}
              className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-muted/50 hover:bg-muted border border-border text-xs text-muted-foreground transition-colors"
              title="Send email"
            >
              <Mail className="w-3.5 h-3.5" /> Email
            </a>
          )}
          <button
            onClick={() => onEdit(customer)}
            className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-muted/50 hover:bg-muted border border-border text-xs text-muted-foreground transition-colors cursor-pointer"
            data-testid={`button-edit-${customer.id}`}
            title="Edit customer"
          >
            <Edit className="w-3.5 h-3.5" /> Edit
          </button>
          <button
            onClick={() => onDelete(customer)}
            className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-xs text-red-700 transition-colors cursor-pointer"
            data-testid={`button-delete-${customer.id}`}
            title="Delete customer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────

export default function Customers() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [historyCustomer, setHistoryCustomer] = useState<Customer | null>(null);
  const [repayCustomer, setRepayCustomer] = useState<Customer | null>(null);

  const { data: customersData, isLoading } = useGetCustomers({ search });

  const createMutation = useCreateCustomer({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Customer added', description: 'New customer created successfully.' });
        queryClient.invalidateQueries({ queryKey: getGetCustomersQueryKey() });
        setIsDialogOpen(false);
      },
    },
  });
  const updateMutation = useUpdateCustomer({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Customer updated' });
        queryClient.invalidateQueries({ queryKey: getGetCustomersQueryKey() });
        setIsDialogOpen(false);
        setEditingCustomer(null);
      },
    },
  });
  const deleteMutation = useDeleteCustomer({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Customer deleted' });
        queryClient.invalidateQueries({ queryKey: getGetCustomersQueryKey() });
        setDeleteTarget(null);
      },
    },
  });

  const handleSubmit = (data: CustomerInput) => {
    if (editingCustomer) {
      updateMutation.mutate({ id: editingCustomer.id, data });
    } else {
      createMutation.mutate({ data });
    }
  };

  const handleEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setIsDialogOpen(true);
  };

  const allCustomers = customersData?.customers ?? [];

  // Sort client-side
  const sorted = useMemo(() => {
    return [...allCustomers].sort((a, b) => {
      switch (sortKey) {
        case 'purchases':   return b.totalPurchases - a.totalPurchases;
        case 'outstanding': return b.outstandingAmount - a.outstandingAmount;
        case 'loyalty':     return b.loyaltyPoints - a.loyaltyPoints;
        default:            return a.name.localeCompare(b.name);
      }
    });
  }, [allCustomers, sortKey]);

  // Summary stats
  const totalOutstanding = allCustomers.reduce((s, c) => s + c.outstandingAmount, 0);
  const totalLoyalty = allCustomers.reduce((s, c) => s + c.loyaltyPoints, 0);

  return (
    <div className="p-7 space-y-6 max-w-[1400px]">
      {/* Purchase history panel */}
      {historyCustomer && (
        <PurchaseHistoryPanel
          customer={historyCustomer}
          onClose={() => setHistoryCustomer(null)}
          onRepay={c => { setHistoryCustomer(null); setRepayCustomer(c); }}
        />
      )}

      {/* Record Payment dialog */}
      {repayCustomer && (
        <RecordPaymentDialog
          customer={repayCustomer}
          open={!!repayCustomer}
          onClose={() => setRepayCustomer(null)}
        />
      )}

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the customer and cannot be undone. Purchase history and billing records will not be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteTarget && deleteMutation.mutate({ id: deleteTarget.id })}
            >
              Delete Customer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Customers</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage your customer relationships</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={open => { setIsDialogOpen(open); if (!open) setEditingCustomer(null); }}>
          <DialogTrigger asChild>
            <Button className="gap-2 shrink-0 cursor-pointer" data-testid="button-add-customer">
              <Plus className="w-4 h-4" /> Add Customer
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>{editingCustomer ? 'Edit Customer' : 'Add New Customer'}</DialogTitle>
            </DialogHeader>
            <CustomerForm
              editing={editingCustomer}
              onSubmit={handleSubmit}
              onCancel={() => { setIsDialogOpen(false); setEditingCustomer(null); }}
              isPending={createMutation.isPending || updateMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary stats */}
      {!isLoading && allCustomers.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { icon: Users, label: 'Total Customers', value: String(allCustomers.length), iconBg: 'bg-blue-50', iconColor: 'text-blue-600' },
            { icon: AlertCircle, label: 'Outstanding Amount', value: totalOutstanding > 0 ? `₹${totalOutstanding.toLocaleString('en-IN')}` : '₹0', iconBg: totalOutstanding > 0 ? 'bg-red-50' : 'bg-gray-50', iconColor: totalOutstanding > 0 ? 'text-red-600' : 'text-gray-400' },
            { icon: Coins, label: 'Total Loyalty Points', value: totalLoyalty.toLocaleString('en-IN'), iconBg: 'bg-amber-50', iconColor: 'text-amber-600' },
          ].map(s => (
            <div key={s.label} className="bg-card rounded-xl border border-border px-4 py-3 flex items-center gap-3 shadow-sm">
              <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center shrink-0', s.iconBg)}>
                <s.icon className={cn('w-4 h-4', s.iconColor)} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="text-base font-bold text-foreground">{s.value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Search + Sort */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search by name, phone or email…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-search-customers"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
            </button>
          )}
        </div>
        <Select value={sortKey} onValueChange={v => setSortKey(v as SortKey)}>
          <SelectTrigger className="w-44 gap-2" aria-label="Sort customers">
            <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="name">Name (A–Z)</SelectItem>
            <SelectItem value="purchases">Top Buyers</SelectItem>
            <SelectItem value="outstanding">Outstanding</SelectItem>
            <SelectItem value="loyalty">Loyalty Points</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-72 bg-muted/50 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
            <Users className="w-8 h-8 text-muted-foreground" />
          </div>
          <p className="font-semibold text-foreground text-lg">
            {search ? 'No customers found' : 'No customers yet'}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {search ? `Try a different search term` : 'Add your first customer to get started'}
          </p>
          {!search && (
            <Button className="mt-4 gap-2 cursor-pointer" onClick={() => setIsDialogOpen(true)}>
              <Plus className="w-4 h-4" /> Add First Customer
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sorted.map(customer => (
            <CustomerCard
              key={customer.id}
              customer={customer}
              onEdit={handleEdit}
              onDelete={c => setDeleteTarget(c)}
              onHistory={c => setHistoryCustomer(c)}
              onRepay={c => setRepayCustomer(c)}
            />
          ))}
        </div>
      )}

      {sorted.length > 0 && (
        <p className="text-xs text-center text-muted-foreground pb-2">
          Showing {sorted.length} of {customersData?.total ?? sorted.length} customers
        </p>
      )}
    </div>
  );
}
