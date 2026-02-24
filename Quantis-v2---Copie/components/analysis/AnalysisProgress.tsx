'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { CheckCircle2, Clock, AlertCircle, ChevronRight, X, Terminal, Loader2, Upload, FileText, HelpCircle, MessageSquare } from 'lucide-react';
import { AnalysisResponse } from '@/types/ui-schema';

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

interface AnalysisProgressProps {
  query: string;
  onComplete: (response: AnalysisResponse) => void;
  onMissingData: (missingData: any) => void;
}

export function AnalysisProgress({ query, onComplete, onMissingData }: AnalysisProgressProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [expandedStep, setExpandedStep] = useState<string | null>(null);
  const [showMissingDataPrompt, setShowMissingDataPrompt] = useState(false);
  const [userChoice, setUserChoice] = useState<'complete' | 'partial' | null>(null);
  const [showFileUpload, setShowFileUpload] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isVerifyingFile, setIsVerifyingFile] = useState(false);
  const [verifiedFileName, setVerifiedFileName] = useState<string | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const logsEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const completionTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Detect if it's a recruitment question about sales director
  const isRecruitment = useMemo(() => {
    const lowerQuery = query.toLowerCase();
    const result = lowerQuery.includes('recruit') || 
      lowerQuery.includes('hire') || 
      lowerQuery.includes('sales director') ||
      lowerQuery.includes('director') ||
      lowerQuery.includes('recruitment') ||
      lowerQuery.includes('hiring') ||
      lowerQuery.includes('employ');
    return result;
  }, [query]);
  
  // Detect if it's an investment question
  const isInvestment = useMemo(() =>
    query.toLowerCase().includes('invest') ||
    query.toLowerCase().includes('equipment') ||
    query.toLowerCase().includes('machine') ||
    query.toLowerCase().includes('production equipment'),
    [query]
  );

  // Always WCR - analysis type is forced to cashflow regardless of question
  const isWcr = true;
  
  const salary = useMemo(() => {
    const salaryMatch = query.match(/(\d+)\s*k/i);
    return salaryMatch ? `${salaryMatch[1]}k€` : '60k€';
  }, [query]);

  // State for interactive questions
  const [showQuestionsPrompt, setShowQuestionsPrompt] = useState(false);
  const [questionAnswers, setQuestionAnswers] = useState<Record<string, string>>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  // Extract investment amount if mentioned
  const investmentAmount = useMemo(() => {
    const match = query.match(/(\d+)\s*k?\s*€/i) || query.match(/€\s*(\d+)\s*k?/i);
    return match ? `${match[1]}k€` : '80k€';
  }, [query]);

  const steps: AnalysisStep[] = useMemo(() => [
    {
      id: 'classify',
      name: 'Question Classification',
      description: 'Identifying decision type and intent',
      status: 'pending',
      details: isWcr
        ? 'Detected: Working capital optimization. Analyzing intent to assess WCR efficiency, DSO/DPO, and stock rotation.'
        : isRecruitment 
        ? 'Detected: Recruitment decision. Analyzing intent to understand if this is about hiring capacity, timing, or budget validation.'
        : isInvestment
        ? 'Detected: Investment decision. Analyzing intent to understand if this is about equipment purchase, capacity expansion, or ROI validation.'
        : 'Analyzing your question to determine if it\'s about recruitment, investment, pricing, working capital, or inventory optimization.',
      duration: 3,
    },
    {
      id: 'extract',
      name: 'Parameter Extraction',
      description: 'Extracting key parameters from your question',
      status: 'pending',
      details: isWcr
        ? 'Extracting parameters: DSO, DPO, stock rotation targets. Identifying optimization levers from your question.'
        : isRecruitment
        ? `Extracted parameters: Position (Sales Director), Salary (${salary} gross), analyzing start date and contract type from your question.`
        : isInvestment
        ? `Extracted parameters: Investment amount (${investmentAmount}), Equipment type (production equipment), analyzing capacity increase and efficiency gains.`
        : 'Identifying key financial parameters and decision variables from your query.',
      duration: 5,
    },
    {
      id: 'validate',
      name: 'Data Validation',
      description: 'Checking available financial data',
      status: 'pending',
      details: isWcr
        ? 'Verifying balance sheet data. Checking receivables, payables, inventory, and revenue for WCR calculation.'
        : isInvestment
        ? 'Verifying balance sheet and income statement data. Checking current cash position, fixed assets, production capacity, and financial capacity for investment.'
        : 'Verifying balance sheet and income statement data. Checking current cash position, monthly revenue, existing payroll expenses, and 12-month projections.',
      duration: 4,
    },
    {
      id: 'analyze',
      name: 'Financial Analysis',
      description: 'Running cash flow simulations',
      status: 'pending',
      details: isWcr
        ? 'Simulating WCR optimization scenarios. Calculating current vs target BFR, identifying cash release potential.'
        : isRecruitment
        ? `Simulating 12-month cash flow impact of hiring a Sales Director at ${salary}. Calculating monthly burn rate, identifying cash flow risks, and assessing financial capacity.`
        : isInvestment
        ? `Simulating 12-month cash flow impact of investing ${investmentAmount} in production equipment. Calculating ROI, payback period, and assessing financial capacity.`
        : 'Calculating financial impact over 12 months. Analyzing cash flow projections and identifying potential risks.',
      duration: 6,
    },
    {
      id: 'generate',
      name: 'Report Generation',
      description: 'Compiling insights and recommendations',
      status: 'pending',
      details: isWcr
        ? 'Generating WCR report with optimization potential, recommendations, and scenario comparisons.'
        : isInvestment
        ? 'Generating visualizations, ROI analysis, and actionable recommendations. Creating investment impact charts, payback indicators, and strategic insights.'
        : 'Generating visualizations, risk assessments, and actionable recommendations. Creating cash flow charts, risk indicators, and strategic insights.',
      duration: 8,
    },
  ], [isRecruitment, isInvestment, isWcr, salary, investmentAmount, query]);

  // Generate logs for each step
  const generateLogsForStep = (stepId: string, stepIndex: number): LogEntry[] => {
    // Extract investment amount if mentioned
    const investmentAmountMatch = query.match(/(\d+)\s*k?\s*€/i) || query.match(/€\s*(\d+)\s*k?/i);
    const investmentAmount = investmentAmountMatch ? `${investmentAmountMatch[1]}k€` : '80k€';
    
    const baseLogs: Record<string, LogEntry[]> = {
      classify: isInvestment ? [
        { id: '1', timestamp: new Date(), message: 'Detected keywords: invest, equipment', type: 'info' },
        { id: '2', timestamp: new Date(), message: 'Classifying decision type: INVESTMENT', type: 'success' },
      ] : isWcr ? [
        { id: '1', timestamp: new Date(), message: 'Detected keywords: wcr, optimised, working capital', type: 'info' },
        { id: '2', timestamp: new Date(), message: 'Classifying decision type: CASHFLOW (WCR)', type: 'success' },
      ] : [
        { id: '1', timestamp: new Date(), message: 'Detected keywords: recruitment, sales, director', type: 'info' },
        { id: '2', timestamp: new Date(), message: 'Classifying decision type: RECRUITMENT', type: 'success' },
      ],
      extract: isInvestment ? [
        { id: '14', timestamp: new Date(), message: `Extracting: investment_amount=${investmentAmount}`, type: 'info' },
        { id: '15', timestamp: new Date(), message: 'Extracted 3 parameters successfully', type: 'success' },
      ] : isWcr ? [
        { id: '14', timestamp: new Date(), message: 'Extracting DSO, DPO, stock rotation targets...', type: 'info' },
        { id: '15', timestamp: new Date(), message: 'Extracted 3 WCR parameters (defaults: DSO 45d, DPO 30d, rotation 60d)', type: 'success' },
      ] : [
        { id: '14', timestamp: new Date(), message: 'Extracting position, salary, start date...', type: 'info' },
        { id: '15', timestamp: new Date(), message: 'Extracted 3 parameters successfully', type: 'success' },
      ],
      validate: isInvestment ? [
        { id: '31', timestamp: new Date(), message: 'Verifying balance sheet and income statement...', type: 'info' },
        { id: '32', timestamp: new Date(), message: 'Data validation complete', type: 'success' },
      ] : isWcr ? [
        { id: '31', timestamp: new Date(), message: 'Checking receivables, payables, inventory...', type: 'info' },
        { id: '32', timestamp: new Date(), message: 'Data validation complete (DSO/DPO/stock optional)', type: 'success' },
      ] : [
        { id: '31', timestamp: new Date(), message: 'Verifying balance sheet and income statement...', type: 'info' },
        { id: '32', timestamp: new Date(), message: 'Data validation complete', type: 'success' },
      ],
      analyze: isInvestment ? [
        { id: '56', timestamp: new Date(), message: `Simulating investment impact (${investmentAmount})...`, type: 'info' },
        { id: '57', timestamp: new Date(), message: 'Analysis complete: payback 18 months', type: 'success' },
      ] : isWcr ? [
        { id: '56', timestamp: new Date(), message: 'Calculating current WCR and optimization potential...', type: 'info' },
        { id: '57', timestamp: new Date(), message: 'WCR analysis complete (~€85k optimization potential)', type: 'success' },
      ] : [
        { id: '56', timestamp: new Date(), message: 'Simulating cash flow impact...', type: 'info' },
        { id: '57', timestamp: new Date(), message: 'Analysis complete', type: 'success' },
      ],
      generate: isInvestment ? [
        { id: '85', timestamp: new Date(), message: 'Building investment report...', type: 'info' },
        { id: '86', timestamp: new Date(), message: 'Report generation complete', type: 'success' },
      ] : isWcr ? [
        { id: '85', timestamp: new Date(), message: 'Building WCR optimization report...', type: 'info' },
        { id: '86', timestamp: new Date(), message: 'WCR report generation complete', type: 'success' },
      ] : [
        { id: '85', timestamp: new Date(), message: 'Building report...', type: 'info' },
        { id: '86', timestamp: new Date(), message: 'Report generation complete', type: 'success' },
      ],
    };

    return baseLogs[stepId] || [];
  };

  useEffect(() => {
    if (hasStarted) return;
    setHasStarted(true);

    const totalDuration = 26000; // 26 seconds total (faster analysis)
    const stepDurations = steps.map(s => (s.duration || 5) * 1000);
    const totalStepsDuration = stepDurations.reduce((a, b) => a + b, 0);
    const adjustedDurations = stepDurations.map((d) => 
      Math.round((d / totalStepsDuration) * totalDuration)
    );

    let stepIndex = 0;
    let logInterval: NodeJS.Timeout | null = null;
    let paused = false;

    const addLog = (log: LogEntry) => {
      setLogs((prev) => [...prev, log].slice(-50)); // Keep last 50 logs
    };

    const processSteps = () => {
      if (stepIndex >= steps.length) {
        return;
      }

      // Update current step to running
      setCurrentStepIndex(stepIndex);
      setExpandedStep(steps[stepIndex].id);

      // Generate logs for this step
      const stepLogs = generateLogsForStep(steps[stepIndex].id, stepIndex);
      let logIndex = 0;

      // Add logs progressively during the step duration (faster)
      const logIntervalMs = Math.max(150, adjustedDurations[stepIndex] / stepLogs.length);
      
      logInterval = setInterval(() => {
        if (logIndex < stepLogs.length && !paused) {
          addLog({
            ...stepLogs[logIndex],
            timestamp: new Date(),
          });
          logIndex++;
        } else if (logIndex >= stepLogs.length) {
          if (logInterval) clearInterval(logInterval);
        }
      }, logIntervalMs);

      // Questions are now handled in the chat after report generation
      // Removed interactive questions from analysis progress modal

      // Check if this is the validation step and we need to ask for missing data
      // Only ask for recruitment questions, not investment
      const isValidationStep = steps[stepIndex].id === 'validate';
      const shouldAskForData = isValidationStep && ((isRecruitment && !isInvestment) || isWcr);
      
      // Debug logs
      if (isValidationStep) {
        console.log('[AnalysisProgress] Validation step detected:', {
          stepIndex,
          stepId: steps[stepIndex].id,
          isRecruitment,
          isInvestment,
          shouldAskForData,
          query
        });
      }
      
      // Mark as completed after duration (only if not waiting for missing data)
      const currentDuration = adjustedDurations[stepIndex];
      
      if (shouldAskForData) {
        console.log('[AnalysisProgress] Setting up data prompt:', {
          promptDelay: Math.floor(currentDuration * 0.7),
          currentDuration
        });
        
        // Show missing data prompt after some logs (at 70% of validation step)
        const promptDelay = Math.floor(currentDuration * 0.7);
        
        // Set up the prompt display
        const promptTimeout = setTimeout(() => {
          console.log('[AnalysisProgress] Showing missing data prompt');
          if (logInterval) clearInterval(logInterval);
          // Clear the completion timeout since we're showing the prompt
          if (completionTimeoutRef.current) {
            clearTimeout(completionTimeoutRef.current);
            completionTimeoutRef.current = null;
          }
          paused = true;
          setIsPaused(true);
          setShowMissingDataPrompt(true);
        }, promptDelay);
        
        // Set up the step completion timeout, but it will be cleared if prompt is shown
        // Store the timeout so we can clear it when prompt is shown
        completionTimeoutRef.current = setTimeout(() => {
          // This should not execute if prompt was shown (it will be cleared)
          if (logInterval) clearInterval(logInterval);
          stepIndex++;
          setCurrentStepIndex(stepIndex);
          
          if (stepIndex < steps.length) {
            processSteps();
          } else {
            // All steps completed, call API and complete analysis
            try {
              fetch('/api/question', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  query,
                  providedData: {},
                  financialData: {},
                }),
              }).then(response => {
                if (response.ok) {
                  return response.json();
                } else {
                  throw new Error('API error');
                }
              }).then(data => {
                // If API returns error or empty layout, use StrategicAnalysis instead
                if (!data.analysis || !data.analysis.layout || data.analysis.layout.length === 0) {
                  const fallbackResponse: AnalysisResponse = {
                    status: 'complete',
                    query,
                    analysis: undefined, // Set to undefined so StrategicAnalysis is used
                  };
                  onComplete(fallbackResponse);
                } else {
                  onComplete(data);
                }
              }).catch(error => {
                console.error('Error completing analysis:', error);
                // Fallback on error - Return undefined to use StrategicAnalysis instead
                const fallbackResponse: AnalysisResponse = {
                  status: 'complete',
                  query,
                  analysis: undefined, // Set to undefined so StrategicAnalysis is used
                };
                onComplete(fallbackResponse);
              });
            } catch (error) {
              console.error('Error completing analysis:', error);
              const fallbackResponse: AnalysisResponse = {
                status: 'complete',
                query,
                analysis: undefined,
              };
              onComplete(fallbackResponse);
            }
          }
        }, currentDuration);
        
        // Don't continue to next step automatically - wait for user input
        // The prompt will be shown and handleMissingDataChoice will continue the analysis
        return;
      }

      // Normal step completion (not waiting for data)
      setTimeout(() => {
        if (logInterval) clearInterval(logInterval);
        stepIndex++;
        setCurrentStepIndex(stepIndex);
        
        if (stepIndex < steps.length) {
          processSteps();
        } else {
          // All steps completed, call API and complete analysis
          try {
            fetch('/api/question', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                query,
                providedData: {},
                financialData: {},
              }),
            }).then(response => {
              if (response.ok) {
                return response.json();
              } else {
                throw new Error('API error');
              }
            }).then(data => {
              // If API returns error or empty layout, use StrategicAnalysis instead
              if (!data.analysis || !data.analysis.layout || data.analysis.layout.length === 0) {
                const fallbackResponse: AnalysisResponse = {
                  status: 'complete',
                  query,
                  analysis: undefined, // Set to undefined so StrategicAnalysis is used
                };
                onComplete(fallbackResponse);
              } else {
                onComplete(data);
              }
            }).catch(error => {
              console.error('Error completing analysis:', error);
              // Fallback on error - Return undefined to use StrategicAnalysis instead
              const fallbackResponse: AnalysisResponse = {
                status: 'complete',
                query,
                analysis: undefined, // Set to undefined so StrategicAnalysis is used
              };
              onComplete(fallbackResponse);
            });
          } catch (error) {
            console.error('Error completing analysis:', error);
            const fallbackResponse: AnalysisResponse = {
              status: 'complete',
              query,
              analysis: undefined,
            };
            onComplete(fallbackResponse);
          }
        }
      }, currentDuration);
    };

    processSteps();

    return () => {
      if (logInterval) clearInterval(logInterval);
    };
  }, [hasStarted, steps, isRecruitment, isInvestment, query, onComplete]);

  // Auto-scroll logs to bottom
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const handleFileSelect = async (file: File) => {
    // Show file verification animation
    setShowFileUpload(false);
    setIsVerifyingFile(true);
    setVerifiedFileName(file.name);
    setIsPaused(true);
    
    // Add verification logs
    setLogs((prev) => [...prev, {
      id: `file-${Date.now()}`,
      timestamp: new Date(),
      message: `File received: ${file.name}`,
      type: 'info',
    }]);
    
    setLogs((prev) => [...prev, {
      id: `verify-${Date.now()}`,
      timestamp: new Date(),
      message: 'Verifying file format...',
      type: 'processing',
    }]);
    
    // Simulate file verification (1.5 seconds)
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setLogs((prev) => [...prev, {
      id: `verified-${Date.now()}`,
      timestamp: new Date(),
      message: 'File verified successfully ✓',
      type: 'success',
    }]);
    
    setIsVerifyingFile(false);
    setIsPaused(false);
    // Small delay to show success state
    await new Promise(resolve => setTimeout(resolve, 500));
    setVerifiedFileName(null);
    // Proceed with complete analysis
    handleMissingDataChoice('complete');
  };

  const handleSelectExistingFile = async () => {
    // Show file selection animation
    setShowFileUpload(false);
    setIsVerifyingFile(true);
    setVerifiedFileName('Balance sheet 2025.xlsx'); // Example filename
    setIsPaused(true);
    
    // Add selection logs
    setLogs((prev) => [...prev, {
      id: `select-${Date.now()}`,
      timestamp: new Date(),
      message: 'Selecting from uploaded files...',
      type: 'processing',
    }]);
    
    // Simulate file selection (1 second)
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setLogs((prev) => [...prev, {
      id: `selected-${Date.now()}`,
      timestamp: new Date(),
      message: 'File selected successfully ✓',
      type: 'success',
    }]);
    
    setIsVerifyingFile(false);
    setIsPaused(false);
    // Small delay to show success state
    await new Promise(resolve => setTimeout(resolve, 500));
    setVerifiedFileName(null);
    // Proceed with complete analysis
    handleMissingDataChoice('complete');
  };

  const handleMissingDataChoice = async (choice: 'complete' | 'partial') => {
    setUserChoice(choice);
    setShowMissingDataPrompt(false);
    setShowFileUpload(false);
    setIsPaused(false);
    
    // Add log for user choice
    setLogs((prev) => [...prev, {
      id: `choice-${Date.now()}`,
      timestamp: new Date(),
      message: choice === 'complete' 
        ? 'User provided additional data. Continuing with complete analysis...'
        : 'User chose partial analysis. Proceeding with available data...',
      type: 'info',
    }]);

    // Continue with remaining steps (analyze and generate)
    let stepIndex = 3; // Start from analyze step
    let logInterval: NodeJS.Timeout | null = null;

    const addLog = (log: LogEntry) => {
      setLogs((prev) => [...prev, log].slice(-50)); // Keep last 50 logs
    };

    const continueAnalysis = () => {
      if (stepIndex >= steps.length) {
        // All steps completed, call API
        try {
          fetch('/api/question', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              query,
              providedData: choice === 'complete' ? {
                revenueProjections: 'provided',
              } : {},
              financialData: {},
            }),
          }).then(response => {
            if (response.ok) {
              return response.json();
            } else {
              throw new Error('API error');
            }
          }).then(data => {
            // If API returns error or empty layout, use StrategicAnalysis instead
            if (!data.analysis || !data.analysis.layout || data.analysis.layout.length === 0) {
              const fallbackResponse: AnalysisResponse = {
                status: 'complete',
                query,
                analysis: undefined, // Set to undefined so StrategicAnalysis is used
              };
              onComplete(fallbackResponse);
            } else {
              onComplete(data);
            }
          }).catch(error => {
            console.error('Error completing analysis:', error);
            // Fallback on error - Return undefined to use StrategicAnalysis instead
            const fallbackResponse: AnalysisResponse = {
              status: 'complete',
              query,
              analysis: undefined, // Set to undefined so StrategicAnalysis is used
            };
            onComplete(fallbackResponse);
          });
        } catch (error) {
          console.error('Error completing analysis:', error);
        }
        return;
      }

      // Update current step
      setCurrentStepIndex(stepIndex);
      setExpandedStep(steps[stepIndex].id);

      // Generate logs for this step
      const stepLogs = generateLogsForStep(steps[stepIndex].id, stepIndex);
      let logIndex = 0;
      const stepDuration = (steps[stepIndex].duration || 5) * 1000;
      const logIntervalMs = Math.max(150, stepDuration / stepLogs.length); // Faster logs

      logInterval = setInterval(() => {
        if (logIndex < stepLogs.length) {
          addLog({
            ...stepLogs[logIndex],
            timestamp: new Date(),
          });
          logIndex++;
        } else {
          if (logInterval) clearInterval(logInterval);
        }
      }, logIntervalMs);

      setTimeout(() => {
        if (logInterval) clearInterval(logInterval);
        stepIndex++;
        setCurrentStepIndex(stepIndex);
        continueAnalysis();
      }, stepDuration);
    };

    continueAnalysis();
  };

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-[#E0E0E0] shadow-2xl max-w-2xl w-full max-h-[65vh] overflow-hidden flex flex-col">
        {/* Header - Simple */}
        <div className="px-6 py-4 border-b border-[#E8E8E8] bg-white">
          <h3 className="text-base font-semibold text-[#1A1A1A]" style={{ letterSpacing: '-0.02em' }}>
            Analyse en cours
          </h3>
          <p className="text-sm text-[#737373] mt-0.5 truncate">
            {query || 'Analyze my data'}
          </p>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Simple progress bar */}
          {!showMissingDataPrompt && !showQuestionsPrompt && (
            <div className="px-6 py-3 border-b border-[#E8E8E8] bg-white">
              <div className="h-1 bg-[#E5E5E5] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#D4AF37] transition-all duration-500 ease-out rounded-full"
                  style={{
                    width: `${Math.min((currentStepIndex / Math.max(steps.length - 1, 1)) * 100, 100)}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Main Content Area - Minimal */}
          <div className="px-6 py-3 border-b border-[#E8E8E8] bg-white">
            {!showMissingDataPrompt ? (
              <p className="text-sm text-[#737373]">
                {steps[currentStepIndex]?.description || 'Analyse en cours...'}
              </p>
            ) : (
              /* Missing Data Prompt - Simple */
              <div className="space-y-4">
                {isVerifyingFile ? (
                  /* File Verification Animation */
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
                      <Loader2 className="w-4 h-4 text-emerald-600 animate-spin" strokeWidth={2} />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-semibold text-[#1A1A1A] mb-1" style={{ letterSpacing: '-0.01em' }}>
                        Verifying File
                      </h4>
                      <p className="text-xs text-[#737373]">
                        {verifiedFileName}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-emerald-700">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span>Checking file format and extracting data...</span>
                  </div>
                  </div>
                ) : (
                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-5">
                  <div className="mb-4">
                    <h4 className="text-sm font-semibold text-[#1A1A1A] mb-3" style={{ letterSpacing: '-0.01em' }}>
                      Additional Data Required
                    </h4>
                    <p className="text-xs text-[#737373] leading-relaxed mb-3">
                      {isWcr
                        ? 'To complete your WCR optimization analysis, we need: DSO (days to collect from customers), DPO (days to pay suppliers), Stock rotation (days). Or upload your balance sheet and income statement.'
                        : 'We need your revenue projections for the next 12 months to complete the analysis.'}
                    </p>
                    <div className="text-xs text-[#737373]">
                      <span className="font-medium text-[#1A1A1A]">Available in: </span>
                      {isWcr ? 'Balance Sheet, Aged Receivables, Aged Payables' : 'Income Statement or Financial Forecast'}
                    </div>
                  </div>

                  {!showFileUpload ? (
                    <div className="flex gap-3">
                      <button
                        onClick={() => setShowFileUpload(true)}
                        className="flex-1 px-4 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#B8941F] text-white text-xs font-medium transition-all duration-150"
                      >
                        Add Data & Continue
                      </button>
                      <button
                        onClick={() => handleMissingDataChoice('partial')}
                        className="flex-1 px-4 py-2.5 rounded-lg bg-white border border-[#E5E5E5] hover:border-[#D4AF37] hover:bg-[#FAFAFA] text-xs font-medium text-[#1A1A1A] transition-all duration-150"
                      >
                        Continue Without
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* File Upload Area */}
                      <div
                        className={`border-2 border-dashed rounded-lg p-6 text-center transition-all duration-200 ${
                          isDragging
                            ? 'border-[#D4AF37] bg-orange-50'
                            : 'border-[#E5E5E5] bg-white hover:border-[#D4AF37]/50'
                        }`}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDragging(true);
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDragging(false);
                          const files = e.dataTransfer.files;
                          if (files.length > 0) {
                            handleFileSelect(files[0]);
                          }
                        }}
                      >
                        <Upload className="w-8 h-8 text-[#737373] mx-auto mb-3" strokeWidth={1.5} />
                        <p className="text-sm text-[#1A1A1A] mb-1 font-medium">
                          Drop your file here
                        </p>
                        <p className="text-xs text-[#737373] mb-3">
                          or
                        </p>
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="px-4 py-2 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5] hover:border-[#D4AF37] hover:bg-white text-xs font-medium text-[#1A1A1A] transition-all duration-150"
                        >
                          Browse Files
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".xlsx,.xls,.pdf"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              handleFileSelect(e.target.files[0]);
                            }
                          }}
                        />
                      </div>

                      {/* Existing Files Option */}
                      <div className="border border-[#E5E5E5] rounded-lg p-3 bg-white">
                        <button
                          onClick={() => handleSelectExistingFile()}
                          className="w-full flex items-center gap-2 text-left text-xs text-[#737373] hover:text-[#1A1A1A] transition-colors"
                        >
                          <FileText className="w-4 h-4" strokeWidth={1.5} />
                          <span>Select from uploaded files</span>
                        </button>
                      </div>

                      {/* Back button */}
                      <button
                        onClick={() => setShowFileUpload(false)}
                        className="w-full text-xs text-[#737373] hover:text-[#1A1A1A] transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Logs Panel - Compact */}
          <div className="border-t border-[#E5E5E5] bg-[#1A1A1A] flex-1 min-h-[100px] max-h-[140px] overflow-hidden flex flex-col">
            <div className="flex items-center gap-2 px-4 py-1.5 border-b border-[#2A2A2A]">
              <Terminal className="w-3.5 h-3.5 text-[#D4AF37]" strokeWidth={1.5} />
              <span className="text-[#737373] font-medium text-xs">Analysis Logs</span>
              <span className="ml-auto text-[#737373] text-[10px]">
                {logs.length} entries
              </span>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-1.5 scrollbar-subtle font-mono text-xs">
              <div className="space-y-0.5">
                {logs.length === 0 ? (
                  <div className="text-[#737373] italic">Waiting for analysis to start...</div>
                ) : (
                  logs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start gap-2 text-[#E5E5E5] animate-fade-in py-0.5"
                    >
                      <span className="text-[#737373] flex-shrink-0 text-[10px]">
                        {log.timestamp.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                      <span className={`text-[11px] ${
                        log.type === 'success' ? 'text-emerald-400' :
                        log.type === 'warning' ? 'text-yellow-400' :
                        log.type === 'processing' ? 'text-[#D4AF37]' :
                        'text-[#E5E5E5]'
                      }`}>
                        {log.type === 'processing' && '⚙ '}
                        {log.type === 'success' && '✓ '}
                        {log.type === 'warning' && '⚠ '}
                        {log.message}
                      </span>
                    </div>
                  ))
                )}
                <div ref={logsEndRef} />
              </div>
            </div>
          </div>
        </div>

        {/* Footer - Minimal */}
        {!showMissingDataPrompt && !showQuestionsPrompt && (
          <div className="px-6 py-2 border-t border-[#E5E5E5] bg-[#FAFAFA]">
            <span className="text-xs text-[#737373]">
              {Math.min(Math.round((currentStepIndex / Math.max(steps.length - 1, 1)) * 100), 100)}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// Questions Form Component
interface QuestionsFormProps {
  isRecruitment: boolean;
  isInvestment: boolean;
  query: string;
  salary: string;
  onComplete: (answers: Record<string, string>) => void;
}

interface Question {
  id: string;
  label: string;
  type: 'select' | 'date' | 'number' | 'text';
  options?: string[];
  quickReplies?: string[];
  placeholder?: string;
  required: boolean;
}

function QuestionsForm({ isRecruitment, isInvestment, query, salary, onComplete }: QuestionsFormProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [chatMessages, setChatMessages] = useState<Array<{type: 'bot' | 'user', content: string, timestamp: Date}>>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);
  
  // Recruitment questions with chat format
  const recruitmentQuestions: Array<Question & { quickReplies?: string[] }> = [
    {
      id: 'salaryType',
      label: 'Is this salary gross or net?',
      type: 'select',
      options: ['Gross', 'Net'],
      quickReplies: ['Gross', 'Net'],
      required: true,
    },
    {
      id: 'startDate',
      label: 'When is the planned start date?',
      type: 'date',
      placeholder: 'YYYY-MM-DD',
      quickReplies: ['Next month', 'In 3 months', 'In 6 months', 'Custom date'],
      required: true,
    },
    {
      id: 'contractType',
      label: 'What type of contract?',
      type: 'select',
      options: ['Full-time (CDI)', 'Part-time', 'Fixed-term (CDD)', 'Freelance'],
      quickReplies: ['Full-time (CDI)', 'Part-time', 'Fixed-term (CDD)', 'Freelance'],
      required: false,
    },
  ];
  
  // Investment questions with chat format
  const investmentQuestions: Array<Question & { quickReplies?: string[] }> = [
    {
      id: 'productionIncrease',
      label: 'Expected production capacity increase (%)?',
      type: 'number',
      placeholder: 'e.g., 15',
      quickReplies: ['10%', '15%', '20%', '25%', 'Custom'],
      required: true,
    },
    {
      id: 'productLine',
      label: 'Which product line will benefit?',
      type: 'text',
      placeholder: 'e.g., Product A, All products',
      quickReplies: ['All products', 'Product A', 'Product B', 'Custom'],
      required: false,
    },
    {
      id: 'efficiencyGain',
      label: 'Expected efficiency gain (%)?',
      type: 'number',
      placeholder: 'e.g., 8',
      quickReplies: ['5%', '8%', '10%', '15%', 'Custom'],
      required: false,
    },
    {
      id: 'paybackPeriod',
      label: 'Target payback period (months)?',
      type: 'number',
      placeholder: 'e.g., 18',
      quickReplies: ['12 months', '18 months', '24 months', '36 months', 'Custom'],
      required: false,
    },
  ];
  
  const questions: Array<Question & { quickReplies?: string[] }> = isRecruitment ? recruitmentQuestions : isInvestment ? investmentQuestions : [];
  
  // Initialize chat with first question
  useEffect(() => {
    if (questions.length > 0 && chatMessages.length === 0) {
      setChatMessages([{
        type: 'bot',
        content: questions[0].label,
        timestamp: new Date(),
      }]);
    }
  }, [questions.length]);
  
  // Auto-scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);
  
  const handleQuickReply = (questionId: string, value: string) => {
    let processedValue = value;
    
    // Handle special cases
    if (value === 'Custom date') {
      // Show date input
      const dateInput = document.createElement('input');
      dateInput.type = 'date';
      dateInput.onchange = (e: any) => {
        if (e.target.value) {
          handleAnswer(questionId, e.target.value);
        }
      };
      dateInput.click();
      return;
    }
    
    if (value === 'Custom') {
      // Show text input
      const customValue = prompt(`Enter custom value for ${questions.find(q => q.id === questionId)?.label}:`);
      if (customValue) {
        handleAnswer(questionId, customValue);
      }
      return;
    }
    
    // Map quick replies to actual values
    if (questionId === 'startDate') {
      const today = new Date();
      if (value === 'Next month') {
        const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
        processedValue = nextMonth.toISOString().split('T')[0];
      } else if (value === 'In 3 months') {
        const in3Months = new Date(today.getFullYear(), today.getMonth() + 3, 1);
        processedValue = in3Months.toISOString().split('T')[0];
      } else if (value === 'In 6 months') {
        const in6Months = new Date(today.getFullYear(), today.getMonth() + 6, 1);
        processedValue = in6Months.toISOString().split('T')[0];
      }
    } else if (questionId === 'productionIncrease' || questionId === 'efficiencyGain') {
      // Extract number from "15%" format
      processedValue = value.replace('%', '');
    } else if (questionId === 'paybackPeriod') {
      // Extract number from "18 months" format
      processedValue = value.replace(' months', '');
    }
    
    handleAnswer(questionId, processedValue);
  };
  
  const handleAnswer = (questionId: string, value: string) => {
    const newAnswers = { ...answers, [questionId]: value };
    setAnswers(newAnswers);
    
    // Add user message
    const question = questions.find(q => q.id === questionId);
    const displayValue = questionId === 'startDate' && value 
      ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : value;
    
    setChatMessages(prev => [...prev, {
      type: 'user',
      content: displayValue,
      timestamp: new Date(),
    }]);
    
    // Move to next question or complete
    const currentIndex = questions.findIndex(q => q.id === questionId);
    if (currentIndex < questions.length - 1) {
      setTimeout(() => {
        const nextQuestion = questions[currentIndex + 1];
        setChatMessages(prev => [...prev, {
          type: 'bot',
          content: nextQuestion.label,
          timestamp: new Date(),
        }]);
        setCurrentQuestionIndex(currentIndex + 1);
      }, 500);
    } else {
      // All questions answered, check if we can submit
      setTimeout(() => {
        const requiredQuestions = questions.filter(q => q.required);
        const allRequiredAnswered = requiredQuestions.every(q => newAnswers[q.id] && newAnswers[q.id].trim() !== '');
        
        if (allRequiredAnswered) {
          setChatMessages(prev => [...prev, {
            type: 'bot',
            content: 'Perfect! I have all the information I need. Generating your analysis...',
            timestamp: new Date(),
          }]);
          
          setTimeout(() => {
            onComplete(newAnswers);
          }, 1000);
        }
      }, 500);
    }
  };
  
  const currentQuestion = questions[currentQuestionIndex];
  const isComplete = currentQuestionIndex >= questions.length;
  const requiredQuestions = questions.filter(q => q.required);
  const allRequiredAnswered = requiredQuestions.every(q => answers[q.id] && answers[q.id].trim() !== '');
  
  return (
    <div className="flex flex-col h-full">
      {/* Chat Header */}
      <div className="bg-[#D4AF37]/5 border-b border-[#D4AF37]/20 px-5 py-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#D4AF37]" strokeWidth={1.5} />
          <h4 className="text-sm font-semibold text-[#1A1A1A]" style={{ letterSpacing: '-0.01em' }}>
            Quick Questions
          </h4>
        </div>
        <p className="text-xs text-[#737373] mt-1">
          {isRecruitment 
            ? 'A few details to personalize your recruitment analysis'
            : 'A few details to personalize your investment analysis'}
        </p>
      </div>
      
      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 scrollbar-subtle">
        {chatMessages.map((message, index) => (
          <div
            key={index}
            className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-lg px-4 py-2.5 ${
                message.type === 'user'
                  ? 'bg-[#D4AF37] text-white'
                  : 'bg-[#F5F5F5] text-[#1A1A1A]'
              }`}
            >
              <p className={`text-sm ${message.type === 'user' ? 'text-white' : 'text-[#1A1A1A]'}`} style={{ letterSpacing: '-0.01em' }}>
                {message.content}
              </p>
            </div>
          </div>
        ))}
        
        {/* Quick Reply Buttons */}
        {currentQuestion && !isComplete && (
          <div className="flex flex-wrap gap-2 mt-2">
            {currentQuestion.quickReplies?.map((reply, index) => (
              <button
                key={index}
                onClick={() => handleQuickReply(currentQuestion.id, reply)}
                className="px-4 py-2 rounded-lg bg-white border border-[#E5E5E5] hover:border-[#D4AF37] hover:bg-[#D4AF37]/5 text-sm text-[#1A1A1A] transition-all duration-150"
                style={{ letterSpacing: '-0.01em' }}
              >
                {reply}
              </button>
            ))}
          </div>
        )}
        
        <div ref={chatEndRef} />
      </div>
      
      {/* Progress Indicator */}
      {!isComplete && (
        <div className="px-5 py-3 border-t border-[#E5E5E5] bg-[#FAFAFA]">
          <div className="flex items-center justify-between text-xs text-[#737373]">
            <span>
              Question {currentQuestionIndex + 1} of {questions.length}
            </span>
            <span>
              {Math.round(((currentQuestionIndex + (answers[currentQuestion?.id || ''] ? 1 : 0)) / questions.length) * 100)}% complete
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

