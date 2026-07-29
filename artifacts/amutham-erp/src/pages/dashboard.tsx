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
  IndianRupee,
  TrendingUp, 
  ShoppingCart, 
  Users, 
  Package, 
  AlertTriangle,
  FileText,
  Wallet,
  Calendar,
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

const PIE_COLORS = ['#2563EB', '#059669', '#F59E0B', '#EF4444', '#7C3AED'];

const CHART_TOOLTIP_STYLE = {
  backgroundColor: 'white',
  border: '1px solid #e4e7eb',
  borderRadius: '8px',
  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
  fontSize: '12px',
};

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
    </div>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: salesChart, isLoading: salesLoading } = useGetSalesChart();
  const { data: topProducts, isLoading: productsLoading } = useGetTopProducts();
  const { data: paymentBreakdown, isLoading: paymentLoading } = useGetPaymentBreakdown();
  const { data: recentBills, isLoading: billsLoading } = useGetRecentBills();
  const { data: lowStock, isLoading: lowStockLoading } = useGetLowStockProducts();
  const { data: monthlyGrowth, isLoading: growthLoading } = useGetMonthlyGrowth();

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  if (statsLoading) {
    return (
      <div className="p-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-28 bg-muted/50 rounded-xl animate-pulse" />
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
  ].filter(d => d.value > 0) : [];

  return (
    <div className="p-7 space-y-7 max-w-[1400px]">
      {/* Page header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex items-start justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            {today}
          </p>
        </div>
        <div className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
          <span className="text-xs font-medium text-amber-700">
            {stats?.lowStockCount || 0} low stock items
          </span>
        </div>
      </motion.div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Today's Revenue"
          value={stats?.todayRevenue || 0}
          subtitle={`${stats?.todayBills || 0} bills today`}
          icon={IndianRupee}
          format="currency"
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
          index={0}
        />
        <StatCard
          title="Monthly Revenue"
          value={stats?.monthlyRevenue || 0}
          trend={stats?.revenueGrowth}
          icon={TrendingUp}
          format="currency"
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
          index={1}
        />
        <StatCard
          title="Total Customers"
          value={stats?.totalCustomers || 0}
          icon={Users}
          iconBg="bg-violet-50"
          iconColor="text-violet-600"
          index={2}
        />
        <StatCard
          title="Stock Value"
          value={stats?.stockValue || 0}
          subtitle={`${stats?.lowStockCount || 0} low stock`}
          icon={Package}
          format="currency"
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
          index={3}
        />
        <StatCard
          title="Monthly Profit"
          value={stats?.monthlyProfit || 0}
          trend={stats?.profitGrowth}
          icon={TrendingUp}
          format="currency"
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
          index={4}
        />
        <StatCard
          title="Pending Orders"
          value={stats?.pendingOrders || 0}
          icon={ShoppingCart}
          iconBg="bg-orange-50"
          iconColor="text-orange-600"
          index={5}
        />
        <StatCard
          title="Total Expenses"
          value={stats?.totalExpenses || 0}
          icon={FileText}
          format="currency"
          iconBg="bg-red-50"
          iconColor="text-red-600"
          index={6}
        />
        <StatCard
          title="Pending Payments"
          value={stats?.pendingPayments || 0}
          icon={Wallet}
          format="currency"
          iconBg="bg-rose-50"
          iconColor="text-rose-600"
          index={7}
        />
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5 rounded-xl border border-border shadow-sm">
          <SectionHeader title="Sales Timeline" subtitle="Revenue over the last 30 days" />
          {salesLoading ? (
            <div className="h-64 bg-muted/50 rounded-lg animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={salesChart || []} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f3f5" vertical={false} />
                <XAxis dataKey="date" stroke="#9ca3af" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#2563EB"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorRevenue)"
                  name="Revenue (₹)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card className="p-5 rounded-xl border border-border shadow-sm">
          <SectionHeader title="Monthly Growth" subtitle="Revenue vs profit by month" />
          {growthLoading ? (
            <div className="h-64 bg-muted/50 rounded-lg animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={monthlyGrowth || []} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f3f5" vertical={false} />
                <XAxis dataKey="month" stroke="#9ca3af" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />
                <Bar dataKey="revenue" fill="#2563EB" name="Revenue" radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Bar dataKey="profit" fill="#059669" name="Profit" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="p-5 rounded-xl border border-border shadow-sm">
          <SectionHeader title="Payment Methods" />
          {paymentLoading ? (
            <div className="h-56 bg-muted/50 rounded-lg animate-pulse" />
          ) : pieData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-muted-foreground">
              No payment data yet
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2 justify-center">
                {pieData.map((entry, i) => (
                  <div key={entry.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                    {entry.name}
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>

        <Card className="p-5 rounded-xl border border-border shadow-sm lg:col-span-2">
          <SectionHeader title="Top Products" subtitle="Best sellers this period" />
          {productsLoading ? (
            <div className="space-y-2.5">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-14 bg-muted/50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {(topProducts || []).slice(0, 5).map((product, idx) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/40 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                      {idx + 1}
                    </div>
                    <div>
                      <p className="text-sm font-semibold leading-snug">{product.name}</p>
                      <p className="text-xs text-muted-foreground">{product.category}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">₹{product.revenue.toLocaleString('en-IN')}</p>
                    <p className="text-xs text-muted-foreground">{product.totalSold} units</p>
                  </div>
                </div>
              ))}
              {!topProducts?.length && (
                <p className="text-sm text-muted-foreground text-center py-6">No product data yet</p>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5 rounded-xl border border-border shadow-sm">
          <SectionHeader title="Recent Bills" />
          {billsLoading ? (
            <div className="space-y-2.5">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-14 bg-muted/50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {(recentBills || []).slice(0, 5).map((bill) => (
                <div
                  key={bill.id}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/40 transition-colors"
                  data-testid={`bill-${bill.id}`}
                >
                  <div>
                    <p className="text-sm font-semibold">{bill.billNumber}</p>
                    <p className="text-xs text-muted-foreground">{bill.customerName || 'Walk-in'}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-sm font-bold">₹{bill.grandTotal.toLocaleString('en-IN')}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(bill.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <StatusBadge status={bill.status} />
                  </div>
                </div>
              ))}
              {!recentBills?.length && (
                <p className="text-sm text-muted-foreground text-center py-6">No bills yet</p>
              )}
            </div>
          )}
        </Card>

        <Card className="p-5 rounded-xl border border-border shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-foreground">Low Stock Alerts</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Items below minimum level</p>
            </div>
            {(lowStock?.length || 0) > 0 && (
              <span className="bg-red-50 text-red-700 border border-red-200 px-2.5 py-1 rounded-full text-xs font-semibold">
                {lowStock?.length} items
              </span>
            )}
          </div>
          {lowStockLoading ? (
            <div className="space-y-2.5">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-14 bg-muted/50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {(lowStock || []).map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-red-50/60 border border-red-100 dark:bg-red-500/5 dark:border-red-500/20"
                  data-testid={`low-stock-${product.id}`}
                >
                  <div>
                    <p className="text-sm font-semibold">{product.name}</p>
                    <p className="text-xs text-muted-foreground">{product.category}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-red-700">{product.stock} {product.unit}</p>
                    <p className="text-xs text-muted-foreground">Min: {product.minStock}</p>
                  </div>
                </div>
              ))}
              {!lowStock?.length && (
                <div className="flex flex-col items-center gap-2 py-6 text-center">
                  <Package className="w-8 h-8 text-emerald-500" />
                  <p className="text-sm font-medium text-emerald-700">All stock levels are healthy</p>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
