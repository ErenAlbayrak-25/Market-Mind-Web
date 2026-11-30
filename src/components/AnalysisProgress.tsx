import { AlertTriangle, Check, FileText, GitCompare, Globe, Loader2 } from 'lucide-react';
import type { PipelineStage } from '../types/analysis.ts';

interface AnalysisProgressProps {
  stage: PipelineStage;
  statusMessage: string;
  errorMessage: string;
  targetCompany: string;
  onRetry?: () => void;
  onDismissError?: () => void;
}

const STAGES = [
  {
    id: 'research',
    title: '1. Araştırma',
    description: 'Google Search ile şirket, rakipler ve kamuya açık fiyatlar taranıyor',
    icon: Globe,
  },
  {
    id: 'comparison',
    title: '2. Karşılaştırma',
    description: 'Doğrudan/dolaylı rakipler, güçlü-zayıf yönler ve kaynaklar eşleştiriliyor',
    icon: GitCompare,
  },
  {
    id: 'reporting',
    title: '3. Raporlama',
    description: 'SWOT analizi, pazar boşlukları ve 3 stratejik öneri derleniyor',
    icon: FileText,
  },
] as const;

export function AnalysisProgress({
  stage,
  statusMessage,
  errorMessage,
  targetCompany,
  onRetry,
  onDismissError,
}: AnalysisProgressProps) {
  if (stage === 'idle' || stage === 'complete') return null;

  if (stage === 'error') {
    return (
      <div
        role="alert"
        className="bg-white dark:bg-[#1E293B] border border-rose-200 dark:border-rose-800/70 shadow-sm rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-slate-50">
              {targetCompany ? `${targetCompany} analizi tamamlanamadı` : 'Analiz başlatılamadı'}
            </h3>
            <p className="text-sm text-rose-700 dark:text-rose-400 mt-1">{errorMessage}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onDismissError && (
            <button
              type="button"
              onClick={onDismissError}
              className="px-3 py-2 text-xs font-medium text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg"
            >
              Kapat
            </button>
          )}
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg"
            >
              Tekrar Dene
            </button>
          )}
        </div>
      </div>
    );
  }

  const stageOrder = ['research', 'comparison', 'reporting'];
  const currentIndex = stageOrder.indexOf(stage);

  return (
    <section
      aria-live="polite"
      className="bg-[#0B1528] dark:bg-[#1E293B] text-white border border-slate-800 dark:border-slate-700/80 shadow-sm rounded-xl p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800 dark:border-slate-700">
        <div className="flex items-center gap-3">
          <Loader2 className="w-5 h-5 text-blue-400 animate-spin shrink-0" aria-hidden="true" />
          <div>
            <h3 className="text-base font-semibold text-white">
              {targetCompany} — Canlı Pazar Araştırması Yürütülüyor
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">{statusMessage}</p>
          </div>
        </div>
        <span className="text-xs font-mono tabular-nums text-blue-300 whitespace-nowrap">
          Aşama {Math.max(currentIndex + 1, 1)} / 3
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
        {STAGES.map((step, idx) => {
          const Icon = step.icon;
          const isDone = currentIndex > idx;
          const isCurrent = currentIndex === idx;
          return (
            <div
              key={step.id}
              className={`rounded-lg p-4 border transition-colors ${
                isCurrent
                  ? 'bg-blue-950/60 border-blue-500/70'
                  : isDone
                    ? 'bg-slate-900/60 border-emerald-700/60'
                    : 'bg-slate-900/40 border-slate-800 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isCurrent
                        ? 'text-blue-400'
                        : isDone
                          ? 'text-emerald-400'
                          : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-semibold text-white">{step.title}</span>
                </div>
                {isDone && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                {isCurrent && (
                  <span className="text-[11px] font-medium text-blue-300 whitespace-nowrap">
                    İşleniyor
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">{step.description}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
