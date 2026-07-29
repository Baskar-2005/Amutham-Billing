import { useState } from 'react';
import {
  useGetSuppliers,
  useCreateSupplier,
  useUpdateSupplier,
  useDeleteSupplier,
  getGetSuppliersQueryKey,
} from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import { Card } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Search, Plus, Edit, Trash2, Phone, Mail, MapPin, Star, Building2, TrendingUp, AlertCircle, Users } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import type { Supplier, SupplierInput } from '@workspace/api-client-react';

type SortKey = 'name' | 'purchases' | 'outstanding' | 'rating';

function SupplierAvatar({ name }: { name: string }) {
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const hue = (name.charCodeAt(0) * 37 + name.charCodeAt(1 % name.length) * 13) % 360;
  return (
    <div
      className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg shrink-0"
      style={{ background: `hsl(${hue},60%,45%)` }}
    >
      {initials}
    </div>
  );
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(s => (
        <Star
          key={s}
          className={`w-3.5 h-3.5 ${s <= Math.round(rating) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'}`}
        />
      ))}
      <span className="text-xs text-muted-foreground ml-1">{rating}/5</span>
    </div>
  );
}

export default function Suppliers() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortKey>('name');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [deletingSupplier, setDeletingSupplier] = useState<Supplier | null>(null);

  const { data: suppliers = [], isLoading } = useGetSuppliers({ search });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getGetSuppliersQueryKey() });

  const createMutation = useCreateSupplier({
    mutation: {
      onSuccess: () => { toast({ title: 'Supplier added' }); invalidate(); setIsFormOpen(false); },
      onError:   () => toast({ title: 'Failed to add supplier', variant: 'destructive' }),
    },
  });

  const updateMutation = useUpdateSupplier({
    mutation: {
      onSuccess: () => { toast({ title: 'Supplier updated' }); invalidate(); setIsFormOpen(false); setEditingSupplier(null); },
      onError:   () => toast({ title: 'Failed to update supplier', variant: 'destructive' }),
    },
  });

  const deleteMutation = useDeleteSupplier({
    mutation: {
      onSuccess: () => { toast({ title: 'Supplier removed' }); invalidate(); setDeletingSupplier(null); },
      onError:   () => toast({ title: 'Failed to delete supplier', variant: 'destructive' }),
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data: SupplierInput = {
      name:          fd.get('name') as string,
      phone:         fd.get('phone') as string,
      contactPerson: (fd.get('contactPerson') as string) || undefined,
      email:         (fd.get('email') as string) || undefined,
      gstNumber:     (fd.get('gstNumber') as string) || undefined,
      address:       (fd.get('address') as string) || undefined,
    };
    if (editingSupplier) {
      updateMutation.mutate({ id: editingSupplier.id, data });
    } else {
      createMutation.mutate({ data });
    }
  };

  const sorted = [...suppliers].sort((a, b) => {
    if (sort === 'name')        return a.name.localeCompare(b.name);
    if (sort === 'purchases')   return b.totalPurchases - a.totalPurchases;
    if (sort === 'outstanding') return b.outstandingPayment - a.outstandingPayment;
    if (sort === 'rating')      return b.rating - a.rating;
    return 0;
  });

  const totalPurchases    = suppliers.reduce((s, x) => s + x.totalPurchases, 0);
  const totalOutstanding  = suppliers.reduce((s, x) => s + x.outstandingPayment, 0);
  const avgRating         = suppliers.length ? suppliers.reduce((s, x) => s + x.rating, 0) / suppliers.length : 0;

  return (
    <div className="p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Supplier Management</h1>
          <p className="text-muted-foreground mt-1">Manage your supplier relationships</p>
        </div>
        <Button className="gap-2" onClick={() => { setEditingSupplier(null); setIsFormOpen(true); }} data-testid="button-add-supplier">
          <Plus className="w-4 h-4" />
          Add Supplier
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Suppliers"    value={suppliers.length}  icon={Users}      iconBg="bg-blue-50"   iconColor="text-blue-600"   format="number" />
        <StatCard title="Total Purchases"    value={totalPurchases}    icon={TrendingUp}  iconBg="bg-green-50"  iconColor="text-green-600"  format="currency" />
        <StatCard title="Outstanding"        value={totalOutstanding}  icon={AlertCircle} iconBg="bg-red-50"    iconColor="text-red-600"    format="currency" />
        <StatCard title="Avg Rating"         value={avgRating.toFixed(1)} icon={Star}    iconBg="bg-amber-50"  iconColor="text-amber-600"  format="number" />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search suppliers…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-10"
            data-testid="input-search-suppliers"
          />
        </div>
        <Select value={sort} onValueChange={v => setSort(v as SortKey)}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="name">Sort: Name</SelectItem>
            <SelectItem value="purchases">Sort: Purchases ↓</SelectItem>
            <SelectItem value="outstanding">Sort: Outstanding ↓</SelectItem>
            <SelectItem value="rating">Sort: Rating ↓</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => <div key={i} className="h-64 bg-muted/50 rounded-2xl animate-pulse" />)}
        </div>
      ) : sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 rounded-2xl border border-dashed border-border text-center">
          <Building2 className="w-12 h-12 text-muted-foreground/40 mb-4" />
          <p className="text-lg font-semibold text-muted-foreground">No suppliers yet</p>
          <p className="text-sm text-muted-foreground/60 mt-1">Add your first supplier to get started.</p>
          <Button className="mt-4 gap-2" onClick={() => setIsFormOpen(true)}>
            <Plus className="w-4 h-4" /> Add Supplier
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sorted.map(supplier => (
            <Card key={supplier.id} className="p-5 rounded-2xl hover:shadow-md transition-all border border-border group">
              {/* Card header */}
              <div className="flex items-start gap-3 mb-4">
                <SupplierAvatar name={supplier.name} />
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-base leading-tight truncate">{supplier.name}</h3>
                  {supplier.contactPerson && (
                    <p className="text-sm text-muted-foreground truncate">{supplier.contactPerson}</p>
                  )}
                  <StarRating rating={supplier.rating} />
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    onClick={() => { setEditingSupplier(supplier); setIsFormOpen(true); }}
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                    onClick={() => setDeletingSupplier(supplier)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              {/* Contact info */}
              <div className="space-y-1.5 mb-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>{supplier.phone}</span>
                </div>
                {supplier.email && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{supplier.email}</span>
                  </div>
                )}
                {supplier.address && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{supplier.address}</span>
                  </div>
                )}
                {supplier.gstNumber && (
                  <div className="text-xs text-muted-foreground font-mono bg-muted/50 px-2 py-1 rounded">
                    GST: {supplier.gstNumber}
                  </div>
                )}
              </div>

              {/* Financials */}
              <div className="border-t border-border pt-4 grid grid-cols-2 gap-3">
                <div className="bg-green-50 dark:bg-green-950/20 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground mb-0.5">Total Purchases</p>
                  <p className="font-bold text-sm text-green-700 dark:text-green-400">
                    ₹{supplier.totalPurchases.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className={`rounded-xl p-3 text-center ${supplier.outstandingPayment > 0 ? 'bg-red-50 dark:bg-red-950/20' : 'bg-muted/40'}`}>
                  <p className="text-xs text-muted-foreground mb-0.5">Outstanding</p>
                  <p className={`font-bold text-sm ${supplier.outstandingPayment > 0 ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground'}`}>
                    ₹{supplier.outstandingPayment.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Dialog */}
      <Dialog open={isFormOpen} onOpenChange={(open) => { setIsFormOpen(open); if (!open) setEditingSupplier(null); }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingSupplier ? 'Edit Supplier' : 'Add New Supplier'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Supplier Name *</Label>
                <Input id="name" name="name" required defaultValue={editingSupplier?.name} placeholder="Sri Kaliswari Fireworks" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactPerson">Contact Person</Label>
                <Input id="contactPerson" name="contactPerson" defaultValue={editingSupplier?.contactPerson || ''} placeholder="Karthik" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone *</Label>
                <Input id="phone" name="phone" required defaultValue={editingSupplier?.phone} placeholder="9843001122" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" defaultValue={editingSupplier?.email || ''} placeholder="contact@supplier.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gstNumber">GST Number</Label>
                <Input id="gstNumber" name="gstNumber" defaultValue={editingSupplier?.gstNumber || ''} placeholder="33XXXXX1234X1ZX" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input id="address" name="address" defaultValue={editingSupplier?.address || ''} placeholder="Sivakasi Main Rd" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => { setIsFormOpen(false); setEditingSupplier(null); }}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {editingSupplier ? 'Update Supplier' : 'Add Supplier'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deletingSupplier} onOpenChange={open => { if (!open) setDeletingSupplier(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Supplier?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove <strong>{deletingSupplier?.name}</strong> and all associated data. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={() => deletingSupplier && deleteMutation.mutate({ id: deletingSupplier.id })}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
