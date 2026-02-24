'use client';

import { ConsiderationsListProps } from '@/types/ui-schema';

export function ConsiderationsList({ intro, items }: ConsiderationsListProps) {
  return (
    <div className="mb-12">
      {intro && (
        <p className="text-[#1A1A1A] leading-relaxed mb-6 text-[15px] font-light">
          {intro}
        </p>
      )}
      <ul className="space-y-4 mb-4">
        {items.map((item, index) => {
          const isHighPriority = item.priority === 'high';
          const isMediumPriority = item.priority === 'medium';
          
          return (
            <li key={index} className="flex items-start gap-4">
              <div className={`flex items-center justify-center flex-shrink-0 mt-0.5 ${
                isHighPriority 
                  ? 'w-6 h-6 rounded bg-[#1A1A1A]' 
                  : isMediumPriority
                  ? 'w-5 h-5 rounded-md bg-[#D4AF37]/10 border border-[#D4AF37]/20'
                  : 'w-6 h-6 rounded bg-[#1A1A1A]'
              }`}>
                <span className={`${
                  isHighPriority 
                    ? 'text-xs font-medium text-white'
                    : isMediumPriority
                    ? 'text-[10px] font-semibold text-[#D4AF37]'
                    : 'text-xs font-medium text-white'
                }`}>
                  {index + 1}
                </span>
              </div>
              <div>
                <p className={`text-[#1A1A1A] mb-1 ${
                  isMediumPriority ? 'font-semibold text-sm' : 'font-medium'
                }`}>
                  {item.title}
                </p>
                <p className={`text-sm font-light leading-relaxed ${
                  isMediumPriority ? 'text-[#737373]' : 'text-[#6B7280]'
                }`} style={isMediumPriority ? { letterSpacing: '-0.01em' } : {}}>
                  {item.description}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

