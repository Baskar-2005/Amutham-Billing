import { useState } from 'react';
import { useGetOrders, useUpdateOrder, getGetOrdersQueryKey } from '@workspace/api-client-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusBadge } from '@/components/ui/status-badge';
import { StatCard } from '@/components/ui/stat-card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Search, ShoppingCart, Clock, CheckCircle2, XCircle, TrendingUp, MoreVertical, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import type { Order } from '@workspace/api-client-react';

const TYPE_COLORS: Record<string, string> = {
  RETAIL: 'bg-blue-100 text-blue-700 border-blue-200',
  WHOLESALE: 'bg-purple-100 text-purple-700 border-purple-200',
};

export default function Orders() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const { data: ordersData, isLoading, refetch } = useGetOrders({
    search,
    status: statusFilter || undefined,
  });

  const updateMutation = useUpdateOrder({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Order status updated' });
        queryClient.invalidateQueries({ queryKey: getGetOrdersQueryKey() });
      },
      onError: () => toast({ title: 'Failed to update order', variant: 'destructive' }),
    },
  });

  const orders: Order[] = ordersData?.orders ?? [];
  const filtered = typeFilter ? orders.filter(o => o.type.toUpperCase() === typeFilter) : orders;

  const pending   = orders.filter(o => o.status === 'pending').length;
  const delivered = orders.filter(o => o.status === 'delivered').length;
  const cancelled = orders.filter(o => o.status === 'cancelled').length;
  const revenue   = orders.reduce((s, o) => s + o.grandTotal, 0);

  const handleStatusChange = (order: Order, status: string) => {
    updateMutation.mutate({ id: order.id, data: { status: status as 'pending' | 'delivered' | 'cancelled' } });
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Order Tracking</h1>
          <p className="text-muted-foreground mt-1">Monitor order fulfillment and delivery</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Orders"   value={orders.length}  icon={ShoppingCart} iconBg="bg-blue-50"   iconColor="text-blue-600"   format="number" />
        <StatCard title="Pending"        value={pending}        icon={Clock}        iconBg="bg-amber-50"  iconColor="text-amber-600"  format="number" />
        <StatCard title="Delivered"      value={delivered}      icon={CheckCircle2} iconBg="bg-green-50"  iconColor="text-green-600"  format="number" />
        <StatCard title="Total Revenue"  value={revenue}        icon={TrendingUp}   iconBg="bg-violet-50" iconColor="text-violet-600" format="currency" />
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
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Types</SelectItem>
            <SelectItem value="RETAIL">Retail</SelectItem>
            <SelectItem value="WHOLESALE">Wholesale</SelectItem>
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
          <p className="text-sm text-muted-foreground/60 mt-1">Try adjusting your search or filters.</p>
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
              <tbody className="divide-y divide-border">
                {filtered.map((order) => (
                  <tr key={order.id} className="hover:bg-muted/20 transition-colors group">
                    <td className="px-5 py-4">
                      <span className="font-mono text-sm font-semibold text-primary">{order.orderNumber}</span>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-sm">{order.customerName}</p>
                      <p className="text-xs text-muted-foreground">{order.customerPhone}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${TYPE_COLORS[order.type.toUpperCase()] ?? 'bg-gray-100 text-gray-700 border-gray-200'}`}>
                        {order.type.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm text-muted-foreground">
                      {new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1 text-sm">
                        <span className="font-semibold">{order.items.length}</span>
                        <span className="text-muted-foreground">items</span>
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-bold text-sm">₹{order.grandTotal.toLocaleString('en-IN')}</span>
                    </td>
                    <td className="px-5 py-4"><StatusBadge status={order.status} /></td>
                    <td className="px-5 py-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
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
                          {order.status !== 'cancelled' && (
                            <DropdownMenuItem onClick={() => handleStatusChange(order, 'cancelled')} className="text-red-600">
                              <XCircle className="w-4 h-4 mr-2" /> Cancel Order
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 bg-muted/30 border-t border-border flex items-center justify-between text-sm text-muted-foreground">
            <span>Showing {filtered.length} of {orders.length} orders</span>
            <span className="font-semibold text-foreground">
              Total: ₹{filtered.reduce((s, o) => s + o.grandTotal, 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
