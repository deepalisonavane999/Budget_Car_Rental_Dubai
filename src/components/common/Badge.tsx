import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'green' | 'amber' | 'blue' | 'purple' | 'red' | 'gray';
  dot?: boolean;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'blue',
  dot = false,
  className = '',
}) => {
  const variantStyles = {
    green: 'bg-emerald-50 text-emerald-700 border-emerald-200/90',
    amber: 'bg-amber-50 text-amber-700 border-amber-200/90',
    blue: 'bg-indigo-50 text-indigo-700 border-indigo-200/90',
    purple: 'bg-purple-50 text-purple-700 border-purple-200/90',
    red: 'bg-rose-50 text-rose-600 border-rose-200/90',
    gray: 'bg-slate-100/90 text-slate-600 border-slate-200/90',
  };

  const dotStyles = {
    green: 'bg-emerald-500',
    amber: 'bg-amber-500',
    blue: 'bg-indigo-500',
    purple: 'bg-purple-500',
    red: 'bg-rose-500',
    gray: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${variantStyles[variant]} ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotStyles[variant]}`} />}
      {children}
    </span>
  );
};
