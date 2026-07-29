import { ReactNode, useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Sidebar } from './sidebar';
import { cn } from '@/lib/utils';

interface AuthLayoutProps {
  children: ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  const [location, setLocation] = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    return localStorage.getItem('sidebar_collapsed') === 'true';
  });

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    
    if (!token && location !== '/login') {
      setLocation('/login');
    } else if (token && location === '/login') {
      setLocation('/dashboard');
    } else if (token && location === '/') {
      setLocation('/dashboard');
    }
  }, [location, setLocation]);

  const handleToggle = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('sidebar_collapsed', String(next));
      return next;
    });
  };

  const isLoginPage = location === '/login';

  if (isLoginPage) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar collapsed={sidebarCollapsed} onToggle={handleToggle} />
      <main className={cn('flex-1 bg-background transition-all duration-200', sidebarCollapsed ? 'ml-16' : 'ml-64')}>
        {children}
      </main>
    </div>
  );
}
