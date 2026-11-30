import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  Activity,
  AlertCircle,
  ExternalLink,
  Minus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type {
  AnalysisReport,
  MarketIndicatorMetric,
  MarketIndicatorsResponse,
  SparklinePoint,
} from '../types/analysis.ts';

interface MarketIndicatorsProps {
  report: AnalysisReport;
}

interface MiniSparklineProps {
  points: SparklinePoint[];
  strokeColorClass: string;
  fillHex: string;
  birim: string;
  label: string;
}

const CLIENT_CACHE_TTL_MS = 15 * 60 * 1000;
const SESSION_CACHE_PREFIX = 'marketmind_indicators_v1::';
const memoryCache = new Map<string, { expiresAt: number; data: MarketIndicatorsResponse }>();
const inFlightRequests = new Map<string, Promise<MarketIndicatorsResponse>>();

function normalizeIndicatorsPayload(
  raw: unknown,
  fallbackCompany: string,
  fallbackSector: string,
  fallbackMarket: string,
): MarketIndicatorsResponse | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.metrikler) || obj.metrikler.length === 0) {
    return null;
  }

  const metrikler: MarketIndicatorMetric[] = obj.metrikler
    .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
    .map((m, idx) => {
      const rawSeries = Array.isArray(m.seri30Gun) ? m.seri30Gun : [];
      const seri30Gun: SparklinePoint[] = rawSeries
        .filter((pt): pt is Record<string, unknown> => Boolean(pt && typeof pt === 'object'))
        .map((pt, ptIdx) => ({
          tarih: typeof pt.tarih === 'string' && pt.tarih ? pt.tarih : `G${ptIdx + 1}`,
          deger: typeof pt.deger === 'number' && Number.isFinite(pt.deger) ? pt.deger : 50,
          ...(typeof pt.not === 'string' && pt.not ? { not: pt.not } : {}),
        }));

      const fallbackIds: Array<MarketIndicatorMetric['id']> = [
        'competitor_sentiment',
        'average_pricing',
        'market_health',
      ];

      return {
        id:
          m.id === 'competitor_sentiment' ||
          m.id === 'average_pricing' ||
          m.id === 'market_health'
            ? m.id
            : fallbackIds[idx % fallbackIds.length],
        baslik: typeof m.baslik === 'string' && m.baslik ? m.baslik : 'Pazar Göstergesi',
        altEtiket: typeof m.altEtiket === 'string' ? m.altEtiket : 'Son 30 gün',
        degerEtiketi: typeof m.degerEtiketi === 'string' && m.degerEtiketi ? m.degerEtiketi : '-',
        degisimYuzde:
          typeof m.degisimYuzde === 'number' && Number.isFinite(m.degisimYuzde)
            ? m.degisimYuzde
            : 0,
        degisimEtiketi:
          typeof m.degisimEtiketi === 'string' && m.degisimEtiketi
            ? m.degisimEtiketi
            : 'Son 30 gün',
        yon: m.yon === 'yukselis' || m.yon === 'dusus' ? m.yon : 'yatay',
        aciklama: typeof m.aciklama === 'string' ? m.aciklama : '',
        birim: typeof m.birim === 'string' && m.birim ? m.birim : 'endeks',
        veriTuru: m.veriTuru === 'gercek_bulgu' ? 'gercek_bulgu' : 'analitik_tahmin',
        guvenilirlik:
          m.guvenilirlik === 'yüksek' || m.guvenilirlik === 'düşük'
            ? m.guvenilirlik
            : 'orta',
        seri30Gun,
      };
    });

  if (metrikler.length === 0) return null;

  const rawSources = Array.isArray(obj.kaynaklar) ? obj.kaynaklar : [];
  const kaynaklar = rawSources
    .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
    .filter((s) => typeof s.url === 'string' && s.url.startsWith('http'))
    .map((s) => ({
      baslik: typeof s.baslik === 'string' && s.baslik ? s.baslik : String(s.url),
      url: String(s.url),
      erisimTarihi: typeof s.erisimTarihi === 'string' ? s.erisimTarihi : '',
    }));

  return {
    sirketAdi: typeof obj.sirketAdi === 'string' && obj.sirketAdi ? obj.sirketAdi : fallbackCompany,
    sektor: typeof obj.sektor === 'string' && obj.sektor ? obj.sektor : fallbackSector,
    hedefPazar: typeof obj.hedefPazar === 'string' && obj.hedefPazar ? obj.hedefPazar : fallbackMarket,
    guncellenmeTarihi:
      typeof obj.guncellenmeTarihi === 'string'
        ? obj.guncellenmeTarihi
        : new Date().toISOString(),
    ozetNot: typeof obj.ozetNot === 'string' ? obj.ozetNot : '',
    metrikler,
    kaynaklar,
  };
}

function readCachedIndicators(cacheKey: string): MarketIndicatorsResponse | null {
  const mem = memoryCache.get(cacheKey);
  if (mem && mem.expiresAt > Date.now()) {
    return mem.data;
  }
  try {
    const raw = sessionStorage.getItem(`${SESSION_CACHE_PREFIX}${cacheKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { expiresAt?: number; data?: unknown };
    if (
      typeof parsed.expiresAt === 'number' &&
      parsed.expiresAt > Date.now() &&
      parsed.data
    ) {
      const normalized = normalizeIndicatorsPayload(parsed.data, '', '', '');
      if (normalized) {
        memoryCache.set(cacheKey, { expiresAt: parsed.expiresAt, data: normalized });
        return normalized;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function writeCachedIndicators(cacheKey: string, data: MarketIndicatorsResponse): void {
  const entry = { expiresAt: Date.now() + CLIENT_CACHE_TTL_MS, data };
  memoryCache.set(cacheKey, entry);
  try {
    sessionStorage.setItem(`${SESSION_CACHE_PREFIX}${cacheKey}`, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
}

function MiniSparkline({
  points,
  strokeColorClass,
  fillHex,
  birim,
  label,
}: MiniSparklineProps) {
  const safePoints = Array.isArray(points) ? points : [];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(260);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const gradientId = useId().replace(/:/g, '');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = Math.max(180, Math.floor(el.clientWidth));
      setWidth(next);
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const height = 68;
  const padX = 4;
  const padY = 8;
  const innerW = Math.max(120, width - padX * 2);
  const innerH = height - padY * 2;

  const { linePath, areaPath, xCoords, yCoords } = useMemo(() => {
    if (safePoints.length === 0) {
      return { linePath: '', areaPath: '', xCoords: [], yCoords: [] };
    }

    const values = safePoints.map((p) => p.deger);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const spread = maxVal - minVal;
    const domainLow = spread === 0 ? minVal - 5 : minVal - spread * 0.15;
    const domainHigh = spread === 0 ? maxVal + 5 : maxVal + spread * 0.15;

    const x = d3
      .scaleLinear()
      .domain([0, Math.max(safePoints.length - 1, 1)])
      .range([padX, padX + innerW]);

    const y = d3
      .scaleLinear()
      .domain([domainLow, domainHigh])
      .range([padY + innerH, padY]);

    const lineGen = d3
      .line<SparklinePoint>()
      .x((_d, i) => x(i))
      .y((d) => y(d.deger))
      .curve(d3.curveMonotoneX);

    const areaGen = d3
      .area<SparklinePoint>()
      .x((_d, i) => x(i))
      .y0(padY + innerH)
      .y1((d) => y(d.deger))
      .curve(d3.curveMonotoneX);

    return {
      linePath: lineGen(safePoints) ?? '',
      areaPath: areaGen(safePoints) ?? '',
      xCoords: safePoints.map((_d, i) => x(i)),
      yCoords: safePoints.map((d) => y(d.deger)),
    };
  }, [safePoints, innerW, innerH]);

  const activePoint = hoveredIdx !== null ? safePoints[hoveredIdx] : null;
  const activeX = hoveredIdx !== null ? (xCoords[hoveredIdx] ?? 0) : 0;
  const activeY = hoveredIdx !== null ? (yCoords[hoveredIdx] ?? 0) : 0;

  const firstDate = safePoints[0]?.tarih ?? '30 gün önce';
  const lastDate = safePoints[safePoints.length - 1]?.tarih ?? 'Bugün';

  return (
    <div ref={containerRef} className="mt-3 select-none">
      <div className="flex items-center justify-between text-[11px] text-[#64748B] dark:text-slate-400 mb-1 min-h-[16px]">
        {activePoint ? (
          <span className="font-mono tabular-nums font-medium text-[#0F172A] dark:text-slate-100 truncate">
            {activePoint.tarih}: {activePoint.deger} {birim}
            {activePoint.not ? ` · ${activePoint.not}` : ''}
          </span>
        ) : (
          <span>Son 30 gün gidişatı</span>
        )}
        <span className="font-mono tabular-nums shrink-0 ml-2">30g</span>
      </div>

      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="block w-full overflow-visible"
        role="img"
        aria-label={`${label} 30 günlük mini trend grafiği`}
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={fillHex} stopOpacity="0.22" />
            <stop offset="100%" stopColor={fillHex} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        <line
          x1={padX}
          x2={padX + innerW}
          y1={padY + innerH}
          y2={padY + innerH}
          className="stroke-slate-200 dark:stroke-slate-700/80"
          strokeWidth={1}
        />

        {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

        {linePath && (
          <path
            d={linePath}
            fill="none"
            className={strokeColorClass}
            strokeWidth={2}
            strokeLinecap="round"
          />
        )}

        {activePoint && (
          <g>
            <line
              x1={activeX}
              x2={activeX}
              y1={padY}
              y2={padY + innerH}
              className="stroke-slate-300 dark:stroke-slate-600"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
            <circle
              cx={activeX}
              cy={activeY}
              r={3.5}
              fill={fillHex}
              className="stroke-white dark:stroke-[#1E293B]"
              strokeWidth={1.5}
            />
          </g>
        )}

        {safePoints.length > 0 && hoveredIdx === null && (
          <circle
            cx={xCoords[safePoints.length - 1] ?? padX}
            cy={yCoords[safePoints.length - 1] ?? padY}
            r={3}
            fill={fillHex}
            className="stroke-white dark:stroke-[#1E293B]"
            strokeWidth={1.5}
          />
        )}

        {safePoints.map((pt, idx) => {
          const sliceW = innerW / Math.max(safePoints.length, 1);
          const rectX = (xCoords[idx] ?? padX) - sliceW / 2;
          return (
            <rect
              key={`${pt.tarih}-${idx}`}
              x={Math.max(0, rectX)}
              y={0}
              width={sliceW}
              height={height}
              fill="transparent"
              className="cursor-crosshair"
              onMouseEnter={() => setHoveredIdx(idx)}
              onClick={() => setHoveredIdx(idx)}
            />
          );
        })}
      </svg>

      <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-[#64748B] dark:text-slate-400 mt-1">
        <span>{firstDate}</span>
        <span>{lastDate}</span>
      </div>
    </div>
  );
}

function getMetricPalette(metric: MarketIndicatorMetric): {
  strokeClass: string;
  fillHex: string;
  deltaColorClass: string;
} {
  if (metric.yon === 'yukselis') {
    return {
      strokeClass:
        metric.id === 'average_pricing'
          ? 'stroke-[#2563EB] dark:stroke-blue-400'
          : 'stroke-emerald-600 dark:stroke-emerald-400',
      fillHex: metric.id === 'average_pricing' ? '#2563EB' : '#16A34A',
      deltaColorClass:
        metric.id === 'average_pricing'
          ? 'text-[#2563EB] dark:text-blue-400'
          : 'text-emerald-700 dark:text-emerald-400',
    };
  }
  if (metric.yon === 'dusus') {
    return {
      strokeClass: 'stroke-amber-600 dark:stroke-amber-400',
      fillHex: '#D97706',
      deltaColorClass: 'text-amber-700 dark:text-amber-400',
    };
  }
  return {
    strokeClass: 'stroke-[#2563EB] dark:stroke-blue-400',
    fillHex: '#2563EB',
    deltaColorClass: 'text-[#64748B] dark:text-slate-400',
  };
}

export function MarketIndicators({ report }: MarketIndicatorsProps) {
  const companyName = report.sirketOzeti.sirketAdi;
  const sectorName = report.sirketOzeti.sektor;
  const targetMarket = report.sirketOzeti.hedefPazar;
  const cacheKey = `${companyName.toLowerCase()}::${sectorName.toLowerCase()}::${targetMarket.toLowerCase()}`;

  const [data, setData] = useState<MarketIndicatorsResponse | null>(() =>
    readCachedIndicators(cacheKey),
  );
  const [loading, setLoading] = useState<boolean>(() => !readCachedIndicators(cacheKey));
  const [error, setError] = useState<string>('');
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchIndicators = useCallback(
    async (forceRefresh = false) => {
      if (!forceRefresh) {
        const cached = readCachedIndicators(cacheKey);
        if (cached) {
          setData(cached);
          setLoading(false);
          setError('');
          return;
        }
      }

      setLoading(true);
      setError('');

      try {
        let pending = !forceRefresh ? inFlightRequests.get(cacheKey) : undefined;
        if (!pending) {
          pending = (async () => {
            const res = await fetch('/api/market-indicators', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                sirketAdi: companyName,
                sektor: sectorName,
                hedefUlke: targetMarket,
                forceRefresh,
              }),
            });

            const rawPayload = await res.json().catch(() => null);
            if (!res.ok) {
              const errMsg =
                rawPayload &&
                typeof rawPayload === 'object' &&
                typeof (rawPayload as { error?: unknown }).error === 'string'
                  ? (rawPayload as { error: string }).error
                  : `Pazar göstergeleri alınamadı (HTTP ${res.status}).`;
              throw new Error(errMsg);
            }

            const normalized = normalizeIndicatorsPayload(
              rawPayload,
              companyName,
              sectorName,
              targetMarket,
            );
            if (!normalized) {
              throw new Error('Sunucudan geçerli pazar göstergesi verisi alınamadı.');
            }

            writeCachedIndicators(cacheKey, normalized);
            return normalized;
          })().finally(() => {
            inFlightRequests.delete(cacheKey);
          });

          inFlightRequests.set(cacheKey, pending);
        }

        const result = await pending;
        if (mountedRef.current) {
          setData(result);
        }
      } catch (err) {
        if (mountedRef.current) {
          setError(
            err instanceof Error
              ? err.message
              : 'Canlı pazar göstergeleri yüklenirken bir sorun oluştu.',
          );
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
        }
      }
    },
    [cacheKey, companyName, sectorName, targetMarket],
  );

  useEffect(() => {
    const cached = readCachedIndicators(cacheKey);
    if (cached) {
      setData(cached);
      setLoading(false);
      setError('');
      return;
    }
    setData(null);
    void fetchIndicators(false);
  }, [cacheKey, fetchIndicators]);

  const formattedUpdatedAt = useMemo(() => {
    if (!data?.guncellenmeTarihi) return '';
    const d = new Date(data.guncellenmeTarihi);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  }, [data?.guncellenmeTarihi]);

  const safeMetrics = Array.isArray(data?.metrikler) ? data.metrikler : [];
  const safeSources = Array.isArray(data?.kaynaklar) ? data.kaynaklar : [];

  return (
    <section
      aria-labelledby="market-indicators-heading"
      className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm hover:border-blue-300 dark:hover:border-blue-500/60 transition-all duration-200 rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="px-5 py-4 sm:px-6 border-b border-slate-100 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#2563EB] dark:text-blue-400">
              <Activity className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Canlı Web Göstergeleri</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{sectorName}</span>
            <span aria-hidden="true">·</span>
            <span>{targetMarket}</span>
            {formattedUpdatedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Güncelleme {formattedUpdatedAt}</span>
              </>
            )}
          </div>
          <h2
            id="market-indicators-heading"
            className="text-base sm:text-lg font-semibold text-[#0F172A] dark:text-slate-50 mt-0.5"
          >
            30 Günlük Pazar Sağlığı ve Temel Göstergeler
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void fetchIndicators(true)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/80 text-[#0F172A] dark:text-slate-100 hover:bg-blue-50 dark:hover:bg-slate-800 hover:border-blue-300 dark:hover:border-blue-500/60 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{loading ? 'Güncelleniyor...' : 'Canlı Veriyi Yenile'}</span>
        </button>
      </div>

      {/* Loading Skeleton State */}
      {loading && safeMetrics.length === 0 && (
        <div
          className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E2E8F0] dark:divide-slate-700/80"
          aria-busy="true"
          aria-label="Canlı pazar göstergeleri yükleniyor"
        >
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="p-5 sm:p-6 space-y-3 animate-pulse">
              <div className="h-3.5 w-40 bg-slate-200 dark:bg-slate-700 rounded" />
              <div className="h-7 w-28 bg-slate-200 dark:bg-slate-700 rounded" />
              <div className="h-3 w-32 bg-slate-100 dark:bg-slate-800 rounded" />
              <div className="h-16 w-full bg-slate-100 dark:bg-slate-800/80 rounded-lg mt-2" />
              <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!loading && error && safeMetrics.length === 0 && (
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-rose-50/50 dark:bg-rose-950/20">
          <div className="flex items-start gap-3">
            <AlertCircle
              className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                Canlı pazar göstergeleri alınamadı
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void fetchIndicators(true)}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Tekrar Dene
          </button>
        </div>
      )}

      {/* Populated State */}
      {safeMetrics.length > 0 && data && (
        <>
          {error && (
            <div className="px-5 py-2.5 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800/60 flex items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-300">
              <span>Son yenileme denemesi başarısız oldu: {error}</span>
              <button
                type="button"
                onClick={() => void fetchIndicators(true)}
                className="font-semibold underline whitespace-nowrap shrink-0"
              >
                Tekrar Dene
              </button>
            </div>
          )}

          <div
            className={`grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E2E8F0] dark:divide-slate-700/80 transition-opacity duration-200 ${
              loading ? 'opacity-65' : 'opacity-100'
            }`}
          >
            {safeMetrics.map((metric) => {
              const palette = getMetricPalette(metric);
              const TrendIcon =
                metric.yon === 'yukselis'
                  ? TrendingUp
                  : metric.yon === 'dusus'
                    ? TrendingDown
                    : Minus;

              return (
                <div key={metric.id} className="p-5 sm:p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-slate-400">
                      <span className="font-medium text-[#0F172A] dark:text-slate-200 truncate">
                        {metric.baslik}
                      </span>
                      <span className="shrink-0">
                        {metric.veriTuru === 'gercek_bulgu'
                          ? 'Doğrulanmış Bulgu'
                          : 'Analitik Sentez'}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-slate-50 font-mono tabular-nums">
                        {metric.degerEtiketi}
                      </p>

                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${palette.deltaColorClass}`}
                      >
                        <TrendIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{metric.degisimEtiketi}</span>
                      </span>
                    </div>

                    <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
                      {metric.altEtiket} · Güvenilirlik: {metric.guvenilirlik}
                    </p>

                    <MiniSparkline
                      points={metric.seri30Gun}
                      strokeColorClass={palette.strokeClass}
                      fillHex={palette.fillHex}
                      birim={metric.birim}
                      label={metric.baslik}
                    />
                  </div>

                  <p className="mt-3 text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                    {metric.aciklama}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Grounded Footer with Real Web Sources */}
          <div className="px-5 py-3 sm:px-6 bg-[#F8FAFC] dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-700/70 flex flex-col lg:flex-row lg:items-center justify-between gap-2 text-[11px] text-[#64748B] dark:text-slate-400">
            <p className="leading-relaxed">
              {data.ozetNot} (30 günlük mini eğri çizgileri, canlı arama bulgularından türetilen yönelim modelidir.)
            </p>

            {safeSources.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 shrink-0">
                <span className="font-medium text-[#0F172A] dark:text-slate-300">
                  Kaynaklar:
                </span>
                {safeSources.slice(0, 3).map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#2563EB] dark:text-blue-400 hover:underline max-w-[180px] truncate"
                  >
                    <span className="truncate">{src.baslik}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
