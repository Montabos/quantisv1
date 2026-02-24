'use client';

import { AlternativesGridProps } from '@/types/ui-schema';

export function AlternativesGrid({ intro, alternatives, columns = 2 }: AlternativesGridProps) {
  const gridCols = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 md:grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-3',
  };

  return (
    <div className="mb-12">
      {intro && (
        <p className="text-[#1A1A1A] leading-relaxed mb-6 text-[15px] font-light">
          {intro}
        </p>
      )}
      <div className={`grid ${gridCols[columns]} gap-6`}>
        {alternatives.map((alternative, index) => (
          <div
            key={index}
            className="bg-white border border-[#E0E0E0] rounded-lg p-6 hover:border-[#1A1A1A] transition-colors"
          >
            <p className="font-medium text-[#1A1A1A] mb-3 text-sm">
              {alternative.title}
            </p>
            <p className="text-sm text-[#6B7280] mb-4 font-light leading-relaxed">
              {alternative.description}
            </p>
            <div className="flex items-center gap-2 text-xs text-[#6B7280] font-light">
              <span className="font-medium">Cash impact:</span>
              <span>{alternative.treasuryImpact}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

