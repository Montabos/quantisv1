'use client';

import { StrengthsWeaknessesProps } from '@/types/ui-schema';

export function StrengthsWeaknesses({ intro, data, conclusion }: StrengthsWeaknessesProps) {
  return (
    <div className="mb-12">
      {intro && (
        <p className="text-[#1A1A1A] leading-relaxed mb-6 text-[15px] font-light">
          {intro}
        </p>
      )}
      <div className="grid grid-cols-2 gap-6 mb-6">
        {/* Points forts */}
        <div className="bg-white border border-[#E0E0E0] rounded-lg p-5">
          <p className="text-xs font-medium text-[#6B7280] mb-3 uppercase tracking-wider">
            Points forts
          </p>
          <ul className="text-sm text-[#1A1A1A] space-y-2 font-light">
            {data.strengths.map((strength, index) => (
              <li key={index} className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                {strength}
              </li>
            ))}
          </ul>
        </div>

        {/* Points d'attention */}
        <div className="bg-white border border-[#E0E0E0] rounded-lg p-5">
          <p className="text-xs font-medium text-[#6B7280] mb-3 uppercase tracking-wider">
            Points d&apos;attention
          </p>
          <ul className="text-sm text-[#1A1A1A] space-y-2 font-light">
            {data.weaknesses.map((weakness, index) => (
              <li key={index} className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                {weakness}
              </li>
            ))}
          </ul>
        </div>
      </div>
      {conclusion && (
        <p className="text-sm text-[#6B7280] font-light italic">
          {conclusion}
        </p>
      )}
    </div>
  );
}

