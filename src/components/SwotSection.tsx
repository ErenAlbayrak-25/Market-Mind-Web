import { AlertTriangle, ExternalLink, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import type { AnalysisReport, SwotEntry } from '../types/analysis.ts';
import { isSafeHttpUrl } from '../utils/exportUtils.ts';
import { DataNatureIndicator, ReliabilityIndicator } from './DataBadge.tsx';

interface SwotSectionProps {
  report: AnalysisReport;
}

interface QuadrantProps {
  title: string;
  subtitle: string;
  entries: SwotEntry[];
  icon: typeof ShieldCheck;
  headerAccentClass: string;
}

function SwotCard({ title, subtitle, entries, icon: Icon, headerAccentClass }: QuadrantProps) {
  return (
    <section className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm hover:border-blue-300 dark:hover:border-blue-500/60 transition-all duration-200 rounded-xl p-5 sm:p-6 flex flex-col">
      <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-700/70">
        <div className="flex items-center gap-2.5">
          <span
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${headerAccentClass}`}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-base font-semibold text-[#0F172A] dark:text-slate-50">{title}</h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400">{subtitle}</p>
          </div>
        </div>
        <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
          {entries.length} madde
        </span>
      </div>

      {entries.length === 0 ? (
        <p className="py-6 text-sm text-[#64748B] dark:text-slate-400">
          Bu kategori için doğrulanmış bulgu bulunamadı.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-700/60">
          {entries.map((entry, idx) => {
            const safeUrl = isSafeHttpUrl(entry.kaynakUrl);
            return (
              <li key={`${entry.madde}-${idx}`} className="py-3.5 first:pt-0 last:pb-0">
                <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                  {entry.madde}
                </p>
                <p className="text-xs text-[#64748B] dark:text-slate-300 mt-1 leading-relaxed">
                  {entry.aciklama}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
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
                        <span>Kaynak ({entry.erisimTarihi})</span>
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
    </section>
  );
}

export function SwotSection({ report }: SwotSectionProps) {
  const { swot } = report;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A] dark:text-slate-50">
            SWOT Analizi
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Her madde doğrulanmış bulgu veya analitik tahmin olarak ayrı işaretlenmiştir.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SwotCard
          title="Güçlü Yönler (Strengths)"
          subtitle="Şirketin rekabet avantajı sağlayan iç yetkinlikleri"
          entries={swot.gucluYonler}
          icon={ShieldCheck}
          headerAccentClass="bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400"
        />

        <SwotCard
          title="Zayıf Yönler (Weaknesses)"
          subtitle="Geliştirilmesi gereken iç süreç ve konumlanma noktaları"
          entries={swot.zayifYonler}
          icon={AlertTriangle}
          headerAccentClass="bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-400"
        />

        <SwotCard
          title="Fırsatlar (Opportunities)"
          subtitle="Pazardaki talep ve rakiplerin bıraktığı büyüme alanları"
          entries={swot.firsatlar}
          icon={TrendingUp}
          headerAccentClass="bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-400"
        />

        <SwotCard
          title="Tehditler (Threats)"
          subtitle="Dış rekabet, mevzuat ve pazar riskleri"
          entries={swot.tehditler}
          icon={Sparkles}
          headerAccentClass="bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-400"
        />
      </div>
    </div>
  );
}
