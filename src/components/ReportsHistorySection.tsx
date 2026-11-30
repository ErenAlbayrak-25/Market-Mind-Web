import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  GitCompare,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type { AnalysisReport } from '../types/analysis.ts';
import { downloadCompetitorsCsv } from '../utils/exportUtils.ts';
import { CompareReportsView } from './CompareReportsView.tsx';
import { ReliabilityIndicator } from './DataBadge.tsx';

export const PRESET_REPORT_TAGS = [
  'Rakip Analizi',
  'Pazar Araştırması',
  'Yeni Lansman',
  'Fiyatlandırma',
  'Büyüme Stratejisi',
] as const;

interface ReportsHistorySectionProps {
  reports: AnalysisReport[];
  activeReportId: string;
  onSelectReport: (id: string) => void;
  onDeleteReport: (id: string) => void;
  onUpdateReportTags: (id: string, tags: string[]) => void;
  onNewAnalysisClick: () => void;
  initialMode?: 'list' | 'compare';
  initialCompareId?: string;
}

export function ReportsHistorySection({
  reports,
  activeReportId,
  onSelectReport,
  onDeleteReport,
  onUpdateReportTags,
  onNewAnalysisClick,
  initialMode = 'list',
  initialCompareId,
}: ReportsHistorySectionProps) {
  const [viewMode, setViewMode] = useState<'list' | 'compare'>(initialMode);
  const [compareLeftId, setCompareLeftId] = useState<string | undefined>(initialCompareId);

  const [selectedTag, setSelectedTag] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [editingTagsReportId, setEditingTagsReportId] = useState<string | null>(null);
  const [customTagInput, setCustomTagInput] = useState<string>('');

  useEffect(() => {
    setViewMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialCompareId) {
      setCompareLeftId(initialCompareId);
    }
  }, [initialCompareId]);

  const allAvailableTags = useMemo(() => {
    const tagSet = new Set<string>(PRESET_REPORT_TAGS);
    for (const r of reports) {
      for (const t of r.etiketler ?? []) {
        if (t.trim()) tagSet.add(t.trim());
      }
    }
    return Array.from(tagSet);
  }, [reports]);

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const tag of allAvailableTags) {
      counts.set(tag, 0);
    }
    for (const r of reports) {
      for (const t of r.etiketler ?? []) {
        const clean = t.trim();
        if (clean) {
          counts.set(clean, (counts.get(clean) ?? 0) + 1);
        }
      }
    }
    return counts;
  }, [reports, allAvailableTags]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((rep) => {
      const tags = rep.etiketler ?? [];
      const matchesTag = selectedTag === 'ALL' || tags.includes(selectedTag);
      const matchesSearch =
        !q ||
        rep.sirketOzeti.sirketAdi.toLowerCase().includes(q) ||
        rep.sirketOzeti.sektor.toLowerCase().includes(q) ||
        tags.some((t) => t.toLowerCase().includes(q));
      return matchesTag && matchesSearch;
    });
  }, [reports, selectedTag, searchQuery]);

  const liveReports = filteredReports.filter((r) => r.analizTuru === 'canli_arastirma');
  const demoReports = filteredReports.filter((r) => r.analizTuru === 'demo');

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('tr-TR', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const handleCompareReport = (id: string) => {
    setCompareLeftId(id);
    setViewMode('compare');
  };

  const handleToggleTag = (report: AnalysisReport, tag: string) => {
    const current = report.etiketler ?? [];
    const exists = current.includes(tag);
    const next = exists ? current.filter((t) => t !== tag) : [...current, tag];
    onUpdateReportTags(report.id, next);
  };

  const handleAddCustomTag = (e: FormEvent, report: AnalysisReport) => {
    e.preventDefault();
    const cleaned = customTagInput.trim().slice(0, 24);
    if (!cleaned) return;
    const current = report.etiketler ?? [];
    if (!current.includes(cleaned)) {
      onUpdateReportTags(report.id, [...current, cleaned]);
    }
    setCustomTagInput('');
  };

  const hasActiveFilters = selectedTag !== 'ALL' || searchQuery.trim().length > 0;

  const renderList = (items: AnalysisReport[], emptyText: string) => {
    if (items.length === 0) {
      return (
        <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm rounded-xl p-6 text-center">
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            {hasActiveFilters
              ? 'Seçili etiket veya arama kriterine uygun rapor bulunamadı.'
              : emptyText}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => {
                setSelectedTag('ALL');
                setSearchQuery('');
              }}
              className="mt-3 inline-flex items-center px-4 py-2 text-xs font-semibold text-[#2563EB] dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 rounded-lg"
            >
              Filtreleri Temizle
            </button>
          ) : (
            <button
              type="button"
              onClick={onNewAnalysisClick}
              className="mt-3 inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg"
            >
              İlk Canlı Analizi Oluştur
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((rep) => {
          const isActive = rep.id === activeReportId;
          const isDemo = rep.analizTuru === 'demo';
          const tags = rep.etiketler ?? [];
          const isEditingTags = editingTagsReportId === rep.id;

          return (
            <article
              key={rep.id}
              className={`bg-white dark:bg-[#1E293B] border shadow-sm hover:-translate-y-0.5 hover:border-blue-300 dark:hover:border-blue-500/60 transition-all duration-200 rounded-xl p-5 flex flex-col justify-between ${
                isActive
                  ? 'border-[#2563EB] ring-1 ring-blue-500/20'
                  : 'border-[#E2E8F0] dark:border-slate-700/80'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          isDemo
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {isDemo ? 'Örnek Şablon (Demo)' : 'Canlı Web Araştırması'}
                      </span>
                      <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#64748B] dark:text-slate-400 font-mono tabular-nums">
                        {formatDate(rep.olusturulmaTarihi)}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-[#0F172A] dark:text-slate-50 mt-1">
                      {rep.sirketOzeti.sirketAdi}
                    </h3>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                      {rep.sirketOzeti.sektor} · {rep.sirketOzeti.hedefPazar}
                    </p>
                  </div>

                  {!isDemo && (
                    <button
                      type="button"
                      onClick={() => onDeleteReport(rep.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-md"
                      aria-label={`${rep.sirketOzeti.sirketAdi} raporunu sil`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <p className="text-xs text-[#64748B] dark:text-slate-300 mt-3 line-clamp-2 leading-relaxed">
                  {rep.sirketOzeti.kisaDegerlendirme}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#64748B] dark:text-slate-400">
                  <span className="tabular-nums">{rep.rakipler.length} rakip</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{rep.kaynaklar.length} kaynak</span>
                  <span aria-hidden="true">·</span>
                  <ReliabilityIndicator level={rep.sirketOzeti.guvenilirlik} />
                </div>

                {/* Assigned Category Tags & Inline Editor */}
                <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-700/70">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <Tag
                        className="w-3.5 h-3.5 text-slate-400 shrink-0 mr-0.5"
                        aria-hidden="true"
                      />
                      {tags.length === 0 ? (
                        <span className="text-[#64748B] dark:text-slate-400">Etiket atanmadı</span>
                      ) : (
                        tags.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => setSelectedTag(tag)}
                            title={`"${tag}" etiketine göre filtrele`}
                            className={`px-2.5 py-0.5 rounded-full border font-medium transition-colors ${
                              selectedTag === tag
                                ? 'bg-[#2563EB] text-white border-[#2563EB]'
                                : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#0F172A] dark:text-slate-200 border-[#E2E8F0] dark:border-slate-700 hover:border-blue-300 hover:text-[#2563EB] dark:hover:text-blue-400'
                            }`}
                          >
                            {tag}
                          </button>
                        ))
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingTagsReportId(isEditingTags ? null : rep.id);
                        setCustomTagInput('');
                      }}
                      className="text-[11px] font-semibold text-[#2563EB] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      {isEditingTags ? 'Tamam' : 'Etiket Düzenle'}
                    </button>
                  </div>

                  {isEditingTags && (
                    <div className="mt-3 p-3 bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700 rounded-lg space-y-2.5">
                      <p className="text-[11px] font-semibold text-[#0F172A] dark:text-slate-200">
                        Kategori Etiketlerini Seçin veya Ekleyin
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {allAvailableTags.map((tag) => {
                          const assigned = tags.includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => handleToggleTag(rep, tag)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                                assigned
                                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                                  : 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-200 border-[#E2E8F0] dark:border-slate-700 hover:border-blue-300'
                              }`}
                            >
                              {assigned && <Check className="w-3 h-3 shrink-0" aria-hidden="true" />}
                              <span>{tag}</span>
                            </button>
                          );
                        })}
                      </div>

                      <form
                        onSubmit={(e) => handleAddCustomTag(e, rep)}
                        className="flex items-center gap-2 pt-1"
                      >
                        <input
                          type="text"
                          value={customTagInput}
                          onChange={(e) => setCustomTagInput(e.target.value)}
                          maxLength={24}
                          placeholder="Özel etiket ekle (örn: B2B SaaS)"
                          aria-label="Özel etiket adı"
                          className="flex-1 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-md text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                        <button
                          type="submit"
                          disabled={!customTagInput.trim()}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 disabled:bg-slate-400 rounded-md whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Ekle</span>
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectReport(rep.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400'
                        : 'bg-[#2563EB] text-white hover:bg-blue-700'
                    }`}
                  >
                    <span>{isActive ? 'Şu An Açık' : 'Raporu Görüntüle'}</span>
                    {!isActive && <ExternalLink className="w-3.5 h-3.5 shrink-0" />}
                  </button>

                  {reports.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => handleCompareReport(rep.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:text-[#2563EB] dark:hover:text-blue-400 border border-[#E2E8F0] dark:border-slate-700 hover:border-blue-300 hover:bg-blue-50/50 dark:hover:bg-blue-950/40 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <GitCompare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Karşılaştır</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => downloadCompetitorsCsv(rep)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 rounded-lg whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>CSV İndir</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top mode switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E2E8F0] dark:border-slate-700/80">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A] dark:text-slate-50">
            {viewMode === 'compare' ? 'Raporları Karşılaştır' : 'Geçmiş ve Örnek Raporlar'}
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
            {viewMode === 'compare'
              ? 'İki farklı raporu seçerek metrikleri ve SWOT analizlerini yan yana kıyaslayın.'
              : 'Raporlarınızı etiketlerle kategorize edin, filtreleyin veya yan yana karşılaştırın.'}
          </p>
        </div>

        <div
          className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg self-start sm:self-auto shrink-0"
          role="tablist"
          aria-label="Rapor görünüm modu"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'list'}
            onClick={() => setViewMode('list')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'list'
                ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-slate-100 shadow-sm'
                : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            Kayıtlı Raporlar ({reports.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'compare'}
            onClick={() => setViewMode('compare')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'compare'
                ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-slate-100 shadow-sm'
                : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Raporları Karşılaştır</span>
          </button>
        </div>
      </div>

      {viewMode === 'compare' ? (
        <CompareReportsView
          reports={reports}
          initialLeftId={compareLeftId ?? activeReportId}
          onOpenReport={onSelectReport}
          onNewAnalysisClick={onNewAnalysisClick}
        />
      ) : (
        <div className="space-y-6">
          {/* Tag & Search Filter Toolbar */}
          <section
            aria-label="Rapor etiket ve arama filtresi"
            className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm rounded-xl p-4 sm:p-5 space-y-3.5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                <Tag className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
                <span>Etiketlere Göre Filtrele</span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTag('ALL');
                      setSearchQuery('');
                    }}
                    className="ml-2 inline-flex items-center gap-1 text-xs font-medium text-rose-700 dark:text-rose-400 hover:underline"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Temizle</span>
                  </button>
                )}
              </div>

              <div className="relative w-full sm:w-64">
                <Search
                  className="w-3.5 h-3.5 text-[#64748B] dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Şirket, sektör veya etiket ara..."
                  aria-label="Raporlarda ara"
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Etiket filtreleri">
              <button
                type="button"
                onClick={() => setSelectedTag('ALL')}
                className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors whitespace-nowrap tabular-nums ${
                  selectedTag === 'ALL'
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#0F172A] dark:text-slate-200 border-[#E2E8F0] dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:border-blue-300'
                }`}
              >
                Tümü ({reports.length})
              </button>

              {allAvailableTags.map((tag) => {
                const count = tagCounts.get(tag) ?? 0;
                const isSelected = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(isSelected ? 'ALL' : tag)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors whitespace-nowrap tabular-nums ${
                      isSelected
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-slate-200 border-[#E2E8F0] dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:border-blue-300 hover:text-[#2563EB] dark:hover:text-blue-400'
                    }`}
                  >
                    {tag} ({count})
                  </button>
                );
              })}
            </div>
          </section>

          <section className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-[#0F172A] dark:text-slate-50">
                Canlı Web Araştırması Raporları ({liveReports.length})
              </h3>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                Oturum boyunca oluşturduğunuz tüm gerçek zamanlı Gemini + Google Search analizleri burada saklanır.
              </p>
            </div>
            {renderList(
              liveReports,
              'Bu oturumda henüz canlı bir pazar analizi oluşturulmadı.',
            )}
          </section>

          <section className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-[#0F172A] dark:text-slate-50">
                Örnek Analiz Şablonları (Demo) ({demoReports.length})
              </h3>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                Uygulamayı ilk açtığınızda yapıyı incelemeniz için sunulan örnek raporlardır; gerçek zamanlı arama sonucu değildir.
              </p>
            </div>
            {renderList(demoReports, '')}
          </section>
        </div>
      )}
    </div>
  );
}
