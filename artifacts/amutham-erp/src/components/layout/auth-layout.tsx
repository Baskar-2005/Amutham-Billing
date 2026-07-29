import { ReactNode, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Sidebar } from './sidebar';

interface AuthLayoutProps {
  children: ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  const [location, setLocation] = useLocation();
  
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

  const isLoginPage = location === '/login';

  if (isLoginPage) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 ml-64 bg-background">
        {children}
      </main>
    </div>
  );
}
