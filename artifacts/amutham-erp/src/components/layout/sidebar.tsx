import { Link, useLocation } from 'wouter';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  Warehouse, 
  Users, 
  Truck, 
  FileText, 
  ShoppingBag, 
  ClipboardList, 
  UserCircle, 
  Receipt, 
  BarChart3, 
  Settings,
  LogOut,
  Sparkles,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

const navGroups = [
  {
    label: 'Overview',
    items: [
      { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'Sales',
    items: [
      { path: '/billing', label: 'Billing', icon: ShoppingCart },
      { path: '/bills', label: 'Bills', icon: FileText },
      { path: '/orders', label: 'Orders', icon: ClipboardList },
      { path: '/customers', label: 'Customers', icon: Users },
    ],
  },
  {
    label: 'Inventory',
    items: [
      { path: '/products', label: 'Products', icon: Package },
      { path: '/inventory', label: 'Inventory', icon: Warehouse },
      { path: '/suppliers', label: 'Suppliers', icon: Truck },
      { path: '/purchases', label: 'Purchases', icon: ShoppingBag },
    ],
  },
  {
    label: 'Finance',
    items: [
      { path: '/expenses', label: 'Expenses', icon: Receipt },
      { path: '/reports', label: 'Reports', icon: BarChart3 },
    ],
  },
  {
    label: 'Admin',
    items: [
      { path: '/employees', label: 'Employees', icon: UserCircle },
      { path: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    toast({ title: 'Logged out successfully' });
    setLocation('/login');
  };

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 h-screen bg-sidebar flex flex-col z-50 border-r border-sidebar-border transition-all duration-200',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Logo */}
      <div className={cn('border-b border-sidebar-border flex items-center', collapsed ? 'px-0 py-5 justify-center' : 'px-5 py-5')}>
        <Link href="/dashboard" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl bg-sidebar-primary/20 flex items-center justify-center shrink-0 ring-1 ring-sidebar-primary/30">
            <Sparkles className="w-5 h-5 text-sidebar-primary" />
          </div>
          {!collapsed && (
            <div>
              <h1 className="font-semibold text-sm leading-none text-sidebar-foreground tracking-wide">
                Amutham Crackers
              </h1>
              <p className="text-xs text-sidebar-foreground/50 mt-1">Business OS</p>
            </div>
          )}
        </Link>
      </div>

      {/* Nav */}
      <nav className={cn('flex-1 overflow-y-auto py-4 space-y-5', collapsed ? 'px-2' : 'px-3')}>
        {navGroups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/40">
                {group.label}
              </p>
            )}
            {collapsed && (
              <div className="mx-auto w-6 border-t border-sidebar-border/40 mb-1.5" />
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = location === item.path;
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer group',
                      collapsed ? 'px-0 py-2.5 justify-center' : 'px-3 py-2.5',
                      isActive
                        ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-sm'
                        : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                    )}
                    data-testid={`nav-${item.label.toLowerCase()}`}
                  >
                    <Icon className={cn('w-4 h-4 shrink-0', isActive ? 'opacity-100' : 'opacity-70')} />
                    {!collapsed && <span className="flex-1">{item.label}</span>}
                    {!collapsed && isActive && <ChevronRight className="w-3 h-3 opacity-60" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className={cn('py-3 border-t border-sidebar-border space-y-1', collapsed ? 'px-2' : 'px-3')}>
        <button
          onClick={handleLogout}
          title={collapsed ? 'Logout' : undefined}
          className={cn(
            'w-full flex items-center gap-3 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all duration-150 cursor-pointer',
            collapsed ? 'px-0 py-2.5 justify-center' : 'px-3 py-2.5'
          )}
          data-testid="button-logout"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>

        {/* Toggle button */}
        <button
          onClick={onToggle}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={cn(
            'w-full flex items-center gap-3 rounded-lg text-sm font-medium text-sidebar-foreground/40 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-all duration-150 cursor-pointer',
            collapsed ? 'px-0 py-2 justify-center' : 'px-3 py-2'
          )}
        >
          {collapsed ? (
            <ChevronsRight className="w-4 h-4 shrink-0" />
          ) : (
            <>
              <ChevronsLeft className="w-4 h-4 shrink-0" />
              <span className="text-xs">Collapse</span>
            </>
          )}
        </button>

        {!collapsed && (
          <div className="px-3 py-1">
            <p className="text-[10px] text-sidebar-foreground/30">Version 1.0.0</p>
          </div>
        )}
      </div>
    </aside>
  );
}
