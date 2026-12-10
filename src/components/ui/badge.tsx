import type { AppointmentStatus } from '@/types';

const STYLES: Record<string, string> = {
  pending: 'bg-cta/15 text-cta-strong',
  confirmed: 'bg-primary-soft text-primary-strong',
  completed: 'bg-navy/10 text-navy',
  cancelled: 'bg-danger-soft text-danger',
  open: 'bg-primary-soft text-primary-strong',
  closed: 'bg-navy/10 text-navy',
  active: 'bg-primary-soft text-primary-strong',
  inactive: 'bg-danger-soft text-danger',
  admin: 'bg-navy/10 text-navy',
  staff: 'bg-primary-soft text-primary-strong',
};

export function Badge({ value, className = '' }: { value: string; className?: string }) {
  const style = STYLES[value] ?? 'bg-primary-soft text-primary-strong';
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${style} ${className}`}>
      {value}
    </span>
  );
}

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return <Badge value={status} />;
}
