import { AlertTriangle, CheckCircle2, ExternalLink } from 'lucide-react';
import type { AnalysisReport } from '../types/analysis.ts';
import { isSafeHttpUrl } from '../utils/exportUtils.ts';
import { DataNatureIndicator, ReliabilityIndicator } from './DataBadge.tsx';

interface CompanySummaryBannerProps {
  report: AnalysisReport;
  onStartLiveAnalysis?: () => void;
}

export function CompanySummaryBanner({ report, onStartLiveAnalysis }: CompanySummaryBannerProps) {
  const { sirketOzeti, analizTuru, arastirmaNotu } = report;
  const isDemo = analizTuru === 'demo';
  const hasSummaryUrl = isSafeHttpUrl(sirketOzeti.kaynakUrl);
  const hasWebsiteUrl = isSafeHttpUrl(sirketOzeti.webSitesi);

  return (
    <div className="space-y-4">
      {/* Clear distinction banner between Demo vs Live Search */}
      <div
        className={`rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isDemo
            ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/70 text-amber-950 dark:text-amber-200'
            : 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/70 text-[#0F172A] dark:text-slate-100'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {isDemo ? (
            <AlertTriangle
              className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : (
            <CheckCircle2
              className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
          )}
          <div className="text-xs leading-relaxed">
            <span className="font-semibold">
              {isDemo ? 'Örnek Analiz Şablonu (Demo Veri)' : 'Canlı Web Araştırması Sonucu'}
            </span>
            <span className="mx-1.5 text-slate-400 dark:text-slate-500" aria-hidden="true">
              ·
            </span>
            <span>{arastirmaNotu}</span>
          </div>
        </div>

        {isDemo && onStartLiveAnalysis && (
          <button
            type="button"
            onClick={onStartLiveAnalysis}
            className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 underline underline-offset-4"
          >
            Canlı Analiz Başlat
          </button>
        )}
      </div>

      {/* A) Şirket Özeti Card */}
      <section
        aria-labelledby="company-summary-heading"
        className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm hover:border-blue-300 dark:hover:border-blue-500/60 transition-all duration-200 rounded-xl p-5 sm:p-6"
      >
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-700/70">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-slate-400 mb-1">
              <span>Şirket Özeti</span>
              <span aria-hidden="true">·</span>
              <span>{sirketOzeti.sektor}</span>
              <span aria-hidden="true">·</span>
              <span>Erişim: {sirketOzeti.erisimTarihi}</span>
            </div>
            <h2
              id="company-summary-heading"
              className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-slate-50 tracking-tight"
            >
              {sirketOzeti.sirketAdi}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <DataNatureIndicator nature={sirketOzeti.veriTuru} />
            <ReliabilityIndicator level={sirketOzeti.guvenilirlik} />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
              Sektör ve Hedef Pazar
            </p>
            <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100 mt-1">
              {sirketOzeti.sektor}
            </p>
            <p className="text-sm text-[#64748B] dark:text-slate-300 mt-0.5">
              {sirketOzeti.hedefPazar}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">İş Modeli</p>
            <p className="text-sm text-slate-800 dark:text-slate-200 mt-1 leading-relaxed">
              {sirketOzeti.isModeli}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
              Resmi Web ve Kaynak
            </p>
            <div className="mt-1 space-y-1">
              {hasWebsiteUrl ? (
                <a
                  href={sirketOzeti.webSitesi}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-medium text-[#2563EB] dark:text-blue-400 hover:underline break-all"
                >
                  <span>{sirketOzeti.webSitesi}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              ) : (
                <p className="text-sm text-[#64748B] dark:text-slate-400">Web sitesi belirtilmedi</p>
              )}

              {hasSummaryUrl && (
                <div>
                  <a
                    href={sirketOzeti.kaynakUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#64748B] dark:text-slate-400 hover:text-[#2563EB] dark:hover:text-blue-400 hover:underline"
                  >
                    <span>Araştırma Kaynağı</span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-700/70">
          <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 mb-1">
            Kısa Değerlendirme
          </p>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {sirketOzeti.kisaDegerlendirme}
          </p>
        </div>
      </section>
    </div>
  );
}
