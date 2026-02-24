'use client';

import { useState } from 'react';
import { MissingDataField } from '@/types/ui-schema';
import { Send } from 'lucide-react';

interface DataRequestFormProps {
  fields: MissingDataField[];
  message: string;
  onSubmit: (data: Record<string, any>) => void;
  onCancel?: () => void;
}

export function DataRequestForm({ fields, message, onSubmit, onCancel }: DataRequestFormProps) {
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChange = (id: string, value: any) => {
    setFormData(prev => ({ ...prev, [id]: value }));
    // Effacer l'erreur pour ce champ
    if (errors[id]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[id];
        return newErrors;
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    const newErrors: Record<string, string> = {};
    fields.forEach(field => {
      if (field.required && (!formData[field.id] || formData[field.id] === '')) {
        newErrors[field.id] = 'Ce champ est requis';
      }
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSubmit(formData);
  };

  return (
    <div className="bg-white border border-[#E5E5E5] rounded-lg p-6 mb-4">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-[#1A1A1A] mb-2">
          Informations complémentaires nécessaires
        </h3>
        <p className="text-sm text-[#6B7280] leading-relaxed">
          {message}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {fields.map((field) => (
          <div key={field.id}>
            <label className="block text-sm font-medium text-[#1A1A1A] mb-2">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            
            {field.description && (
              <p className="text-xs text-[#6B7280] mb-2">{field.description}</p>
            )}

            {field.type === 'select' && field.options ? (
              <select
                value={formData[field.id] || ''}
                onChange={(e) => handleChange(field.id, e.target.value)}
                className={`w-full px-3 py-2 border rounded-md text-sm ${
                  errors[field.id] 
                    ? 'border-red-300 focus:border-red-500' 
                    : 'border-[#E5E5E5] focus:border-[#D4AF37]'
                } focus:outline-none focus:ring-1 focus:ring-[#D4AF37]`}
                required={field.required}
              >
                <option value="">Select...</option>
                {field.options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ) : field.type === 'date' ? (
              <input
                type="date"
                value={formData[field.id] || ''}
                onChange={(e) => handleChange(field.id, e.target.value)}
                className={`w-full px-3 py-2 border rounded-md text-sm ${
                  errors[field.id] 
                    ? 'border-red-300 focus:border-red-500' 
                    : 'border-[#E5E5E5] focus:border-[#D4AF37]'
                } focus:outline-none focus:ring-1 focus:ring-[#D4AF37]`}
                required={field.required}
                placeholder={field.placeholder}
              />
            ) : field.type === 'number' ? (
              <input
                type="number"
                value={formData[field.id] || ''}
                onChange={(e) => handleChange(field.id, parseFloat(e.target.value) || '')}
                className={`w-full px-3 py-2 border rounded-md text-sm ${
                  errors[field.id] 
                    ? 'border-red-300 focus:border-red-500' 
                    : 'border-[#E5E5E5] focus:border-[#D4AF37]'
                } focus:outline-none focus:ring-1 focus:ring-[#D4AF37]`}
                required={field.required}
                placeholder={field.placeholder}
              />
            ) : (
              <input
                type="text"
                value={formData[field.id] || ''}
                onChange={(e) => handleChange(field.id, e.target.value)}
                className={`w-full px-3 py-2 border rounded-md text-sm ${
                  errors[field.id] 
                    ? 'border-red-300 focus:border-red-500' 
                    : 'border-[#E5E5E5] focus:border-[#D4AF37]'
                } focus:outline-none focus:ring-1 focus:ring-[#D4AF37]`}
                required={field.required}
                placeholder={field.placeholder}
              />
            )}

            {errors[field.id] && (
              <p className="text-xs text-red-500 mt-1">{errors[field.id]}</p>
            )}
          </div>
        ))}

        <div className="flex items-center gap-3 pt-4">
          <button
            type="submit"
            className="flex items-center gap-2 px-4 py-2 bg-[#1A1A1A] text-white rounded-md hover:bg-[#2A2A2A] transition-colors text-sm font-medium"
          >
            <Send className="w-4 h-4" />
            Valider et analyser
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 bg-white border border-[#E5E5E5] text-[#737373] rounded-md hover:bg-[#F5F5F5] transition-colors text-sm"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

