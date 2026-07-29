import { 
  useGetDashboardStats, 
  useGetSalesChart, 
  useGetTopProducts, 
  useGetPaymentBreakdown,
  useGetRecentBills,
  useGetLowStockProducts,
  useGetMonthlyGrowth,
} from '@workspace/api-client-react';
import { StatCard } from '@/components/ui/stat-card';
import { 
  DollarSign, 
  FileText, 
  TrendingUp, 
  ShoppingCart, 
  Users, 
  Package, 
  AlertTriangle 
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from 'recharts';
import { StatusBadge } from '@/components/ui/status-badge';
import { Card } from '@/components/ui/card';
import { motion } from 'framer-motion';

const COLORS = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#7C3AED'];

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: salesChart, isLoading: salesLoading } = useGetSalesChart();
  const { data: topProducts, isLoading: productsLoading } = useGetTopProducts();
  const { data: paymentBreakdown, isLoading: paymentLoading } = useGetPaymentBreakdown();
  const { data: recentBills, isLoading: billsLoading } = useGetRecentBills();
  const { data: lowStock, isLoading: lowStockLoading } = useGetLowStockProducts();
  const { data: monthlyGrowth, isLoading: growthLoading } = useGetMonthlyGrowth();

  if (statsLoading) {
    return (
      <div className="p-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-32 bg-muted/50 rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const pieData = paymentBreakdown ? [
    { name: 'Cash', value: paymentBreakdown.cash },
    { name: 'UPI', value: paymentBreakdown.upi },
    { name: 'Card', value: paymentBreakdown.card },
    { name: 'Credit', value: paymentBreakdown.credit },
    { name: 'Wholesale', value: paymentBreakdown.wholesale },
  ] : [];

  return (
    <div className="p-8 space-y-8">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-4xl font-bold mb-2">Business Command Center</h1>
        <p className="text-muted-foreground">Real-time overview of your operations</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Today's Revenue"
          value={stats?.todayRevenue || 0}
          subtitle={`${stats?.todayBills || 0} bills`}
          icon={DollarSign}
          format="currency"
          accentColor="border-primary"
          index={0}
        />
        <StatCard
          title="Monthly Revenue"
          value={stats?.monthlyRevenue || 0}
          trend={stats?.revenueGrowth}
          icon={TrendingUp}
          format="currency"
          accentColor="border-green-500"
          index={1}
        />
        <StatCard
          title="Total Customers"
          value={stats?.totalCustomers || 0}
          icon={Users}
          accentColor="border-accent"
          index={2}
        />
        <StatCard
          title="Stock Value"
          value={stats?.stockValue || 0}
          subtitle={`${stats?.lowStockCount || 0} low stock`}
          icon={Package}
          format="currency"
          accentColor="border-amber-500"
          index={3}
        />
        <StatCard
          title="Monthly Profit"
          value={stats?.monthlyProfit || 0}
          trend={stats?.profitGrowth}
          icon={TrendingUp}
          format="currency"
          accentColor="border-green-500"
          index={4}
        />
        <StatCard
          title="Pending Orders"
          value={stats?.pendingOrders || 0}
          icon={ShoppingCart}
          accentColor="border-amber-500"
          index={5}
        />
        <StatCard
          title="Total Expenses"
          value={stats?.totalExpenses || 0}
          icon={FileText}
          format="currency"
          accentColor="border-red-500"
          index={6}
        />
        <StatCard
          title="Pending Payments"
          value={stats?.pendingPayments || 0}
          icon={AlertTriangle}
          format="currency"
          accentColor="border-red-500"
          index={7}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 rounded-2xl">
          <h2 className="text-xl font-bold mb-4">Sales Timeline (30 Days)</h2>
          {salesLoading ? (
            <div className="h-80 bg-muted/50 rounded-lg animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={salesChart || []}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" stroke="#9ca3af" fontSize={12} />
                <YAxis stroke="#9ca3af" fontSize={12} />
                <Tooltip />
                <Area 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="#2563EB" 
                  fillOpacity={1} 
                  fill="url(#colorRevenue)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card className="p-6 rounded-2xl">
          <h2 className="text-xl font-bold mb-4">Monthly Growth</h2>
          {growthLoading ? (
            <div className="h-80 bg-muted/50 rounded-lg animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyGrowth || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} />
                <YAxis stroke="#9ca3af" fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="revenue" fill="#2563EB" name="Revenue" radius={[8, 8, 0, 0]} />
                <Bar dataKey="profit" fill="#10B981" name="Profit" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 rounded-2xl">
          <h2 className="text-xl font-bold mb-4">Payment Methods</h2>
          {paymentLoading ? (
            <div className="h-64 bg-muted/50 rounded-lg animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => entry.name}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card className="p-6 rounded-2xl lg:col-span-2">
          <h2 className="text-xl font-bold mb-4">Top Products</h2>
          {productsLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-muted/50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {topProducts?.slice(0, 5).map((product, idx) => (
                <div 
                  key={product.id} 
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold">
                      {idx + 1}
                    </div>
                    <div>
                      <p className="font-semibold">{product.name}</p>
                      <p className="text-sm text-muted-foreground">{product.category}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">₹{product.revenue.toLocaleString('en-IN')}</p>
                    <p className="text-sm text-muted-foreground">{product.totalSold} units</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 rounded-2xl">
          <h2 className="text-xl font-bold mb-4">Recent Bills</h2>
          {billsLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-muted/50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {recentBills?.slice(0, 5).map((bill) => (
                <div 
                  key={bill.id} 
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/30"
                  data-testid={`bill-${bill.id}`}
                >
                  <div>
                    <p className="font-semibold">{bill.billNumber}</p>
                    <p className="text-sm text-muted-foreground">{bill.customerName || 'Walk-in'}</p>
                  </div>
                  <div className="text-right flex items-center gap-3">
                    <div>
                      <p className="font-bold">₹{bill.grandTotal.toLocaleString('en-IN')}</p>
                      <p className="text-xs text-muted-foreground">{new Date(bill.createdAt).toLocaleDateString()}</p>
                    </div>
                    <StatusBadge status={bill.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6 rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">Low Stock Alerts</h2>
            <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-sm font-semibold">
              {lowStock?.length || 0} Items
            </span>
          </div>
          {lowStockLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-muted/50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {lowStock?.map((product) => (
                <div 
                  key={product.id} 
                  className="flex items-center justify-between p-3 rounded-lg bg-red-50 border border-red-200"
                  data-testid={`low-stock-${product.id}`}
                >
                  <div>
                    <p className="font-semibold">{product.name}</p>
                    <p className="text-sm text-muted-foreground">{product.category}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-red-700">{product.stock} {product.unit}</p>
                    <p className="text-xs text-muted-foreground">Min: {product.minStock}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
