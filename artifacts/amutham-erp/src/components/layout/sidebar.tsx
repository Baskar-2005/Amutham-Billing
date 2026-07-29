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
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/billing', label: 'Billing', icon: ShoppingCart },
  { path: '/products', label: 'Products', icon: Package },
  { path: '/inventory', label: 'Inventory', icon: Warehouse },
  { path: '/customers', label: 'Customers', icon: Users },
  { path: '/suppliers', label: 'Suppliers', icon: Truck },
  { path: '/bills', label: 'Bills', icon: FileText },
  { path: '/purchases', label: 'Purchases', icon: ShoppingBag },
  { path: '/orders', label: 'Orders', icon: ClipboardList },
  { path: '/employees', label: 'Employees', icon: UserCircle },
  { path: '/expenses', label: 'Expenses', icon: Receipt },
  { path: '/reports', label: 'Reports', icon: BarChart3 },
  { path: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    toast({ title: 'Logged out successfully' });
    setLocation('/login');
  };

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-card border-r border-border flex flex-col z-50">
      <div className="p-6 border-b border-border">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-2xl shadow-lg">
            🎆
          </div>
          <div>
            <h1 className="font-bold text-lg leading-none">Amutham Crackers</h1>
            <p className="text-xs text-muted-foreground mt-1">Business OS</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto p-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.path;
          
          return (
            <Link
              key={item.path}
              href={item.path}
              className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all duration-200',
                'hover:bg-secondary hover:translate-x-1',
                isActive 
                  ? 'bg-primary text-primary-foreground shadow-md' 
                  : 'text-foreground'
              )}
              data-testid={`nav-${item.label.toLowerCase()}`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border space-y-2">
        <button
          onClick={handleLogout}
          className={cn(
            'w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all duration-200',
            'text-destructive hover:bg-destructive/10 hover:translate-x-1'
          )}
          data-testid="button-logout"
        >
          <LogOut className="w-5 h-5" />
          <span>Logout</span>
        </button>
        <div className="px-4 py-2 rounded-lg bg-muted/50">
          <p className="text-xs font-medium text-muted-foreground">Version 1.0.0</p>
        </div>
      </div>
    </aside>
  );
}
