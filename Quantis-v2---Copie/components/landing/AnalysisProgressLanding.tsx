'use client';

import { useState, useEffect, useRef } from 'react';
import type { QuantisMapResponse } from '@/types/quantis-api';

interface AnalysisProgressLandingProps {
  files: File[];
  onComplete: (result: QuantisMapResponse) => void;
  onError?: (message: string) => void;
}

const STEPS = [
  'Envoi des fichiers',
  'Mapping des variables',
  'Calcul des KPIs',
  'Dashboard ready',
];

/** Durée minimale d'affichage du chargement (ms) avant de passer au dashboard */
const MIN_LOADING_DURATION_MS = 10000;

/** Une seule requête partagée entre les deux montages Strict Mode (évite 2 appels API). */
let sharedFetchPromise: Promise<{ ok: boolean; data: unknown; res: Response }> | null = null;

export function AnalysisProgressLanding({
  files,
  onComplete,
  onError,
}: AnalysisProgressLandingProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const resultRef = useRef<QuantisMapResponse | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const minDelayTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onCompleteRef = useRef(onComplete);
  const onErrorRef = useRef(onError);
  onCompleteRef.current = onComplete;
  onErrorRef.current = onError;

  useEffect(() => {
    if (files.length === 0) return;

    startTimeRef.current = Date.now();
    let cancelled = false;

    const runFetch = () => {
      const formData = new FormData();
      files.forEach((f) => formData.append('files', f, f.name));
      
      return fetch('/api/quantis/map', { 
        method: 'POST', 
        body: formData,
      }).then(async (res) => {
        const data = await res.json().catch(() => ({}));
        return { ok: res.ok, data, res };
      });
    };

    const promise =
      sharedFetchPromise ??
      (sharedFetchPromise = runFetch().finally(() => {
        sharedFetchPromise = null;
      }));

    promise
      .then(({ ok, data, res }) => {
        if (cancelled) return;
        if (!ok) {
          const message =
            typeof (data as { detail?: string })?.detail === 'string'
              ? (data as { detail: string }).detail
              : Array.isArray((data as { detail?: unknown })?.detail)
                ? (data as { detail: { msg?: string }[] }).detail
                    .map((d) => d?.msg ?? JSON.stringify(d))
                    .join(', ')
                : 'Erreur lors du calcul des KPIs';
          setError(message);
          setIsLoading(false);
          onErrorRef.current?.(message);
          return;
        }
        resultRef.current = data as QuantisMapResponse;
        setCurrentStepIndex(STEPS.length - 1);
        const elapsed = Date.now() - startTimeRef.current;
        const remaining = Math.max(0, MIN_LOADING_DURATION_MS - elapsed);

        const finish = () => {
          if (cancelled) return;
          setIsLoading(false);
          onCompleteRef.current(resultRef.current!);
        };

        if (remaining > 0) {
          minDelayTimeoutRef.current = setTimeout(finish, remaining);
        } else {
          finish();
        }
      })
      .catch((err) => {
        if (cancelled) return;
        const message =
          err?.message ||
          "Unable to reach server. Please check that the Quantis API is running (port 8000).";
        setError(message);
        setIsLoading(false);
        onErrorRef.current?.(message);
      });

    return () => {
      cancelled = true;
      if (minDelayTimeoutRef.current) {
        clearTimeout(minDelayTimeoutRef.current);
        minDelayTimeoutRef.current = null;
      }
    };
  }, [files]);

  // Avancement des étapes pendant le chargement (cosmétique)
  useEffect(() => {
    if (!isLoading || error) return;
    if (currentStepIndex >= STEPS.length - 1) return;

    const timer = setInterval(() => {
      setCurrentStepIndex((prev) => Math.min(prev + 1, STEPS.length - 2));
    }, 2000);
    return () => clearInterval(timer);
  }, [isLoading, error, currentStepIndex]);

  const progress =
    error ? 0 : isLoading ? ((currentStepIndex + 0.5) / STEPS.length) * 100 : 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#FAFAFA]/95 backdrop-blur-sm">
      <div className="mx-auto w-full max-w-md px-6 text-center">
        <p
          className="mb-2 text-[#1A1A1A]"
          style={{ fontSize: '15px', fontWeight: 600, letterSpacing: '-0.02em' }}
        >
          {error ? 'Erreur' : 'Analyse en cours'}
        </p>
        <p className="mb-6 text-sm text-[#737373]" style={{ letterSpacing: '-0.01em' }}>
          {error ? (
            <span className="text-red-600">{error}</span>
          ) : currentStepIndex < STEPS.length ? (
            STEPS[currentStepIndex]
          ) : (
            'Dashboard ready'
          )}
        </p>
        {error && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg border border-[#E5E5E5] bg-white px-4 py-2 text-sm font-medium text-[#1A1A1A] hover:bg-[#FAFAFA]"
          >
            Retour
          </button>
        )}
        <div className="mt-6 h-px w-full overflow-hidden rounded-full bg-[#E5E5E5]">
          <div
            className="h-full rounded-full bg-[#D4AF37] transition-all duration-500 ease-out"
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
