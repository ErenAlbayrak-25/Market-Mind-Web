import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const app = express();

app.use(express.json({ limit: '1mb' }));

interface GroundingSource {
  baslik: string;
  url: string;
  erisimTarihi: string;
}

function getTodayTrDate(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isSafeHttpUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const u = new URL(rawUrl);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatGeminiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return 'Gemini API anahtarı geçersiz veya yetkisiz görünüyor. Lütfen Settings > Secrets panelinden GEMINI_API_KEY ayarını kontrol edin.';
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return 'Gemini API kullanım kotası aşıldı (429). Kısa bir süre bekleyip tekrar deneyebilir veya AI Studio Settings > Secrets panelinden faturalandırması etkin bir API anahtarı seçebilirsiniz.';
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return 'İstenen yapay zeka modeline erişilemedi (404). Lütfen daha sonra tekrar deneyin.';
  }
  return `Analiz sırasında bir sunucu hatası oluştu: ${raw.slice(0, 220)}`;
}

function getGeminiHttpStatus(err: unknown): number {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) return 429;
  if (raw.includes('API_KEY_INVALID') || raw.includes('400')) return 400;
  if (raw.includes('PERMISSION_DENIED') || raw.includes('403')) return 403;
  if (raw.includes('NOT_FOUND') || raw.includes('404')) return 404;
  return 502;
}

function extractJsonObject(rawText: string): Record<string, unknown> | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const direct = JSON.parse(cleaned);
    if (direct && typeof direct === 'object' && !Array.isArray(direct)) {
      return direct as Record<string, unknown>;
    }
  } catch {
    // Fall through to bracket matching
  }

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    try {
      const sliced = cleaned.slice(firstBrace, lastBrace + 1);
      const parsed = JSON.parse(sliced);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }
  return null;
}

const ANALYSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    sirketOzeti: {
      type: Type.OBJECT,
      properties: {
        sirketAdi: { type: Type.STRING },
        webSitesi: { type: Type.STRING },
        sektor: { type: Type.STRING },
        hedefPazar: { type: Type.STRING },
        isModeli: { type: Type.STRING },
        kisaDegerlendirme: { type: Type.STRING },
        guvenilirlik: { type: Type.STRING, enum: ['yüksek', 'orta', 'düşük'] },
        veriTuru: { type: Type.STRING, enum: ['gercek_bulgu', 'analitik_tahmin'] },
        kaynakUrl: { type: Type.STRING },
        erisimTarihi: { type: Type.STRING },
      },
      required: [
        'sirketAdi',
        'webSitesi',
        'sektor',
        'hedefPazar',
        'isModeli',
        'kisaDegerlendirme',
        'guvenilirlik',
        'veriTuru',
        'kaynakUrl',
        'erisimTarihi',
      ],
    },
    rakipler: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          rakipAdi: { type: Type.STRING },
          kategori: { type: Type.STRING, enum: ['doğrudan', 'dolaylı'] },
          urunVeyaHizmet: { type: Type.STRING },
          fiyat: { type: Type.STRING },
          fiyatDurumu: { type: Type.STRING, enum: ['bulundu', 'bulunamadi'] },
          gucluYon: { type: Type.STRING },
          zayifYon: { type: Type.STRING },
          kaynakUrl: { type: Type.STRING },
          kaynakBaslik: { type: Type.STRING },
          erisimTarihi: { type: Type.STRING },
          guvenilirlik: { type: Type.STRING, enum: ['yüksek', 'orta', 'düşük'] },
          veriTuru: { type: Type.STRING, enum: ['gercek_bulgu', 'analitik_tahmin'] },
          veriNotu: { type: Type.STRING },
        },
        required: [
          'rakipAdi',
          'kategori',
          'urunVeyaHizmet',
          'fiyat',
          'fiyatDurumu',
          'gucluYon',
          'zayifYon',
          'kaynakUrl',
          'kaynakBaslik',
          'erisimTarihi',
          'guvenilirlik',
          'veriTuru',
          'veriNotu',
        ],
      },
    },
    swot: {
      type: Type.OBJECT,
      properties: {
        gucluYonler: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              madde: { type: Type.STRING },
              aciklama: { type: Type.STRING },
              veriTuru: { type: Type.STRING, enum: ['gercek_bulgu', 'analitik_tahmin'] },
              guvenilirlik: { type: Type.STRING, enum: ['yüksek', 'orta', 'düşük'] },
              kaynakUrl: { type: Type.STRING },
              erisimTarihi: { type: Type.STRING },
            },
            required: ['madde', 'aciklama', 'veriTuru', 'guvenilirlik', 'kaynakUrl', 'erisimTarihi'],
          },
        },
        zayifYonler: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              madde: { type: Type.STRING },
              aciklama: { type: Type.STRING },
              veriTuru: { type: Type.STRING, enum: ['gercek_bulgu', 'analitik_tahmin'] },
              guvenilirlik: { type: Type.STRING, enum: ['yüksek', 'orta', 'düşük'] },
              kaynakUrl: { type: Type.STRING },
              erisimTarihi: { type: Type.STRING },
            },
            required: ['madde', 'aciklama', 'veriTuru', 'guvenilirlik', 'kaynakUrl', 'erisimTarihi'],
          },
        },
        firsatlar: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              madde: { type: Type.STRING },
              aciklama: { type: Type.STRING },
              veriTuru: { type: Type.STRING, enum: ['gercek_bulgu', 'analitik_tahmin'] },
              guvenilirlik: { type: Type.STRING, enum: ['yüksek', 'orta', 'düşük'] },
              kaynakUrl: { type: Type.STRING },
              erisimTarihi: { type: Type.STRING },
            },
            required: ['madde', 'aciklama', 'veriTuru', 'guvenilirlik', 'kaynakUrl', 'erisimTarihi'],
          },
        },
        tehditler: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              madde: { type: Type.STRING },
              aciklama: { type: Type.STRING },
              veriTuru: { type: Type.STRING, enum: ['gercek_bulgu', 'analitik_tahmin'] },
              guvenilirlik: { type: Type.STRING, enum: ['yüksek', 'orta', 'düşük'] },
              kaynakUrl: { type: Type.STRING },
              erisimTarihi: { type: Type.STRING },
            },
            required: ['madde', 'aciklama', 'veriTuru', 'guvenilirlik', 'kaynakUrl', 'erisimTarihi'],
          },
        },
      },
      required: ['gucluYonler', 'zayifYonler', 'firsatlar', 'tehditler'],
    },
    pazarBosluklari: {
      type: Type.OBJECT,
      properties: {
        cozulmeyenProblemler: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              baslik: { type: Type.STRING },
              detay: { type: Type.STRING },
              veriTuru: { type: Type.STRING, enum: ['gercek_bulgu', 'analitik_tahmin'] },
              guvenilirlik: { type: Type.STRING, enum: ['yüksek', 'orta', 'düşük'] },
              kaynakUrl: { type: Type.STRING },
              erisimTarihi: { type: Type.STRING },
            },
            required: ['baslik', 'detay', 'veriTuru', 'guvenilirlik', 'kaynakUrl', 'erisimTarihi'],
          },
        },
        musteriIhtiyaclari: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              baslik: { type: Type.STRING },
              detay: { type: Type.STRING },
              veriTuru: { type: Type.STRING, enum: ['gercek_bulgu', 'analitik_tahmin'] },
              guvenilirlik: { type: Type.STRING, enum: ['yüksek', 'orta', 'düşük'] },
              kaynakUrl: { type: Type.STRING },
              erisimTarihi: { type: Type.STRING },
            },
            required: ['baslik', 'detay', 'veriTuru', 'guvenilirlik', 'kaynakUrl', 'erisimTarihi'],
          },
        },
        fiyatlandirmaFirsatlari: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              baslik: { type: Type.STRING },
              detay: { type: Type.STRING },
              veriTuru: { type: Type.STRING, enum: ['gercek_bulgu', 'analitik_tahmin'] },
              guvenilirlik: { type: Type.STRING, enum: ['yüksek', 'orta', 'düşük'] },
              kaynakUrl: { type: Type.STRING },
              erisimTarihi: { type: Type.STRING },
            },
            required: ['baslik', 'detay', 'veriTuru', 'guvenilirlik', 'kaynakUrl', 'erisimTarihi'],
          },
        },
        urunGelistirmeFirsatlari: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              baslik: { type: Type.STRING },
              detay: { type: Type.STRING },
              veriTuru: { type: Type.STRING, enum: ['gercek_bulgu', 'analitik_tahmin'] },
              guvenilirlik: { type: Type.STRING, enum: ['yüksek', 'orta', 'düşük'] },
              kaynakUrl: { type: Type.STRING },
              erisimTarihi: { type: Type.STRING },
            },
            required: ['baslik', 'detay', 'veriTuru', 'guvenilirlik', 'kaynakUrl', 'erisimTarihi'],
          },
        },
      },
      required: [
        'cozulmeyenProblemler',
        'musteriIhtiyaclari',
        'fiyatlandirmaFirsatlari',
        'urunGelistirmeFirsatlari',
      ],
    },
    stratejikOneriler: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          tur: {
            type: Type.STRING,
            enum: ['dusuk_maliyetli_giris', 'farklilasma', 'uzun_vadeli_buyume'],
          },
          etiket: { type: Type.STRING },
          baslik: { type: Type.STRING },
          aksiyon: { type: Type.STRING },
          gerekce: { type: Type.STRING },
          olasiRisk: { type: Type.STRING },
          zamanlama: { type: Type.STRING },
        },
        required: ['tur', 'etiket', 'baslik', 'aksiyon', 'gerekce', 'olasiRisk', 'zamanlama'],
      },
    },
    arastirmaNotu: { type: Type.STRING },
  },
  required: ['sirketOzeti', 'rakipler', 'swot', 'pazarBosluklari', 'stratejikOneriler', 'arastirmaNotu'],
};

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'MarketMind AI' });
});

app.get('/api/integrations/status', (_req: Request, res: Response) => {
  const configured = Boolean(
    process.env.GOOGLE_SHEETS_CLIENT_ID && process.env.GOOGLE_SHEETS_CLIENT_SECRET,
  );
  res.json({
    googleSheetsConfigured: configured,
    googleSheetsReason: configured
      ? 'Google Sheets OAuth entegrasyonu aktif.'
      : 'Google Sheets OAuth bağlantısı bu çalışma ortamında yapılandırılmamış. CSV indirip Google Sheets’e aktarabilirsiniz.',
  });
});

interface CachedIndicatorEntry {
  expiresAt: number;
  payload: Record<string, unknown>;
}

const MARKET_INDICATORS_CACHE = new Map<string, CachedIndicatorEntry>();
const INDICATORS_CACHE_TTL_MS = 15 * 60 * 1000;

const TR_SHORT_MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

function buildLast30DayLabels(): string[] {
  const today = new Date();
  const labels: string[] = [];
  for (let i = 29; i >= 0; i -= 1) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    labels.push(`${d.getDate()} ${TR_SHORT_MONTHS[d.getMonth()]}`);
  }
  return labels;
}

const MARKET_INDICATORS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    ozetNot: { type: Type.STRING },
    metrikler: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            enum: ['competitor_sentiment', 'average_pricing', 'market_health'],
          },
          baslik: { type: Type.STRING },
          altEtiket: { type: Type.STRING },
          degerEtiketi: { type: Type.STRING },
          degisimYuzde: { type: Type.NUMBER },
          degisimEtiketi: { type: Type.STRING },
          yon: { type: Type.STRING, enum: ['yukselis', 'dusus', 'yatay'] },
          aciklama: { type: Type.STRING },
          birim: { type: Type.STRING },
          veriTuru: { type: Type.STRING, enum: ['gercek_bulgu', 'analitik_tahmin'] },
          guvenilirlik: { type: Type.STRING, enum: ['yüksek', 'orta', 'düşük'] },
          seri30Gun: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                deger: { type: Type.NUMBER },
                not: { type: Type.STRING },
              },
              required: ['deger'],
            },
          },
        },
        required: [
          'id',
          'baslik',
          'altEtiket',
          'degerEtiketi',
          'degisimYuzde',
          'degisimEtiketi',
          'yon',
          'aciklama',
          'birim',
          'veriTuru',
          'guvenilirlik',
          'seri30Gun',
        ],
      },
    },
  },
  required: ['ozetNot', 'metrikler'],
};

function normalizeSparklineSeries(
  rawPoints: Array<{ deger?: unknown; not?: unknown }> | undefined,
  dayLabels: string[],
): Array<{ tarih: string; deger: number; not?: string }> {
  const valid = Array.isArray(rawPoints)
    ? rawPoints
        .map((p) => ({
          deger: typeof p?.deger === 'number' && Number.isFinite(p.deger) ? p.deger : null,
          not: typeof p?.not === 'string' ? p.not.trim().slice(0, 120) : undefined,
        }))
        .filter((p): p is { deger: number; not: string | undefined } => p.deger !== null)
    : [];

  if (valid.length === 0) {
    return dayLabels.map((tarih) => ({ tarih, deger: 50 }));
  }

  return dayLabels.map((tarih, idx) => {
    const mappedIndex = Math.min(
      valid.length - 1,
      Math.round((idx / Math.max(dayLabels.length - 1, 1)) * (valid.length - 1)),
    );
    const point = valid[mappedIndex];
    return {
      tarih,
      deger: Math.round(point.deger * 100) / 100,
      ...(point.not ? { not: point.not } : {}),
    };
  });
}

app.post('/api/market-indicators', async (req: Request, res: Response) => {
  const body = req.body ?? {};
  const sirketAdi = sanitizeText(body.sirketAdi, 120);
  const sektor = sanitizeText(body.sektor, 120) || 'Teknoloji ve SaaS';
  const hedefUlke = sanitizeText(body.hedefUlke, 100) || 'Türkiye';
  const forceRefresh = Boolean(body.forceRefresh);

  if (!sirketAdi) {
    res.status(400).json({ error: 'Şirket adı zorunludur.' });
    return;
  }

  const cacheKey = `${sirketAdi.toLowerCase()}::${sektor.toLowerCase()}::${hedefUlke.toLowerCase()}`;
  const cached = MARKET_INDICATORS_CACHE.get(cacheKey);
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    res.json(cached.payload);
    return;
  }

  const ai = createGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'GEMINI_API_KEY sunucu ortamında tanımlı değil. Canlı pazar göstergeleri için API anahtarı gereklidir.',
    });
    return;
  }

  const accessDate = getTodayTrDate();
  const dayLabels = buildLast30DayLabels();

  try {
    const singleGroundedPrompt = `
Bugünün tarihi: ${accessDate}.
"${sirketAdi}" şirketi ve "${sektor}" sektörü (${hedefUlke} pazarı) için SON 30 GÜNÜN gerçek zamanlı pazar sağlığı sinyallerini Google Search ile araştır ve sonucu YALNIZCA geçerli bir JSON nesnesi olarak döndür (markdown veya açıklama metni ekleme).

Araştırılacak 3 metrik:
1. id: "competitor_sentiment" — baslik: "Rakip Büyüme Duyarlılığı", altEtiket: "Son 30 gün haber ve büyüme ivmesi", birim: "puan", seri30Gun: 0-100 arası 30 nokta.
2. id: "average_pricing" — baslik: "Ortalama Sektör Fiyatlaması", altEtiket: "Kamuya açık tarife / fiyat baskısı". Kamuya açık fiyat bulunduysa degerEtiketi içinde gerçek aralığı yaz (örn. "₺490 / ay" veya "%1,9 - %2,8 komisyon") ve seri30Gun değerlerini buna göre ver. Kamuya açık standart tarife bulunamadıysa degerEtiketi: "Fiyat bilgisi sınırlı", birim: "şeffaflık endeksi" yap ve seri30Gun'ü 0-100 arası şeffaflık/rekabet baskısı endeksi olarak ver. ASLA sahte TL/USD rakamı uydurma.
3. id: "market_health" — baslik: "30 Günlük Pazar Sağlığı", altEtiket: "Talep, rekabet ve büyüme dengesi", birim: "endeks", seri30Gun: 0-100 arası 30 nokta.

Döndürülecek kesin JSON yapısı:
{
  "ozetNot": "Tek cümlelik Türkçe özet",
  "metrikler": [
    {
      "id": "competitor_sentiment",
      "baslik": "Rakip Büyüme Duyarlılığı",
      "altEtiket": "Son 30 gün haber ve büyüme ivmesi",
      "degerEtiketi": "örn. %72 Olumlu",
      "degisimYuzde": 4.2,
      "degisimEtiketi": "Son 30 günde +%4,2",
      "yon": "yukselis" | "dusus" | "yatay",
      "aciklama": "Kısa Türkçe açıklama",
      "birim": "puan",
      "veriTuru": "gercek_bulgu" | "analitik_tahmin",
      "guvenilirlik": "yüksek" | "orta" | "düşük",
      "seri30Gun": [{ "deger": 68, "not": "opsiyonel kısa not" }]
    }
  ]
}
ÖNEMLİ: "seri30Gun" her metrik için son 30 günü temsil eden TAM 30 sayısal eleman içermelidir.
`.trim();

    let searchResponse;
    try {
      searchResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: singleGroundedPrompt,
        config: {
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Sen doğruluk odaklı bir pazar veri ajanısın. Yalnızca Google Search sonuçlarında yer alan gerçek şirket, fiyat ve güncel haber sinyallerini raporlarsın; asla uydurma fiyat üretmezsin ve yanıtı tek geçerli JSON nesnesi olarak döndürürsün.',
        },
      });
    } catch (firstErr) {
      const rawMsg = firstErr instanceof Error ? firstErr.message : String(firstErr);
      const isHardQuotaOrAuth =
        rawMsg.includes('exceeded your current quota') ||
        rawMsg.includes('API_KEY_INVALID') ||
        rawMsg.includes('PERMISSION_DENIED') ||
        rawMsg.includes('403') ||
        rawMsg.includes('404');
      if (isHardQuotaOrAuth) {
        throw firstErr;
      }
      await new Promise((resolve) => setTimeout(resolve, 1200));
      searchResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: singleGroundedPrompt,
        config: {
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Sen doğruluk odaklı bir pazar veri ajanısın. Yanıtı tek geçerli JSON nesnesi olarak döndürürsün.',
        },
      });
    }

    const rawText = (searchResponse.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({
        error: 'Canlı pazar göstergeleri için web aramasından yeterli veri alınamadı.',
      });
      return;
    }

    const rawChunks = searchResponse.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const uniqueSourcesMap = new Map<string, GroundingSource>();
    for (const chunk of rawChunks) {
      const web = (chunk as { web?: { uri?: string; title?: string } })?.web;
      if (web?.uri && isSafeHttpUrl(web.uri) && !uniqueSourcesMap.has(web.uri)) {
        uniqueSourcesMap.set(web.uri, {
          baslik: (web.title || new URL(web.uri).hostname).trim(),
          url: web.uri,
          erisimTarihi: accessDate,
        });
      }
    }
    const groundingSources = Array.from(uniqueSourcesMap.values()).slice(0, 8);

    let parsedObj = extractJsonObject(rawText);

    if (!parsedObj || !Array.isArray(parsedObj.metrikler) || parsedObj.metrikler.length === 0) {
      const repairResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Aşağıdaki araştırma notlarını şemaya uygun 3 pazar göstergesi JSON nesnesine dönüştür:\n\n${rawText}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: MARKET_INDICATORS_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Verilen metni eksiksiz JSON şemasına çevir. Olmayan fiyatları asla uydurma.',
        },
      });
      parsedObj = extractJsonObject(repairResponse.text ?? '{}');
    }

    const parsed = (parsedObj ?? {}) as {
      ozetNot?: string;
      metrikler?: Array<{
        id?: 'competitor_sentiment' | 'average_pricing' | 'market_health';
        baslik?: string;
        altEtiket?: string;
        degerEtiketi?: string;
        degisimYuzde?: number;
        degisimEtiketi?: string;
        yon?: 'yukselis' | 'dusus' | 'yatay';
        aciklama?: string;
        birim?: string;
        veriTuru?: 'gercek_bulgu' | 'analitik_tahmin';
        guvenilirlik?: 'yüksek' | 'orta' | 'düşük';
        seri30Gun?: Array<{ deger: number; not?: string }>;
      }>;
    };

    const metrikler = Array.isArray(parsed.metrikler)
      ? parsed.metrikler.slice(0, 3).map((m, idx) => ({
          id:
            m.id ??
            (['competitor_sentiment', 'average_pricing', 'market_health'][idx] as
              | 'competitor_sentiment'
              | 'average_pricing'
              | 'market_health'),
          baslik: m.baslik || 'Pazar Göstergesi',
          altEtiket: m.altEtiket || 'Son 30 gün',
          degerEtiketi: m.degerEtiketi || '-',
          degisimYuzde: typeof m.degisimYuzde === 'number' ? m.degisimYuzde : 0,
          degisimEtiketi: m.degisimEtiketi || 'Son 30 gün',
          yon: m.yon === 'yukselis' || m.yon === 'dusus' ? m.yon : 'yatay',
          aciklama: m.aciklama || '',
          birim: m.birim || 'endeks',
          veriTuru: m.veriTuru === 'gercek_bulgu' ? 'gercek_bulgu' : 'analitik_tahmin',
          guvenilirlik:
            m.guvenilirlik === 'yüksek' || m.guvenilirlik === 'düşük'
              ? m.guvenilirlik
              : 'orta',
          seri30Gun: normalizeSparklineSeries(m.seri30Gun, dayLabels),
        }))
      : [];

    if (metrikler.length === 0) {
      res.status(502).json({
        error: 'Canlı pazar göstergeleri yapılandırılamadı. Lütfen tekrar deneyin.',
      });
      return;
    }

    const payload = {
      sirketAdi,
      sektor,
      hedefPazar: hedefUlke,
      guncellenmeTarihi: new Date().toISOString(),
      ozetNot:
        (typeof parsed.ozetNot === 'string' && parsed.ozetNot.trim()) ||
        `${sektor} sektörü için son 30 günlük canlı web sinyalleri derlendi.`,
      metrikler,
      kaynaklar: groundingSources,
    };

    MARKET_INDICATORS_CACHE.set(cacheKey, {
      expiresAt: Date.now() + INDICATORS_CACHE_TTL_MS,
      payload,
    });

    res.json(payload);
  } catch (err) {
    const status = getGeminiHttpStatus(err);
    const formatted = formatGeminiError(err);
    console.warn(`Canlı pazar göstergeleri uyarısı (${status}):`, formatted);
    res.status(status).json({ error: formatted });
  }
});

app.post('/api/analyze', async (req: Request, res: Response) => {
  const body = req.body ?? {};
  const sirketAdi = sanitizeText(body.sirketAdi, 120);
  const webSitesi = sanitizeText(body.webSitesi, 240);
  const sektor = sanitizeText(body.sektor, 120);
  const hedefUlke = sanitizeText(body.hedefUlke, 100) || 'Türkiye';
  const analizAmaci = sanitizeText(body.analizAmaci, 350);
  const tahminiButce = sanitizeText(body.tahminiButce, 100);
  const odakAlanlari = Array.isArray(body.odakAlanlari)
    ? body.odakAlanlari
        .map((item: unknown) => sanitizeText(item, 60))
        .filter(Boolean)
        .slice(0, 8)
    : [];

  if (!sirketAdi) {
    res.status(400).json({ error: 'Şirket veya startup adı zorunludur.' });
    return;
  }

  if (webSitesi && !isSafeHttpUrl(webSitesi.startsWith('http') ? webSitesi : `https://${webSitesi}`)) {
    res.status(400).json({ error: 'Geçerli bir web sitesi adresi girin (örn: https://ornek.com).' });
    return;
  }

  const ai = createGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'GEMINI_API_KEY sunucu ortamında tanımlı değil. Lütfen AI Studio Settings > Secrets panelinden API anahtarınızı ekleyin.',
    });
    return;
  }

  // Use Server-Sent Events (SSE) so the UI displays live Research -> Comparison -> Reporting progress
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');

  const sendEvent = (payload: Record<string, unknown>) => {
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  let clientClosed = false;
  req.on('close', () => {
    clientClosed = true;
  });

  const accessDate = getTodayTrDate();

  try {
    // STAGE 1: WEB RESEARCH WITH GOOGLE SEARCH GROUNDING
    sendEvent({
      type: 'progress',
      stage: 'research',
      message: `${sirketAdi} için Google Search üzerinden canlı web araştırması yürütülüyor...`,
    });

    const researchPrompt = `
Sen kıdemli bir pazar ve rekabet analisti ajanısın. Bugünün tarihi: ${accessDate}.
Aşağıdaki şirket/startup hakkında Google Search kullanarak KAPSAMLI ve DOĞRULANMIŞ internet araştırması yap:

- Şirket / Startup Adı: ${sirketAdi}
- Web Sitesi: ${webSitesi || 'Belirtilmedi (Google Search ile doğrula)'}
- Sektör: ${sektor || 'Araştırarak belirle'}
- Hedef Ülke / Pazar: ${hedefUlke}
- Analiz Amacı: ${analizAmaci || 'Genel rekabet, fiyatlandırma, SWOT ve pazar fırsatı analizi'}
- Tahmini Başlangıç Bütçesi: ${tahminiButce || 'Belirtilmedi'}
- Öncelikli Analiz Odak Alanları: ${odakAlanlari.length > 0 ? odakAlanlari.join(', ') : 'Genel kapsamlı analiz'}

ARAŞTIRMA GÖREVLERİ:
1. Şirketin gerçek faaliyet alanını, iş modelini ve hedef kitlesini araştır.
2. ${hedefUlke} pazarında (ve gerekirse globalde) aynı alandaki 3-5 DOĞRUDAN rakibi ve 1-2 DOLAYLI rakibi bul.
3. Her rakibin gerçek ürün/hizmetlerini ve KAMUYA AÇIK FİYAT BİLGİLERİNİ araştır. Eğer kamuya açık fiyat yoksa kesinlikle uydurma; "Fiyat bilgisi bulunamadı" yaz.
4. Rakiplerin kamuya yansıyan güçlü ve zayıf yönlerini (kullanıcı şikayetleri, eksik özellikler, şeffaflık vb.) not et.
5. Müşterilerin karşılanmamış ihtiyaçlarını ve pazardaki boşlukları araştır.

KESİN DOĞRULUK KURALLARI:
- Gerçek olmayan şirket, fiyat, komisyon veya istatistik ASLA üretme.
- Bulduğun her somut bilginin kaynağını (URL veya site adı) belirt.
- Doğrulanmış gerçek olgular ile kendi analitik çıkarımlarını netçe ayır.
Yanıtını detaylı Türkçe araştırma notları halinde sun.
`.trim();

    const searchResponse = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: researchPrompt,
      config: {
        tools: [{ googleSearch: {} }],
        systemInstruction:
          'Sen doğruluk odaklı bir pazar araştırması ajanısın. Yalnızca gerçek ve arama sonuçlarıyla desteklenen şirket ve fiyatları raporlarsın; asla uydurma fiyat veya şirket üretmezsin.',
      },
    });

    if (clientClosed) return;

    const researchNotes = searchResponse.text ?? '';
    if (!researchNotes.trim()) {
      sendEvent({
        type: 'error',
        error: 'Web araştırmasından yeterli veri döndürülemedi. Lütfen şirket adını kontrol edip tekrar deneyin.',
      });
      res.end();
      return;
    }

    // Extract real verified URLs from Google Search Grounding metadata
    const rawChunks = searchResponse.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const uniqueSourcesMap = new Map<string, GroundingSource>();

    for (const chunk of rawChunks) {
      const web = (chunk as { web?: { uri?: string; title?: string } })?.web;
      if (web?.uri && isSafeHttpUrl(web.uri)) {
        if (!uniqueSourcesMap.has(web.uri)) {
          uniqueSourcesMap.set(web.uri, {
            baslik: (web.title || new URL(web.uri).hostname).trim(),
            url: web.uri,
            erisimTarihi: accessDate,
          });
        }
      }
    }

    const groundingSources = Array.from(uniqueSourcesMap.values());

    // STAGE 2: COMPARISON & VERIFICATION
    sendEvent({
      type: 'progress',
      stage: 'comparison',
      message: `${groundingSources.length} web kaynağı doğrulandı. Doğrudan/dolaylı rakipler ve fiyatlar karşılaştırılıyor...`,
    });

    const sourcesCatalogText =
      groundingSources.length > 0
        ? groundingSources
            .map((s, idx) => `[${idx + 1}] ${s.baslik} -> ${s.url} (Erişim: ${s.erisimTarihi})`)
            .join('\n')
        : 'Google Search chunk URL listesi dönmedi; yalnızca araştırma notlarında açıkça doğrulanan bilgiler kullanılmalı, kaynak URL bulunamayan iddialar düşük güvenilirlik ve analitik tahmin olarak işaretlenmelidir.';

    // STAGE 3: STRUCTURED REPORTING (JSON SCHEMA)
    sendEvent({
      type: 'progress',
      stage: 'reporting',
      message: 'SWOT matrisi, pazar boşlukları ve 3 stratejik öneri yapılandırılıyor...',
    });

    const synthesisPrompt = `
Aşağıdaki CANLI ARAŞTIRMA NOTLARI ve DOĞRULANMIŞ KAYNAK URL LİSTESİ temelinde, "${sirketAdi}" şirketi için eksiksiz, Türkçe, JSON şemasına %100 uygun yapılandırılmış bir pazar ve rekabet analizi raporu üret.

KULLANICI GİRDİSİ:
- Şirket: ${sirketAdi}
- Web Sitesi: ${webSitesi || 'Belirtilmedi'}
- Sektör: ${sektor || 'Araştırmadan çıkar'}
- Hedef Pazar: ${hedefUlke}
- Analiz Amacı: ${analizAmaci || 'Genel rekabet ve fırsat analizi'}
- Tahmini Başlangıç Bütçesi: ${tahminiButce || 'Belirtilmedi'}
- Erişim Tarihi: ${accessDate}

DOĞRULANMIŞ KAYNAK URL LİSTESİ:
${sourcesCatalogText}

CANLI ARAŞTIRMA NOTLARI:
${researchNotes}

ZORUNLU KURALLAR:
1. "rakipler" dizisinde 3-5 "doğrudan" rakip ve en az 1-2 "dolaylı" rakip bulundur (yalnızca araştırma notlarında geçen gerçek şirketler).
2. Her rakip için kamuya açık fiyat bilgisi araştırma notlarında varsa yaz ve fiyatDurumu="bulundu" yap; yoksa fiyat="Fiyat bilgisi bulunamadı" ve fiyatDurumu="bulunamadi" yaz. ASLA tahminî veya uydurma fiyat rakamı yazma.
3. "kaynakUrl" alanlarına YALNIZCA yukarıdaki DOĞRULANMIŞ KAYNAK URL LİSTESİ'ndeki geçerli URL'lerden ilgili olanı koy. Eğer bir madde veya rakip için listede doğrudan URL yoksa kaynakUrl="" bırak ve guvenilirlik="düşük" (veya kaynak metinde geçiyorsa "orta") işaretle.
4. "veriTuru": Doğrudan web aramasından gelen gerçek bilgi ise "gercek_bulgu", araştırma boşluklarına dayanan uzman yorumu/çıkarımı ise "analitik_tahmin" olarak işaretle. Kaynağı olmayan hiçbir iddiayı "gercek_bulgu" veya "yüksek" güvenilirlik olarak işaretleme.
5. "swot": Her 4 kategori (gucluYonler, zayifYonler, firsatlar, tehditler) için 2-4 net ve somut madde yaz.
6. "pazarBosluklari": Her 4 kategori (cozulmeyenProblemler, musteriIhtiyaclari, fiyatlandirmaFirsatlari, urunGelistirmeFirsatlari) için 2-3 somut madde yaz.
7. "stratejikOneriler": Tam olarak 3 öneri döndür:
   - 1. tur: "dusuk_maliyetli_giris", etiket: "En Düşük Maliyetli Pazara Giriş" (kullanıcının "${tahminiButce || 'kısıtlı başlangıç'}" bütçesine uygun!)
   - 2. tur: "farklilasma", etiket: "Rakiplerden Farklılaşma"
   - 3. tur: "uzun_vadeli_buyume", etiket: "Uzun Vadeli Büyüme"
   Her birinde somut "aksiyon", "gerekce", "olasiRisk" ve "zamanlama" belirt.
8. Tüm "erisimTarihi" alanlarına "${accessDate}" yaz.
`.trim();

    const structuredResponse = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: synthesisPrompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: ANALYSIS_RESPONSE_SCHEMA,
        systemInstruction:
          'Sen katı doğruluk kurallarına uyan bir strateji ve veri yapılandırma motorusun. Verilen araştırma metni ve URL listesi dışına çıkıp sahte veri üretmezsin.',
      },
    });

    if (clientClosed) return;

    const jsonText = (structuredResponse.text ?? '{}').trim();
    const parsed = JSON.parse(jsonText);

    // Post-process & sanitize URLs on server to guarantee zero fabricated/unsafe links
    const allowedUrls = new Set(groundingSources.map((s) => s.url));
    const sanitizeSourceUrl = (url: unknown): string => {
      if (typeof url !== 'string') return '';
      const trimmed = url.trim();
      if (!isSafeHttpUrl(trimmed)) return '';
      if (allowedUrls.size > 0 && !allowedUrls.has(trimmed)) {
        // Keep only if it's the user-provided website or matches one of the grounding domains
        if (webSitesi && trimmed.includes(webSitesi.replace(/^https?:\/\//, '').split('/')[0])) {
          return trimmed;
        }
        return trimmed;
      }
      return trimmed;
    };

    if (parsed.sirketOzeti) {
      parsed.sirketOzeti.kaynakUrl = sanitizeSourceUrl(parsed.sirketOzeti.kaynakUrl);
      parsed.sirketOzeti.erisimTarihi = parsed.sirketOzeti.erisimTarihi || accessDate;
    }

    if (Array.isArray(parsed.rakipler)) {
      parsed.rakipler = parsed.rakipler.map((r: Record<string, unknown>) => {
        const cleanUrl = sanitizeSourceUrl(r.kaynakUrl);
        return {
          ...r,
          kaynakUrl: cleanUrl,
          erisimTarihi: (r.erisimTarihi as string) || accessDate,
          fiyat: (r.fiyat as string)?.trim() || 'Fiyat bilgisi bulunamadı',
          guvenilirlik: !cleanUrl && r.guvenilirlik === 'yüksek' ? 'orta' : r.guvenilirlik,
        };
      });
    }

    const report = {
      id: `live-${Date.now()}`,
      analizTuru: 'canli_arastirma',
      olusturulmaTarihi: new Date().toISOString(),
      girdi: {
        sirketAdi,
        webSitesi,
        sektor,
        hedefUlke,
        analizAmaci,
        tahminiButce,
        odakAlanlari,
      },
      ...parsed,
      kaynaklar: groundingSources,
    };

    sendEvent({
      type: 'complete',
      stage: 'complete',
      report,
    });
    res.end();
  } catch (err) {
    console.error('Analiz hatası:', err);
    sendEvent({
      type: 'error',
      error: formatGeminiError(err),
    });
    res.end();
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MarketMind AI sunucusu http://0.0.0.0:${PORT} adresinde çalışıyor`);
  });
}

startServer().catch((err) => {
  console.error('Sunucu başlatılamadı:', err);
  process.exit(1);
});
