'use client';

import { AnalysisResponse } from '@/types/ui-schema';
import { Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { DataRequestForm } from './DataRequestForm';

interface QuestionAnalyzerProps {
  response: AnalysisResponse | null;
  onDataSubmit?: (data: Record<string, any>) => void;
}

export function QuestionAnalyzer({ response, onDataSubmit }: QuestionAnalyzerProps) {
  if (!response) {
    return null;
  }

  if (response.status === 'processing') {
    return (
      <div className="flex items-center gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg mb-4">
        <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
        <div>
          <p className="text-sm font-medium text-blue-900">Analyse en cours...</p>
          {response.progress && (
            <p className="text-xs text-blue-700 mt-1">
              {response.progress.step} ({response.progress.percentage}%)
            </p>
          )}
        </div>
      </div>
    );
  }

  if (response.status === 'missing_data' && response.missingData) {
    return (
      <div className="mb-4">
        <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg mb-4">
          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-medium text-amber-900 mb-1">
              Informations complémentaires nécessaires
            </p>
            <p className="text-xs text-amber-800">
              Pour générer une analyse précise, nous avons besoin de quelques informations supplémentaires.
            </p>
          </div>
        </div>
        
        {onDataSubmit && (
          <DataRequestForm
            fields={response.missingData.fields}
            message={response.missingData.message}
            onSubmit={onDataSubmit}
          />
        )}
      </div>
    );
  }

  if (response.status === 'complete') {
    return (
      <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-lg mb-4">
        <CheckCircle className="w-5 h-5 text-emerald-600" />
        <div>
          <p className="text-sm font-medium text-emerald-900">Analysis complete</p>
          {response.analysis?.metadata && (
            <p className="text-xs text-emerald-700 mt-1">
              Générée le {new Date(response.analysis.metadata.generatedAt).toLocaleDateString('fr-FR')} 
              {response.analysis.metadata.confidence && ` • Confiance: ${response.analysis.metadata.confidence}%`}
            </p>
          )}
        </div>
      </div>
    );
  }

  return null;
}

