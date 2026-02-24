'use client';

import { KPICardProps } from '@/types/ui-schema';

export function KPICard({ label, value, subtitle, negative, trend, color = 'default' }: KPICardProps) {
  const colorClasses = {
    default: negative ? 'text-red-500' : 'text-[#1A1A1A]',
    warning: 'text-amber-500',
    danger: 'text-red-500',
    success: 'text-emerald-500',
  };

  const borderClasses = {
    default: 'border-[#E5E5E5]',
    warning: 'border-amber-200',
    danger: 'border-red-200',
    success: 'border-emerald-200',
  };

  return (
    <div className={`bg-white rounded-lg border ${borderClasses[color]} p-5 hover:border-[#D4AF37]/30 hover:shadow-sm transition-all duration-200`}>
      <p className="text-[11px] font-medium text-[#737373] mb-3 uppercase tracking-wider">
        {label}
      </p>
      <div className="flex items-baseline gap-2">
        <p 
          className={`text-3xl font-semibold mb-2 ${colorClasses[color]}`} 
          style={{ 
            letterSpacing: '-0.02em', 
            fontFamily: value.includes('€') || value.includes('k') || value.includes('%') 
              ? 'ui-monospace, monospace' 
              : 'inherit' 
          }}
        >
          {value}
        </p>
        {trend && (
          <span className={`text-xs ${trend === 'up' ? 'text-emerald-500' : trend === 'down' ? 'text-red-500' : 'text-[#6B7280]'}`}>
            {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→'}
          </span>
        )}
      </div>
      {subtitle && (
        <p className="text-xs text-[#737373] font-medium">{subtitle}</p>
      )}
    </div>
  );
}

