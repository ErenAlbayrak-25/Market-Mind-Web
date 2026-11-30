import {
  Compass,
  FileSpreadsheet,
  GitCompare,
  LayoutDashboard,
  Lightbulb,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Settings,
  ShieldCheck,
  Swords,
  X,
} from 'lucide-react';
import type { AnalysisReport, NavSection } from '../types/analysis.ts';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onCompareReports?: () => void;
  activeReport: AnalysisReport;
  reportsCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const PRIMARY_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Genel Bakış', icon: LayoutDashboard },
  { id: 'reports', label: 'Geçmiş Raporlar', icon: FileSpreadsheet },
  { id: 'competitors', label: 'Rakip Takibi', icon: Swords },
  { id: 'settings', label: 'Ayarlar', icon: Settings },
];

const MODULE_ITEMS: { id: NavSection; label: string; icon: typeof PlusCircle }[] = [
  { id: 'new-analysis', label: 'Yeni Analiz', icon: PlusCircle },
  { id: 'swot', label: 'SWOT Analizi', icon: ShieldCheck },
  { id: 'opportunities', label: 'Stratejik Fırsatlar', icon: Lightbulb },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  onCompareReports,
  activeReport,
  reportsCount,
  mobileOpen,
  onCloseMobile,
  collapsed,
  onToggleCollapse,
}: SidebarProps) {
  const renderNavContent = (isCollapsed: boolean) => (
    <div
      className={`flex flex-col h-full bg-[#0B1528] dark:bg-[#080E1B] text-slate-100 select-none transition-all duration-200 ${
        isCollapsed ? 'w-[74px]' : 'w-64'
      }`}
    >
      {/* Brand header + desktop collapse button */}
      <div
        className={`flex items-center h-16 border-b border-slate-800/80 shrink-0 ${
          isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            onSelectSection('overview');
            onCloseMobile();
          }}
          title="MarketMind AI — Genel Bakış"
          className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-md min-w-0"
        >
          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#2563EB] text-white shrink-0">
            <Compass className="w-4 h-4" aria-hidden="true" />
          </span>
          {!isCollapsed && (
            <span className="font-bold text-base tracking-tight text-white whitespace-nowrap truncate">
              MarketMind AI
            </span>
          )}
        </button>

        {!isCollapsed && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden lg:inline-flex p-1.5 text-slate-400 hover:text-white hover:bg-slate-800/80 rounded-md transition-colors focus-visible:ring-2 focus-visible:ring-blue-400"
              aria-label="Sol menüyü daralt"
              title="Sol menüyü daralt"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-md focus-visible:ring-2 focus-visible:ring-blue-400"
              aria-label="Menüyü kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      {isCollapsed && (
        <div className="hidden lg:flex justify-center pt-3">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800/80 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-blue-400"
            aria-label="Sol menüyü genişlet"
            title="Sol menüyü genişlet"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation items */}
      <nav className="flex-1 px-2.5 py-4 space-y-5 overflow-y-auto" aria-label="Ana menü">
        <div className="space-y-1">
          {!isCollapsed && (
            <p className="px-3 pb-1 text-[11px] font-medium text-slate-400">Ana Menü</p>
          )}
          {PRIMARY_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={isCollapsed ? item.label : undefined}
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center ${
                  isCollapsed ? 'justify-center px-2' : 'justify-between px-3.5'
                } gap-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  isActive
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!isCollapsed && item.id === 'reports' && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      isActive ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {reportsCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="pt-3 border-t border-slate-800/80 space-y-1">
          {!isCollapsed && (
            <p className="px-3 pb-1 text-[11px] font-medium text-slate-400">Analiz Modülleri</p>
          )}
          {MODULE_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={isCollapsed ? item.label : undefined}
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center ${
                  isCollapsed ? 'justify-center px-2' : 'justify-start px-3.5'
                } gap-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  isActive
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Active report summary footer inside sidebar */}
      <div className="p-3.5 border-t border-slate-800/80 bg-[#08101F] space-y-3">
        {!isCollapsed ? (
          <div>
            <p className="text-xs text-slate-400 mb-1">Aktif Rapor</p>
            <p className="text-sm font-semibold text-white truncate">
              {activeReport.sirketOzeti.sirketAdi}
            </p>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
              <span>
                {activeReport.analizTuru === 'demo' ? 'Örnek Veri (Demo)' : 'Canlı Web Araştırması'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{activeReport.rakipler.length} rakip</span>
            </div>
          </div>
        ) : (
          <div className="text-center">
            <span
              title={`Aktif Rapor: ${activeReport.sirketOzeti.sirketAdi}`}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-800 text-xs font-bold text-white"
            >
              {activeReport.sirketOzeti.sirketAdi.slice(0, 2).toUpperCase()}
            </span>
          </div>
        )}

        {onCompareReports && reportsCount >= 2 && (
          <button
            type="button"
            title="Raporları Karşılaştır"
            onClick={() => {
              onCompareReports();
              onCloseMobile();
            }}
            className={`w-full inline-flex items-center justify-center gap-2 ${
              isCollapsed ? 'px-2 py-2' : 'px-3 py-2'
            } text-xs font-semibold text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap`}
          >
            <GitCompare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {!isCollapsed && <span>Raporları Karşılaştır</span>}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside className="hidden lg:block shrink-0 border-r border-slate-800">
        {renderNavContent(collapsed)}
      </aside>

      {/* Mobile slide-over drawer (always expanded) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">{renderNavContent(false)}</div>
        </div>
      )}
    </>
  );
}
