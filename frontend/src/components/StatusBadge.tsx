import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

interface StatusBadgeProps {
  variant: 'present' | 'absent' | 'warning' | 'verified';
  label: string;
  compact?: boolean;
  className?: string;
}

export function StatusBadge({
  variant,
  label,
  compact = false,
  className = '',
}: StatusBadgeProps) {
  const styles: Record<StatusBadgeProps['variant'], string> = {
    present:
      'bg-[#ECFDF3] text-[#166534] dark:bg-[#0D3B20] dark:text-[#86EFAC]',
    verified:
      'bg-[#ECFDF3] text-[#166534] dark:bg-[#0D3B20] dark:text-[#86EFAC]',
    absent:
      'bg-[#FEF2F2] text-[#991B1B] dark:bg-[#5B1111] dark:text-[#FCA5A5]',
    warning:
      'bg-[#FFF6E5] text-[#854D0E] dark:bg-[#422600] dark:text-[#FDE68A]',
  };

  const Icon =
    variant === 'absent'
      ? XCircle
      : variant === 'warning'
        ? AlertTriangle
        : CheckCircle2;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium tabular-nums whitespace-nowrap shrink-0 ${
        compact ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs'
      } ${styles[variant]} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
