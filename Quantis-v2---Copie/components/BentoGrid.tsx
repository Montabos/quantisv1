'use client';

import { HealthWidget } from './widgets/HealthWidget';
import { DormantMoneyWidget } from './widgets/DormantMoneyWidget';
import { AlertsWidget } from './widgets/AlertsWidget';
import { RecentActivityWidget } from './widgets/RecentActivityWidget';
import { QuickActionsWidget } from './widgets/QuickActionsWidget';

export function BentoGrid() {
  return (
    <div className="w-full">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Overall Health Widget (1x1) */}
        <div className="lg:col-span-1">
          <HealthWidget />
        </div>
        
        {/* Dormant Cash Widget (2x1) */}
        <div className="lg:col-span-2">
          <DormantMoneyWidget />
        </div>
        
        {/* Alerts Widget (1x1) */}
        <div className="lg:col-span-1">
          <AlertsWidget />
        </div>
        
        {/* Recent Activity Widget (2x1) */}
        <div className="lg:col-span-2">
          <RecentActivityWidget />
        </div>
        
        {/* Quick Actions Widget (1x1) */}
        <div className="lg:col-span-1">
          <QuickActionsWidget />
        </div>
        
        {/* Placeholder widget to balance */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl border border-[#E5E5E5] p-6 h-full min-h-[280px] flex items-center justify-center hover:border-[#D4AF37]/30 transition-all duration-200">
            <p className="text-[13px] text-[#737373]" style={{ letterSpacing: '-0.01em' }}>
              Plus de widgets à venir
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

