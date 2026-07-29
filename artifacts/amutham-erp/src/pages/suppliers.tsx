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
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { Card } from '@/components/ui/card';
import { Search, Plus, Edit, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import type { Supplier, SupplierInput } from '@workspace/api-client-react';

export default function Suppliers() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

  const { data: suppliers, isLoading } = useGetSuppliers({ search });

  const createMutation = useCreateSupplier({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Supplier created successfully' });
        queryClient.invalidateQueries({ queryKey: getGetSuppliersQueryKey() });
        setIsDialogOpen(false);
      },
    },
  });

  const updateMutation = useUpdateSupplier({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Supplier updated successfully' });
        queryClient.invalidateQueries({ queryKey: getGetSuppliersQueryKey() });
        setIsDialogOpen(false);
        setEditingSupplier(null);
      },
    },
  });

  const deleteMutation = useDeleteSupplier({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Supplier deleted successfully' });
        queryClient.invalidateQueries({ queryKey: getGetSuppliersQueryKey() });
      },
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const supplierData: SupplierInput = {
      name: formData.get('name') as string,
      phone: formData.get('phone') as string,
      contactPerson: formData.get('contactPerson') as string || undefined,
      email: formData.get('email') as string || undefined,
      gstNumber: formData.get('gstNumber') as string || undefined,
      address: formData.get('address') as string || undefined,
    };

    if (editingSupplier) {
      updateMutation.mutate({ id: editingSupplier.id, data: supplierData });
    } else {
      createMutation.mutate({ data: supplierData });
    }
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2">Supplier Management</h1>
          <p className="text-muted-foreground">Manage your supplier relationships</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) setEditingSupplier(null);
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="button-add-supplier">
              <Plus className="w-4 h-4" />
              Add Supplier
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingSupplier ? 'Edit Supplier' : 'Add New Supplier'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Supplier Name</Label>
                  <Input id="name" name="name" required defaultValue={editingSupplier?.name} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contactPerson">Contact Person</Label>
                  <Input id="contactPerson" name="contactPerson" defaultValue={editingSupplier?.contactPerson || ''} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" name="phone" required defaultValue={editingSupplier?.phone} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" defaultValue={editingSupplier?.email || ''} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gstNumber">GST Number</Label>
                  <Input id="gstNumber" name="gstNumber" defaultValue={editingSupplier?.gstNumber || ''} />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label htmlFor="address">Address</Label>
                  <Input id="address" name="address" defaultValue={editingSupplier?.address || ''} />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => { setIsDialogOpen(false); setEditingSupplier(null); }}>
                  Cancel
                </Button>
                <Button type="submit">{editingSupplier ? 'Update' : 'Create'} Supplier</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search suppliers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
          data-testid="input-search-suppliers"
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-64 bg-muted/50 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {suppliers?.map((supplier) => (
            <Card key={supplier.id} className="p-6 rounded-2xl hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold mb-1">{supplier.name}</h3>
                  {supplier.contactPerson && (
                    <p className="text-sm text-muted-foreground">{supplier.contactPerson}</p>
                  )}
                </div>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => { setEditingSupplier(supplier); setIsDialogOpen(true); }}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => { if (confirm('Delete supplier?')) deleteMutation.mutate({ id: supplier.id }); }}
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2 text-sm mb-4">
                <p className="text-muted-foreground">{supplier.phone}</p>
                {supplier.email && <p className="text-muted-foreground">{supplier.email}</p>}
                {supplier.address && <p className="text-muted-foreground">{supplier.address}</p>}
              </div>

              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Purchases</span>
                  <span className="font-semibold">₹{supplier.totalPurchases.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Outstanding Payment</span>
                  <span className="font-semibold text-red-600">₹{supplier.outstandingPayment.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Rating</span>
                  <span className="font-semibold">{supplier.rating}/5</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
