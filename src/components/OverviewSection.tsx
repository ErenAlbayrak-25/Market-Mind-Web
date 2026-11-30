import { ArrowUpRight, CheckCircle2, FileText, Globe, Layers } from 'lucide-react';
import type {
  AnalysisInput,
  AnalysisReport,
  NavSection,
  PipelineStage,
  StrategicRecommendation,
  UserSettings,
} from '../types/analysis.ts';
import { ActionBar } from './ActionBar.tsx';
import { AnalysisForm } from './AnalysisForm.tsx';
import { AnalysisProgress } from './AnalysisProgress.tsx';
import { CompanySummaryBanner } from './CompanySummaryBanner.tsx';
import { CompetitorsSection } from './CompetitorsSection.tsx';
import { MarketIndicators } from './MarketIndicators.tsx';
import { MarketShareChart } from './MarketShareChart.tsx';
import { StrategySection } from './StrategySection.tsx';
import { SwotSection } from './SwotSection.tsx';
import { TrendVisualizer } from './TrendVisualizer.tsx';

interface OverviewSectionProps {
  reports: AnalysisReport[];
  activeReport: AnalysisReport;
  onSelectReport: (id: string) => void;
  onNavigate: (section: NavSection) => void;
  onCompareReports: () => void;
  onRunAnalysis: (input: AnalysisInput) => void;
  pipelineStage: PipelineStage;
  statusMessage: string;
  errorMessage: string;
  pendingCompany: string;
  onRetry: () => void;
  onDismissError: () => void;
  preselectedRec: StrategicRecommendation | null;
  onScheduleRecommendation: (rec: StrategicRecommendation) => void;
  onClearPreselectedRec: () => void;
  defaultSettings: UserSettings;
}

export function OverviewSection({
  reports,
  activeReport,
  onSelectReport,
  onNavigate,
  onCompareReports,
  onRunAnalysis,
  pipelineStage,
  statusMessage,
  errorMessage,
  pendingCompany,
  onRetry,
  onDismissError,
  preselectedRec,
  onScheduleRecommendation,
  onClearPreselectedRec,
  defaultSettings,
}: OverviewSectionProps) {
  const isLoading =
    pipelineStage === 'research' ||
    pipelineStage === 'comparison' ||
    pipelineStage === 'reporting';

  const directCount = activeReport.rakipler.filter((r) => r.kategori === 'doğrudan').length;
  const pricedCount = activeReport.rakipler.filter((r) => r.fiyatDurumu === 'bulundu').length;
  const liveCount = reports.filter((r) => r.analizTuru === 'canli_arastirma').length;

  return (
    <div className="space-y-6">
      {/* 4-Column KPI Strip with pastel rounded-square icon badges and smooth hover elevation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm rounded-xl p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 dark:hover:border-blue-500/60">
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">
              İncelenen Rakip
            </span>
            <span className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#0F172A] dark:text-slate-50 font-mono tabular-nums mt-2">
            {activeReport.rakipler.length}
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1 tabular-nums">
            {directCount} doğrudan · {activeReport.rakipler.length - directCount} dolaylı
          </p>
        </div>

        <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm rounded-xl p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 dark:hover:border-blue-500/60">
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">
              Doğrulanmış Kaynak
            </span>
            <span className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Globe className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#0F172A] dark:text-slate-50 font-mono tabular-nums mt-2">
            {activeReport.kaynaklar.length}
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
            {activeReport.analizTuru === 'demo' ? 'Örnek şablon kaynakları' : 'Google Search URL'}
          </p>
        </div>

        <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm rounded-xl p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 dark:hover:border-blue-500/60">
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">
              Fiyat Verisi Erişimi
            </span>
            <span className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#0F172A] dark:text-slate-50 font-mono tabular-nums mt-2">
            {pricedCount} / {activeReport.rakipler.length}
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
            Kamuya açık tarife bulunan
          </p>
        </div>

        <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm rounded-xl p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 dark:hover:border-blue-500/60">
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">
              Oturum Analizleri
            </span>
            <span className="w-9 h-9 rounded-lg bg-purple-50 dark:bg-purple-950/70 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#0F172A] dark:text-slate-50 font-mono tabular-nums mt-2">
            {reports.length}
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1 tabular-nums">
            {liveCount} canlı araştırma · {reports.length - liveCount} demo
          </p>
        </div>
      </div>

      {/* Live Pipeline Progress / Error Banner */}
      <AnalysisProgress
        stage={pipelineStage}
        statusMessage={statusMessage}
        errorMessage={errorMessage}
        targetCompany={pendingCompany}
        onRetry={onRetry}
        onDismissError={onDismissError}
      />

      {/* Primary Workspace Split: New Analysis Form + Example/Session Analysis Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8">
          <AnalysisForm
            onSubmit={onRunAnalysis}
            isLoading={isLoading}
            compact
            defaultSettings={defaultSettings}
          />
        </div>

        {/* Example & Recent Analysis Cards */}
        <aside className="xl:col-span-4 bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm hover:border-blue-300 dark:hover:border-blue-500/60 transition-all duration-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-700/70">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-slate-50">
                Örnek ve Kayıtlı Analizler
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                Demo şablonları ile canlı araştırmalar ayrı işaretlenir
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {reports.length >= 2 && (
                <button
                  type="button"
                  onClick={onCompareReports}
                  className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  Karşılaştır
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="text-xs font-medium text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white hover:underline whitespace-nowrap"
              >
                Tümü
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {reports.slice(0, 4).map((rep) => {
              const isSelected = rep.id === activeReport.id;
              const isDemo = rep.analizTuru === 'demo';
              return (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => onSelectReport(rep.id)}
                  className={`w-full text-left p-3.5 rounded-lg border transition-all duration-150 ${
                    isSelected
                      ? 'bg-blue-50/70 dark:bg-blue-950/50 border-blue-300 dark:border-blue-500/70'
                      : 'bg-[#F8FAFC] dark:bg-slate-800/60 border-[#E2E8F0] dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 hover:border-blue-300 dark:hover:border-blue-500/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-[#0F172A] dark:text-slate-100 truncate">
                      {rep.sirketOzeti.sirketAdi}
                    </span>
                    <ArrowUpRight
                      className="w-4 h-4 text-[#64748B] dark:text-slate-400 shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 truncate">
                    {rep.sirketOzeti.sektor}
                  </p>
                  <div className="mt-2 flex items-center gap-2 text-[11px]">
                    <span
                      className={`font-semibold ${
                        isDemo
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {isDemo ? 'Örnek Veri (Demo)' : 'Canlı Araştırma'}
                    </span>
                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#64748B] dark:text-slate-400 tabular-nums">
                      {rep.rakipler.length} rakip
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Real-time 30-day Market Health Indicators & Mini Sparklines */}
      <MarketIndicators report={activeReport} />

      {/* D3.js Trend & Estimated Market Share Visualizers for the Active Company */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7">
          <TrendVisualizer report={activeReport} />
        </div>
        <div className="xl:col-span-5">
          <MarketShareChart report={activeReport} />
        </div>
      </div>

      {/* Full Active Report Flow below on Overview */}
      <div className="pt-2 space-y-8">
        <CompanySummaryBanner
          report={activeReport}
          onStartLiveAnalysis={() => onNavigate('new-analysis')}
        />

        <CompetitorsSection report={activeReport} />

        <SwotSection report={activeReport} />

        <StrategySection
          report={activeReport}
          onScheduleRecommendation={onScheduleRecommendation}
        />

        <ActionBar
          report={activeReport}
          preselectedRec={preselectedRec}
          onClearPreselectedRec={onClearPreselectedRec}
        />
      </div>
    </div>
  );
}
