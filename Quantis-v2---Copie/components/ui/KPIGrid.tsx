'use client';

import { KPIGridProps, KPIData } from '@/types/ui-schema';
import { KPICard } from './KPICard';

export function KPIGrid({ columns = 3, kpis }: KPIGridProps) {
  const gridCols = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 md:grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-3',
    4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
  };

  return (
    <div className={`grid ${gridCols[columns]} gap-4 my-10`}>
      {kpis.map((kpi, index) => (
        <KPICard
          key={index}
          label={kpi.label}
          value={kpi.value}
          subtitle={kpi.subtitle}
          negative={kpi.negative}
          trend={kpi.trend}
          color={kpi.color}
        />
      ))}
    </div>
  );
}

