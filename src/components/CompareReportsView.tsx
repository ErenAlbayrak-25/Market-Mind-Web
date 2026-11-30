import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { AnalysisReport, SwotEntry } from '../types/analysis.ts';
import { isSafeHttpUrl } from '../utils/exportUtils.ts';
import { DataNatureIndicator, ReliabilityIndicator } from './DataBadge.tsx';

interface CompareReportsViewProps {
  reports: AnalysisReport[];
  initialLeftId?: string;
  initialRightId?: string;
  onOpenReport: (id: string) => void;
  onNewAnalysisClick: () => void;
}

interface ReportStats {
  totalCompetitors: number;
  directCompetitors: number;
  indirectCompetitors: number;
  pricedCompetitors: number;
  verifiedSources: number;
  highRelCount: number;
  medRelCount: number;
  lowRelCount: number;
  swotTotal: number;
  marketGapsTotal: number;
}

function computeStats(report: AnalysisReport): ReportStats {
  const directCompetitors = report.rakipler.filter((r) => r.kategori === 'doğrudan').length;
  const indirectCompetitors = report.rakipler.length - directCompetitors;
  const pricedCompetitors = report.rakipler.filter((r) => r.fiyatDurumu === 'bulundu').length;
  const highRelCount = report.rakipler.filter((r) => r.guvenilirlik === 'yüksek').length;
  const medRelCount = report.rakipler.filter((r) => r.guvenilirlik === 'orta').length;
  const lowRelCount = report.rakipler.filter((r) => r.guvenilirlik === 'düşük').length;
  const swotTotal =
    report.swot.gucluYonler.length +
    report.swot.zayifYonler.length +
    report.swot.firsatlar.length +
    report.swot.tehditler.length;
  const marketGapsTotal =
    report.pazarBosluklari.cozulmeyenProblemler.length +
    report.pazarBosluklari.musteriIhtiyaclari.length +
    report.pazarBosluklari.fiyatlandirmaFirsatlari.length +
    report.pazarBosluklari.urunGelistirmeFirsatlari.length;

  return {
    totalCompetitors: report.rakipler.length,
    directCompetitors,
    indirectCompetitors,
    pricedCompetitors,
    verifiedSources: report.kaynaklar.length,
    highRelCount,
    medRelCount,
    lowRelCount,
    swotTotal,
    marketGapsTotal,
  };
}

function formatReportOptionLabel(report: AnalysisReport): string {
  const kind = report.analizTuru === 'demo' ? 'Örnek / Demo' : 'Canlı Araştırma';
  return `${report.sirketOzeti.sirketAdi} (${kind})`;
}

function SwotEntryList({
  entries,
  verifiedOnly,
}: {
  entries: SwotEntry[];
  verifiedOnly: boolean;
}) {
  const filtered = verifiedOnly
    ? entries.filter((item) => item.veriTuru === 'gercek_bulgu')
    : entries;

  if (filtered.length === 0) {
    return (
      <p className="text-xs text-[#64748B] dark:text-slate-400 italic py-2">
        {verifiedOnly
          ? 'Bu kategoride doğrudan doğrulanmış bulgu bulunamadı.'
          : 'Bu kategori için kayıtlı madde bulunamadı.'}
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {filtered.map((entry, idx) => {
        const safeUrl = isSafeHttpUrl(entry.kaynakUrl);
        return (
          <li
            key={`${entry.madde}-${idx}`}
            className="pb-3 border-b border-slate-100 dark:border-slate-700/60 last:border-b-0 last:pb-0"
          >
            <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">
              {entry.madde}
            </p>
            <p className="text-xs text-[#64748B] dark:text-slate-300 mt-1 leading-relaxed">
              {entry.aciklama}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <DataNatureIndicator nature={entry.veriTuru} />
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                ·
              </span>
              <ReliabilityIndicator level={entry.guvenilirlik} />
              {safeUrl && (
                <>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <a
                    href={entry.kaynakUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#2563EB] dark:text-blue-400 hover:underline"
                  >
                    <span>Kaynak</span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                </>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function CompareReportsView({
  reports,
  initialLeftId,
  initialRightId,
  onOpenReport,
  onNewAnalysisClick,
}: CompareReportsViewProps) {
  const [leftId, setLeftId] = useState<string>(() => {
    if (initialLeftId && reports.some((r) => r.id === initialLeftId)) {
      return initialLeftId;
    }
    return reports[0]?.id ?? '';
  });

  const [rightId, setRightId] = useState<string>(() => {
    if (
      initialRightId &&
      initialRightId !== initialLeftId &&
      reports.some((r) => r.id === initialRightId)
    ) {
      return initialRightId;
    }
    const fallback = reports.find((r) => r.id !== (initialLeftId || reports[0]?.id));
    return fallback?.id ?? reports[1]?.id ?? '';
  });

  const [verifiedOnlySwot, setVerifiedOnlySwot] = useState(false);

  useEffect(() => {
    if (initialLeftId && reports.some((r) => r.id === initialLeftId)) {
      setLeftId(initialLeftId);
      setRightId((prevRight) => {
        if (prevRight && prevRight !== initialLeftId && reports.some((r) => r.id === prevRight)) {
          return prevRight;
        }
        return reports.find((r) => r.id !== initialLeftId)?.id ?? '';
      });
    }
  }, [initialLeftId, reports]);

  if (reports.length < 2) {
    return (
      <section className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm rounded-xl p-8 text-center">
        <h2 className="text-lg font-semibold text-[#0F172A] dark:text-slate-50">
          Karşılaştırma İçin En Az İki Rapor Gerekli
        </h2>
        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1.5 max-w-md mx-auto">
          Yan yana metrik ve SWOT analizi karşılaştırması yapabilmek için oturumunuzda en az iki farklı pazar analizi raporu bulunmalıdır.
        </p>
        <button
          type="button"
          onClick={onNewAnalysisClick}
          className="mt-4 inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg"
        >
          Yeni Analiz Oluştur
        </button>
      </section>
    );
  }

  const leftReport = reports.find((r) => r.id === leftId) ?? reports[0];
  const rightReport =
    reports.find((r) => r.id === rightId && r.id !== leftReport.id) ??
    reports.find((r) => r.id !== leftReport.id) ??
    reports[1];

  const handleLeftChange = (newLeftId: string) => {
    if (newLeftId === rightReport.id) {
      setRightId(leftReport.id);
    }
    setLeftId(newLeftId);
  };

  const handleRightChange = (newRightId: string) => {
    if (newRightId === leftReport.id) {
      setLeftId(rightReport.id);
    }
    setRightId(newRightId);
  };

  const handleSwap = () => {
    const prevLeft = leftReport.id;
    const prevRight = rightReport.id;
    setLeftId(prevRight);
    setRightId(prevLeft);
  };

  const leftStats = useMemo(() => computeStats(leftReport), [leftReport]);
  const rightStats = useMemo(() => computeStats(rightReport), [rightReport]);

  const swotQuadrants = [
    {
      key: 'gucluYonler' as const,
      title: 'Güçlü Yönler (Strengths)',
      icon: ShieldCheck,
      accentClass: 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400',
    },
    {
      key: 'zayifYonler' as const,
      title: 'Zayıf Yönler (Weaknesses)',
      icon: AlertTriangle,
      accentClass: 'bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-400',
    },
    {
      key: 'firsatlar' as const,
      title: 'Fırsatlar (Opportunities)',
      icon: TrendingUp,
      accentClass: 'bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-400',
    },
    {
      key: 'tehditler' as const,
      title: 'Tehditler (Threats)',
      icon: Sparkles,
      accentClass: 'bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-400',
    },
  ];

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

  return (
    <div className="space-y-6">
      {/* Selector Bar */}
      <section
        aria-label="Karşılaştırılacak Rapor Seçimi"
        className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm rounded-xl p-5 sm:p-6"
      >
        <div className="pb-4 border-b border-slate-100 dark:border-slate-700/70">
          <h2 className="text-lg font-semibold text-[#0F172A] dark:text-slate-50">
            Raporları Yan Yana Karşılaştır
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
            İki farklı şirketin veya analizin metriklerini, kaynak güvenilirliğini ve SWOT analizini yan yana inceleyin.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-end">
          <div>
            <label
              htmlFor="compare-report-left"
              className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
            >
              1. Rapor (Sol Sütun)
            </label>
            <select
              id="compare-report-left"
              value={leftReport.id}
              onChange={(e) => handleLeftChange(e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-medium bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              {reports.map((r) => (
                <option key={r.id} value={r.id} disabled={r.id === rightReport.id}>
                  {formatReportOptionLabel(r)}
                  {r.id === rightReport.id ? ' — Sağda Seçili' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#0F172A] dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
              title="Raporların yerini değiştir"
            >
              <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="md:hidden">Yer Değiştir</span>
            </button>
          </div>

          <div>
            <label
              htmlFor="compare-report-right"
              className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
            >
              2. Rapor (Sağ Sütun)
            </label>
            <select
              id="compare-report-right"
              value={rightReport.id}
              onChange={(e) => handleRightChange(e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-medium bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              {reports.map((r) => (
                <option key={r.id} value={r.id} disabled={r.id === leftReport.id}>
                  {formatReportOptionLabel(r)}
                  {r.id === leftReport.id ? ' — Solda Seçili' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Side-by-Side Metrics Table */}
      <section
        aria-labelledby="compare-metrics-heading"
        className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm rounded-xl overflow-hidden"
      >
        <div className="p-5 sm:p-6 border-b border-[#E2E8F0] dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3
              id="compare-metrics-heading"
              className="text-base font-semibold text-[#0F172A] dark:text-slate-50"
            >
              Metrik ve Kaynak Karşılaştırma Tablosu
            </h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              İki raporun rakip sayısı, fiyat şeffaflığı ve kaynak doğrulama metrikleri
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-slate-800/70 border-b border-[#E2E8F0] dark:border-slate-700/80 text-xs font-semibold text-[#64748B] dark:text-slate-300">
                <th className="py-3.5 px-4 w-56">Metrik / Kriter</th>
                <th className="py-3.5 px-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#0F172A] dark:text-slate-50">
                      {leftReport.sirketOzeti.sirketAdi}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenReport(leftReport.id)}
                      className="text-xs font-medium text-[#2563EB] dark:text-blue-400 hover:underline whitespace-nowrap"
                    >
                      Raporu Aç
                    </button>
                  </div>
                </th>
                <th className="py-3.5 px-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#0F172A] dark:text-slate-50">
                      {rightReport.sirketOzeti.sirketAdi}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenReport(rightReport.id)}
                      className="text-xs font-medium text-[#2563EB] dark:text-blue-400 hover:underline whitespace-nowrap"
                    >
                      Raporu Aç
                    </button>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-xs sm:text-sm">
              <tr className="align-top">
                <td className="py-3.5 px-4 font-medium text-[#64748B] dark:text-slate-400">
                  Analiz Türü
                </td>
                <td className="py-3.5 px-4">
                  <span
                    className={`font-semibold ${
                      leftReport.analizTuru === 'demo'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {leftReport.analizTuru === 'demo'
                      ? 'Örnek Veri (Demo)'
                      : 'Canlı Web Araştırması'}
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <span
                    className={`font-semibold ${
                      rightReport.analizTuru === 'demo'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {rightReport.analizTuru === 'demo'
                      ? 'Örnek Veri (Demo)'
                      : 'Canlı Web Araştırması'}
                  </span>
                </td>
              </tr>

              <tr className="align-top">
                <td className="py-3.5 px-4 font-medium text-[#64748B] dark:text-slate-400">
                  Sektör ve Hedef Pazar
                </td>
                <td className="py-3.5 px-4 text-[#0F172A] dark:text-slate-100">
                  <div className="font-medium">{leftReport.sirketOzeti.sektor}</div>
                  <div className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                    {leftReport.sirketOzeti.hedefPazar}
                  </div>
                </td>
                <td className="py-3.5 px-4 text-[#0F172A] dark:text-slate-100">
                  <div className="font-medium">{rightReport.sirketOzeti.sektor}</div>
                  <div className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                    {rightReport.sirketOzeti.hedefPazar}
                  </div>
                </td>
              </tr>

              <tr className="align-top">
                <td className="py-3.5 px-4 font-medium text-[#64748B] dark:text-slate-400">
                  İş Modeli
                </td>
                <td className="py-3.5 px-4 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {leftReport.sirketOzeti.isModeli}
                </td>
                <td className="py-3.5 px-4 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {rightReport.sirketOzeti.isModeli}
                </td>
              </tr>

              <tr className="align-top">
                <td className="py-3.5 px-4 font-medium text-[#64748B] dark:text-slate-400">
                  İncelenen Rakip Sayısı
                </td>
                <td className="py-3.5 px-4 font-mono tabular-nums text-[#0F172A] dark:text-slate-100">
                  <span className="font-bold text-base">{leftStats.totalCompetitors}</span>
                  <span className="text-xs text-[#64748B] dark:text-slate-400 font-sans ml-2">
                    ({leftStats.directCompetitors} doğrudan · {leftStats.indirectCompetitors} dolaylı)
                  </span>
                </td>
                <td className="py-3.5 px-4 font-mono tabular-nums text-[#0F172A] dark:text-slate-100">
                  <span className="font-bold text-base">{rightStats.totalCompetitors}</span>
                  <span className="text-xs text-[#64748B] dark:text-slate-400 font-sans ml-2">
                    ({rightStats.directCompetitors} doğrudan · {rightStats.indirectCompetitors}{' '}
                    dolaylı)
                  </span>
                </td>
              </tr>

              <tr className="align-top">
                <td className="py-3.5 px-4 font-medium text-[#64748B] dark:text-slate-400">
                  Kamuya Açık Fiyat Şeffaflığı
                </td>
                <td className="py-3.5 px-4 font-mono tabular-nums text-[#0F172A] dark:text-slate-100">
                  <span className="font-semibold">
                    {leftStats.pricedCompetitors} / {leftStats.totalCompetitors}
                  </span>
                  <span className="text-xs text-[#64748B] dark:text-slate-400 font-sans ml-2">
                    rakip fiyatlı
                  </span>
                </td>
                <td className="py-3.5 px-4 font-mono tabular-nums text-[#0F172A] dark:text-slate-100">
                  <span className="font-semibold">
                    {rightStats.pricedCompetitors} / {rightStats.totalCompetitors}
                  </span>
                  <span className="text-xs text-[#64748B] dark:text-slate-400 font-sans ml-2">
                    rakip fiyatlı
                  </span>
                </td>
              </tr>

              <tr className="align-top">
                <td className="py-3.5 px-4 font-medium text-[#64748B] dark:text-slate-400">
                  Doğrulanmış Web Kaynağı
                </td>
                <td className="py-3.5 px-4 font-mono tabular-nums font-semibold text-[#0F172A] dark:text-slate-100">
                  {leftStats.verifiedSources} kaynak
                </td>
                <td className="py-3.5 px-4 font-mono tabular-nums font-semibold text-[#0F172A] dark:text-slate-100">
                  {rightStats.verifiedSources} kaynak
                </td>
              </tr>

              <tr className="align-top">
                <td className="py-3.5 px-4 font-medium text-[#64748B] dark:text-slate-400">
                  Genel Güvenilirlik ve Dağılım
                </td>
                <td className="py-3.5 px-4 space-y-1">
                  <ReliabilityIndicator level={leftReport.sirketOzeti.guvenilirlik} />
                  <p className="text-xs text-[#64748B] dark:text-slate-400 font-mono tabular-nums">
                    Yüksek: {leftStats.highRelCount} · Orta: {leftStats.medRelCount} · Düşük:{' '}
                    {leftStats.lowRelCount}
                  </p>
                </td>
                <td className="py-3.5 px-4 space-y-1">
                  <ReliabilityIndicator level={rightReport.sirketOzeti.guvenilirlik} />
                  <p className="text-xs text-[#64748B] dark:text-slate-400 font-mono tabular-nums">
                    Yüksek: {rightStats.highRelCount} · Orta: {rightStats.medRelCount} · Düşük:{' '}
                    {rightStats.lowRelCount}
                  </p>
                </td>
              </tr>

              <tr className="align-top">
                <td className="py-3.5 px-4 font-medium text-[#64748B] dark:text-slate-400">
                  SWOT ve Pazar Boşluğu Sayısı
                </td>
                <td className="py-3.5 px-4 font-mono tabular-nums text-[#0F172A] dark:text-slate-200">
                  {leftStats.swotTotal} SWOT · {leftStats.marketGapsTotal} pazar boşluğu
                </td>
                <td className="py-3.5 px-4 font-mono tabular-nums text-[#0F172A] dark:text-slate-200">
                  {rightStats.swotTotal} SWOT · {rightStats.marketGapsTotal} pazar boşluğu
                </td>
              </tr>

              <tr className="align-top">
                <td className="py-3.5 px-4 font-medium text-[#64748B] dark:text-slate-400">
                  Oluşturulma Tarihi
                </td>
                <td className="py-3.5 px-4 text-xs text-[#64748B] dark:text-slate-400 font-mono tabular-nums">
                  {formatDate(leftReport.olusturulmaTarihi)}
                </td>
                <td className="py-3.5 px-4 text-xs text-[#64748B] dark:text-slate-400 font-mono tabular-nums">
                  {formatDate(rightReport.olusturulmaTarihi)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Side-by-Side SWOT Comparison Table */}
      <section
        aria-labelledby="compare-swot-heading"
        className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm rounded-xl overflow-hidden"
      >
        <div className="p-5 sm:p-6 border-b border-[#E2E8F0] dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3
              id="compare-swot-heading"
              className="text-base font-semibold text-[#0F172A] dark:text-slate-50"
            >
              Yan Yana SWOT Analizi Karşılaştırma Tablosu
            </h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              Her iki şirketin güçlü yönleri, zayıf yönleri, fırsatları ve tehditleri tek tabloda
            </p>
          </div>

          <div
            className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start sm:self-auto"
            role="group"
            aria-label="SWOT veri türü filtresi"
          >
            <button
              type="button"
              onClick={() => setVerifiedOnlySwot(false)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                !verifiedOnlySwot
                  ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-slate-100 shadow-sm'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              Tüm Maddeler
            </button>
            <button
              type="button"
              onClick={() => setVerifiedOnlySwot(true)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                verifiedOnlySwot
                  ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-slate-100 shadow-sm'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              Sadece Doğrulanmış Bulgular
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-slate-800/70 border-b border-[#E2E8F0] dark:border-slate-700/80 text-xs font-semibold text-[#64748B] dark:text-slate-300">
                <th className="py-3.5 px-4 w-56">SWOT Boyutu</th>
                <th className="py-3.5 px-4">
                  <span className="text-sm font-bold text-[#0F172A] dark:text-slate-50">
                    {leftReport.sirketOzeti.sirketAdi}
                  </span>
                </th>
                <th className="py-3.5 px-4">
                  <span className="text-sm font-bold text-[#0F172A] dark:text-slate-50">
                    {rightReport.sirketOzeti.sirketAdi}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-700/70">
              {swotQuadrants.map((quad) => {
                const Icon = quad.icon;
                const leftEntries = leftReport.swot[quad.key];
                const rightEntries = rightReport.swot[quad.key];

                return (
                  <tr key={quad.key} className="align-top">
                    <td className="py-5 px-4 bg-[#F8FAFC]/70 dark:bg-slate-800/40">
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${quad.accentClass}`}
                        >
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <div>
                          <div className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                            {quad.title}
                          </div>
                          <div className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400 mt-1">
                            {leftEntries.length} vs {rightEntries.length} madde
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-5 px-4 w-1/2">
                      <SwotEntryList entries={leftEntries} verifiedOnly={verifiedOnlySwot} />
                    </td>

                    <td className="py-5 px-4 w-1/2 border-l border-slate-100 dark:border-slate-700/60">
                      <SwotEntryList entries={rightEntries} verifiedOnly={verifiedOnlySwot} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
