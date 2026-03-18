import React from 'react';

type BadgeVariant = 'hot' | 'cold' | 'warm' | 'overdue' | 'neutral' | 'gold' | 'blue' | 'success' | 'destructive';

interface BadgeProps {
  variant: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  hot: 'temp-hot',
  cold: 'temp-cold',
  warm: 'temp-warm',
  overdue: 'temp-overdue',
  neutral: 'bg-white/5 border border-white/10 text-white/60',
  gold: 'bg-amber-500/15 border border-amber-500/30 text-amber-300',
  blue: 'bg-blue-500/15 border border-blue-500/30 text-blue-300',
  success: 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300',
  destructive: 'bg-red-500/15 border border-red-500/30 text-red-300',
};

export default function Badge({ variant, children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${variantClasses[variant]} ${className}`}
    >
      {children}
    </span>
  );
}