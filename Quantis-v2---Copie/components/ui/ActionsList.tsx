'use client';

import { ActionsListProps } from '@/types/ui-schema';

export function ActionsList({ intro, actions }: ActionsListProps) {
  return (
    <div className="mb-12">
      {intro && (
        <p className="text-[#1A1A1A] leading-relaxed mb-5 text-sm" style={{ letterSpacing: '-0.01em' }}>
          {intro}
        </p>
      )}
      <div className="space-y-2.5">
        {actions.map((action, index) => (
          <div
            key={index}
            className="flex items-start gap-3 p-4 bg-white border border-[#E5E5E5] rounded-lg hover:border-[#D4AF37]/30 hover:shadow-sm transition-all duration-200"
          >
            <div className="flex-shrink-0">
              <span
                className={`text-[10px] font-semibold px-2 py-1 rounded-md uppercase tracking-wider ${
                  action.color === 'red'
                    ? 'bg-red-50 text-red-600 border border-red-200'
                    : action.color === 'amber'
                    ? 'bg-amber-50 text-amber-600 border border-amber-200'
                    : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                }`}
              >
                {action.priority}
              </span>
            </div>
            <div className="flex-1">
              <p className="font-semibold text-[#1A1A1A] mb-1 text-sm" style={{ letterSpacing: '-0.01em' }}>
                {action.action}
              </p>
              <p className="text-xs text-[#737373] font-medium">{action.impact}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

