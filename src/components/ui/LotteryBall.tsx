import React from 'react';

interface LotteryBallProps {
  number: number;
  variant?: 'default' | 'gold' | 'red' | 'white';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  style?: React.CSSProperties;
}

const sizeMap = {
  sm: { width: '1.75rem', height: '1.75rem', fontSize: '0.7rem' },
  md: { width: '2.25rem', height: '2.25rem', fontSize: '0.875rem' },
  lg: { width: '3rem', height: '3rem', fontSize: '1rem' },
  xl: { width: '3.75rem', height: '3.75rem', fontSize: '1.125rem' },
};

const variantStyles = {
  default: {
    background:
      'radial-gradient(circle at 35% 35%, rgba(255,255,255,0.25) 0%, transparent 60%), linear-gradient(135deg, hsl(222, 80%, 35%) 0%, hsl(222, 80%, 20%) 100%)',
    border: '1.5px solid rgba(255,255,255,0.15)',
    boxShadow: '0 2px 8px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)',
    color: '#fff',
  },
  gold: {
    background:
      'radial-gradient(circle at 35% 35%, rgba(255,255,255,0.3) 0%, transparent 60%), linear-gradient(135deg, hsl(38, 95%, 55%) 0%, hsl(38, 95%, 35%) 100%)',
    border: '1.5px solid rgba(245, 158, 11, 0.4)',
    boxShadow: '0 2px 8px rgba(245, 158, 11, 0.3), inset 0 1px 0 rgba(255,255,255,0.2)',
    color: 'hsl(222, 47%, 6%)',
  },
  red: {
    background:
      'radial-gradient(circle at 35% 35%, rgba(255,255,255,0.25) 0%, transparent 60%), linear-gradient(135deg, hsl(0, 84%, 55%) 0%, hsl(0, 84%, 35%) 100%)',
    border: '1.5px solid rgba(239, 68, 68, 0.4)',
    boxShadow: '0 2px 8px rgba(239, 68, 68, 0.3), inset 0 1px 0 rgba(255,255,255,0.1)',
    color: '#fff',
  },
  white: {
    background:
      'radial-gradient(circle at 35% 35%, rgba(255,255,255,0.6) 0%, transparent 60%), linear-gradient(135deg, #e2e8f0 0%, #94a3b8 100%)',
    border: '1.5px solid rgba(148,163,184,0.5)',
    boxShadow: '0 2px 8px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.5)',
    color: 'hsl(222, 47%, 10%)',
  },
};

export default function LotteryBall({
  number,
  variant = 'default',
  size = 'md',
  className = '',
  style = {},
}: LotteryBallProps) {
  const sz = sizeMap[size];
  const vs = variantStyles[variant];

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-bold font-mono select-none ${className}`}
      style={{
        width: sz.width,
        height: sz.height,
        fontSize: sz.fontSize,
        fontVariantNumeric: 'tabular-nums',
        ...vs,
        ...style,
      }}
    >
      {number}
    </span>
  );
}