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
  DialogTrigger 
} from '@/components/ui/dialog';
import { Card } from '@/components/ui/card';
import { Search, Plus, Edit, Trash2, Phone, Mail, MapPin } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import type { Customer, CustomerInput } from '@workspace/api-client-react';

export default function Customers() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

  const { data: customersData, isLoading } = useGetCustomers({ search });
  const { data: customerBills } = useGetCustomerBills(selectedCustomerId!, {
    query: {
      enabled: !!selectedCustomerId,
      queryKey: ['customerBills', selectedCustomerId],
    },
  });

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
      email: formData.get('email') as string || undefined,
      gstNumber: formData.get('gstNumber') as string || undefined,
      address: formData.get('address') as string || undefined,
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
                  <Input 
                    id="name" 
                    name="name" 
                    required 
                    defaultValue={editingCustomer?.name}
                    data-testid="input-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input 
                    id="phone" 
                    name="phone" 
                    required 
                    defaultValue={editingCustomer?.phone}
                    data-testid="input-phone"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email (Optional)</Label>
                  <Input 
                    id="email" 
                    name="email" 
                    type="email"
                    defaultValue={editingCustomer?.email || ''}
                    data-testid="input-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gstNumber">GST Number (Optional)</Label>
                  <Input 
                    id="gstNumber" 
                    name="gstNumber" 
                    defaultValue={editingCustomer?.gstNumber || ''}
                    data-testid="input-gst"
                  />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label htmlFor="address">Address (Optional)</Label>
                  <Input 
                    id="address" 
                    name="address" 
                    defaultValue={editingCustomer?.address || ''}
                    data-testid="input-address"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setIsDialogOpen(false);
                    setEditingCustomer(null);
                  }}
                >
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
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleEdit(customer)}
                    data-testid={`button-edit-${customer.id}`}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDelete(customer.id)}
                    data-testid={`button-delete-${customer.id}`}
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2 text-sm mb-4">
                {customer.email && (
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="w-4 h-4" />
                    {customer.email}
                  </p>
                )}
                {customer.address && (
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <MapPin className="w-4 h-4" />
                    {customer.address}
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
                className="w-full mt-4"
                onClick={() => setSelectedCustomerId(customer.id)}
                data-testid={`button-view-bills-${customer.id}`}
              >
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
