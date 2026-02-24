'use client';

import { LucideIcon } from 'lucide-react';
import { SectionProps, IconName } from '@/types/ui-schema';
import * as Icons from 'lucide-react';

// Mapping des noms d'icônes vers les composants Lucide
const ICON_MAP: Record<IconName, LucideIcon> = {
  Target: Icons.Target,
  AlertTriangle: Icons.AlertTriangle,
  TrendingUp: Icons.TrendingUp,
  Lightbulb: Icons.Lightbulb,
  ArrowRight: Icons.ArrowRight,
  CheckCircle: Icons.CheckCircle,
  XCircle: Icons.XCircle,
  Info: Icons.Info,
  DollarSign: Icons.DollarSign,
  Users: Icons.Users,
  Package: Icons.Package,
  TrendingDown: Icons.TrendingDown,
};

interface SectionComponentProps extends SectionProps {
  children?: React.ReactNode;
}

export function Section({ icon, title, variant = 'default', children }: SectionComponentProps) {
  const IconComponent = icon ? ICON_MAP[icon] : null;

  return (
    <div className="mb-12">
      <div className="flex items-center gap-3 mb-6">
        {IconComponent && (
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
            variant === 'highlighted' 
              ? 'bg-[#D4AF37]/20 border border-[#D4AF37]/30' 
              : 'bg-[#D4AF37]/10 border border-[#D4AF37]/20'
          }`}>
            <IconComponent className="w-4 h-4 text-[#D4AF37]" strokeWidth={2} />
          </div>
        )}
        <h2 className="text-lg font-semibold text-[#1A1A1A]" style={{ letterSpacing: '-0.01em' }}>
          {title}
        </h2>
      </div>
      <div className={icon ? 'pl-10' : ''}>{children}</div>
    </div>
  );
}

