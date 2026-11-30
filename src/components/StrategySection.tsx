import { CalendarPlus, ExternalLink } from 'lucide-react';
import type { AnalysisReport, MarketGapItem, StrategicRecommendation } from '../types/analysis.ts';
import { isSafeHttpUrl } from '../utils/exportUtils.ts';
import { DataNatureIndicator, ReliabilityIndicator } from './DataBadge.tsx';

interface StrategySectionProps {
  report: AnalysisReport;
  onScheduleRecommendation?: (rec: StrategicRecommendation) => void;
}

function GapColumn({ title, items }: { title: string; items: MarketGapItem[] }) {
  return (
    <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm hover:border-blue-300 dark:hover:border-blue-500/60 transition-all duration-200 rounded-xl p-5">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-700/70">
        <h3 className="text-sm font-semibold text-[#0F172A] dark:text-slate-50">{title}</h3>
        <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
          {items.length}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="py-4 text-xs text-[#64748B] dark:text-slate-400">
          Belirgin bulgu tespit edilmedi.
        </p>
      ) : (
        <ul className="mt-3.5 space-y-4">
          {items.map((item, i) => {
            const safeUrl = isSafeHttpUrl(item.kaynakUrl);
            return (
              <li key={`${item.baslik}-${i}`} className="space-y-1">
                <p className="text-sm font-medium text-[#0F172A] dark:text-slate-100">
                  {item.baslik}
                </p>
                <p className="text-xs text-[#64748B] dark:text-slate-300 leading-relaxed">
                  {item.detay}
                </p>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-0.5 text-xs">
                  <DataNatureIndicator nature={item.veriTuru} />
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <ReliabilityIndicator level={item.guvenilirlik} />
                  {safeUrl && (
                    <>
                      <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <a
                        href={item.kaynakUrl}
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
      )}
    </div>
  );
}

export function StrategySection({ report, onScheduleRecommendation }: StrategySectionProps) {
  const { pazarBosluklari, stratejikOneriler } = report;

  return (
    <div className="space-y-8">
      {/* D) Pazar Boşlukları */}
      <section aria-labelledby="market-gaps-heading" className="space-y-4">
        <div>
          <h2
            id="market-gaps-heading"
            className="text-lg font-semibold text-[#0F172A] dark:text-slate-50"
          >
            Pazar Boşlukları ve Fırsat Alanları
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
            Rakiplerin eksik bıraktığı problemler, müşteri beklentileri, fiyatlama ve ürün fırsatları
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <GapColumn
            title="01. Rakiplerin Yeterince Çözmediği Problemler"
            items={pazarBosluklari.cozulmeyenProblemler}
          />
          <GapColumn
            title="02. Karşılanmamış Müşteri İhtiyaçları"
            items={pazarBosluklari.musteriIhtiyaclari}
          />
          <GapColumn
            title="03. Fiyatlandırma Fırsatları"
            items={pazarBosluklari.fiyatlandirmaFirsatlari}
          />
          <GapColumn
            title="04. Ürün Geliştirme Fırsatları"
            items={pazarBosluklari.urunGelistirmeFirsatlari}
          />
        </div>
      </section>

      {/* E) 3 Stratejik Öneri */}
      <section aria-labelledby="strategic-recs-heading" className="space-y-4">
        <div>
          <h2
            id="strategic-recs-heading"
            className="text-lg font-semibold text-[#0F172A] dark:text-slate-50"
          >
            Uygulanabilir 3 Stratejik Öneri
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
            Maliyet etkin pazara giriş, rakiplerden farklılaşma ve uzun vadeli büyüme planı
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {stratejikOneriler.map((rec, idx) => (
            <article
              key={`${rec.tur}-${idx}`}
              className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm hover:-translate-y-0.5 hover:border-blue-300 dark:hover:border-blue-500/60 transition-all duration-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-slate-400 pb-3 border-b border-slate-100 dark:border-slate-700/70">
                  <span className="font-semibold text-[#2563EB] dark:text-blue-400">
                    {rec.etiket}
                  </span>
                  <span className="font-mono tabular-nums">{rec.zamanlama}</span>
                </div>

                <h3 className="text-base font-bold text-[#0F172A] dark:text-slate-50 mt-4 leading-snug">
                  {rec.baslik}
                </h3>

                <div className="mt-3 space-y-3 text-xs leading-relaxed">
                  <div>
                    <p className="font-semibold text-[#0F172A] dark:text-slate-200">
                      Önerilen Eylem
                    </p>
                    <p className="text-slate-700 dark:text-slate-300 mt-0.5">{rec.aksiyon}</p>
                  </div>

                  <div>
                    <p className="font-semibold text-[#0F172A] dark:text-slate-200">Gerekçe</p>
                    <p className="text-[#64748B] dark:text-slate-300 mt-0.5">{rec.gerekce}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-700/70">
                    <p className="font-semibold text-rose-700 dark:text-rose-400">Olası Risk</p>
                    <p className="text-[#64748B] dark:text-slate-300 mt-0.5">{rec.olasiRisk}</p>
                  </div>
                </div>
              </div>

              {onScheduleRecommendation && (
                <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-700/70">
                  <button
                    type="button"
                    onClick={() => onScheduleRecommendation(rec)}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#2563EB] dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-950/80 rounded-lg transition-colors"
                  >
                    <CalendarPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Bu Eylemi Takvime Aktar</span>
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
