import React from 'react';

export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral';

interface StatusBadgeProps {
  tone: StatusTone;
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

const toneStyles: Record<StatusTone, string> = {
  success: 'bg-teal/10 border-teal/20 text-teal',
  warning: 'bg-gold/10 border-gold/25 text-gold-deep',
  danger: 'bg-red-50 border-red-200 text-red-600',
  neutral: 'bg-paper-dim border-line text-ink-soft',
};

/**
 * Small pill used to communicate record state (pending/approved/rejected,
 * draft/published, active/completed/archived, etc.) consistently across
 * the admin dashboard.
 */
export const StatusBadge: React.FC<StatusBadgeProps> = ({
  tone,
  children,
  icon,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono font-bold uppercase tracking-widest whitespace-nowrap ${toneStyles[tone]} ${className}`}
    >
      {icon}
      {children}
    </span>
  );
};
