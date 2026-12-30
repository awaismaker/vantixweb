import { ORDER_STATUS_LABELS, ORDER_STATUS_STYLES, type OrderStatus } from '@/lib/orders';
import { cn } from '@/lib/utils';

const pillBase =
  'inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-[0.6875rem] font-medium leading-none tracking-[-0.01em]';

export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  return (
    <span className={cn(pillBase, ORDER_STATUS_STYLES[status], className)}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}
