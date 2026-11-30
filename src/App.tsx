import { useEffect, useRef, useState } from 'react';
import { ActionBar } from './components/ActionBar.tsx';
import { AnalysisForm } from './components/AnalysisForm.tsx';
import { AnalysisProgress } from './components/AnalysisProgress.tsx';
import { CompanySummaryBanner } from './components/CompanySummaryBanner.tsx';
import { CompetitorsSection } from './components/CompetitorsSection.tsx';
import { OverviewSection } from './components/OverviewSection.tsx';
import { ReportsHistorySection } from './components/ReportsHistorySection.tsx';
import { SettingsSection } from './components/SettingsSection.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { StrategySection } from './components/StrategySection.tsx';
import { SwotSection } from './components/SwotSection.tsx';
import { TopBar } from './components/TopBar.tsx';
import { DEMO_REPORTS } from './data/demoReports.ts';
import type {
  AnalysisInput,
  AnalysisReport,
  NavSection,
  PipelineStage,
  StrategicRecommendation,
  UserSettings,
} from './types/analysis.ts';

const SESSION_STORAGE_KEY = 'marketmind_session_reports_v1';
const THEME_STORAGE_KEY = 'marketmind_theme_v1';
const SETTINGS_STORAGE_KEY = 'marketmind_settings_v1';

const DEFAULT_SETTINGS: UserSettings = {
  defaultCountry: 'Türkiye',
  defaultBudget: '',
  defaultFocusAreas: [],
};

function loadInitialReports(): AnalysisReport[] {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AnalysisReport[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return DEMO_REPORTS;
}

function loadInitialTheme(): boolean {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Ignore storage errors
  }
  return false;
}

function loadInitialSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserSettings>;
      return {
        defaultCountry: parsed.defaultCountry || 'Türkiye',
        defaultBudget: parsed.defaultBudget || '',
        defaultFocusAreas: Array.isArray(parsed.defaultFocusAreas)
          ? parsed.defaultFocusAreas
          : [],
      };
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_SETTINGS;
}

export default function App() {
  const [reports, setReports] = useState<AnalysisReport[]>(loadInitialReports);
  const [activeReportId, setActiveReportId] = useState<string>(() => loadInitialReports()[0].id);
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(loadInitialTheme);
  const [settings, setSettings] = useState<UserSettings>(loadInitialSettings);

  const [pipelineStage, setPipelineStage] = useState<PipelineStage>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [lastInput, setLastInput] = useState<AnalysisInput | null>(null);
  const [preselectedRec, setPreselectedRec] = useState<StrategicRecommendation | null>(null);
  const [reportsViewMode, setReportsViewMode] = useState<'list' | 'compare'>('list');

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(reports));
    } catch {
      // Ignore quota errors
    }
  }, [reports]);

  const handleSaveSettings = (next: UserSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleResetSessionReports = () => {
    setReports(DEMO_REPORTS);
    setActiveReportId(DEMO_REPORTS[0].id);
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(DEMO_REPORTS));
    } catch {
      // Ignore storage errors
    }
  };

  const activeReport =
    reports.find((r) => r.id === activeReportId) ?? reports[0] ?? DEMO_REPORTS[0];

  const handleRunAnalysis = async (input: AnalysisInput) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLastInput(input);
    setPipelineStage('research');
    setStatusMessage(`${input.sirketAdi} için Google Search üzerinden araştırma başlatılıyor...`);
    setErrorMessage('');

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errPayload = await response.json().catch(() => ({}));
        throw new Error(
          errPayload.error || `Sunucu hatası (${response.status}). Lütfen tekrar deneyin.`,
        );
      }

      if (!response.body) {
        throw new Error('Sunucudan akış yanıtı alınamadı.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let completedReport: AnalysisReport | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const evt of events) {
          const lines = evt
            .split('\n')
            .filter((l) => l.startsWith('data:'))
            .map((l) => l.slice(5).trim());
          if (lines.length === 0) continue;

          const dataStr = lines.join('\n');
          const parsed = JSON.parse(dataStr);

          if (parsed.type === 'progress') {
            setPipelineStage(parsed.stage);
            setStatusMessage(parsed.message || '');
          } else if (parsed.type === 'error') {
            throw new Error(parsed.error || 'Analiz sırasında hata oluştu.');
          } else if (parsed.type === 'complete' && parsed.report) {
            completedReport = parsed.report as AnalysisReport;
          }
        }
      }

      if (!completedReport) {
        throw new Error('Analiz raporu oluşturulamadı. Lütfen tekrar deneyin.');
      }

      const purpose = (input.analizAmaci || '').toLowerCase();
      const inferredTags = ['Rakip Analizi'];
      if (
        purpose.includes('fiyat') ||
        purpose.includes('komisyon') ||
        purpose.includes('tarife') ||
        input.odakAlanlari?.includes('Fiyatlandırma Stratejisi')
      ) {
        inferredTags.push('Fiyatlandırma');
      } else if (purpose.includes('lansman') || purpose.includes('giriş') || purpose.includes('yeni')) {
        inferredTags.push('Yeni Lansman');
      } else {
        inferredTags.push('Pazar Araştırması');
      }

      const taggedReport: AnalysisReport = {
        ...completedReport,
        etiketler: completedReport.etiketler?.length ? completedReport.etiketler : inferredTags,
      };

      setReports((prev) => [taggedReport, ...prev]);
      setActiveReportId(taggedReport.id);
      setPipelineStage('complete');
      setActiveSection('overview');
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setPipelineStage('error');
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Beklenmeyen bir hata oluştu. Lütfen bağlantınızı kontrol edin.',
      );
    }
  };

  const handleDeleteReport = (id: string) => {
    setReports((prev) => {
      const remaining = prev.filter((r) => r.id !== id);
      const nextList = remaining.length > 0 ? remaining : DEMO_REPORTS;
      if (activeReportId === id) {
        setActiveReportId(nextList[0].id);
      }
      return nextList;
    });
  };

  const handleUpdateReportTags = (id: string, tags: string[]) => {
    setReports((prev) => prev.map((r) => (r.id === id ? { ...r, etiketler: tags } : r)));
  };

  const handleScheduleRecommendation = (rec: StrategicRecommendation) => {
    setPreselectedRec(rec);
  };

  const handleNavigate = (section: NavSection) => {
    if (section === 'reports') {
      setReportsViewMode('list');
    }
    setActiveSection(section);
  };

  const handleOpenCompare = () => {
    setReportsViewMode('compare');
    setActiveSection('reports');
  };

  const isLoading =
    pipelineStage === 'research' ||
    pipelineStage === 'comparison' ||
    pipelineStage === 'reporting';

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-100 transition-colors">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={handleNavigate}
        onCompareReports={handleOpenCompare}
        activeReport={activeReport}
        reportsCount={reports.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeSection={activeSection}
          reports={reports}
          activeReport={activeReport}
          onSelectReport={(id) => {
            setActiveReportId(id);
          }}
          onNewAnalysisClick={() => setActiveSection('new-analysis')}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1400px] w-full mx-auto">
          {activeSection === 'overview' && (
            <OverviewSection
              reports={reports}
              activeReport={activeReport}
              onSelectReport={(id) => setActiveReportId(id)}
              onNavigate={handleNavigate}
              onCompareReports={handleOpenCompare}
              onRunAnalysis={handleRunAnalysis}
              pipelineStage={pipelineStage}
              statusMessage={statusMessage}
              errorMessage={errorMessage}
              pendingCompany={lastInput?.sirketAdi ?? ''}
              onRetry={() => lastInput && handleRunAnalysis(lastInput)}
              onDismissError={() => setPipelineStage('idle')}
              preselectedRec={preselectedRec}
              onScheduleRecommendation={handleScheduleRecommendation}
              onClearPreselectedRec={() => setPreselectedRec(null)}
              defaultSettings={settings}
            />
          )}

          {activeSection === 'new-analysis' && (
            <div className="space-y-6 max-w-4xl">
              <AnalysisProgress
                stage={pipelineStage}
                statusMessage={statusMessage}
                errorMessage={errorMessage}
                targetCompany={lastInput?.sirketAdi ?? ''}
                onRetry={() => lastInput && handleRunAnalysis(lastInput)}
                onDismissError={() => setPipelineStage('idle')}
              />
              <AnalysisForm
                onSubmit={handleRunAnalysis}
                isLoading={isLoading}
                defaultSettings={settings}
              />
            </div>
          )}

          {activeSection === 'competitors' && (
            <div className="space-y-6">
              <CompanySummaryBanner
                report={activeReport}
                onStartLiveAnalysis={() => setActiveSection('new-analysis')}
              />
              <CompetitorsSection report={activeReport} />
              <ActionBar
                report={activeReport}
                preselectedRec={preselectedRec}
                onClearPreselectedRec={() => setPreselectedRec(null)}
              />
            </div>
          )}

          {activeSection === 'swot' && (
            <div className="space-y-6">
              <CompanySummaryBanner
                report={activeReport}
                onStartLiveAnalysis={() => setActiveSection('new-analysis')}
              />
              <SwotSection report={activeReport} />
              <ActionBar
                report={activeReport}
                preselectedRec={preselectedRec}
                onClearPreselectedRec={() => setPreselectedRec(null)}
              />
            </div>
          )}

          {activeSection === 'opportunities' && (
            <div className="space-y-6">
              <CompanySummaryBanner
                report={activeReport}
                onStartLiveAnalysis={() => setActiveSection('new-analysis')}
              />
              <StrategySection
                report={activeReport}
                onScheduleRecommendation={handleScheduleRecommendation}
              />
              <ActionBar
                report={activeReport}
                preselectedRec={preselectedRec}
                onClearPreselectedRec={() => setPreselectedRec(null)}
              />
            </div>
          )}

          {activeSection === 'reports' && (
            <ReportsHistorySection
              reports={reports}
              activeReportId={activeReport.id}
              onSelectReport={(id) => {
                setActiveReportId(id);
                setActiveSection('overview');
              }}
              onDeleteReport={handleDeleteReport}
              onUpdateReportTags={handleUpdateReportTags}
              onNewAnalysisClick={() => setActiveSection('new-analysis')}
              initialMode={reportsViewMode}
              initialCompareId={activeReport.id}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsSection
              isDark={isDark}
              onToggleTheme={() => setIsDark((d) => !d)}
              settings={settings}
              onSaveSettings={handleSaveSettings}
              onResetSessionReports={handleResetSessionReports}
              reportsCount={reports.length}
            />
          )}
        </main>
      </div>
    </div>
  );
}
