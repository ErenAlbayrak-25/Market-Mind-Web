import type { AnalysisReport } from '../types/analysis.ts';

export function isSafeHttpUrl(rawUrl?: string | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function escapeCsvCell(value: string): string {
  const normalized = (value ?? '').replace(/\r?\n/g, ' ').trim();
  // Prevent CSV formula injection in spreadsheet tools
  const safe = /^[=+\-@]/.test(normalized) ? `'${normalized}` : normalized;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildCompetitorsCsv(report: AnalysisReport): string {
  const headers = [
    'Şirket',
    'Rakip Adı',
    'Kategori',
    'Ürün veya Hizmet',
    'Fiyat',
    'Güçlü Yön',
    'Zayıf Yön',
    'Veri Türü',
    'Güvenilirlik',
    'Kaynak Başlığı',
    'Kaynak URL',
    'Erişim Tarihi',
  ];

  const rows = report.rakipler.map((comp) => [
    report.sirketOzeti.sirketAdi,
    comp.rakipAdi,
    comp.kategori === 'doğrudan' ? 'Doğrudan Rakip' : 'Dolaylı Rakip',
    comp.urunVeyaHizmet,
    comp.fiyat || 'Fiyat bilgisi bulunamadı',
    comp.gucluYon,
    comp.zayifYon,
    comp.veriTuru === 'gercek_bulgu' ? 'Doğrulanmış Bulgu' : 'Analitik Tahmin',
    comp.guvenilirlik.toUpperCase(),
    comp.kaynakBaslik || '-',
    isSafeHttpUrl(comp.kaynakUrl) ? comp.kaynakUrl : 'Kaynak bulunamadı',
    comp.erisimTarihi || '-',
  ]);

  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];

  // UTF-8 BOM ensures Turkish characters (ğ, ü, ş, ı, ö, ç) display properly in Excel and Google Sheets
  return '\uFEFF' + csvLines.join('\r\n');
}

export function downloadCompetitorsCsv(report: AnalysisReport): void {
  const csvContent = buildCompetitorsCsv(report);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = report.sirketOzeti.sirketAdi
    .toLowerCase()
    .replace(/[^a-z0-9ğüşöçıİĞÜŞÖÇ]+/gi, '-')
    .replace(/^-+|-+$/g, '');
  link.href = url;
  link.download = `marketmind-${safeName || 'rapor'}-rakipler.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildCompetitorsTsv(report: AnalysisReport): string {
  const headers = [
    'Rakip Adı',
    'Kategori',
    'Ürün veya Hizmet',
    'Fiyat',
    'Güçlü Yön',
    'Zayıf Yön',
    'Güvenilirlik',
    'Kaynak URL',
    'Erişim Tarihi',
  ];
  const cleanCell = (val: string) =>
    (val ?? '').replace(/[\t\r\n]+/g, ' ').trim();

  const rows = report.rakipler.map((c) =>
    [
      c.rakipAdi,
      c.kategori === 'doğrudan' ? 'Doğrudan' : 'Dolaylı',
      c.urunVeyaHizmet,
      c.fiyat || 'Fiyat bilgisi bulunamadı',
      c.gucluYon,
      c.zayifYon,
      c.guvenilirlik,
      isSafeHttpUrl(c.kaynakUrl) ? c.kaynakUrl : 'Kaynak bulunamadı',
      c.erisimTarihi || '-',
    ]
      .map(cleanCell)
      .join('\t'),
  );

  return [headers.join('\t'), ...rows].join('\n');
}

export function buildWhatsAppSummary(report: AnalysisReport): string {
  const modeLabel =
    report.analizTuru === 'demo'
      ? 'Örnek Rapor (Demo)'
      : 'Canlı Web Araştırması';

  const competitorsText = report.rakipler
    .slice(0, 5)
    .map(
      (c, i) =>
        `${i + 1}. ${c.rakipAdi} (${c.kategori === 'doğrudan' ? 'Doğrudan' : 'Dolaylı'}) — Fiyat: ${c.fiyat}`,
    )
    .join('\n');

  const topGaps = [
    ...report.pazarBosluklari.cozulmeyenProblemler.slice(0, 2),
    ...report.pazarBosluklari.fiyatlandirmaFirsatlari.slice(0, 1),
  ]
    .map((g) => `• ${g.baslik}: ${g.detay}`)
    .join('\n');

  const recsText = report.stratejikOneriler
    .map((r, i) => `${i + 1}. [${r.etiket}] ${r.baslik}: ${r.aksiyon}`)
    .join('\n');

  return [
    `*MarketMind AI — Pazar ve Rakip Analizi*`,
    `Şirket: *${report.sirketOzeti.sirketAdi}* (${report.sirketOzeti.sektor})`,
    `Hedef Pazar: ${report.sirketOzeti.hedefPazar} | Tür: ${modeLabel}`,
    ``,
    `*Öne Çıkan Rakipler:*`,
    competitorsText,
    ``,
    `*En Önemli Pazar Fırsatları:*`,
    topGaps,
    ``,
    `*3 Stratejik Öneri:*`,
    recsText,
    ``,
    `Not: Kaynaklı gerçek bulgular ile analitik tahminler raporda ayrı işaretlenmiştir.`,
  ].join('\n');
}

export function buildGoogleCalendarUrl(params: {
  title: string;
  description: string;
  startDateIso: string; // YYYY-MM-DDTHH:mm
  durationMinutes: number;
}): string {
  const start = new Date(params.startDateIso);
  const safeStart = Number.isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(safeStart.getTime() + params.durationMinutes * 60_000);

  const formatGCalUtc = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');

  const searchParams = new URLSearchParams({
    action: 'TEMPLATE',
    text: params.title,
    dates: `${formatGCalUtc(safeStart)}/${formatGCalUtc(end)}`,
    details: params.description,
  });

  return `https://calendar.google.com/calendar/render?${searchParams.toString()}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
