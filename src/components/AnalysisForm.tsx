import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Check, Globe, Search, Sparkles } from 'lucide-react';
import type { AnalysisInput, UserSettings } from '../types/analysis.ts';

interface AnalysisFormProps {
  onSubmit: (input: AnalysisInput) => void;
  isLoading: boolean;
  compact?: boolean;
  defaultSettings?: UserSettings;
}

const FOCUS_AREAS = [
  'Fiyatlandırma Stratejisi',
  'SWOT Analizi',
  'Rakip Konumlandırma',
  'Müşteri Yorumları',
] as const;

const QUICK_PRESETS: AnalysisInput[] = [
  {
    sirketAdi: 'Papara',
    webSitesi: 'https://www.papara.com',
    sektor: 'Fintech & Dijital Cüzdan',
    hedefUlke: 'Türkiye',
    analizAmaci: 'Bireysel dijital cüzdan ve kart pazarında rekabet ve fiyatlama analizi',
    tahminiButce: '500.000 TL',
    odakAlanlari: ['Fiyatlandırma Stratejisi', 'Rakip Konumlandırma'],
  },
  {
    sirketAdi: 'Insider',
    webSitesi: 'https://useinsider.com',
    sektor: 'B2B Pazarlama Otomasyonu & SaaS',
    hedefUlke: 'Türkiye ve EMEA',
    analizAmaci: 'Kurumsal SaaS müşteri deneyimi platformlarıyla rekabet karşılaştırması',
    tahminiButce: '1.500.000 TL',
    odakAlanlari: ['SWOT Analizi', 'Rakip Konumlandırma'],
  },
  {
    sirketAdi: 'Trendyol',
    webSitesi: 'https://www.trendyol.com',
    sektor: 'E-Ticaret & Pazaryeri',
    hedefUlke: 'Türkiye',
    analizAmaci: 'Pazaryeri satıcı komisyonları ve dikey e-ticaret fırsatları',
    tahminiButce: '250.000 TL',
    odakAlanlari: ['Fiyatlandırma Stratejisi', 'Müşteri Yorumları'],
  },
];

export function AnalysisForm({
  onSubmit,
  isLoading,
  compact = false,
  defaultSettings,
}: AnalysisFormProps) {
  const [sirketAdi, setSirketAdi] = useState('');
  const [webSitesi, setWebSitesi] = useState('');
  const [sektor, setSektor] = useState('');
  const [hedefUlke, setHedefUlke] = useState(defaultSettings?.defaultCountry || 'Türkiye');
  const [analizAmaci, setAnalizAmaci] = useState('');
  const [tahminiButce, setTahminiButce] = useState(defaultSettings?.defaultBudget || '');
  const [odakAlanlari, setOdakAlanlari] = useState<string[]>(
    defaultSettings?.defaultFocusAreas ?? [],
  );
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (defaultSettings) {
      setHedefUlke((prev) => (prev === 'Türkiye' || !prev ? defaultSettings.defaultCountry : prev));
      setTahminiButce((prev) => (!prev ? defaultSettings.defaultBudget : prev));
      if (defaultSettings.defaultFocusAreas.length > 0 && odakAlanlari.length === 0) {
        setOdakAlanlari(defaultSettings.defaultFocusAreas);
      }
    }
  }, [defaultSettings]);

  const toggleFocusArea = (area: string) => {
    setOdakAlanlari((prev) =>
      prev.includes(area) ? prev.filter((item) => item !== area) : [...prev, area],
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = sirketAdi.trim();
    if (!trimmedName) {
      setValidationError('Lütfen analiz başlatmak için şirket veya startup adını girin.');
      return;
    }
    setValidationError('');
    onSubmit({
      sirketAdi: trimmedName,
      webSitesi: webSitesi.trim() || undefined,
      sektor: sektor.trim() || undefined,
      hedefUlke: hedefUlke.trim() || 'Türkiye',
      analizAmaci: analizAmaci.trim() || undefined,
      tahminiButce: tahminiButce.trim() || undefined,
      odakAlanlari: odakAlanlari.length > 0 ? odakAlanlari : undefined,
    });
  };

  const applyPreset = (preset: AnalysisInput) => {
    setSirketAdi(preset.sirketAdi);
    setWebSitesi(preset.webSitesi || '');
    setSektor(preset.sektor || '');
    setHedefUlke(preset.hedefUlke || 'Türkiye');
    setAnalizAmaci(preset.analizAmaci || '');
    setTahminiButce(preset.tahminiButce || '');
    setOdakAlanlari(preset.odakAlanlari ?? []);
    setValidationError('');
  };

  return (
    <section
      aria-labelledby="analysis-form-heading"
      className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm hover:border-blue-300 dark:hover:border-blue-500/60 transition-all duration-200 rounded-xl p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-700/70">
        <div>
          <h2
            id="analysis-form-heading"
            className="text-lg font-semibold text-[#0F172A] dark:text-slate-50 text-balance"
          >
            Yeni Pazar Analizi Oluştur
          </h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
            Google Search destekli canlı web araştırması ile rakipleri, fiyatları ve fırsatları çıkarın.
          </p>
        </div>
      </div>

      {/* Quick test presets as modern pill buttons */}
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-slate-400">
        <span className="font-medium">Hızlı Doldur:</span>
        {QUICK_PRESETS.map((preset) => {
          const isSelected = sirketAdi.trim().toLowerCase() === preset.sirketAdi.toLowerCase();
          return (
            <button
              key={preset.sirketAdi}
              type="button"
              disabled={isLoading}
              onClick={() => applyPreset(preset)}
              className={`px-3.5 py-1 rounded-full border text-xs font-medium transition-all duration-150 whitespace-nowrap disabled:opacity-50 ${
                isSelected
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 border-blue-300 dark:border-blue-500/70'
                  : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#0F172A] dark:text-slate-200 border-[#E2E8F0] dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-[#2563EB] dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-500/60'
              }`}
            >
              {preset.sirketAdi}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-2' : 'md:grid-cols-2'} gap-4`}>
          {/* Şirket veya startup adı (zorunlu) */}
          <div>
            <label
              htmlFor="sirket-adi"
              className="block text-sm font-medium text-[#0F172A] dark:text-slate-200 mb-1.5"
            >
              Şirket veya Startup Adı <span className="text-rose-600 dark:text-rose-400">*</span>
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#64748B] dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="sirket-adi"
                type="text"
                required
                disabled={isLoading}
                value={sirketAdi}
                onChange={(e) => {
                  setSirketAdi(e.target.value);
                  if (validationError && e.target.value.trim()) {
                    setValidationError('');
                  }
                }}
                placeholder="Örn: Getir, Insider, Midas veya kendi girişiminiz"
                className={`w-full pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-slate-900/60 border rounded-lg text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:bg-slate-50 dark:disabled:bg-slate-800 ${
                  validationError
                    ? 'border-rose-500'
                    : 'border-[#E2E8F0] dark:border-slate-700'
                }`}
              />
            </div>
            {validationError && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                {validationError}
              </p>
            )}
          </div>

          {/* Şirketin web sitesi (isteğe bağlı) */}
          <div>
            <label
              htmlFor="web-sitesi"
              className="block text-sm font-medium text-[#0F172A] dark:text-slate-200 mb-1.5"
            >
              Şirketin Web Sitesi{' '}
              <span className="text-[#64748B] dark:text-slate-400 font-normal">(isteğe bağlı)</span>
            </label>
            <div className="relative">
              <Globe
                className="w-4 h-4 text-[#64748B] dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="web-sitesi"
                type="url"
                disabled={isLoading}
                value={webSitesi}
                onChange={(e) => setWebSitesi(e.target.value)}
                placeholder="https://www.sirketiniz.com"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-slate-900/60 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:bg-slate-50 dark:disabled:bg-slate-800"
              />
            </div>
          </div>

          {/* Sektör (isteğe bağlı) */}
          <div>
            <label
              htmlFor="sektor"
              className="block text-sm font-medium text-[#0F172A] dark:text-slate-200 mb-1.5"
            >
              Sektör{' '}
              <span className="text-[#64748B] dark:text-slate-400 font-normal">(isteğe bağlı)</span>
            </label>
            <input
              id="sektor"
              type="text"
              disabled={isLoading}
              value={sektor}
              onChange={(e) => setSektor(e.target.value)}
              placeholder="Örn: Fintech, B2B SaaS, E-Ticaret, Sağlık Teknolojisi"
              className="w-full px-3 py-2.5 text-sm bg-white dark:bg-slate-900/60 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:bg-slate-50 dark:disabled:bg-slate-800"
            />
          </div>

          {/* Hedef ülke veya pazar (varsayılan Türkiye) */}
          <div>
            <label
              htmlFor="hedef-ulke"
              className="block text-sm font-medium text-[#0F172A] dark:text-slate-200 mb-1.5"
            >
              Hedef Ülke veya Pazar{' '}
              <span className="text-[#64748B] dark:text-slate-400 font-normal">
                (varsayılan: Türkiye)
              </span>
            </label>
            <input
              id="hedef-ulke"
              type="text"
              disabled={isLoading}
              value={hedefUlke}
              onChange={(e) => setHedefUlke(e.target.value)}
              placeholder="Türkiye"
              className="w-full px-3 py-2.5 text-sm bg-white dark:bg-slate-900/60 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:bg-slate-50 dark:disabled:bg-slate-800"
            />
          </div>

          {/* Analiz amacı (isteğe bağlı) */}
          <div>
            <label
              htmlFor="analiz-amaci"
              className="block text-sm font-medium text-[#0F172A] dark:text-slate-200 mb-1.5"
            >
              Analiz Amacı{' '}
              <span className="text-[#64748B] dark:text-slate-400 font-normal">(isteğe bağlı)</span>
            </label>
            <input
              id="analiz-amaci"
              type="text"
              disabled={isLoading}
              value={analizAmaci}
              onChange={(e) => setAnalizAmaci(e.target.value)}
              placeholder="Örn: Yeni ürün fiyatlandırması veya pazara giriş stratejisi"
              className="w-full px-3 py-2.5 text-sm bg-white dark:bg-slate-900/60 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:bg-slate-50 dark:disabled:bg-slate-800"
            />
          </div>

          {/* Tahmini başlangıç bütçesi (isteğe bağlı) */}
          <div>
            <label
              htmlFor="tahmini-butce"
              className="block text-sm font-medium text-[#0F172A] dark:text-slate-200 mb-1.5"
            >
              Tahmini Başlangıç Bütçesi{' '}
              <span className="text-[#64748B] dark:text-slate-400 font-normal">(isteğe bağlı)</span>
            </label>
            <input
              id="tahmini-butce"
              type="text"
              disabled={isLoading}
              value={tahminiButce}
              onChange={(e) => setTahminiButce(e.target.value)}
              placeholder="Örn: 250.000 TL veya 20.000 USD"
              className="w-full px-3 py-2.5 text-sm bg-white dark:bg-slate-900/60 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:bg-slate-50 dark:disabled:bg-slate-800"
            />
          </div>
        </div>

        {/* Optional Focus Areas */}
        <div className="pt-1">
          <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-2">
            Analiz Odak Alanları{' '}
            <span className="text-[#64748B] dark:text-slate-400 font-normal">(isteğe bağlı çoklu seçim)</span>
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Analiz odak alanları">
            {FOCUS_AREAS.map((area) => {
              const selected = odakAlanlari.includes(area);
              return (
                <button
                  key={area}
                  type="button"
                  disabled={isLoading}
                  onClick={() => toggleFocusArea(area)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-150 whitespace-nowrap disabled:opacity-50 ${
                    selected
                      ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-xs'
                      : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#0F172A] dark:text-slate-200 border-[#E2E8F0] dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-[#2563EB] dark:hover:text-blue-400 hover:border-blue-300'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                  <span>{area}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Bulunamayan fiyatlar uydurulmaz; kaynak bağlantısı ve erişim tarihi ile sunulur.
          </p>
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 disabled:bg-blue-400 rounded-xl shadow-sm transition-all duration-200 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1E293B]"
          >
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isLoading ? 'Canlı Analiz Yürütülüyor...' : 'Canlı Pazar Analizini Başlat'}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </form>
    </section>
  );
}
