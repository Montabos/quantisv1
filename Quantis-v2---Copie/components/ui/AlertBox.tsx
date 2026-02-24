'use client';

import { AlertBoxProps } from '@/types/ui-schema';
import { AlertTriangle, Info, CheckCircle, XCircle } from 'lucide-react';

export function AlertBox({ title, message, severity, variant = 'info' }: AlertBoxProps) {
  const variantConfig = {
    info: {
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      text: 'text-blue-900',
      icon: Info,
      iconColor: 'text-blue-600',
    },
    warning: {
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      text: 'text-amber-900',
      icon: AlertTriangle,
      iconColor: 'text-amber-600',
    },
    error: {
      bg: 'bg-red-50',
      border: 'border-red-200',
      text: 'text-red-900',
      icon: XCircle,
      iconColor: 'text-red-600',
    },
    success: {
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
      text: 'text-emerald-900',
      icon: CheckCircle,
      iconColor: 'text-emerald-600',
    },
  };

  const config = variantConfig[variant];
  const Icon = config.icon;

  return (
    <div className={`mb-8 rounded-lg border ${config.border} ${config.bg} p-4`}>
      <div className="flex items-start gap-3">
        <Icon className={`w-5 h-5 ${config.iconColor} flex-shrink-0 mt-0.5`} />
        <div className="flex-1">
          {title && (
            <h3 className={`font-semibold mb-2 ${config.text}`}>{title}</h3>
          )}
          <p className={`text-sm ${config.text}`}>{message}</p>
        </div>
      </div>
    </div>
  );
}

// Variantes spécialisées
export function WarningBox(props: Omit<AlertBoxProps, 'variant'>) {
  return <AlertBox {...props} variant="warning" />;
}

export function InfoBox(props: Omit<AlertBoxProps, 'variant'>) {
  return <AlertBox {...props} variant="info" />;
}

export function SuccessBox(props: Omit<AlertBoxProps, 'variant'>) {
  return <AlertBox {...props} variant="success" />;
}

