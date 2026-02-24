import { NextRequest, NextResponse } from 'next/server';
import { AnalysisResponse, PageConfig, UIComponent } from '@/types/ui-schema';
import { classifyQuestion } from '@/lib/analyzers/question-classifier';
import { extractParameters } from '@/lib/analyzers/parameter-extractor';
import { checkDataRequirements, generateMissingDataMessage } from '@/lib/analyzers/data-requirement-checker';
import { generateRecruitmentUI } from '@/lib/generators/ui-generator';
import { generateCashFlowUI } from '@/lib/generators/cashflow-ui-generator';
import { FinancialData } from '@/types/analysis-types';

/**
 * API Route pour traiter les questions de l'utilisateur
 * POST /api/question
 */
// Configuration du timeout pour Vercel
export const maxDuration = 120; // 60 secondes maximum
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const body = await request.json();
    const { query, providedData = {}, financialData } = body;

    if (!query || typeof query !== 'string') {
      return NextResponse.json(
        { error: 'Question requise' },
        { status: 400 }
      );
    }

    // 1. Classifier la question (fallback: recruitment pour toujours afficher une analyse)
    const decisionType = classifyQuestion(query) ?? 'recruitment';

    // 2. Extraire les paramètres
    const parameters = await extractParameters(query, decisionType);
    const defaults = decisionType === 'cashflow' ? { clientDelay: 45, supplierDelay: 30, stockRotation: 60 } : {};
    const mergedParameters = { ...defaults, ...parameters, ...providedData };

    // 3. Vérifier les données nécessaires
    const missingData = checkDataRequirements(decisionType, mergedParameters, financialData);

    if (missingData.length > 0) {
      // Retourner une demande de données manquantes
      return NextResponse.json({
        status: 'missing_data',
        query,
        missingData: {
          fields: missingData,
          message: generateMissingDataMessage(decisionType, missingData),
        },
      } as AnalysisResponse);
    }

    // 4. Générer l'analyse selon le type
    let analysis;
    
    if (decisionType === 'recruitment') {
      analysis = await generateRecruitmentUI(
        query,
        mergedParameters as any,
        financialData as FinancialData
      );
    } else if (decisionType === 'cashflow') {
      analysis = await generateCashFlowUI(
        query,
        mergedParameters as any,
        financialData as FinancialData
      );
    } else {
      // Pour les autres types, retourner un message temporaire
      const alertComponent: UIComponent = {
        type: 'AlertBox',
        props: {
          title: 'Analyzer in development',
          message: `The analyzer for type "${decisionType}" is currently in development.`,
          severity: 'low',
          variant: 'info',
        },
      };
      
      analysis = {
        pageTitle: query,
        metadata: {
          generatedAt: new Date().toISOString(),
          confidence: 0,
          decisionType,
        },
        data: {},
        layout: [alertComponent],
      } as PageConfig;
    }

    const response: AnalysisResponse = {
      status: 'complete',
      query,
      analysis,
    };

    const duration = Date.now() - startTime;
    console.log(`[API] Question processed in ${duration}ms`);
    
    return NextResponse.json(response);
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`[API] Error after ${duration}ms:`, error);
    
    // Gestion spécifique des timeouts
    if (error instanceof Error && error.message.includes('timeout')) {
      return NextResponse.json(
        { 
          error: 'The request took too long. Please try again with a simpler question.',
          details: 'Timeout error',
          timeout: true
        },
        { status: 504 }
      );
    }
    
    return NextResponse.json(
      { 
        error: 'Error processing the question',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

