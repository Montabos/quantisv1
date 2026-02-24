'use client';

import { Edit2 } from 'lucide-react';
import { useState } from 'react';
import { HypothesisChip, useTabs } from '@/contexts/TabsContext';

export function HypothesisBar({ tabId, hypothesis }: { tabId: string; hypothesis: HypothesisChip[] }) {
  const [editingChip, setEditingChip] = useState<string | null>(null);
  const { updateTabHypothesis } = useTabs();

  const handleChipClick = (chipId: string) => {
    setEditingChip(chipId);
  };

  const handleUpdate = (chipId: string, newValue: string | number) => {
    const updated = hypothesis.map((chip) =>
      chip.id === chipId ? { ...chip, value: newValue } : chip
    );
    updateTabHypothesis(tabId, updated);
    setEditingChip(null);
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {hypothesis.map((chip) => (
        <div key={chip.id} className="relative">
          {editingChip === chip.id ? (
            <HypothesisEditor
              chip={chip}
              onSave={(value) => handleUpdate(chip.id, value)}
              onCancel={() => setEditingChip(null)}
            />
          ) : (
            <button
              onClick={() => handleChipClick(chip.id)}
              className="flex items-center gap-2 px-3 py-1.5 bg-white border border-[#E5E5E5] rounded-md hover:border-[#D4AF37] hover:bg-[#D4AF37]/5 transition-all text-xs text-[#1A1A1A] font-medium"
            >
              <span>
                {chip.label}: <span className="font-semibold">
                  {chip.type === 'date' 
                    ? new Date(chip.value as string).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                    : chip.type === 'number' && chip.id.includes('percent') || chip.id.includes('capacity') || chip.id.includes('charges')
                    ? `${chip.value}%`
                    : chip.type === 'number' && (chip.id.includes('amount') || chip.id.includes('salary') || chip.id.includes('value'))
                    ? `${(chip.value as number).toLocaleString('en-US')}€`
                    : chip.type === 'number'
                    ? chip.value
                    : chip.value}
                </span>
              </span>
              <Edit2 className="w-3 h-3 text-[#737373]" strokeWidth={1.5} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

function HypothesisEditor({
  chip,
  onSave,
  onCancel,
}: {
  chip: HypothesisChip;
  onSave: (value: string | number) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(chip.value.toString());

  const handleSubmit = () => {
    if (chip.type === 'number') {
      onSave(parseFloat(value) || 0);
    } else {
      onSave(value);
    }
  };

  return (
    <div className="absolute bottom-full left-0 mb-2 bg-white border border-[#E5E5E5] rounded-lg shadow-lg p-3 z-10 min-w-[200px]">
      <label className="text-[11px] text-[#737373] font-medium mb-2 block uppercase tracking-wider">{chip.label}</label>
      <input
        type={chip.type === 'number' ? 'number' : 'text'}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="w-full px-3 py-2 border border-[#E5E5E5] rounded-md text-sm text-[#1A1A1A] mb-3 focus:border-[#D4AF37] focus:outline-none transition-colors"
        autoFocus
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleSubmit();
          if (e.key === 'Escape') onCancel();
        }}
      />
      <div className="flex gap-2">
        <button
          onClick={handleSubmit}
          className="flex-1 px-3 py-1.5 bg-[#D4AF37] text-white rounded-md text-xs font-semibold hover:bg-[#B8941F] transition-colors"
        >
          Save
        </button>
        <button
          onClick={onCancel}
          className="px-3 py-1.5 border border-[#E5E5E5] rounded-md text-xs text-[#737373] hover:bg-[#F5F5F5] transition-colors font-medium"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

