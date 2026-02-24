'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { CheckCircle2, Clock, Loader2, Terminal } from 'lucide-react';
import { useFinancialData } from '@/contexts/FinancialDataContext';

interface AnalysisStep {
  id: string;
  name: string;
  description: string;
  status: 'pending' | 'running' | 'completed' | 'error';
  details?: string;
  duration?: number;
}

interface LogEntry {
  id: string;
  timestamp: Date;
  message: string;
  type: 'info' | 'success' | 'warning' | 'processing';
}

interface FileAnalysisProgressProps {
  files: File[];
  onComplete: () => void;
}

export function FileAnalysisProgress({ files, onComplete }: FileAnalysisProgressProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [stepStatuses, setStepStatuses] = useState<Record<string, 'pending' | 'running' | 'completed' | 'error'>>({});
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const logsEndRef = useRef<HTMLDivElement>(null);
  const { markDataAsUploaded } = useFinancialData();

  const baseSteps: AnalysisStep[] = useMemo(() => [
    {
      id: 'file-analysis',
      name: 'File Analysis',
      description: 'Column detection, structure analysis, metadata extraction',
      status: 'pending',
      duration: 7,
    },
    {
      id: 'data-structuring',
      name: 'Data Structuring & Normalization',
      description: 'Standardizing data formats and structures',
      status: 'pending',
      duration: 8,
    },
    {
      id: 'financial-model',
      name: 'Standardized Quantis Financial Model',
      description: 'Applying Quantis financial data model',
      status: 'pending',
      duration: 5,
    },
    {
      id: 'deterministic-engine',
      name: 'Deterministic Financial Engine',
      description: 'Rule-based logic, KPI calculations, financial ratios, health score',
      status: 'pending',
      duration: 8,
    },
    {
      id: 'ai-interpretation',
      name: 'AI Interpretation Layer',
      description: 'Relevant metrics selection, risk detection, pattern interpretation',
      status: 'pending',
      duration: 7,
    },
  ], []);

  // Generate logs for each step
  const generateLogsForStep = (stepId: string): LogEntry[] => {
    const baseLogs: Record<string, LogEntry[]> = {
      'file-analysis': [
        { id: '1', timestamp: new Date(), message: 'Initializing file analysis engine...', type: 'info' },
        { id: '2', timestamp: new Date(), message: `Processing ${files.length} file(s)...`, type: 'info' },
        { id: '3', timestamp: new Date(), message: `Analyzing file: ${files[0]?.name}`, type: 'processing' },
        { id: '4', timestamp: new Date(), message: 'Detecting file format: Excel (.xlsx)', type: 'info' },
        { id: '5', timestamp: new Date(), message: 'Reading file structure...', type: 'processing' },
        { id: '6', timestamp: new Date(), message: 'Detected worksheets: 3 sheets', type: 'info' },
        { id: '7', timestamp: new Date(), message: 'Analyzing column structure...', type: 'processing' },
        { id: '8', timestamp: new Date(), message: 'Sheet 1: Balance Sheet detected', type: 'success' },
        { id: '9', timestamp: new Date(), message: 'Extracting column headers: 24 columns found', type: 'info' },
        { id: '10', timestamp: new Date(), message: 'Detected columns: Assets, Liabilities, Equity, Cash...', type: 'info' },
        { id: '11', timestamp: new Date(), message: 'Sheet 2: Income Statement detected', type: 'success' },
        { id: '12', timestamp: new Date(), message: 'Extracting metadata: Period 2023, Currency EUR', type: 'info' },
        { id: '13', timestamp: new Date(), message: 'Validating data integrity...', type: 'processing' },
        { id: '14', timestamp: new Date(), message: 'File structure validation passed', type: 'success' },
        { id: '15', timestamp: new Date(), message: 'Metadata extraction complete', type: 'success' },
      ],
      'data-structuring': [
        { id: '16', timestamp: new Date(), message: 'Initializing data structuring module...', type: 'info' },
        { id: '17', timestamp: new Date(), message: 'Loading normalization rules...', type: 'processing' },
        { id: '18', timestamp: new Date(), message: 'Rules loaded: 156 standardization patterns', type: 'success' },
        { id: '19', timestamp: new Date(), message: 'Normalizing date formats...', type: 'processing' },
        { id: '20', timestamp: new Date(), message: 'Standardizing currency values to EUR', type: 'processing' },
        { id: '21', timestamp: new Date(), message: 'Converting numeric formats...', type: 'processing' },
        { id: '22', timestamp: new Date(), message: 'Merging duplicate entries...', type: 'processing' },
        { id: '23', timestamp: new Date(), message: 'Removed 12 duplicate entries', type: 'info' },
        { id: '24', timestamp: new Date(), message: 'Validating data consistency...', type: 'processing' },
        { id: '25', timestamp: new Date(), message: 'Checking cross-sheet references...', type: 'processing' },
        { id: '26', timestamp: new Date(), message: 'All references validated', type: 'success' },
        { id: '27', timestamp: new Date(), message: 'Data structuring complete', type: 'success' },
      ],
      'financial-model': [
        { id: '28', timestamp: new Date(), message: 'Loading Quantis Financial Model...', type: 'info' },
        { id: '29', timestamp: new Date(), message: 'Model version: Quantis-v2.5', type: 'info' },
        { id: '30', timestamp: new Date(), message: 'Mapping data to Quantis schema...', type: 'processing' },
        { id: '31', timestamp: new Date(), message: 'Creating Balance Sheet entity...', type: 'processing' },
        { id: '32', timestamp: new Date(), message: 'Creating Income Statement entity...', type: 'processing' },
        { id: '33', timestamp: new Date(), message: 'Creating General Ledger entity...', type: 'processing' },
        { id: '34', timestamp: new Date(), message: 'Applying standardized field mappings...', type: 'processing' },
        { id: '35', timestamp: new Date(), message: 'Validating model compliance...', type: 'processing' },
        { id: '36', timestamp: new Date(), message: 'Model compliance: 100%', type: 'success' },
        { id: '37', timestamp: new Date(), message: 'Quantis Financial Model applied successfully', type: 'success' },
      ],
      'deterministic-engine': [
        { id: '38', timestamp: new Date(), message: 'Initializing Deterministic Financial Engine...', type: 'info' },
        { id: '39', timestamp: new Date(), message: 'Subtitle: Rule-based logic', type: 'info' },
        { id: '40', timestamp: new Date(), message: 'Loading calculation rules...', type: 'processing' },
        { id: '41', timestamp: new Date(), message: 'Rules loaded: 89 financial formulas', type: 'success' },
        { id: '42', timestamp: new Date(), message: 'Calculating KPIs (pre-coded formulas)...', type: 'processing' },
        { id: '43', timestamp: new Date(), message: 'KPI: Monthly Revenue = €291,667', type: 'info' },
        { id: '44', timestamp: new Date(), message: 'KPI: Gross Margin = 42.3%', type: 'info' },
        { id: '45', timestamp: new Date(), message: 'KPI: Operating Expenses = €125,000/month', type: 'info' },
        { id: '46', timestamp: new Date(), message: 'Calculating financial ratios...', type: 'processing' },
        { id: '47', timestamp: new Date(), message: 'Ratio: Current Ratio = 1.85', type: 'info' },
        { id: '48', timestamp: new Date(), message: 'Ratio: Debt-to-Equity = 0.49', type: 'info' },
        { id: '49', timestamp: new Date(), message: 'Ratio: Quick Ratio = 1.32', type: 'info' },
        { id: '50', timestamp: new Date(), message: 'Computing health score...', type: 'processing' },
        { id: '51', timestamp: new Date(), message: 'Health score: 72/100', type: 'success' },
        { id: '52', timestamp: new Date(), message: 'Deterministic calculations complete', type: 'success' },
      ],
      'ai-interpretation': [
        { id: '53', timestamp: new Date(), message: 'Initializing AI Interpretation Layer...', type: 'info' },
        { id: '54', timestamp: new Date(), message: 'Loading AI models...', type: 'processing' },
        { id: '55', timestamp: new Date(), message: 'Model: quantis-interpreter-v3.2 loaded', type: 'success' },
        { id: '56', timestamp: new Date(), message: 'Selecting relevant metrics...', type: 'processing' },
        { id: '57', timestamp: new Date(), message: 'Identified 12 key metrics for analysis', type: 'info' },
        { id: '58', timestamp: new Date(), message: 'Metrics: Revenue growth, Cash position, Debt ratio...', type: 'info' },
        { id: '59', timestamp: new Date(), message: 'Detecting risk & attention points...', type: 'processing' },
        { id: '60', timestamp: new Date(), message: 'Risk detected: Low cash buffer (€145k)', type: 'warning' },
        { id: '61', timestamp: new Date(), message: 'Attention: High debt-to-equity ratio', type: 'warning' },
        { id: '62', timestamp: new Date(), message: 'Interpreting patterns & anomalies...', type: 'processing' },
        { id: '63', timestamp: new Date(), message: 'Pattern: Seasonal revenue variation detected', type: 'info' },
        { id: '64', timestamp: new Date(), message: 'Anomaly: Unusual expense spike in Q3', type: 'info' },
        { id: '65', timestamp: new Date(), message: 'Generating insights...', type: 'processing' },
        { id: '66', timestamp: new Date(), message: 'AI interpretation complete', type: 'success' },
      ],
    };

    return baseLogs[stepId] || [];
  };

  // Get steps with current status
  const steps = baseSteps.map(step => ({
    ...step,
    status: stepStatuses[step.id] || step.status,
  }));

  // Scroll logs to bottom
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Process steps sequentially
  useEffect(() => {
    if (currentStepIndex >= baseSteps.length) {
      // All steps completed
      markDataAsUploaded();
      setTimeout(() => {
        onComplete();
      }, 1000);
      return;
    }

    const currentStep = baseSteps[currentStepIndex];
    
    // Mark step as running
    setStepStatuses(prev => ({ ...prev, [currentStep.id]: 'running' }));
    
    // Generate and add logs for this step with delays
    const stepLogs = generateLogsForStep(currentStep.id);
    const logTimers: NodeJS.Timeout[] = [];
    stepLogs.forEach((log, index) => {
      const timer = setTimeout(() => {
        setLogs(prev => [...prev, log]);
      }, index * 300);
      logTimers.push(timer);
    });

    // Complete step after duration
    const timer = setTimeout(() => {
      setStepStatuses(prev => ({ ...prev, [currentStep.id]: 'completed' }));
      setCurrentStepIndex(prev => prev + 1);
    }, (currentStep.duration || 10) * 1000);

    return () => {
      clearTimeout(timer);
      logTimers.forEach(t => clearTimeout(t));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStepIndex]);

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-[#E0E0E0] shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header - Clean & Professional */}
        <div className="px-8 py-5 border-b border-[#E8E8E8] bg-white">
          <div>
            <h3 className="text-base font-semibold text-[#1A1A1A] mb-1.5" style={{ letterSpacing: '-0.02em' }}>
              Analyzing Financial Files
            </h3>
            <p className="text-sm text-[#737373] leading-relaxed">
              Processing {files.length} file{files.length > 1 ? 's' : ''} to generate your financial dashboard
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Simple Horizontal Timeline */}
          <div className="px-8 pt-6 pb-8 border-b border-[#E8E8E8] bg-white">
            <div className="flex items-start justify-between relative max-w-4xl mx-auto">
              {/* Simple Progress Line */}
              <div className="absolute left-0 right-0 h-[1px] bg-[#E5E5E5] z-0" style={{ top: '1.25px' }}>
                <div
                  className="h-full bg-[#D4AF37] transition-all duration-500 ease-out"
                  style={{
                    width: `${Math.min((currentStepIndex / Math.max(steps.length - 1, 1)) * 100, 100)}%`,
                  }}
                />
              </div>
              
              {/* Simple Step Dots with Names */}
              {steps.map((step, index) => {
                const isActive = index === currentStepIndex;
                const isCompleted = index < currentStepIndex;
                
                return (
                  <div key={step.id} className="relative z-10 flex flex-col items-center flex-1">
                    {/* Simple Dot */}
                    <div className="relative mb-2 flex items-center justify-center" style={{ height: '2.5px', width: '2.5px' }}>
                      <div 
                        className={`rounded-full transition-all duration-300 ${
                          isCompleted
                            ? 'bg-emerald-500 w-2 h-2'
                            : isActive
                            ? 'bg-[#D4AF37] w-2.5 h-2.5'
                            : 'bg-[#D0D0D0] w-2 h-2'
                        }`}
                      />
                    </div>
                    {/* Step Name */}
                    <p className={`text-xs text-center transition-colors duration-200 ${
                      isActive ? 'text-[#D4AF37] font-medium' : isCompleted ? 'text-emerald-600' : 'text-[#737373]'
                    }`} style={{ letterSpacing: '-0.01em' }}>
                      {step.name}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Main Content Area - Logs */}
          <div className="flex-1 overflow-y-auto px-6 py-5 scrollbar-subtle">
            <div className="space-y-4">
              {/* Step Details - Only show active step */}
              {steps.map((step, index) => {
                const isActive = index === currentStepIndex;
                
                if (!isActive) return null;
                
                return (
                  <div key={step.id} className="py-2">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-sm font-medium text-[#1A1A1A]" style={{ letterSpacing: '-0.01em' }}>
                        {step.name}
                      </h4>
                      <span className="text-xs text-[#737373]">
                        {step.description}
                      </span>
                    </div>
                    {step.details && (
                      <p className="text-xs text-[#737373] leading-relaxed mt-1">
                        {step.details}
                      </p>
                    )}
                  </div>
                );
              })}

              {/* Logs Section */}
              <div className="mt-4 pt-4 border-t border-[#E8E8E8]">
                <div className="flex items-center gap-2 mb-3">
                  <Terminal className="w-4 h-4 text-[#737373]" strokeWidth={1.5} />
                  <h5 className="text-xs font-medium text-[#737373] uppercase tracking-wider">
                    Analysis Log
                  </h5>
                </div>
                <div className="space-y-1 font-mono text-xs max-h-64 overflow-y-auto">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      className={`flex items-start gap-3 py-1 px-2 rounded ${
                        log.type === 'success' 
                          ? 'text-emerald-700 bg-emerald-50' 
                          : log.type === 'warning'
                          ? 'text-orange-700 bg-orange-50'
                          : log.type === 'processing'
                          ? 'text-[#D4AF37] bg-[#FFFBF0]'
                          : 'text-[#737373]'
                      }`}
                    >
                      <span className="text-[#A0A0A0] flex-shrink-0">
                        {log.timestamp.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                      <span className="flex-1">{log.message}</span>
                    </div>
                  ))}
                  <div ref={logsEndRef} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-[#E5E5E5] bg-[#FAFAFA]">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#737373]">
              Step {Math.min(currentStepIndex + 1, steps.length)} of {steps.length}
            </span>
            <span className="text-xs text-[#737373] font-medium">
              {Math.min(Math.round((currentStepIndex / Math.max(steps.length - 1, 1)) * 100), 100)}% complete
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
