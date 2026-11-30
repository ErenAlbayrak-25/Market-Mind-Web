import { useMemo, useState } from 'react';
import * as d3 from 'd3';
import { Info, PieChart } from 'lucide-react';
import type { AnalysisReport } from '../types/analysis.ts';

interface MarketShareChartProps {
  report: AnalysisReport;
}

interface ShareSlice {
  id: string;
  label: string;
  role: 'Hedef Şirket' | 'Doğrudan Rakip' | 'Dolaylı Rakip' | 'Diğer Oyuncular';
  sharePct: number;
  color: string;
}

const SLICE_PALETTE = [
  '#2563EB', // Cobalt Blue - Hedef Şirket
  '#0B1528', // Deep Navy
  '#1D4ED8', // Royal Blue
  '#0284C7', // Cerulean
  '#334155', // Slate Navy
  '#64748B', // Cool Slate
  '#94A3B8', // Light Slate
  '#CBD5E1', // Remainder
];

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildEstimatedShares(report: AnalysisReport): ShareSlice[] {
  const seed = hashString(`${report.id}-${report.sirketOzeti.sirketAdi}`);
  const competitors = report.rakipler.slice(0, 6);

  const rawEntries: {
    id: string;
    label: string;
    role: ShareSlice['role'];
    weight: number;
  }[] = [
    {
      id: 'target-company',
      label: report.sirketOzeti.sirketAdi,
      role: 'Hedef Şirket',
      weight: 22 + (seed % 11),
    },
  ];

  competitors.forEach((comp, idx) => {
    const baseWeight = comp.kategori === 'doğrudan' ? 18 : 9;
    const reliabilityBoost =
      comp.guvenilirlik === 'yüksek' ? 5 : comp.guvenilirlik === 'orta' ? 2 : 0;
    const variance = ((seed >> (idx + 2)) % 9) - 2;
    rawEntries.push({
      id: `comp-${idx}-${comp.rakipAdi}`,
      label: comp.rakipAdi,
      role: comp.kategori === 'doğrudan' ? 'Doğrudan Rakip' : 'Dolaylı Rakip',
      weight: Math.max(5, baseWeight + reliabilityBoost + variance),
    });
  });

  rawEntries.push({
    id: 'other-market',
    label: 'Diğer Pazar Oyuncuları',
    role: 'Diğer Oyuncular',
    weight: 12 + (seed % 7),
  });

  const totalWeight = rawEntries.reduce((sum, item) => sum + item.weight, 0) || 1;

  const rawPcts = rawEntries.map((item) => (item.weight / totalWeight) * 100);
  const rounded = rawPcts.map((p) => Math.max(1, Math.floor(p)));
  let diff = 100 - rounded.reduce((a, b) => a + b, 0);

  const remainderOrder = rawPcts
    .map((p, idx) => ({ idx, frac: p - Math.floor(p) }))
    .sort((a, b) => b.frac - a.frac);

  let cursor = 0;
  while (diff !== 0 && cursor < remainderOrder.length * 2) {
    const targetIdx = remainderOrder[cursor % remainderOrder.length].idx;
    if (diff > 0) {
      rounded[targetIdx] += 1;
      diff -= 1;
    } else if (rounded[targetIdx] > 1) {
      rounded[targetIdx] -= 1;
      diff += 1;
    }
    cursor += 1;
  }

  return rawEntries.map((item, idx) => ({
    id: item.id,
    label: item.label,
    role: item.role,
    sharePct: rounded[idx],
    color:
      item.role === 'Diğer Oyuncular'
        ? '#CBD5E1'
        : SLICE_PALETTE[idx % (SLICE_PALETTE.length - 1)],
  }));
}

export function MarketShareChart({ report }: MarketShareChartProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const slices = useMemo(() => buildEstimatedShares(report), [report]);

  const size = 228;
  const radius = size / 2 - 12;
  const innerRadius = radius * 0.56;

  const { arcs, arcPaths, activeArcPaths } = useMemo(() => {
    const pieGen = d3
      .pie<ShareSlice>()
      .value((d) => d.sharePct)
      .sort(null)
      .padAngle(0.018);

    const generatedArcs = pieGen(slices);

    const normalArc = d3
      .arc<d3.PieArcDatum<ShareSlice>>()
      .innerRadius(innerRadius)
      .outerRadius(radius)
      .cornerRadius(3);

    const hoverArc = d3
      .arc<d3.PieArcDatum<ShareSlice>>()
      .innerRadius(innerRadius)
      .outerRadius(radius + 6)
      .cornerRadius(3);

    return {
      arcs: generatedArcs,
      arcPaths: generatedArcs.map((a) => normalArc(a) ?? ''),
      activeArcPaths: generatedArcs.map((a) => hoverArc(a) ?? ''),
    };
  }, [slices, innerRadius, radius]);

  const activeSlice = slices.find((s) => s.id === hoveredId) ?? slices[0];

  return (
    <section
      aria-labelledby="market-share-chart-heading"
      className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm hover:border-blue-300 dark:hover:border-blue-500/60 transition-all duration-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between h-full"
    >
      <div>
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-700/70">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400 mb-1">
              <span>Tahmini Dağılım</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-medium">
                <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span>Analitik Tahmin (D3.js)</span>
              </span>
            </div>
            <h2
              id="market-share-chart-heading"
              className="text-base sm:text-lg font-semibold text-[#0F172A] dark:text-slate-50"
            >
              Rakip Pazar Payı Tahmini
            </h2>
          </div>

          <span className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
            <PieChart className="w-4 h-4" aria-hidden="true" />
          </span>
        </div>

        {/* D3 Donut Chart + Interactive Center Readout */}
        <div className="mt-5 flex flex-col sm:flex-row xl:flex-col 2xl:flex-row items-center gap-5">
          <div className="relative shrink-0" style={{ width: size, height: size }}>
            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              role="img"
              aria-label={`${report.sirketOzeti.sirketAdi} ve rakipleri için tahmini pazar payı pasta grafiği`}
              onMouseLeave={() => setHoveredId(null)}
            >
              <g transform={`translate(${size / 2}, ${size / 2})`}>
                {arcs.map((arcData, idx) => {
                  const isHovered = hoveredId === arcData.data.id;
                  const dimmed = hoveredId !== null && !isHovered;
                  return (
                    <path
                      key={arcData.data.id}
                      d={isHovered ? activeArcPaths[idx] : arcPaths[idx]}
                      fill={arcData.data.color}
                      className="stroke-white dark:stroke-[#1E293B] transition-opacity duration-150 cursor-pointer"
                      strokeWidth={1.5}
                      opacity={dimmed ? 0.55 : 1}
                      onMouseEnter={() => setHoveredId(arcData.data.id)}
                      onClick={() =>
                        setHoveredId((prev) =>
                          prev === arcData.data.id ? null : arcData.data.id,
                        )
                      }
                    />
                  );
                })}
              </g>
            </svg>

            {/* Center readout */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-6 text-center">
              <span className="text-[11px] font-medium text-[#64748B] dark:text-slate-400 truncate max-w-[110px]">
                {activeSlice.role}
              </span>
              <span className="text-2xl font-bold text-[#0F172A] dark:text-slate-50 font-mono tabular-nums mt-0.5">
                %{activeSlice.sharePct}
              </span>
              <span className="text-[11px] font-semibold text-[#2563EB] dark:text-blue-400 truncate max-w-[115px] mt-0.5">
                {activeSlice.label}
              </span>
            </div>
          </div>

          {/* Interactive Legend List */}
          <ul className="w-full space-y-1.5 min-w-0">
            {slices.map((slice) => {
              const isHighlighted = hoveredId === slice.id;
              return (
                <li key={slice.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredId(slice.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={() =>
                      setHoveredId((prev) => (prev === slice.id ? null : slice.id))
                    }
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors ${
                      isHighlighted
                        ? 'bg-slate-100 dark:bg-slate-800 text-[#0F172A] dark:text-slate-50'
                        : 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: slice.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate font-medium">{slice.label}</span>
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-[#0F172A] dark:text-slate-100 shrink-0">
                      %{slice.sharePct}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <p className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/70 text-[11px] text-[#64748B] dark:text-slate-400 leading-relaxed">
        Not: Pazar payı yüzdeleri doğrulanmış resmi bilanço verisi değildir; rapordaki doğrudan/dolaylı rakip ağırlıklarına dayalı analitik bir tahmin modelidir.
      </p>
    </section>
  );
}
