export type NavSection =
  | 'overview'
  | 'new-analysis'
  | 'competitors'
  | 'swot'
  | 'opportunities'
  | 'reports'
  | 'settings';

export type ReliabilityLevel = 'yüksek' | 'orta' | 'düşük';
export type CompetitorCategory = 'doğrudan' | 'dolaylı';
export type DataNature = 'gercek_bulgu' | 'analitik_tahmin';
export type PipelineStage = 'idle' | 'research' | 'comparison' | 'reporting' | 'complete' | 'error';

export interface AnalysisInput {
  sirketAdi: string;
  webSitesi?: string;
  sektor?: string;
  hedefUlke?: string;
  analizAmaci?: string;
  tahminiButce?: string;
  odakAlanlari?: string[];
}

export interface UserSettings {
  defaultCountry: string;
  defaultBudget: string;
  defaultFocusAreas: string[];
}

export interface GroundingSource {
  baslik: string;
  url: string;
  erisimTarihi: string;
}

export interface CompanySummary {
  sirketAdi: string;
  webSitesi: string;
  sektor: string;
  hedefPazar: string;
  isModeli: string;
  kisaDegerlendirme: string;
  guvenilirlik: ReliabilityLevel;
  veriTuru: DataNature;
  kaynakUrl: string;
  erisimTarihi: string;
}

export interface CompetitorItem {
  rakipAdi: string;
  kategori: CompetitorCategory;
  urunVeyaHizmet: string;
  fiyat: string;
  fiyatDurumu: 'bulundu' | 'bulunamadi';
  gucluYon: string;
  zayifYon: string;
  kaynakUrl: string;
  kaynakBaslik: string;
  erisimTarihi: string;
  guvenilirlik: ReliabilityLevel;
  veriTuru: DataNature;
  veriNotu: string;
}

export interface SwotEntry {
  madde: string;
  aciklama: string;
  veriTuru: DataNature;
  guvenilirlik: ReliabilityLevel;
  kaynakUrl: string;
  erisimTarihi: string;
}

export interface SwotAnalysis {
  gucluYonler: SwotEntry[];
  zayifYonler: SwotEntry[];
  firsatlar: SwotEntry[];
  tehditler: SwotEntry[];
}

export interface MarketGapItem {
  baslik: string;
  detay: string;
  veriTuru: DataNature;
  guvenilirlik: ReliabilityLevel;
  kaynakUrl: string;
  erisimTarihi: string;
}

export interface MarketGaps {
  cozulmeyenProblemler: MarketGapItem[];
  musteriIhtiyaclari: MarketGapItem[];
  fiyatlandirmaFirsatlari: MarketGapItem[];
  urunGelistirmeFirsatlari: MarketGapItem[];
}

export interface StrategicRecommendation {
  tur: 'dusuk_maliyetli_giris' | 'farklilasma' | 'uzun_vadeli_buyume';
  etiket: string;
  baslik: string;
  aksiyon: string;
  gerekce: string;
  olasiRisk: string;
  zamanlama: string;
}

export interface AnalysisReport {
  id: string;
  analizTuru: 'canli_arastirma' | 'demo';
  olusturulmaTarihi: string;
  etiketler?: string[];
  girdi: AnalysisInput;
  sirketOzeti: CompanySummary;
  rakipler: CompetitorItem[];
  swot: SwotAnalysis;
  pazarBosluklari: MarketGaps;
  stratejikOneriler: StrategicRecommendation[];
  kaynaklar: GroundingSource[];
  arastirmaNotu: string;
}

export interface IntegrationStatus {
  googleSheetsConfigured: boolean;
  googleSheetsReason: string;
}

export interface SparklinePoint {
  tarih: string;
  deger: number;
  not?: string;
}

export interface MarketIndicatorMetric {
  id: 'competitor_sentiment' | 'average_pricing' | 'market_health';
  baslik: string;
  altEtiket: string;
  degerEtiketi: string;
  degisimYuzde: number;
  degisimEtiketi: string;
  yon: 'yukselis' | 'dusus' | 'yatay';
  aciklama: string;
  birim: string;
  veriTuru: DataNature;
  guvenilirlik: ReliabilityLevel;
  seri30Gun: SparklinePoint[];
}

export interface MarketIndicatorsResponse {
  sirketAdi: string;
  sektor: string;
  hedefPazar: string;
  guncellenmeTarihi: string;
  ozetNot: string;
  metrikler: MarketIndicatorMetric[];
  kaynaklar: GroundingSource[];
}
