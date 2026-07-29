import { useState } from 'react';
import { 
  useGetInventory, 
  useGetInventoryStats,
  useAdjustStock,
  getGetInventoryQueryKey,
  getGetInventoryStatsQueryKey,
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
import { StatusBadge } from '@/components/ui/status-badge';
import { StatCard } from '@/components/ui/stat-card';
import { Search, Package, TrendingUp, AlertTriangle, XCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

export default function Inventory() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<number | null>(null);

  const { data: inventory, isLoading } = useGetInventory({ search, category: categoryFilter || undefined });
  const { data: stats, isLoading: statsLoading } = useGetInventoryStats();

  const adjustStockMutation = useAdjustStock({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Stock adjusted successfully' });
        queryClient.invalidateQueries({ queryKey: getGetInventoryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetInventoryStatsQueryKey() });
        setIsDialogOpen(false);
        setSelectedProduct(null);
      },
    },
  });

  const handleAdjustStock = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedProduct) return;

    const formData = new FormData(e.currentTarget);
    adjustStockMutation.mutate({
      data: {
        productId: selectedProduct,
        adjustment: Number(formData.get('adjustment')),
        reason: formData.get('reason') as string,
      },
    });
  };

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-4xl font-bold mb-2">Inventory Management</h1>
        <p className="text-muted-foreground">Monitor and manage stock levels</p>
      </div>

      {statsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-32 bg-muted/50 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <StatCard
            title="Total Products"
            value={stats?.totalProducts || 0}
            icon={Package}
            accentColor="border-primary"
          />
          <StatCard
            title="Stock Value"
            value={stats?.totalStockValue || 0}
            format="currency"
            icon={TrendingUp}
            accentColor="border-green-500"
          />
          <StatCard
            title="Low Stock Items"
            value={stats?.lowStockCount || 0}
            icon={AlertTriangle}
            accentColor="border-amber-500"
          />
          <StatCard
            title="Out of Stock"
            value={stats?.outOfStockCount || 0}
            icon={XCircle}
            accentColor="border-red-500"
          />
          <StatCard
            title="Fast Moving"
            value={stats?.fastMovingCount || 0}
            icon={TrendingUp}
            accentColor="border-green-500"
          />
          <StatCard
            title="Dead Stock"
            value={stats?.deadStockCount || 0}
            icon={Package}
            accentColor="border-gray-500"
          />
        </div>
      )}

      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search inventory..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
            data-testid="input-search-inventory"
          />
        </div>
        <Input
          placeholder="Category filter..."
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-64"
          data-testid="input-category-filter"
        />
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-20 bg-muted/50 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold">Product</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold">Category</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold">Stock</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold">Min Stock</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold">Value</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold">Status</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold">Last Updated</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {inventory?.map((item) => (
                  <tr 
                    key={item.id} 
                    className="hover:bg-muted/30 transition-colors"
                    data-testid={`inventory-row-${item.id}`}
                  >
                    <td className="px-6 py-4 font-semibold">{item.productName}</td>
                    <td className="px-6 py-4 text-sm">{item.category}</td>
                    <td className="px-6 py-4">
                      <span className={item.stock <= item.minStock ? 'text-red-600 font-bold' : 'font-semibold'}>
                        {item.stock} {item.unit}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">{item.minStock} {item.unit}</td>
                    <td className="px-6 py-4 font-semibold">₹{item.stockValue.toLocaleString('en-IN')}</td>
                    <td className="px-6 py-4">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {new Date(item.lastUpdated).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Dialog open={isDialogOpen && selectedProduct === item.productId} onOpenChange={(open) => {
                        setIsDialogOpen(open);
                        if (!open) setSelectedProduct(null);
                      }}>
                        <DialogTrigger asChild>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedProduct(item.productId);
                              setIsDialogOpen(true);
                            }}
                            data-testid={`button-adjust-${item.id}`}
                          >
                            Adjust Stock
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Adjust Stock - {item.productName}</DialogTitle>
                          </DialogHeader>
                          <form onSubmit={handleAdjustStock} className="space-y-4">
                            <div className="space-y-2">
                              <Label htmlFor="adjustment">Adjustment Quantity</Label>
                              <Input 
                                id="adjustment" 
                                name="adjustment" 
                                type="number" 
                                required 
                                placeholder="Positive to add, negative to subtract"
                                data-testid="input-adjustment"
                              />
                              <p className="text-xs text-muted-foreground">
                                Current stock: {item.stock} {item.unit}
                              </p>
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="reason">Reason</Label>
                              <Input 
                                id="reason" 
                                name="reason" 
                                required 
                                placeholder="e.g., Damaged goods, New purchase"
                                data-testid="input-reason"
                              />
                            </div>
                            <div className="flex justify-end gap-2">
                              <Button 
                                type="button" 
                                variant="outline" 
                                onClick={() => {
                                  setIsDialogOpen(false);
                                  setSelectedProduct(null);
                                }}
                              >
                                Cancel
                              </Button>
                              <Button type="submit" data-testid="button-save-adjustment">
                                Save Adjustment
                              </Button>
                            </div>
                          </form>
                        </DialogContent>
                      </Dialog>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
