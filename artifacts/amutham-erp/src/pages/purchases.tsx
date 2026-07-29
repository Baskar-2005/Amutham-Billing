import { useState } from 'react';
import { useGetPurchases } from '@workspace/api-client-react';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/ui/status-badge';
import { Search } from 'lucide-react';

export default function Purchases() {
  const [search, setSearch] = useState('');
  const { data: purchasesData, isLoading } = useGetPurchases({ search });

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-4xl font-bold mb-2">Purchase Management</h1>
        <p className="text-muted-foreground">Track supplier purchases and deliveries</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Search purchases..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-20 bg-muted/50 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold">Purchase #</th>
                <th className="px-6 py-4 text-left text-sm font-semibold">Supplier</th>
                <th className="px-6 py-4 text-left text-sm font-semibold">Date</th>
                <th className="px-6 py-4 text-left text-sm font-semibold">Items</th>
                <th className="px-6 py-4 text-left text-sm font-semibold">Amount</th>
                <th className="px-6 py-4 text-left text-sm font-semibold">Payment</th>
                <th className="px-6 py-4 text-left text-sm font-semibold">Delivery</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {purchasesData?.purchases.map((purchase) => (
                <tr key={purchase.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-6 py-4 font-semibold">{purchase.purchaseNumber}</td>
                  <td className="px-6 py-4">{purchase.supplierName}</td>
                  <td className="px-6 py-4 text-sm">{new Date(purchase.createdAt).toLocaleDateString()}</td>
                  <td className="px-6 py-4 text-sm">{purchase.items.length} items</td>
                  <td className="px-6 py-4 font-bold">₹{purchase.grandTotal.toLocaleString('en-IN')}</td>
                  <td className="px-6 py-4"><StatusBadge status={purchase.paymentStatus} /></td>
                  <td className="px-6 py-4"><StatusBadge status={purchase.deliveryStatus} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
