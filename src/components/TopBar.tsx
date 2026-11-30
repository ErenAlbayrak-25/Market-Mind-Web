import { Menu, Moon, Plus, Sun } from 'lucide-react';
import type { AnalysisReport, NavSection } from '../types/analysis.ts';

interface TopBarProps {
  activeSection: NavSection;
  reports: AnalysisReport[];
  activeReport: AnalysisReport;
  onSelectReport: (id: string) => void;
  onNewAnalysisClick: () => void;
  onOpenMobileMenu: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Genel Bakış',
  'new-analysis': 'Yeni Analiz',
  competitors: 'Rakip Takibi',
  swot: 'SWOT Analizi',
  opportunities: 'Stratejik Fırsatlar',
  reports: 'Geçmiş Raporlar',
  settings: 'Ayarlar',
};

export function TopBar({
  activeSection,
  reports,
  activeReport,
  onSelectReport,
  onNewAnalysisClick,
  onOpenMobileMenu,
  isDark,
  onToggleTheme,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 bg-white dark:bg-[#1E293B] border-b border-[#E2E8F0] dark:border-slate-700/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8 shrink-0 transition-colors">
      {/* Zone 1: Mobile toggle + Contextual Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          aria-label="Menüyü aç"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-[#64748B] dark:text-slate-400 hidden sm:inline whitespace-nowrap">
            MarketMind AI
          </span>
          <span className="text-slate-300 dark:text-slate-600 hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="text-base font-semibold text-[#0F172A] dark:text-slate-50 truncate">
            {SECTION_TITLES[activeSection]}
          </h1>
        </div>
      </div>

      {/* Zone 2: Active report selector */}
      <div className="hidden md:flex items-center gap-2 min-w-0">
        <label
          htmlFor="active-report-select"
          className="text-xs text-[#64748B] dark:text-slate-400 whitespace-nowrap"
        >
          İncelenen Rapor:
        </label>
        <select
          id="active-report-select"
          value={activeReport.id}
          onChange={(e) => onSelectReport(e.target.value)}
          className="max-w-[260px] text-xs font-medium text-[#0F172A] dark:text-slate-100 bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB] truncate"
        >
          {reports.map((r) => (
            <option key={r.id} value={r.id}>
              {r.sirketOzeti.sirketAdi} ({r.analizTuru === 'demo' ? 'Örnek / Demo' : 'Canlı'})
            </option>
          ))}
        </select>
      </div>

      {/* Zone 3: Theme Toggle + Primary CTA */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'}
          title={isDark ? 'Açık Tema' : 'Koyu Tema'}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-slate-100 bg-[#F8FAFC] dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-[#E2E8F0] dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
        >
          {isDark ? (
            <>
              <Sun className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Açık Tema</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Koyu Tema</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onNewAnalysisClick}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1E293B]"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Yeni Analiz</span>
        </button>
      </div>
    </header>
  );
}
