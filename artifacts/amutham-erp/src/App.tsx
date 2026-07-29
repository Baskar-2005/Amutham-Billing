import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { setBaseUrl, setAuthTokenGetter } from '@workspace/api-client-react';

import { AuthLayout } from '@/components/layout/auth-layout';
import Login from '@/pages/login';
import Dashboard from '@/pages/dashboard';
import Billing from '@/pages/billing';
import Bills from '@/pages/bills';
import Products from '@/pages/products';
import Inventory from '@/pages/inventory';
import Customers from '@/pages/customers';
import Suppliers from '@/pages/suppliers';
import Purchases from '@/pages/purchases';
import Orders from '@/pages/orders';
import Employees from '@/pages/employees';
import Expenses from '@/pages/expenses';
import Reports from '@/pages/reports';
import Settings from '@/pages/settings';
import NotFound from '@/pages/not-found';

// The generated API client paths already include /api — so we only need the app base path
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
setBaseUrl(base || null);

// Attach auth token to every API request
setAuthTokenGetter(() => localStorage.getItem('auth_token'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function Router() {
  return (
    <AuthLayout>
      <Switch>
        <Route path="/" component={Login} />
        <Route path="/login" component={Login} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/billing" component={Billing} />
        <Route path="/bills" component={Bills} />
        <Route path="/products" component={Products} />
        <Route path="/inventory" component={Inventory} />
        <Route path="/customers" component={Customers} />
        <Route path="/suppliers" component={Suppliers} />
        <Route path="/purchases" component={Purchases} />
        <Route path="/orders" component={Orders} />
        <Route path="/employees" component={Employees} />
        <Route path="/expenses" component={Expenses} />
        <Route path="/reports" component={Reports} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    </AuthLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={base}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
