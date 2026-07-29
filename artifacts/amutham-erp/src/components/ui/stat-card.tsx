import { motion, useInView } from 'framer-motion';
import { LucideIcon } from 'lucide-react';
import { useRef, useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: LucideIcon;
  trend?: number;
  iconBg?: string;
  iconColor?: string;
  /** @deprecated use iconBg/iconColor */
  accentColor?: string;
  format?: 'currency' | 'number' | 'percentage';
  index?: number;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  iconBg = 'bg-blue-50',
  iconColor = 'text-blue-600',
  format = 'number',
  index = 0,
}: StatCardProps) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });
  const [displayValue, setDisplayValue] = useState(0);

  const numericValue = typeof value === 'number' ? value : parseFloat(value.toString().replace(/[^0-9.-]/g, ''));

  useEffect(() => {
    if (!isInView || typeof value !== 'number') return;
    const duration = 900;
    const steps = 50;
    const increment = numericValue / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += increment;
      if (current >= numericValue) {
        setDisplayValue(numericValue);
        clearInterval(timer);
      } else {
        setDisplayValue(current);
      }
    }, duration / steps);
    return () => clearInterval(timer);
  }, [isInView, numericValue, value]);

  const formatValue = (val: number) => {
    if (format === 'currency') {
      if (val >= 100000) {
        return `₹${(val / 100000).toLocaleString('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 2 })}L`;
      }
      return `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
    }
    if (format === 'percentage') return `${val.toFixed(1)}%`;
    return val.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  };

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 16 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.4, delay: index * 0.07 }}
      className="bg-card rounded-xl p-5 border border-border shadow-sm hover:shadow-md transition-shadow duration-200"
      data-testid={`stat-card-${title.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide truncate">{title}</p>
          <h3
            className="text-2xl font-bold mt-1.5 text-foreground"
            data-testid={`stat-value-${title.toLowerCase().replace(/\s+/g, '-')}`}
          >
            {typeof value === 'number' ? formatValue(displayValue) : value}
          </h3>
          {subtitle && (
            <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
          )}
          {trend !== undefined && (
            <div className={cn(
              'mt-2 inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full',
              trend >= 0
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                : 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400'
            )}>
              {trend >= 0 ? '↑' : '↓'} {Math.abs(trend).toFixed(1)}%
            </div>
          )}
        </div>
        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', iconBg)}>
          <Icon className={cn('w-5 h-5', iconColor)} />
        </div>
      </div>
    </motion.div>
  );
}
