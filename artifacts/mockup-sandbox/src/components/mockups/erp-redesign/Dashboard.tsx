import React, { useState } from 'react';
import {
  LayoutDashboard,
  FileText,
  Package,
  Warehouse,
  Users,
  Truck,
  Receipt,
  ShoppingCart,
  ClipboardList,
  UserCircle,
  Wallet,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Clock,
  XCircle,
  Sparkles,
  Flame,
  IndianRupee,
} from 'lucide-react';

// Types
interface StatCardProps {
  title: string;
  value: string;
  change: number;
  icon: React.ReactNode;
  trend?: 'up' | 'down';
  color: 'gold' | 'emerald' | 'amber' | 'rose';
}

interface Bill {
  id: string;
  customer: string;
  amount: number;
  items: number;
  status: 'paid' | 'pending' | 'cancelled';
  time: string;
}

interface Product {
  id: string;
  name: string;
  stock: number;
  minStock: number;
  sold: number;
}

// Demo Data
const recentBills: Bill[] = [
  { id: 'BL-1047', customer: 'Rajesh Kumar', amount: 12450, items: 24, status: 'paid', time: '2m ago' },
  { id: 'BL-1046', customer: 'Priya Stores', amount: 45600, items: 156, status: 'paid', time: '8m ago' },
  { id: 'BL-1045', customer: 'Lakshmi Traders', amount: 23800, items: 67, status: 'pending', time: '15m ago' },
  { id: 'BL-1044', customer: 'Ganesh Wholesale', amount: 78900, items: 234, status: 'paid', time: '22m ago' },
  { id: 'BL-1043', customer: 'Murugan & Sons', amount: 8750, items: 18, status: 'cancelled', time: '31m ago' },
  { id: 'BL-1042', customer: 'Anitha Fireworks', amount: 34200, items: 89, status: 'paid', time: '38m ago' },
];

const lowStockProducts: Product[] = [
  { id: 'P-234', name: 'Lakshmi Vilakku 5pcs', stock: 12, minStock: 50, sold: 438 },
  { id: 'P-127', name: 'Flower Pot 5s Special', stock: 8, minStock: 40, sold: 312 },
  { id: 'P-445', name: 'Chakkar Small 10pcs', stock: 15, minStock: 60, sold: 567 },
  { id: 'P-089', name: 'Rocket Bomb Premium', stock: 3, minStock: 30, sold: 189 },
];

const topProducts: Product[] = [
  { id: 'P-567', name: 'Lakshmi Vilakku 10pcs', stock: 234, minStock: 100, sold: 1247 },
  { id: 'P-234', name: 'Flower Pot 5s Special', stock: 156, minStock: 80, sold: 1089 },
  { id: 'P-891', name: 'Ground Chakkar Big', stock: 189, minStock: 120, sold: 967 },
  { id: 'P-445', name: 'Atom Bomb 5pcs', stock: 98, minStock: 50, sold: 834 },
  { id: 'P-223', name: 'Twinkling Star 10pcs', stock: 145, minStock: 70, sold: 723 },
];

const revenueData = [
  { hour: '9AM', amount: 23400 },
  { hour: '10AM', amount: 45600 },
  { hour: '11AM', amount: 67800 },
  { hour: '12PM', amount: 89200 },
  { hour: '1PM', amount: 78900 },
  { hour: '2PM', amount: 92400 },
  { hour: '3PM', amount: 105600 },
  { hour: '4PM', amount: 123400 },
  { hour: 'Now', amount: 134700 },
];

// Stat Card Component
const StatCard: React.FC<StatCardProps> = ({ title, value, change, icon, trend = 'up', color }) => {
  const colorClasses = {
    gold: 'from-amber-500/20 to-yellow-600/20 border-amber-500/30',
    emerald: 'from-emerald-500/20 to-green-600/20 border-emerald-500/30',
    amber: 'from-orange-500/20 to-amber-600/20 border-orange-500/30',
    rose: 'from-rose-500/20 to-red-600/20 border-rose-500/30',
  };

  const iconColorClasses = {
    gold: 'text-amber-400',
    emerald: 'text-emerald-400',
    amber: 'text-orange-400',
    rose: 'text-rose-400',
  };

  return (
    <div className={`relative overflow-hidden rounded-xl border bg-gradient-to-br ${colorClasses[color]} backdrop-blur-sm p-5 transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl hover:shadow-${color}-500/20`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-slate-400 mb-1">{title}</p>
          <p className="text-3xl font-bold text-white mb-2 tracking-tight">{value}</p>
          <div className="flex items-center gap-1.5">
            {trend === 'up' ? (
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            ) : (
              <TrendingDown className="w-4 h-4 text-rose-400" />
            )}
            <span className={`text-sm font-semibold ${trend === 'up' ? 'text-emerald-400' : 'text-rose-400'}`}>
              {change > 0 ? '+' : ''}{change}%
            </span>
            <span className="text-xs text-slate-500 ml-1">vs yesterday</span>
          </div>
        </div>
        <div className={`${iconColorClasses[color]} opacity-80`}>
          {icon}
        </div>
      </div>
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-white/5 to-transparent rounded-full blur-2xl -mr-16 -mt-16"></div>
    </div>
  );
};

// Main Dashboard Component
export default function Dashboard() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', active: true },
    { icon: Receipt, label: 'Billing', active: false },
    { icon: Package, label: 'Products', active: false },
    { icon: Warehouse, label: 'Inventory', active: false },
    { icon: Users, label: 'Customers', active: false },
    { icon: Truck, label: 'Suppliers', active: false },
    { icon: FileText, label: 'Bills', active: false },
    { icon: ShoppingCart, label: 'Purchases', active: false },
    { icon: ClipboardList, label: 'Orders', active: false },
    { icon: UserCircle, label: 'Employees', active: false },
    { icon: Wallet, label: 'Expenses', active: false },
    { icon: BarChart3, label: 'Reports', active: false },
    { icon: Settings, label: 'Settings', active: false },
  ];

  const maxRevenue = Math.max(...revenueData.map(d => d.amount));

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarCollapsed ? 'w-20' : 'w-64'
        } bg-slate-900/50 backdrop-blur-xl border-r border-slate-800/50 flex flex-col transition-all duration-300 relative`}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-center border-b border-slate-800/50 px-4">
          {!sidebarCollapsed ? (
            <div className="flex items-center gap-2">
              <Flame className="w-7 h-7 text-amber-500" />
              <div>
                <h1 className="text-lg font-bold text-white tracking-tight">Amuthan</h1>
                <p className="text-[10px] text-amber-400 font-medium tracking-wider uppercase">Crackers</p>
              </div>
            </div>
          ) : (
            <Flame className="w-7 h-7 text-amber-500" />
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navItems.map((item, idx) => (
            <button
              key={idx}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 ${
                item.active
                  ? 'bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-400 shadow-lg shadow-amber-500/10 border border-amber-500/30'
                  : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
              }`}
            >
              <item.icon className={`w-5 h-5 flex-shrink-0 ${item.active ? 'text-amber-400' : ''}`} />
              {!sidebarCollapsed && (
                <span className="font-medium text-sm truncate">{item.label}</span>
              )}
            </button>
          ))}
        </nav>

        {/* Collapse Toggle */}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="absolute -right-3 top-20 w-6 h-6 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-full flex items-center justify-center text-slate-400 hover:text-white transition-colors shadow-lg"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        {/* Header */}
        <header className="h-16 bg-slate-900/30 backdrop-blur-xl border-b border-slate-800/50 flex items-center justify-between px-8 sticky top-0 z-10">
          <div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Dashboard</h2>
            <p className="text-xs text-slate-500 mt-0.5">Real-time business overview</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs text-slate-500">Today</p>
              <p className="text-sm font-semibold text-white">23 Oct 2024, 4:37 PM</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-amber-500/30">
              AK
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-8 space-y-8">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            <StatCard
              title="Today's Revenue"
              value="₹1,34,700"
              change={23.4}
              icon={<IndianRupee className="w-8 h-8" />}
              trend="up"
              color="gold"
            />
            <StatCard
              title="Bills Generated"
              value="47"
              change={12.8}
              icon={<Receipt className="w-8 h-8" />}
              trend="up"
              color="emerald"
            />
            <StatCard
              title="Items Sold"
              value="1,247"
              change={18.2}
              icon={<Package className="w-8 h-8" />}
              trend="up"
              color="amber"
            />
            <StatCard
              title="Low Stock Alerts"
              value="4"
              change={-25.0}
              icon={<AlertTriangle className="w-8 h-8" />}
              trend="down"
              color="rose"
            />
          </div>

          {/* Revenue Chart + Low Stock */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Revenue Chart */}
            <div className="xl:col-span-2 bg-slate-900/50 backdrop-blur-xl border border-slate-800/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-emerald-500/5 transition-all duration-300">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-bold text-white">Revenue Today</h3>
                  <p className="text-xs text-slate-500 mt-1">Hourly breakdown</p>
                </div>
                <div className="flex items-center gap-2 text-emerald-400">
                  <TrendingUp className="w-5 h-5" />
                  <span className="text-sm font-semibold">+23.4%</span>
                </div>
              </div>

              {/* Chart */}
              <div className="h-64 flex items-end gap-3">
                {revenueData.map((data, idx) => {
                  const height = (data.amount / maxRevenue) * 100;
                  const isLast = idx === revenueData.length - 1;
                  return (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                      <div className="relative w-full flex items-end justify-center h-48">
                        <div
                          className={`w-full rounded-t-lg transition-all duration-500 ${
                            isLast
                              ? 'bg-gradient-to-t from-emerald-500 to-emerald-400 shadow-lg shadow-emerald-500/50'
                              : 'bg-gradient-to-t from-amber-500/60 to-amber-400/40 hover:from-amber-500/80 hover:to-amber-400/60'
                          }`}
                          style={{ height: `${height}%` }}
                        >
                          <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 px-2 py-1 rounded text-xs font-semibold text-white whitespace-nowrap shadow-lg">
                            ₹{(data.amount / 1000).toFixed(1)}K
                          </div>
                        </div>
                      </div>
                      <span className={`text-xs font-medium ${isLast ? 'text-emerald-400' : 'text-slate-500'}`}>
                        {data.hour}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Low Stock Panel */}
            <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-rose-500/5 transition-all duration-300">
              <div className="flex items-center gap-2 mb-6">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
                <h3 className="text-lg font-bold text-white">Low Stock Alert</h3>
              </div>

              <div className="space-y-4">
                {lowStockProducts.map((product) => {
                  const stockPercent = (product.stock / product.minStock) * 100;
                  return (
                    <div key={product.id} className="space-y-2">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-white truncate">{product.name}</p>
                          <p className="text-xs text-slate-500">{product.id}</p>
                        </div>
                        <span className="text-xs font-bold text-rose-400 ml-2">{product.stock} left</span>
                      </div>
                      <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-rose-500 to-red-600 transition-all duration-500"
                          style={{ width: `${stockPercent}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button className="w-full mt-6 py-2.5 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/30 text-rose-400 rounded-lg font-semibold text-sm transition-colors">
                Reorder All
              </button>
            </div>
          </div>

          {/* Recent Bills + Top Products */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Recent Bills */}
            <div className="xl:col-span-2 bg-slate-900/50 backdrop-blur-xl border border-slate-800/50 rounded-xl overflow-hidden hover:shadow-2xl hover:shadow-amber-500/5 transition-all duration-300">
              <div className="p-6 border-b border-slate-800/50">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white">Recent Bills</h3>
                    <p className="text-xs text-slate-500 mt-1">Last 6 transactions</p>
                  </div>
                  <button className="text-sm font-semibold text-amber-400 hover:text-amber-300 transition-colors">
                    View All
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-800/30">
                    <tr>
                      <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-6 py-3">
                        Bill ID
                      </th>
                      <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-6 py-3">
                        Customer
                      </th>
                      <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-6 py-3">
                        Amount
                      </th>
                      <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-6 py-3">
                        Items
                      </th>
                      <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-6 py-3">
                        Status
                      </th>
                      <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-6 py-3">
                        Time
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/30">
                    {recentBills.map((bill) => (
                      <tr key={bill.id} className="hover:bg-slate-800/20 transition-colors">
                        <td className="px-6 py-4">
                          <span className="text-sm font-semibold text-white">{bill.id}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-slate-300">{bill.customer}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm font-semibold text-emerald-400">
                            ₹{bill.amount.toLocaleString('en-IN')}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-slate-400">{bill.items}</span>
                        </td>
                        <td className="px-6 py-4">
                          {bill.status === 'paid' && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 rounded-md text-xs font-semibold">
                              <CheckCircle2 className="w-3 h-3" />
                              Paid
                            </span>
                          )}
                          {bill.status === 'pending' && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/20 border border-amber-500/30 text-amber-400 rounded-md text-xs font-semibold">
                              <Clock className="w-3 h-3" />
                              Pending
                            </span>
                          )}
                          {bill.status === 'cancelled' && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-rose-500/20 border border-rose-500/30 text-rose-400 rounded-md text-xs font-semibold">
                              <XCircle className="w-3 h-3" />
                              Cancelled
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs text-slate-500">{bill.time}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Top Products */}
            <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-emerald-500/5 transition-all duration-300">
              <div className="flex items-center gap-2 mb-6">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                <h3 className="text-lg font-bold text-white">Top Sellers</h3>
              </div>

              <div className="space-y-4">
                {topProducts.map((product, idx) => (
                  <div key={product.id} className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm ${
                      idx === 0
                        ? 'bg-gradient-to-br from-amber-500 to-yellow-600 text-white shadow-lg shadow-amber-500/30'
                        : idx === 1
                        ? 'bg-gradient-to-br from-slate-400 to-slate-500 text-white shadow-lg shadow-slate-400/20'
                        : idx === 2
                        ? 'bg-gradient-to-br from-orange-600 to-orange-700 text-white shadow-lg shadow-orange-600/20'
                        : 'bg-slate-800 text-slate-400'
                    }`}>
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{product.name}</p>
                      <p className="text-xs text-slate-500">{product.sold} sold</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-emerald-400">{product.stock}</p>
                      <p className="text-xs text-slate-500">in stock</p>
                    </div>
                  </div>
                ))}
              </div>

              <button className="w-full mt-6 py-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-400 rounded-lg font-semibold text-sm transition-colors">
                View All Products
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
