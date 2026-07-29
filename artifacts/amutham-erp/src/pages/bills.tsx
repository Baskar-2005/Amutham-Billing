import { useState } from 'react';
import { useGetBills, useGetBillStats } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusBadge } from '@/components/ui/status-badge';
import { StatCard } from '@/components/ui/stat-card';
import { Search, FileText, DollarSign, AlertCircle } from 'lucide-react';

export default function Bills() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const { data: billsData, isLoading } = useGetBills({ search, status: statusFilter || undefined });
  const { data: stats, isLoading: statsLoading } = useGetBillStats();

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-4xl font-bold mb-2">Bills History</h1>
        <p className="text-muted-foreground">Track and manage all billing records</p>
      </div>

      {!statsLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard title="Today's Bills" value={stats?.todayCount || 0} icon={FileText} accentColor="border-primary" />
          <StatCard title="Today's Revenue" value={stats?.todayRevenue || 0} format="currency" icon={DollarSign} accentColor="border-green-500" />
          <StatCard title="Pending Bills" value={stats?.pendingCount || 0} icon={AlertCircle} accentColor="border-amber-500" />
          <StatCard title="Pending Amount" value={stats?.pendingAmount || 0} format="currency" icon={AlertCircle} accentColor="border-red-500" />
        </div>
      )}

      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search bills..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Status</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
            <SelectItem value="hold">Hold</SelectItem>
          </SelectContent>
        </Select>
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
                <th className="px-6 py-4 text-left text-sm font-semibold">Bill Number</th>
                <th className="px-6 py-4 text-left text-sm font-semibold">Customer</th>
                <th className="px-6 py-4 text-left text-sm font-semibold">Date</th>
                <th className="px-6 py-4 text-left text-sm font-semibold">Items</th>
                <th className="px-6 py-4 text-left text-sm font-semibold">Payment</th>
                <th className="px-6 py-4 text-left text-sm font-semibold">Amount</th>
                <th className="px-6 py-4 text-left text-sm font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {billsData?.bills.map((bill) => (
                <tr key={bill.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-6 py-4 font-semibold">{bill.billNumber}</td>
                  <td className="px-6 py-4">
                    <div>
                      <p className="font-semibold">{bill.customerName || 'Walk-in'}</p>
                      {bill.customerPhone && <p className="text-xs text-muted-foreground">{bill.customerPhone}</p>}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm">{new Date(bill.createdAt).toLocaleDateString()}</td>
                  <td className="px-6 py-4 text-sm">{bill.items.length} items</td>
                  <td className="px-6 py-4 text-sm uppercase">{bill.paymentMode}</td>
                  <td className="px-6 py-4 font-bold">₹{bill.grandTotal.toLocaleString('en-IN')}</td>
                  <td className="px-6 py-4"><StatusBadge status={bill.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
