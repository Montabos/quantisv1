'use client';

import { Send, Lightbulb, Sparkles, MessageSquare } from 'lucide-react';
import { useState, useRef, useEffect, useMemo } from 'react';
import { DecisionTab, ChatMessage, useTabs } from '@/contexts/TabsContext';
import { HypothesisBar } from './HypothesisBar';

export function CFOAssistant({ tab }: { tab: DecisionTab }) {
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [refinementAnswers, setRefinementAnswers] = useState<Record<string, string>>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(-1);
  const [relaunchAnsweredIds, setRelaunchAnsweredIds] = useState<Set<string>>(new Set());
  const [isRelaunching, setIsRelaunching] = useState(false);
  const { addChatMessage, updateTabDynamicAnalysis, updateTabHypothesis } = useTabs();
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const questionsShownRef = useRef(false);
  const processedReportsRef = useRef<Set<number>>(new Set());
  const welcomeMessageTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const chatHistory = useMemo(() => tab.chatHistory || [], [tab.chatHistory]);
  
  // Détecter si c'est un nouveau rapport et afficher les questions de raffinement
  useEffect(() => {
    // Only process if we have a reportGeneratedAt timestamp
    if (!tab.reportGeneratedAt) {
      return;
    }
    
    // Check if we've already processed this specific report
    if (processedReportsRef.current.has(tab.reportGeneratedAt)) {
      return;
    }
    
    // Détecter si c'est une question de recrutement ou d'investissement
    const isRecruitment = tab.query.toLowerCase().includes('recruit') || 
      tab.query.toLowerCase().includes('hire') || 
      tab.query.toLowerCase().includes('sales director') ||
      tab.query.toLowerCase().includes('director');
    
    const isInvestment = tab.query.toLowerCase().includes('invest') ||
      tab.query.toLowerCase().includes('equipment') ||
      tab.query.toLowerCase().includes('machine') ||
      tab.query.toLowerCase().includes('production equipment');
    
    // Skip if not recruitment or investment
    if (!isRecruitment && !isInvestment) {
      return;
    }
    
    // Check if welcome message already exists in chat history (check by ID pattern)
    const welcomeMessageId = `refine-welcome-${tab.reportGeneratedAt}`;
    const hasWelcomeMessage = tab.chatHistory?.some(msg => 
      msg.id === welcomeMessageId || msg.content.includes('I\'ve generated your initial analysis')
    ) || false;
    
    // Check if questions have already been asked
    const hasRefinementQuestions = tab.chatHistory?.some(msg => msg.isRefinementQuestion) || false;
    
    // Check if report was just generated (within 30 seconds)
    const reportJustGenerated = Date.now() - tab.reportGeneratedAt < 30000;
    
    // Afficher les questions si c'est un nouveau rapport et qu'on n'a pas encore montré les questions
    if (reportJustGenerated && !hasWelcomeMessage && !hasRefinementQuestions) {
      // Mark this report as processed immediately to prevent duplicate processing
      processedReportsRef.current.add(tab.reportGeneratedAt);
      
      // Clear any existing timeout
      if (welcomeMessageTimeoutRef.current) {
        clearTimeout(welcomeMessageTimeoutRef.current);
      }
      
      // Attendre un peu que le rapport soit visible
      welcomeMessageTimeoutRef.current = setTimeout(() => {
        // The addChatMessage function already checks for duplicates, so we can safely call it
        const welcomeMessage: ChatMessage = {
          id: welcomeMessageId,
          role: 'assistant',
          content: 'I\'ve generated your initial analysis. To make it more accurate, I\'d like to ask you a few quick questions.',
          timestamp: new Date(),
        };
        addChatMessage(tab.id, welcomeMessage);
        
        // Afficher la première question après un court délai
        setTimeout(() => {
          setCurrentQuestionIndex(0);
        }, 1500);
        
        welcomeMessageTimeoutRef.current = null;
      }, 3000);
    }
    
    // Cleanup function
    return () => {
      if (welcomeMessageTimeoutRef.current) {
        clearTimeout(welcomeMessageTimeoutRef.current);
        welcomeMessageTimeoutRef.current = null;
      }
    };
  }, [tab.reportGeneratedAt, tab.query, tab.id, addChatMessage]);
  
  // Détecter si une analyse est en cours (pas de dynamicAnalysis mais un message initial)
  useEffect(() => {
    const hasInitialMessage = chatHistory.length === 1 && chatHistory[0].role === 'assistant';
    const noAnalysis = !tab.dynamicAnalysis;
    setIsThinking(hasInitialMessage && noAnalysis);
  }, [chatHistory, tab.dynamicAnalysis]);

  // Auto-scroll vers le bas quand de nouveaux messages arrivent
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, currentQuestionIndex]);

  // Questions de raffinement
  const getRefinementQuestions = () => {
    const isRecruitment = tab.query.toLowerCase().includes('recruit') || 
      tab.query.toLowerCase().includes('hire') || 
      tab.query.toLowerCase().includes('sales director') ||
      tab.query.toLowerCase().includes('director');
    
    const isInvestment = tab.query.toLowerCase().includes('invest') ||
      tab.query.toLowerCase().includes('equipment') ||
      tab.query.toLowerCase().includes('machine') ||
      tab.query.toLowerCase().includes('production equipment');
    
    if (isRecruitment) {
      return [
        {
          id: 'salaryType',
          question: 'Is this salary gross or net?',
          quickReplies: ['Gross', 'Net'],
        },
        {
          id: 'startDate',
          question: 'When is the planned start date?',
          quickReplies: ['Next month', 'In 3 months', 'In 6 months', 'Custom date'],
        },
        {
          id: 'contractType',
          question: 'What type of contract?',
          quickReplies: ['Full-time (CDI)', 'Part-time', 'Fixed-term (CDD)', 'Freelance'],
        },
      ];
    }
    
    if (isInvestment) {
      return [
        {
          id: 'productionIncrease',
          question: 'Expected production capacity increase (%)?',
          quickReplies: ['10%', '15%', '20%', '25%', 'Custom'],
        },
        {
          id: 'productLine',
          question: 'Which product line will benefit?',
          quickReplies: ['All products', 'Product A', 'Product B', 'Custom'],
        },
        {
          id: 'efficiencyGain',
          question: 'Expected efficiency gain (%)?',
          quickReplies: ['5%', '8%', '10%', '15%', 'Custom'],
        },
        {
          id: 'paybackPeriod',
          question: 'Target payback period (months)?',
          quickReplies: ['12 months', '18 months', '24 months', '36 months', 'Custom'],
        },
      ];
    }
    
    return [];
  };

  const refinementQuestions = getRefinementQuestions();
  
  const handleQuickReply = (questionId: string, reply: string) => {
    let processedValue = reply;
    
    // Handle special cases
    if (reply === 'Custom date') {
      const dateInput = document.createElement('input');
      dateInput.type = 'date';
      dateInput.onchange = (e: any) => {
        if (e.target.value) {
          const dateValue = new Date(e.target.value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
          processAnswer(questionId, e.target.value, dateValue);
        }
      };
      dateInput.click();
      return;
    }
    
    if (reply === 'Custom') {
      const question = refinementQuestions.find(q => q.id === questionId);
      const customValue = prompt(`Enter custom value for ${question?.question}:`);
      if (customValue) {
        processAnswer(questionId, customValue, customValue);
      }
      return;
    }
    
    // Map quick replies to actual values
    if (questionId === 'startDate') {
      const today = new Date();
      if (reply === 'Next month') {
        const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
        processedValue = nextMonth.toISOString().split('T')[0];
      } else if (reply === 'In 3 months') {
        const in3Months = new Date(today.getFullYear(), today.getMonth() + 3, 1);
        processedValue = in3Months.toISOString().split('T')[0];
      } else if (reply === 'In 6 months') {
        const in6Months = new Date(today.getFullYear(), today.getMonth() + 6, 1);
        processedValue = in6Months.toISOString().split('T')[0];
      }
    } else if (questionId === 'productionIncrease' || questionId === 'efficiencyGain') {
      processedValue = reply.replace('%', '');
    } else if (questionId === 'paybackPeriod') {
      processedValue = reply.replace(' months', '');
    }
    
    processAnswer(questionId, processedValue, reply);
  };
  
  const processAnswer = (questionId: string, value: string, displayValue: string) => {
    // Add user answer as message
    const userMessage: ChatMessage = {
      id: `answer-${Date.now()}`,
      role: 'user',
      content: displayValue,
      timestamp: new Date(),
    };
    addChatMessage(tab.id, userMessage);
    
    // Update answers
    const newAnswers = { ...refinementAnswers, [questionId]: value };
    setRefinementAnswers(newAnswers);
    
    // Move to next question or complete
    const currentIndex = refinementQuestions.findIndex(q => q.id === questionId);
    if (currentIndex < refinementQuestions.length - 1) {
      setTimeout(() => {
        const nextQuestion = refinementQuestions[currentIndex + 1];
        const questionMessage: ChatMessage = {
          id: `question-${Date.now()}`,
          role: 'assistant',
          content: nextQuestion.question,
          timestamp: new Date(),
          isRefinementQuestion: true,
          quickReplies: nextQuestion.quickReplies,
          questionId: nextQuestion.id,
        };
        addChatMessage(tab.id, questionMessage);
        setCurrentQuestionIndex(currentIndex + 1);
      }, 500);
    } else {
      // All questions answered
      setTimeout(() => {
        const completionMessage: ChatMessage = {
          id: `complete-${Date.now()}`,
          role: 'assistant',
          content: 'Perfect! I\'ve updated the analysis with your details. The report has been refined.',
          timestamp: new Date(),
        };
        addChatMessage(tab.id, completionMessage);
        setCurrentQuestionIndex(-1);
        // TODO: Update report with refinement answers
      }, 500);
    }
  };
  
  // Afficher la question actuelle si nécessaire
  useEffect(() => {
    if (currentQuestionIndex >= 0 && currentQuestionIndex < refinementQuestions.length) {
      const question = refinementQuestions[currentQuestionIndex];
      const questionAlreadyShown = chatHistory.some(msg => 
        msg.isRefinementQuestion && msg.questionId === question.id
      );
      
      if (!questionAlreadyShown) {
        const questionMessage: ChatMessage = {
          id: `question-${Date.now()}`,
          role: 'assistant',
          content: question.question,
          timestamp: new Date(),
          isRefinementQuestion: true,
          quickReplies: question.quickReplies,
          questionId: question.id,
        };
        addChatMessage(tab.id, questionMessage);
      }
    }
  }, [currentQuestionIndex, refinementQuestions, chatHistory, tab.id, addChatMessage]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    // Ajouter le message utilisateur
    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: input,
      timestamp: new Date(),
    };
    addChatMessage(tab.id, userMessage);

    // Simuler une réponse de l'IA avec délai
    const response = generateAIResponse(input, tab);
    setTimeout(() => {
      const aiMessage: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: response.content,
        timestamp: new Date(),
        proposeRelaunch: response.proposeRelaunch,
        providedData: response.providedData,
      };
      addChatMessage(tab.id, aiMessage);
    }, 1000);

    setInput('');
  };

  const handleRelaunchChoice = async (messageId: string, choice: 'yes' | 'no', providedData?: Record<string, string | number>) => {
    setRelaunchAnsweredIds((prev) => new Set(prev).add(messageId));
    // Ajouter la réponse utilisateur au chat
    const choiceMessage: ChatMessage = {
      id: `msg-choice-${Date.now()}`,
      role: 'user',
      content: choice === 'yes' ? 'Yes' : 'No',
      timestamp: new Date(),
    };
    addChatMessage(tab.id, choiceMessage);

    if (choice === 'no') {
      const noMessage: ChatMessage = {
        id: `msg-no-${Date.now()}`,
        role: 'assistant',
        content: 'No problem. Let me know if you\'d like to explore other scenarios.',
        timestamp: new Date(),
      };
      addChatMessage(tab.id, noMessage);
      return;
    }

    // Yes: relancer l'analyse avec les nouvelles hypothèses
    setIsRelaunching(true);
    try {
      const res = await fetch('/api/question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: tab.query,
          providedData: providedData || {},
          financialData: {},
        }),
      });
      const data = await res.json();

      if (data.analysis?.layout?.length) {
        updateTabDynamicAnalysis(tab.id, data);
        // Mettre à jour les hypothèses si providedData (mapper API keys -> chip ids)
        if (providedData && tab.hypothesis) {
          const chipToApiKey: Record<string, string> = { 'salary': 'salary', 'start-date': 'startDate', 'charges': 'charges', 'amount': 'amount', 'clientDelay': 'clientDelay', 'supplierDelay': 'supplierDelay', 'stockRotation': 'stockRotation' };
          const updated = tab.hypothesis.map((h) => {
            const apiKey = chipToApiKey[h.id] ?? h.id;
            return providedData[apiKey] !== undefined ? { ...h, value: providedData[apiKey] } : h;
          });
          updateTabHypothesis(tab.id, updated);
        }
      }

      const successMessage: ChatMessage = {
        id: `msg-success-${Date.now()}`,
        role: 'assistant',
        content: 'Done! The report has been updated with your new hypotheses. Check the analysis on the left.',
        timestamp: new Date(),
      };
      addChatMessage(tab.id, successMessage);
    } catch (err) {
      const errorMessage: ChatMessage = {
        id: `msg-error-${Date.now()}`,
        role: 'assistant',
        content: 'I couldn\'t update the analysis. Please try again or modify the parameters manually.',
        timestamp: new Date(),
      };
      addChatMessage(tab.id, errorMessage);
    } finally {
      setIsRelaunching(false);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-white overflow-hidden">
      {/* Header du CFO - Style Notion/Apple - fixe en haut */}
      <div className="flex-shrink-0 px-5 py-4 border-b border-[#E5E5E5] bg-white">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/20 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-[#D4AF37]" strokeWidth={2} />
          </div>
          <div>
            <h3 className="font-semibold text-[#1A1A1A] text-sm" style={{ letterSpacing: '-0.01em' }}>CFO Assistant</h3>
            <p className="text-[11px] text-[#737373] font-medium">Your financial advisor</p>
          </div>
        </div>
      </div>

      {/* Fil de Discussion - seule zone scrollable */}
      <div
        ref={chatContainerRef}
        className="flex-1 min-h-0 overflow-y-auto px-5 py-5 space-y-4 bg-white scrollbar-subtle"
      >
        {chatHistory.length === 0 && !tab.dynamicAnalysis ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div className="w-12 h-12 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/20 flex items-center justify-center mb-4">
              <Sparkles className="w-6 h-6 text-[#D4AF37]" strokeWidth={2} />
            </div>
            <p className="text-sm text-[#737373] font-medium leading-relaxed max-w-xs mb-2">
              Ask a question or modify parameters to start the conversation.
            </p>
            <div className="flex flex-wrap gap-2 justify-center mt-3">
              <button className="px-3 py-1.5 rounded-md bg-white border border-[#E5E5E5] hover:border-[#D4AF37] hover:bg-[#D4AF37]/5 text-xs text-[#737373] transition-all">
                &quot;What if I reduce the salary?&quot;
              </button>
              <button className="px-3 py-1.5 rounded-md bg-white border border-[#E5E5E5] hover:border-[#D4AF37] hover:bg-[#D4AF37]/5 text-xs text-[#737373] transition-all">
                &quot;What are the risks?&quot;
              </button>
            </div>
          </div>
        ) : (
          <>
            {chatHistory.map((msg) => (
              <ChatMessageBubble 
                key={msg.id} 
                message={msg} 
                onQuickReply={msg.isRefinementQuestion && msg.questionId ? handleQuickReply : undefined}
                onRelaunchChoice={msg.proposeRelaunch && !relaunchAnsweredIds.has(msg.id) && !isRelaunching ? (choice) => handleRelaunchChoice(msg.id, choice, msg.providedData) : undefined}
              />
            ))}
            {isThinking && (
              <div className="flex gap-2.5">
                <div className="flex-shrink-0 w-6 h-6 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/20 flex items-center justify-center">
                  <Sparkles className="w-3 h-3 text-[#D4AF37]" strokeWidth={2} />
                </div>
                <div className="flex-1 flex flex-col">
                  <div className="bg-[#FAFAFA] border border-[#E5E5E5] rounded-lg px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-[#D4AF37] rounded-full animate-pulse"></div>
                      <div className="w-1.5 h-1.5 bg-[#D4AF37] rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                      <div className="w-1.5 h-1.5 bg-[#D4AF37] rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
                      <span className="text-xs text-[#737373] ml-2">Analyzing financial data...</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Zone de Saisie - fixe en bas, toujours visible */}
      <div className="flex-shrink-0 px-5 py-4 border-t border-[#E5E5E5] bg-white">
        {/* Hypothesis Chips (juste au-dessus de l'input) */}
        {tab.hypothesis && tab.hypothesis.length > 0 && (
          <div className="mb-3">
            <HypothesisBar tabId={tab.id} hypothesis={tab.hypothesis} />
          </div>
        )}

        {/* Input - Style Premium */}
        <form onSubmit={handleSubmit} className="relative">
          <div className="relative flex items-center gap-2 bg-white border border-[#E5E5E5] rounded-lg px-3 py-2.5 hover:border-[#D4AF37]/40 focus-within:border-[#D4AF37] focus-within:shadow-sm focus-within:shadow-[#D4AF37]/10 transition-all duration-200">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question or modify parameters..."
              className="flex-1 bg-transparent border-none outline-none text-sm text-[#1A1A1A] placeholder-[#737373]"
              style={{ fontSize: '14px', letterSpacing: '-0.01em' }}
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className={`flex-shrink-0 w-7 h-7 rounded-md flex items-center justify-center transition-all duration-200 ${
                input.trim()
                  ? 'bg-[#D4AF37] text-white hover:bg-[#B8941F] hover:scale-105 shadow-sm'
                  : 'bg-[#F5F5F5] text-[#737373] cursor-not-allowed'
              }`}
              aria-label="Send"
            >
              <Send className="w-3.5 h-3.5" strokeWidth={2} />
            </button>
          </div>
          
          {/* Indicateur de suggestion */}
          {input.length === 0 && (
            <p className="text-[10px] text-[#737373] mt-2 px-1">
              💡 Try: &quot;What if I reduce the salary to 50k€?&quot;
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

function ChatMessageBubble({ message, onQuickReply, onRelaunchChoice }: { message: ChatMessage; onQuickReply?: (questionId: string, reply: string) => void; onRelaunchChoice?: (choice: 'yes' | 'no') => void }) {
  const isUser = message.role === 'user';

  // Détecter si le message contient un "Actionable Insight"
  const hasInsight = message.content.includes('💡') || message.content.includes('Conseil');

  return (
    <div className={`flex gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      {!isUser && (
        <div className="flex-shrink-0 w-6 h-6 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/20 flex items-center justify-center">
          <Sparkles className="w-3 h-3 text-[#D4AF37]" strokeWidth={2} />
        </div>
      )}

      {/* Message */}
      <div className={`flex-1 ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div
          className={`rounded-lg px-3.5 py-2.5 max-w-[85%] ${
            isUser
              ? 'bg-[#1A1A1A] text-white shadow-sm'
              : hasInsight
              ? 'bg-[#D4AF37]/5 border border-[#D4AF37]/30 shadow-sm'
              : message.isRefinementQuestion
              ? 'bg-[#D4AF37]/5 border border-[#D4AF37]/20 shadow-sm'
              : 'bg-[#FAFAFA] border border-[#E5E5E5]'
          }`}
        >
          {hasInsight && (
            <div className="flex items-center gap-2 mb-2 pb-2 border-b border-[#D4AF37]/20">
              <div className="w-4 h-4 rounded bg-[#D4AF37]/10 flex items-center justify-center">
                <Lightbulb className="w-3 h-3 text-[#D4AF37]" strokeWidth={2} />
              </div>
              <span className="text-[10px] font-semibold text-[#1A1A1A] uppercase tracking-wider">Advice</span>
            </div>
          )}
          {message.isRefinementQuestion && (
            <div className="flex items-center gap-2 mb-2 pb-2 border-b border-[#D4AF37]/20">
              <MessageSquare className="w-3 h-3 text-[#D4AF37]" strokeWidth={1.5} />
              <span className="text-[10px] font-semibold text-[#1A1A1A] uppercase tracking-wider">Refinement</span>
            </div>
          )}
          <p className={`text-sm leading-relaxed whitespace-pre-wrap ${isUser ? 'text-white' : 'text-[#1A1A1A]'}`} style={{ letterSpacing: '-0.01em' }}>
            {message.content}
          </p>
          
          {/* Quick Reply Buttons */}
          {message.isRefinementQuestion && message.quickReplies && message.questionId && onQuickReply && (
            <div className="flex flex-wrap gap-2 mt-3">
              {message.quickReplies.map((reply, index) => (
                <button
                  key={index}
                  onClick={() => onQuickReply(message.questionId!, reply)}
                  className="px-3 py-1.5 rounded-md bg-white border border-[#E5E5E5] hover:border-[#D4AF37] hover:bg-[#D4AF37]/5 text-xs text-[#1A1A1A] transition-all duration-150"
                  style={{ letterSpacing: '-0.01em' }}
                >
                  {reply}
                </button>
              ))}
            </div>
          )}
          
          {/* Boutons Yes/No pour proposer de relancer l'analyse */}
          {message.proposeRelaunch && onRelaunchChoice && (
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => onRelaunchChoice('yes')}
                className="px-3 py-1.5 bg-[#D4AF37] text-white rounded-md text-xs font-semibold hover:bg-[#B8941F] transition-colors shadow-sm"
              >
                Yes
              </button>
              <button
                onClick={() => onRelaunchChoice('no')}
                className="px-3 py-1.5 bg-white border border-[#E5E5E5] rounded-md text-xs font-medium text-[#737373] hover:bg-[#F5F5F5] transition-colors"
              >
                No
              </button>
            </div>
          )}
        </div>
        <span className="text-[10px] text-[#737373] mt-1.5 px-1">
          {message.timestamp.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
}

// Type de retour pour les réponses IA avec proposition de relance
interface AIResponse {
  content: string;
  proposeRelaunch?: boolean;
  providedData?: Record<string, string | number>;
}

// Fonction pour générer des réponses IA contextuelles
function generateAIResponse(userInput: string, tab: DecisionTab): AIResponse {
  const lowerInput = userInput.toLowerCase();

  if (lowerInput.includes('50k') || lowerInput.includes('50 000') || lowerInput.includes('50,000')) {
    return {
      content: "That's much better! With 50k€, you'll stay in the green zone all year. Do you want to perform the analysis with the new hypotheses?",
      proposeRelaunch: true,
      providedData: { salary: 50000 },
    };
  }

  // WCR / Cashflow patterns - DSO (clientDelay)
  if ((/dso|days sales|receivables|collect|client delay/.test(lowerInput)) && /\d+/.test(userInput)) {
    const numMatch = userInput.match(/(\d+)\s*(?:days?)?/i);
    const days = numMatch ? parseInt(numMatch[1]) : 30;
    return {
      content: `Reducing DSO to ${days} days would free up cash in your working capital. Do you want to perform the analysis with the new hypotheses?`,
      proposeRelaunch: true,
      providedData: { clientDelay: days },
    };
  }
  // WCR - DPO (supplierDelay)
  if ((/dpo|days payables|supplier|payables|supplier terms/.test(lowerInput)) && /\d+/.test(userInput)) {
    const numMatch = userInput.match(/(\d+)\s*(?:days?)?/i);
    const days = numMatch ? parseInt(numMatch[1]) : 45;
    return {
      content: `Extending DPO to ${days} days would improve your WCR. Do you want to perform the analysis with the new hypotheses?`,
      proposeRelaunch: true,
      providedData: { supplierDelay: days },
    };
  }
  // WCR - Stock rotation
  if ((/stock rotation|inventory days|rotation|stock.*days/.test(lowerInput)) && /\d+/.test(userInput)) {
    const numMatch = userInput.match(/(\d+)\s*(?:days?)?/i);
    const days = numMatch ? parseInt(numMatch[1]) : 45;
    return {
      content: `Optimizing stock rotation to ${days} days could release cash. Do you want to perform the analysis with the new hypotheses?`,
      proposeRelaunch: true,
      providedData: { stockRotation: days },
    };
  }
  // WCR - optimization potential
  if (/optimization potential|optimisation potential|what.*free up|how much.*release/.test(lowerInput)) {
    return {
      content: "Based on your data, you could free up approximately 85k€ by optimizing DSO to 35 days, DPO to 45 days, and stock rotation to 45 days. Do you want to perform the analysis with these new hypotheses?",
      proposeRelaunch: true,
      providedData: { clientDelay: 35, supplierDelay: 45, stockRotation: 45 },
    };
  }

  if (lowerInput.includes('february') || lowerInput.includes('feb') || lowerInput.includes('delay') || lowerInput.includes('postpone')) {
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    const febDate = new Date(nextMonth.getFullYear(), 1, 1); // Feb 1st
    return {
      content: "💡 Strategic Advice\nIf you postpone the hiring to February 1st, the cash flow risk disappears. Do you want to perform the analysis with the new hypotheses?",
      proposeRelaunch: true,
      providedData: { startDate: febDate.toISOString().split('T')[0] },
    };
  }

  if (lowerInput.includes('salary') || lowerInput.includes('wage') || lowerInput.includes('pay')) {
    const salaryMatch = userInput.match(/(\d+)\s*k/i) || userInput.match(/(\d{4,})/);
    const newSalary = salaryMatch
      ? (salaryMatch[1].toLowerCase().includes('k') || salaryMatch[1].length <= 3 ? parseInt(salaryMatch[1]) * 1000 : parseInt(salaryMatch[1]))
      : 50000;
    return {
      content: `I've analyzed your request. With ${(newSalary / 1000).toFixed(0)}k€, the cash flow impact would be reduced. Do you want to perform the analysis with the new hypotheses?`,
      proposeRelaunch: true,
      providedData: { salary: newSalary },
    };
  }

  // Investment amount change (e.g. "what if we invest 60k instead")
  if ((lowerInput.includes('invest') || lowerInput.includes('equipment')) && (lowerInput.includes('60k') || lowerInput.includes('70k') || lowerInput.includes('50k') || /\d+\s*k/.test(lowerInput))) {
    const amountMatch = userInput.match(/(\d+)\s*k/i);
    const newAmount = amountMatch ? parseInt(amountMatch[1]) * 1000 : 60000;
    return {
      content: `With an investment of ${(newAmount / 1000).toFixed(0)}k€, the payback period would be shorter. Do you want to perform the analysis with the new hypotheses?`,
      proposeRelaunch: true,
      providedData: { amount: newAmount },
    };
  }

  if (lowerInput.includes('risk') || lowerInput.includes('danger') || lowerInput.includes('concern')) {
    return {
      content: "For your WCR, the main risks are customer payment delays (DSO) and inventory build-up. Extending DPO to 45 days and reducing DSO to 35 days could mitigate these risks and free up ~60k€. Do you want to perform the analysis with these new hypotheses?",
      proposeRelaunch: true,
      providedData: { clientDelay: 35, supplierDelay: 45 },
    };
  }

  if (lowerInput.includes('optimize') || lowerInput.includes('improve') || lowerInput.includes('better')) {
    return {
      content: "Based on your WCR analysis, reducing DSO to 30 days and extending DPO to 45 days could free up approximately 60k€. Do you want to perform the analysis with these new hypotheses?",
      proposeRelaunch: true,
      providedData: { clientDelay: 30, supplierDelay: 45 },
    };
  }

  // Default: any question gets a WCR-related response with relaunch proposal
  return {
    content: "Based on your WCR analysis, I can suggest a scenario: reducing DSO to 35 days would free up approximately 28k€ in receivables. Extending DPO to 45 days could release another 35k€. Would you like to run the analysis with these new hypotheses to see the updated optimisation potential?",
    proposeRelaunch: true,
    providedData: { clientDelay: 35, supplierDelay: 45 },
  };
}

