import { useState } from 'react';
import {
  useGetCustomers,
  useCreateCustomer,
  useUpdateCustomer,
  useDeleteCustomer,
  useGetCustomerBills,
  getGetCustomersQueryKey,
} from '@workspace/api-client-react';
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
import { Card } from '@/components/ui/card';
import {
  Search, Plus, Edit, Trash2, Phone, Mail, MapPin,
  X, ShoppingBag, Calendar, CreditCard, Hash,
  CheckCircle2, Clock, XCircle, PauseCircle,
  Banknote, Smartphone, Receipt, ChevronDown, ChevronUp,
  TrendingUp, Package,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import type { Customer, CustomerInput } from '@workspace/api-client-react';

// ── helpers ────────────────────────────────────────────────────────────────

function fmt(n: number) {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

const statusCfg: Record<string, { icon: React.ReactNode; label: string; cls: string }> = {
  paid:      { icon: <CheckCircle2 className="w-3.5 h-3.5" />, label: 'Paid',      cls: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' },
  pending:   { icon: <Clock className="w-3.5 h-3.5" />,        label: 'Pending',   cls: 'bg-amber-500/15 text-amber-400 border border-amber-500/30' },
  cancelled: { icon: <XCircle className="w-3.5 h-3.5" />,      label: 'Cancelled', cls: 'bg-red-500/15 text-red-400 border border-red-500/30' },
  hold:      { icon: <PauseCircle className="w-3.5 h-3.5" />,  label: 'Hold',      cls: 'bg-zinc-500/15 text-zinc-400 border border-zinc-800' },
};

const paymentLabel: Record<string, { icon: React.ReactNode; label: string }> = {
  cash:   { icon: <Banknote className="w-3.5 h-3.5" />,   label: 'Cash' },
  upi:    { icon: <Smartphone className="w-3.5 h-3.5" />, label: 'UPI' },
  card:   { icon: <CreditCard className="w-3.5 h-3.5" />, label: 'Card' },
  credit: { icon: <Receipt className="w-3.5 h-3.5" />,    label: 'Credit' },
  split:  { icon: <CreditCard className="w-3.5 h-3.5" />, label: 'Split' },
};

// ── Purchase History Panel ─────────────────────────────────────────────────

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

function BillRow({ bill }: { bill: Bill }) {
  const [open, setOpen] = useState(false);
  const sc = statusCfg[bill.status] ?? statusCfg.hold!;
  const pm = paymentLabel[bill.paymentMode] ?? { icon: <CreditCard className="w-3.5 h-3.5" />, label: bill.paymentMode };

  return (
    <div className="border border-zinc-800 rounded-xl overflow-hidden">
      {/* Row header */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-zinc-800/50 transition-colors text-left"
      >
        <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0">
          <ShoppingBag className="w-4 h-4 text-amber-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-mono font-medium text-zinc-100 truncate">{bill.billNumber}</p>
          <p className="text-xs text-zinc-500 flex items-center gap-1.5 mt-0.5">
            <Calendar className="w-3 h-3" />
            {fmtDate(bill.createdAt)} · {fmtTime(bill.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${sc.cls}`}>
            {sc.icon}{sc.label}
          </span>
          <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400`}>
            {pm.icon}{pm.label}
          </span>
          <span className="text-sm font-bold text-zinc-100 w-20 text-right">₹{fmt(bill.grandTotal)}</span>
          {open ? <ChevronUp className="w-4 h-4 text-zinc-500" /> : <ChevronDown className="w-4 h-4 text-zinc-500" />}
        </div>
      </button>

      {/* Expanded details */}
      {open && (
        <div className="border-t border-zinc-800 bg-zinc-900/50 px-4 py-3 space-y-3">
          {/* Items */}
          <div>
            <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Package className="w-3 h-3" /> Items
            </p>
            <div className="space-y-1">
              {bill.items.map((item, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-300 font-medium">{item.productName}</span>
                    <span className="text-xs text-zinc-600">× {item.quantity}</span>
                    {item.discount > 0 && (
                      <span className="text-xs text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded">
                        -{item.discount}%
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-zinc-300">₹{fmt(item.amount)}</span>
                    <span className="text-xs text-zinc-600 ml-2">@₹{item.unitPrice}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="border-t border-zinc-800 pt-3 space-y-1">
            <div className="flex justify-between text-xs text-zinc-500">
              <span>Subtotal</span>
              <span>₹{fmt(bill.subtotal)}</span>
            </div>
            {bill.discountAmount > 0 && (
              <div className="flex justify-between text-xs text-emerald-400">
                <span>Discount</span>
                <span>-₹{fmt(bill.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-xs text-zinc-500">
              <span>GST</span>
              <span>₹{fmt(bill.taxAmount)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-zinc-100 pt-1 border-t border-zinc-800">
              <span>Grand Total</span>
              <span>₹{fmt(bill.grandTotal)}</span>
            </div>
          </div>

          {bill.notes && (
            <p className="text-xs text-zinc-500 italic border-t border-zinc-800 pt-2">Note: {bill.notes}</p>
          )}
        </div>
      )}
    </div>
  );
}

function PurchaseHistoryPanel({
  customer,
  onClose,
}: {
  customer: Customer;
  onClose: () => void;
}) {
  const { data: bills, isLoading } = useGetCustomerBills(customer.id, {
    query: {
      enabled: true,
      queryKey: ['customerBills', customer.id],
    },
  });

  const billList = (bills ?? []) as Bill[];
  const totalSpend = billList.reduce((s, b) => s + b.grandTotal, 0);
  const paidCount = billList.filter(b => b.status === 'paid').length;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Slide-over panel */}
      <div className="fixed right-0 top-0 h-full w-full max-w-lg bg-[#0d0d10] border-l border-zinc-800 z-50 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-amber-500/20 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100">{customer.name}</h2>
              <p className="text-xs text-zinc-500">{customer.phone}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4 text-zinc-400" />
          </button>
        </div>

        {/* Summary strip */}
        <div className="grid grid-cols-3 divide-x divide-zinc-800 border-b border-zinc-800 flex-shrink-0">
          <div className="px-4 py-3 text-center">
            <p className="text-xs text-zinc-500 mb-0.5">Total Spend</p>
            <p className="text-sm font-bold text-zinc-100">₹{fmt(totalSpend)}</p>
          </div>
          <div className="px-4 py-3 text-center">
            <p className="text-xs text-zinc-500 mb-0.5">Total Bills</p>
            <p className="text-sm font-bold text-zinc-100">{billList.length}</p>
          </div>
          <div className="px-4 py-3 text-center">
            <p className="text-xs text-zinc-500 mb-0.5">Paid Bills</p>
            <p className="text-sm font-bold text-emerald-400">{paidCount}</p>
          </div>
        </div>

        {/* Bill list */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
          {isLoading && (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-16 bg-zinc-800/50 rounded-xl animate-pulse" />
              ))}
            </div>
          )}

          {!isLoading && billList.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-14 h-14 rounded-2xl bg-zinc-800 flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6 text-zinc-600" />
              </div>
              <p className="text-zinc-400 font-medium">No purchase history</p>
              <p className="text-xs text-zinc-600 mt-1">Bills will appear here once created</p>
            </div>
          )}

          {!isLoading && billList.length > 0 && (
            <>
              <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-1.5 mb-3">
                <TrendingUp className="w-3 h-3" /> {billList.length} bill{billList.length !== 1 ? 's' : ''} · click any to expand
              </p>
              {billList.map(bill => (
                <BillRow key={bill.id} bill={bill} />
              ))}
            </>
          )}
        </div>
      </div>
    </>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────

export default function Customers() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [historyCustomer, setHistoryCustomer] = useState<Customer | null>(null);

  const { data: customersData, isLoading } = useGetCustomers({ search });

  const createMutation = useCreateCustomer({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Customer created successfully' });
        queryClient.invalidateQueries({ queryKey: getGetCustomersQueryKey() });
        setIsDialogOpen(false);
      },
    },
  });

  const updateMutation = useUpdateCustomer({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Customer updated successfully' });
        queryClient.invalidateQueries({ queryKey: getGetCustomersQueryKey() });
        setIsDialogOpen(false);
        setEditingCustomer(null);
      },
    },
  });

  const deleteMutation = useDeleteCustomer({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Customer deleted successfully' });
        queryClient.invalidateQueries({ queryKey: getGetCustomersQueryKey() });
      },
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const customerData: CustomerInput = {
      name: formData.get('name') as string,
      phone: formData.get('phone') as string,
      email: (formData.get('email') as string) || undefined,
      gstNumber: (formData.get('gstNumber') as string) || undefined,
      address: (formData.get('address') as string) || undefined,
    };
    if (editingCustomer) {
      updateMutation.mutate({ id: editingCustomer.id, data: customerData });
    } else {
      createMutation.mutate({ data: customerData });
    }
  };

  const handleEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setIsDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this customer?')) {
      deleteMutation.mutate({ id });
    }
  };

  return (
    <div className="p-8 space-y-6">
      {/* History panel */}
      {historyCustomer && (
        <PurchaseHistoryPanel
          customer={historyCustomer}
          onClose={() => setHistoryCustomer(null)}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2">Customer Directory</h1>
          <p className="text-muted-foreground">Manage your customer relationships</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) setEditingCustomer(null);
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="button-add-customer">
              <Plus className="w-4 h-4" />
              Add Customer
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingCustomer ? 'Edit Customer' : 'Add New Customer'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" name="name" required defaultValue={editingCustomer?.name} data-testid="input-name" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" name="phone" required defaultValue={editingCustomer?.phone} data-testid="input-phone" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email (Optional)</Label>
                  <Input id="email" name="email" type="email" defaultValue={editingCustomer?.email || ''} data-testid="input-email" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gstNumber">GST Number (Optional)</Label>
                  <Input id="gstNumber" name="gstNumber" defaultValue={editingCustomer?.gstNumber || ''} data-testid="input-gst" />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label htmlFor="address">Address (Optional)</Label>
                  <Input id="address" name="address" defaultValue={editingCustomer?.address || ''} data-testid="input-address" />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => { setIsDialogOpen(false); setEditingCustomer(null); }}>
                  Cancel
                </Button>
                <Button type="submit" data-testid="button-save-customer">
                  {editingCustomer ? 'Update' : 'Create'} Customer
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search customers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
          data-testid="input-search-customers"
        />
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-64 bg-muted/50 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {customersData?.customers.map((customer) => (
            <Card
              key={customer.id}
              className="p-6 rounded-2xl hover:shadow-lg transition-shadow"
              data-testid={`customer-card-${customer.id}`}
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold mb-1">{customer.name}</h3>
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    {customer.phone}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => handleEdit(customer)} data-testid={`button-edit-${customer.id}`}>
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleDelete(customer.id)} data-testid={`button-delete-${customer.id}`}>
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2 text-sm mb-4">
                {customer.email && (
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="w-4 h-4" />{customer.email}
                  </p>
                )}
                {customer.address && (
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <MapPin className="w-4 h-4" />{customer.address}
                  </p>
                )}
              </div>

              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Purchases</span>
                  <span className="font-semibold">₹{customer.totalPurchases.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Bills</span>
                  <span className="font-semibold">{customer.totalBills}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Outstanding</span>
                  <span className="font-semibold text-red-600">₹{customer.outstandingAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Loyalty Points</span>
                  <span className="font-semibold text-green-600">{customer.loyaltyPoints}</span>
                </div>
              </div>

              <Button
                variant="outline"
                className="w-full mt-4 gap-2"
                onClick={() => setHistoryCustomer(customer)}
                data-testid={`button-view-bills-${customer.id}`}
              >
                <ShoppingBag className="w-4 h-4" />
                View Purchase History
              </Button>
            </Card>
          ))}
        </div>
      )}

      {customersData && customersData.customers.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No customers found</p>
        </div>
      )}
    </div>
  );
}
