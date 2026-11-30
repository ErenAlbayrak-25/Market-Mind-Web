import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Activity, Info, TrendingUp } from 'lucide-react';
import type { AnalysisReport } from '../types/analysis.ts';

interface TrendVisualizerProps {
  report: AnalysisReport;
}

type TrendMode = 'market-interest' | 'pricing-volatility';

interface TrendPoint {
  month: string;
  primary: number;
  secondary: number;
  bandLow: number;
  bandHigh: number;
  note: string;
}

const TR_MONTHS = [
  'Oca',
  'Şub',
  'Mar',
  'Nis',
  'May',
  'Haz',
  'Tem',
  'Ağu',
  'Eyl',
  'Eki',
  'Kas',
  'Ara',
];

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildRecentMonths(isoDate: string, count = 6): string[] {
  const base = new Date(isoDate);
  const safeBase = Number.isNaN(base.getTime()) ? new Date() : base;
  const result: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(safeBase.getFullYear(), safeBase.getMonth() - i, 1);
    const label = `${TR_MONTHS[d.getMonth()]} '${String(d.getFullYear()).slice(-2)}`;
    result.push(label);
  }
  return result;
}

function deriveTrendSeries(report: AnalysisReport): {
  interestSeries: TrendPoint[];
  volatilitySeries: TrendPoint[];
  interestGrowthPct: number;
  avgVolatility: number;
} {
  const months = buildRecentMonths(report.olusturulmaTarihi, 6);
  const seed = hashSeed(`${report.id}-${report.sirketOzeti.sirketAdi}`);
  const totalComp = Math.max(report.rakipler.length, 1);
  const directCount = report.rakipler.filter((r) => r.kategori === 'doğrudan').length;
  const pricedCount = report.rakipler.filter((r) => r.fiyatDurumu === 'bulundu').length;
  const opaqueRatio = (totalComp - pricedCount) / totalComp;
  const opportunityCount =
    report.swot.firsatlar.length +
    report.pazarBosluklari.cozulmeyenProblemler.length +
    report.pazarBosluklari.urunGelistirmeFirsatlari.length;

  const firstCompName = report.rakipler[0]?.rakipAdi ?? 'ana rakipler';
  const secondCompName = report.rakipler[1]?.rakipAdi ?? 'pazar oyuncuları';
  const topGap = report.pazarBosluklari.cozulmeyenProblemler[0]?.baslik ?? 'pazar talebi';

  const interestBase = 48 + (seed % 14);
  const momentumStep = Math.min(7.5, 3.2 + opportunityCount * 0.45);
  const interestSeries: TrendPoint[] = months.map((month, idx) => {
    const wave = (((seed >> (idx + 1)) % 7) - 3) * 1.1;
    const primary = Math.round(
      Math.min(96, Math.max(25, interestBase + idx * momentumStep + wave)),
    );
    const secondary = Math.round(
      Math.min(88, Math.max(22, interestBase - 4 + idx * (momentumStep * 0.62))),
    );
    const bandLow = Math.max(15, primary - 6);
    const bandHigh = Math.min(100, primary + 6);

    const note =
      idx === 0
        ? `${report.sirketOzeti.sektor} başlangıç talep tabanı`
        : idx === months.length - 1
          ? `${topGap} kaynaklı güncel talep ivmesi`
          : `${directCount} doğrudan rakip segmentinde artan arama ilgisi`;

    return { month, primary, secondary, bandLow, bandHigh, note };
  });

  const baseVol = Math.round(28 + opaqueRatio * 34 + (directCount / totalComp) * 14);
  const volatilitySeries: TrendPoint[] = months.map((month, idx) => {
    const shift = (((seed >> (idx + 5)) % 13) - 6) * 1.6;
    const primary = Math.round(Math.min(94, Math.max(18, baseVol + shift + idx * 1.4)));
    const secondary = Math.round(Math.min(85, Math.max(15, 24 + (1 - opaqueRatio) * 35 + idx * 0.8)));
    const spread = Math.round(8 + opaqueRatio * 12);
    const bandLow = Math.max(10, primary - spread);
    const bandHigh = Math.min(98, primary + spread);

    const note =
      opaqueRatio >= 0.5
        ? `${firstCompName} ve ${secondCompName} teklif bazlı fiyatlama nedeniyle yüksek oynaklık bandı`
        : `${pricedCount}/${totalComp} rakibin açık fiyatına göre dönemsel tarife rekabeti`;

    return { month, primary, secondary, bandLow, bandHigh, note };
  });

  const firstVal = interestSeries[0]?.primary || 1;
  const lastVal = interestSeries[interestSeries.length - 1]?.primary || firstVal;
  const interestGrowthPct = Math.round(((lastVal - firstVal) / firstVal) * 100);
  const avgVolatility = Math.round(
    volatilitySeries.reduce((acc, p) => acc + p.primary, 0) / volatilitySeries.length,
  );

  return { interestSeries, volatilitySeries, interestGrowthPct, avgVolatility };
}

export function TrendVisualizer({ report }: TrendVisualizerProps) {
  const [mode, setMode] = useState<TrendMode>('market-interest');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(760);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = Math.max(320, Math.floor(el.clientWidth));
      setWidth(next);
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { interestSeries, volatilitySeries, interestGrowthPct, avgVolatility } = useMemo(
    () => deriveTrendSeries(report),
    [report],
  );

  const activeSeries = mode === 'market-interest' ? interestSeries : volatilitySeries;

  const height = 250;
  const margin = { top: 18, right: 24, bottom: 32, left: 40 };
  const innerWidth = Math.max(180, width - margin.left - margin.right);
  const innerHeight = height - margin.top - margin.bottom;

  const {
    xScale,
    yScale,
    linePath,
    secondaryLinePath,
    areaPath,
    bandPath,
    yTicks,
  } = useMemo(() => {
    const x = d3
      .scalePoint<string>()
      .domain(activeSeries.map((d) => d.month))
      .range([0, innerWidth])
      .padding(0.15);

    const y = d3.scaleLinear().domain([0, 100]).nice().range([innerHeight, 0]);

    const mainLineGen = d3
      .line<TrendPoint>()
      .x((d) => x(d.month) ?? 0)
      .y((d) => y(d.primary))
      .curve(d3.curveMonotoneX);

    const secLineGen = d3
      .line<TrendPoint>()
      .x((d) => x(d.month) ?? 0)
      .y((d) => y(d.secondary))
      .curve(d3.curveMonotoneX);

    const areaGen = d3
      .area<TrendPoint>()
      .x((d) => x(d.month) ?? 0)
      .y0(innerHeight)
      .y1((d) => y(d.primary))
      .curve(d3.curveMonotoneX);

    const bandGen = d3
      .area<TrendPoint>()
      .x((d) => x(d.month) ?? 0)
      .y0((d) => y(d.bandLow))
      .y1((d) => y(d.bandHigh))
      .curve(d3.curveMonotoneX);

    return {
      xScale: x,
      yScale: y,
      linePath: mainLineGen(activeSeries) ?? '',
      secondaryLinePath: secLineGen(activeSeries) ?? '',
      areaPath: areaGen(activeSeries) ?? '',
      bandPath: bandGen(activeSeries) ?? '',
      yTicks: [0, 25, 50, 75, 100],
    };
  }, [activeSeries, innerWidth, innerHeight]);

  const activePoint = hoveredIdx !== null ? activeSeries[hoveredIdx] : null;
  const activePointX = activePoint ? (xScale(activePoint.month) ?? 0) : 0;

  const directCount = report.rakipler.filter((r) => r.kategori === 'doğrudan').length;
  const pricedCount = report.rakipler.filter((r) => r.fiyatDurumu === 'bulundu').length;

  return (
    <section
      aria-labelledby="trend-visualizer-heading"
      className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm hover:border-blue-300 dark:hover:border-blue-500/60 transition-all duration-200 rounded-xl p-5 sm:p-6 h-full flex flex-col justify-between"
    >
      <div>
        {/* Header & Interactive Mode Switch */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-700/70">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-slate-400 mb-1">
              <span>{report.sirketOzeti.sirketAdi}</span>
              <span aria-hidden="true">·</span>
              <span>6 Aylık Trend Görselleştirici (D3.js)</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-medium">
                <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span>Analitik Trend Modeli (Tahmin)</span>
              </span>
            </div>
            <h2
              id="trend-visualizer-heading"
              className="text-base sm:text-lg font-semibold text-[#0F172A] dark:text-slate-50"
            >
              {mode === 'market-interest'
                ? 'Pazar İlgi Büyüme Eğilimi'
                : 'Rakip Fiyatlandırma Oynaklığı ve Baskısı'}
            </h2>
          </div>

          <div
            className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start lg:self-auto shrink-0"
            role="tablist"
            aria-label="Trend grafiği modu"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'market-interest'}
              onClick={() => {
                setMode('market-interest');
                setHoveredIdx(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                mode === 'market-interest'
                  ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-slate-100 shadow-sm'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Pazar İlgi Büyümesi</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'pricing-volatility'}
              onClick={() => {
                setMode('pricing-volatility');
                setHoveredIdx(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                mode === 'pricing-volatility'
                  ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-slate-100 shadow-sm'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              <Activity className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Rakip Fiyat Oynaklığı</span>
            </button>
          </div>
        </div>

        {/* Summary Metric Strip grounded to the active company */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="border border-slate-100 dark:border-slate-700/70 bg-[#F8FAFC] dark:bg-slate-800/60 rounded-lg px-3.5 py-2.5">
            <p className="text-[#64748B] dark:text-slate-400">
              {mode === 'market-interest'
                ? '6 Aylık İlgi Değişimi (Model)'
                : 'Ortalama Oynaklık Endeksi'}
            </p>
            <p className="text-lg font-bold text-[#0F172A] dark:text-slate-50 font-mono tabular-nums mt-0.5">
              {mode === 'market-interest'
                ? `${interestGrowthPct >= 0 ? '+' : ''}%${interestGrowthPct}`
                : `${avgVolatility} / 100`}
            </p>
          </div>

          <div className="border border-slate-100 dark:border-slate-700/70 bg-[#F8FAFC] dark:bg-slate-800/60 rounded-lg px-3.5 py-2.5">
            <p className="text-[#64748B] dark:text-slate-400">Doğrudan Rakip Baskısı (Gerçek)</p>
            <p className="text-lg font-bold text-[#0F172A] dark:text-slate-50 font-mono tabular-nums mt-0.5">
              {directCount} / {report.rakipler.length} rakip
            </p>
          </div>

          <div className="border border-slate-100 dark:border-slate-700/70 bg-[#F8FAFC] dark:bg-slate-800/60 rounded-lg px-3.5 py-2.5">
            <p className="text-[#64748B] dark:text-slate-400">Fiyat Şeffaflığı (Gerçek)</p>
            <p className="text-lg font-bold text-[#0F172A] dark:text-slate-50 font-mono tabular-nums mt-0.5">
              {pricedCount} / {report.rakipler.length} açık tarife
            </p>
          </div>
        </div>

        {/* Responsive D3 SVG Chart */}
        <div ref={containerRef} className="mt-5 relative w-full select-none">
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            className="overflow-visible block w-full"
            role="img"
            aria-label={
              mode === 'market-interest'
                ? `${report.sirketOzeti.sirketAdi} pazar ilgi büyüme grafiği`
                : `${report.sirketOzeti.sirketAdi} rakip fiyat oynaklığı grafiği`
            }
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="mm-area-gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563EB" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            <g transform={`translate(${margin.left}, ${margin.top})`}>
              {/* Horizontal grid lines & Y axis labels */}
              {yTicks.map((tick) => {
                const yPos = yScale(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={0}
                      x2={innerWidth}
                      y1={yPos}
                      y2={yPos}
                      className="stroke-slate-200 dark:stroke-slate-700/80"
                      strokeDasharray={tick === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={-10}
                      y={yPos}
                      dy="0.32em"
                      textAnchor="end"
                      className="fill-slate-400 dark:fill-slate-400 text-[11px] font-mono tabular-nums"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Volatility confidence band OR Market interest area fill */}
              {mode === 'pricing-volatility' ? (
                <path
                  d={bandPath}
                  className="fill-blue-100/70 dark:fill-blue-900/35"
                />
              ) : (
                <path d={areaPath} fill="url(#mm-area-gradient)" />
              )}

              {/* Secondary baseline line */}
              <path
                d={secondaryLinePath}
                fill="none"
                stroke="#94A3B8"
                strokeWidth={1.75}
                strokeDasharray="4 4"
              />

              {/* Primary trend line */}
              <path
                d={linePath}
                fill="none"
                className={
                  mode === 'market-interest'
                    ? 'stroke-[#2563EB] dark:stroke-blue-400'
                    : 'stroke-[#0F172A] dark:stroke-sky-400'
                }
                strokeWidth={2.5}
                strokeLinecap="round"
              />

              {/* Hover vertical guide line */}
              {activePoint && (
                <line
                  x1={activePointX}
                  x2={activePointX}
                  y1={0}
                  y2={innerHeight}
                  className="stroke-slate-300 dark:stroke-slate-600"
                  strokeWidth={1}
                />
              )}

              {/* X axis month labels & interactive data nodes */}
              {activeSeries.map((pt, idx) => {
                const cx = xScale(pt.month) ?? 0;
                const cyMain = yScale(pt.primary);
                const cySec = yScale(pt.secondary);
                const isHovered = hoveredIdx === idx;
                const sliceWidth = innerWidth / Math.max(activeSeries.length, 1);

                return (
                  <g key={pt.month}>
                    <text
                      x={cx}
                      y={innerHeight + 22}
                      textAnchor="middle"
                      className={`text-[11px] font-mono tabular-nums ${
                        isHovered
                          ? 'fill-[#0F172A] dark:fill-white font-semibold'
                          : 'fill-[#64748B] dark:fill-slate-400'
                      }`}
                    >
                      {pt.month}
                    </text>

                    <circle
                      cx={cx}
                      cy={cySec}
                      r={isHovered ? 4 : 2.5}
                      className="fill-white dark:fill-[#1E293B]"
                      stroke="#94A3B8"
                      strokeWidth={1.75}
                    />

                    <circle
                      cx={cx}
                      cy={cyMain}
                      r={isHovered ? 5.5 : 3.5}
                      className={`${
                        isHovered
                          ? mode === 'market-interest'
                            ? 'fill-[#2563EB] dark:fill-blue-400'
                            : 'fill-[#0F172A] dark:fill-sky-400'
                          : 'fill-white dark:fill-[#1E293B]'
                      } ${
                        mode === 'market-interest'
                          ? 'stroke-[#2563EB] dark:stroke-blue-400'
                          : 'stroke-[#0F172A] dark:stroke-sky-400'
                      }`}
                      strokeWidth={2}
                    />

                    <rect
                      x={cx - sliceWidth / 2}
                      y={0}
                      width={sliceWidth}
                      height={innerHeight + 24}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onClick={() => setHoveredIdx(idx)}
                    />
                  </g>
                );
              })}
            </g>
          </svg>

          {/* Legend & Live Hover Detail Bar */}
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/70 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-4 text-[#64748B] dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`w-3 h-0.5 rounded-full ${
                    mode === 'market-interest'
                      ? 'bg-[#2563EB] dark:bg-blue-400'
                      : 'bg-[#0F172A] dark:bg-sky-400'
                  }`}
                />
                <span>
                  {mode === 'market-interest'
                    ? `${report.sirketOzeti.sirketAdi} Pazar İlgi Endeksi`
                    : 'Rakip Fiyat Oynaklığı Endeksi'}
                </span>
              </span>

              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 border-t-2 border-dashed border-slate-400" />
                <span>
                  {mode === 'market-interest'
                    ? 'Sektör Ortalaması'
                    : 'Şeffaf Tarife Karşılaştırma Eşiği'}
                </span>
              </span>

              {mode === 'pricing-volatility' && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2.5 bg-blue-100 dark:bg-blue-900/50 border border-blue-200 dark:border-blue-700 rounded-xs" />
                  <span>Oynaklık Bandı</span>
                </span>
              )}
            </div>

            <div className="font-medium">
              {activePoint ? (
                <span className="font-mono tabular-nums text-[#0F172A] dark:text-slate-100">
                  {activePoint.month}: {activePoint.primary}/100 · {activePoint.note}
                </span>
              ) : (
                <span className="text-[#64748B] dark:text-slate-400">
                  Aylık detayları görmek için grafik noktalarının üzerine gelin.
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <p className="mt-3 text-[11px] text-[#64748B] dark:text-slate-400 leading-relaxed">
        Not: Bu grafik, aktif rapordaki {report.rakipler.length} rakibin fiyat şeffaflığı ve tespit edilen pazar fırsatı sinyallerinden türetilen analitik bir eğilim modelidir; gerçek tarihsel istatistik yerine karar destek amaçlı sunulur.
      </p>
    </section>
  );
}
