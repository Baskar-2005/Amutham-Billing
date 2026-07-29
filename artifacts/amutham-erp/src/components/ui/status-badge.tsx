import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const statusStyles: Record<string, string> = {
  paid: 'bg-green-100 text-green-700 border-green-200',
  pending: 'bg-amber-100 text-amber-700 border-amber-200',
  cancelled: 'bg-red-100 text-red-700 border-red-200',
  hold: 'bg-gray-100 text-gray-700 border-gray-200',
  active: 'bg-green-100 text-green-700 border-green-200',
  inactive: 'bg-gray-100 text-gray-700 border-gray-200',
  out_of_stock: 'bg-red-100 text-red-700 border-red-200',
  low: 'bg-amber-100 text-amber-700 border-amber-200',
  critical: 'bg-red-100 text-red-700 border-red-200',
  normal: 'bg-green-100 text-green-700 border-green-200',
  delivered: 'bg-green-100 text-green-700 border-green-200',
  returned: 'bg-gray-100 text-gray-700 border-gray-200',
  received: 'bg-green-100 text-green-700 border-green-200',
  partial: 'bg-amber-100 text-amber-700 border-amber-200',
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border',
        statusStyles[status] || 'bg-gray-100 text-gray-700 border-gray-200',
        className
      )}
      data-testid={`status-badge-${status}`}
    >
      {status.replace(/_/g, ' ').toUpperCase()}
    </span>
  );
}
