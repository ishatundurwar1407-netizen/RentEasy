import React from 'react';
import { ShieldCheck, Sparkles, AlertCircle, CheckCircle2, Clock } from 'lucide-react';

/**
 * Reusable Badge & Status Pill Component
 */
export const Badge = ({
  children,
  variant = 'neutral',
  size = 'md',
  icon: Icon,
  className = '',
  ...props
}) => {
  const variants = {
    verified: 'bg-blue-100 text-brand-blue dark:bg-blue-950/70 dark:text-blue-300 border border-blue-200 dark:border-blue-900',
    success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
    danger: 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300 border border-red-200 dark:border-red-900',
    scarcity: 'bg-rose-600 text-white shadow-xs font-bold animate-pulse',
    warning: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800',
    orange: 'bg-orange-100 text-brand-orange dark:bg-orange-950/60 dark:text-orange-300 border border-orange-200 dark:border-orange-900',
    featured: 'bg-orange-100 text-brand-orange dark:bg-orange-950/60 dark:text-orange-300 border border-orange-200 dark:border-orange-900 font-bold',
    neutral: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700',
  };

  const sizes = {
    sm: 'text-[11px] px-2 py-0.5 gap-1 font-semibold rounded-md',
    md: 'text-xs px-2.5 py-1 gap-1.5 font-semibold rounded-lg',
    lg: 'text-sm px-3.5 py-1.5 gap-2 font-bold rounded-xl',
  };

  return (
    <span
      className={`inline-flex items-center shrink-0 ${variants[variant] || variants.neutral} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
};

/**
 * RentEasy Verified Badge - Prominent student trust indicator
 */
export const VerifiedBadge = ({ size = 'md', showTooltip = false, className = '' }) => (
  <Badge
    variant="verified"
    size={size}
    icon={ShieldCheck}
    className={`font-bold tracking-tight shadow-2xs ${className}`}
    title={showTooltip ? 'Physically audited & verified by RentEasy campus team' : undefined}
  >
    Verified
  </Badge>
);

export default Badge;
