import { useMemo, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import type { AnalysisReport, CompetitorCategory } from '../types/analysis.ts';
import { isSafeHttpUrl } from '../utils/exportUtils.ts';
import { DataNatureIndicator, ReliabilityIndicator } from './DataBadge.tsx';

interface CompetitorsSectionProps {
  report: AnalysisReport;
}

export function CompetitorsSection({ report }: CompetitorsSectionProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | CompetitorCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCompetitors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return report.rakipler.filter((comp) => {
      const matchesCat = categoryFilter === 'all' || comp.kategori === categoryFilter;
      const matchesSearch =
        !q ||
        comp.rakipAdi.toLowerCase().includes(q) ||
        comp.urunVeyaHizmet.toLowerCase().includes(q) ||
        comp.fiyat.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [report.rakipler, categoryFilter, searchQuery]);

  const metrics = useMemo(() => {
    const total = report.rakipler.length || 1;
    const direct = report.rakipler.filter((r) => r.kategori === 'doğrudan').length;
    const indirect = report.rakipler.filter((r) => r.kategori === 'dolaylı').length;
    const priced = report.rakipler.filter((r) => r.fiyatDurumu === 'bulundu').length;
    const unpriced = report.rakipler.length - priced;
    const highRel = report.rakipler.filter((r) => r.guvenilirlik === 'yüksek').length;
    const medRel = report.rakipler.filter((r) => r.guvenilirlik === 'orta').length;
    const lowRel = report.rakipler.filter((r) => r.guvenilirlik === 'düşük').length;

    return { total, direct, indirect, priced, unpriced, highRel, medRel, lowRel };
  }, [report.rakipler]);

  return (
    <div className="space-y-6">
      {/* Analytics Distribution Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm hover:border-blue-300 dark:hover:border-blue-500/60 transition-all duration-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A] dark:text-slate-50">
                Rakip Kategorisi ve Fiyat Şeffaflığı
              </h3>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                Tespit edilen {report.rakipler.length} rakip üzerindeki gerçek dağılım
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
              n = {report.rakipler.length}
            </span>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Doğrudan Rakipler
                </span>
                <span className="font-mono tabular-nums text-[#0F172A] dark:text-slate-100">
                  {metrics.direct} / {report.rakipler.length}
                </span>
              </div>
              <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2563EB] rounded-full transition-all"
                  style={{ width: `${(metrics.direct / metrics.total) * 100}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Dolaylı Rakipler
                </span>
                <span className="font-mono tabular-nums text-[#0F172A] dark:text-slate-100">
                  {metrics.indirect} / {report.rakipler.length}
                </span>
              </div>
              <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0F1E3A] dark:bg-sky-500 rounded-full transition-all"
                  style={{ width: `${(metrics.indirect / metrics.total) * 100}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Kamuya Açık Fiyatı Bulunan Rakipler
                </span>
                <span className="font-mono tabular-nums text-[#0F172A] dark:text-slate-100">
                  {metrics.priced} / {report.rakipler.length}
                </span>
              </div>
              <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all"
                  style={{ width: `${(metrics.priced / metrics.total) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm hover:border-blue-300 dark:hover:border-blue-500/60 transition-all duration-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A] dark:text-slate-50">
                Veri Güvenilirlik Dağılımı
              </h3>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                Kaynak URL doğrulamasına göre güven seviyesi
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
              {report.kaynaklar.length} kaynak
            </span>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-1">
            <div className="border border-[#E2E8F0] dark:border-slate-700 rounded-lg p-3.5 bg-[#F8FAFC] dark:bg-slate-800/60">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Yüksek</p>
              <p className="text-2xl font-bold text-[#0F172A] dark:text-slate-50 font-mono tabular-nums mt-1">
                {metrics.highRel}
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1">
                Doğrudan kaynaklı
              </p>
            </div>

            <div className="border border-[#E2E8F0] dark:border-slate-700 rounded-lg p-3.5 bg-[#F8FAFC] dark:bg-slate-800/60">
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">Orta</p>
              <p className="text-2xl font-bold text-[#0F172A] dark:text-slate-50 font-mono tabular-nums mt-1">
                {metrics.medRel}
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1">
                Kısmi doğrulama
              </p>
            </div>

            <div className="border border-[#E2E8F0] dark:border-slate-700 rounded-lg p-3.5 bg-[#F8FAFC] dark:bg-slate-800/60">
              <p className="text-xs font-medium text-rose-700 dark:text-rose-400">Düşük</p>
              <p className="text-2xl font-bold text-[#0F172A] dark:text-slate-50 font-mono tabular-nums mt-1">
                {metrics.lowRel}
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1">
                Tahmin / sınırlı veri
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* B) Rakip Analizi Tablosu */}
      <section
        aria-labelledby="competitors-table-heading"
        className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm rounded-xl overflow-hidden"
      >
        <div className="p-5 sm:p-6 border-b border-[#E2E8F0] dark:border-slate-700/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2
              id="competitors-table-heading"
              className="text-lg font-semibold text-[#0F172A] dark:text-slate-50"
            >
              Rakip Analizi ve Fiyat Karşılaştırma Tablosu
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              Doğrudan ve dolaylı rakiplerin kamuya açık fiyatları, güçlü/zayıf yönleri ve kaynak bağlantıları
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[#64748B] dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rakip veya ürün ara..."
                aria-label="Rakip ara"
                className="w-full sm:w-48 pl-8 pr-3 py-1.5 text-xs bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <div
              className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0"
              role="group"
              aria-label="Rakip türü filtresi"
            >
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  categoryFilter === 'all'
                    ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-slate-100 shadow-sm'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                Tümü ({report.rakipler.length})
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('doğrudan')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  categoryFilter === 'doğrudan'
                    ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-slate-100 shadow-sm'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                Doğrudan ({metrics.direct})
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('dolaylı')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  categoryFilter === 'dolaylı'
                    ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-slate-100 shadow-sm'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                Dolaylı ({metrics.indirect})
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[920px]">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-slate-800/70 border-b border-[#E2E8F0] dark:border-slate-700/80 text-xs font-semibold text-[#64748B] dark:text-slate-300">
                <th className="py-3 px-4">Rakip Adı</th>
                <th className="py-3 px-4">Ürün veya Hizmet</th>
                <th className="py-3 px-4">Fiyat</th>
                <th className="py-3 px-4">Güçlü Yön</th>
                <th className="py-3 px-4">Zayıf Yön</th>
                <th className="py-3 px-4">Kaynak Bağlantısı</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
              {filteredCompetitors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-4 text-center text-sm text-[#64748B] dark:text-slate-400">
                    Arama kriterinize uygun rakip bulunamadı. Filtreleri sıfırlayın.
                  </td>
                </tr>
              ) : (
                filteredCompetitors.map((comp, idx) => {
                  const safeUrl = isSafeHttpUrl(comp.kaynakUrl);
                  return (
                    <tr
                      key={`${comp.rakipAdi}-${idx}`}
                      className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 align-top transition-colors"
                    >
                      <td className="py-4 px-4 w-48">
                        <div className="font-semibold text-[#0F172A] dark:text-slate-100">
                          {comp.rakipAdi}
                        </div>
                        <div className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                          {comp.kategori === 'doğrudan' ? 'Doğrudan Rakip' : 'Dolaylı Rakip'}
                        </div>
                        <div className="mt-1.5">
                          <ReliabilityIndicator level={comp.guvenilirlik} />
                        </div>
                        <div className="mt-1">
                          <DataNatureIndicator nature={comp.veriTuru} />
                        </div>
                      </td>

                      <td className="py-4 px-4 text-slate-700 dark:text-slate-300 text-xs leading-relaxed max-w-[220px]">
                        {comp.urunVeyaHizmet}
                      </td>

                      <td className="py-4 px-4 text-xs leading-relaxed max-w-[200px] tabular-nums">
                        {comp.fiyatDurumu === 'bulunamadi' ||
                        comp.fiyat.toLowerCase().includes('fiyat bilgisi bulunamadı') ? (
                          <span className="text-[#64748B] dark:text-slate-400 italic">
                            {comp.fiyat}
                          </span>
                        ) : (
                          <span className="font-semibold text-[#0F172A] dark:text-slate-100">
                            {comp.fiyat}
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-4 text-slate-700 dark:text-slate-300 text-xs leading-relaxed max-w-[220px]">
                        {comp.gucluYon}
                      </td>

                      <td className="py-4 px-4 text-slate-700 dark:text-slate-300 text-xs leading-relaxed max-w-[220px]">
                        {comp.zayifYon}
                      </td>

                      <td className="py-4 px-4 text-xs w-48">
                        {safeUrl ? (
                          <div className="space-y-1">
                            <a
                              href={comp.kaynakUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-[#2563EB] dark:text-blue-400 hover:underline break-words"
                            >
                              <span>{comp.kaynakBaslik || 'Kaynağı Aç'}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                            </a>
                            <p className="text-[11px] text-[#64748B] dark:text-slate-400 font-mono tabular-nums">
                              Erişim: {comp.erisimTarihi}
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <span className="text-[#64748B] dark:text-slate-400">
                              Doğrudan kaynak URL bulunamadı
                            </span>
                            <p className="text-[11px] text-[#64748B] dark:text-slate-400 font-mono tabular-nums">
                              Tarih: {comp.erisimTarihi}
                            </p>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {report.kaynaklar.length > 0 && (
          <div className="p-4 sm:px-6 bg-[#F8FAFC] dark:bg-slate-800/50 border-t border-[#E2E8F0] dark:border-slate-700/80">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
              Araştırmada Kullanılan Doğrulanmış Web Kaynakları ({report.kaynaklar.length})
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-1.5">
              {report.kaynaklar.map((src, i) =>
                isSafeHttpUrl(src.url) ? (
                  <a
                    key={`${src.url}-${i}`}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#2563EB] dark:text-blue-400 hover:underline"
                  >
                    <span className="truncate max-w-[240px]">{src.baslik}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                ) : null,
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
