'use client';

import { TextBlockProps } from '@/types/ui-schema';

export function TextBlock({ content, variant = 'default', size = 'md' }: TextBlockProps) {
  const sizeClasses = {
    sm: 'text-sm',
    md: 'text-[15px]',
    lg: 'text-base',
  };

  const variantClasses = {
    default: 'text-[#1A1A1A]',
    highlighted: 'bg-[#D4AF37]/5 rounded-lg border border-[#D4AF37]/20 p-4 text-[#1A1A1A] font-medium',
    muted: 'text-[#6B7280]',
  };

  return (
    <p 
      className={`${sizeClasses[size]} ${variantClasses[variant]} leading-relaxed`}
      style={{ letterSpacing: variant === 'default' ? '-0.01em' : undefined }}
      dangerouslySetInnerHTML={{ __html: content }}
    />
  );
}

