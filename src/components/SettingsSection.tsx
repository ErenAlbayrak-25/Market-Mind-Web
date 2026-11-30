import { useEffect, useState, type FormEvent } from 'react';
import { Check, Moon, RotateCcw, ShieldCheck, Sun } from 'lucide-react';
import type { IntegrationStatus, UserSettings } from '../types/analysis.ts';

interface SettingsSectionProps {
  isDark: boolean;
  onToggleTheme: () => void;
  settings: UserSettings;
  onSaveSettings: (next: UserSettings) => void;
  onResetSessionReports: () => void;
  reportsCount: number;
}

const FOCUS_OPTIONS = [
  'Fiyatlandırma Stratejisi',
  'SWOT Analizi',
  'Rakip Konumlandırma',
  'Müşteri Yorumları',
] as const;

export function SettingsSection({
  isDark,
  onToggleTheme,
  settings,
  onSaveSettings,
  onResetSessionReports,
  reportsCount,
}: SettingsSectionProps) {
  const [defaultCountry, setDefaultCountry] = useState(settings.defaultCountry);
  const [defaultBudget, setDefaultBudget] = useState(settings.defaultBudget);
  const [defaultFocusAreas, setDefaultFocusAreas] = useState<string[]>(settings.defaultFocusAreas);
  const [savedNotice, setSavedNotice] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const [integrationStatus, setIntegrationStatus] = useState<IntegrationStatus>({
    googleSheetsConfigured: false,
    googleSheetsReason: 'Kontrol ediliyor...',
  });

  useEffect(() => {
    fetch('/api/integrations/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.googleSheetsConfigured === 'boolean') {
          setIntegrationStatus(data);
        }
      })
      .catch(() => {
        setIntegrationStatus({
          googleSheetsConfigured: false,
          googleSheetsReason: 'Google Sheets OAuth bağlantısı bu ortamda yapılandırılmamış.',
        });
      });
  }, []);

  const toggleFocus = (area: string) => {
    setDefaultFocusAreas((prev) =>
      prev.includes(area) ? prev.filter((item) => item !== area) : [...prev, area],
    );
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      defaultCountry: defaultCountry.trim() || 'Türkiye',
      defaultBudget: defaultBudget.trim(),
      defaultFocusAreas,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleReset = () => {
    onResetSessionReports();
    setResetDone(true);
    window.setTimeout(() => setResetDone(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-lg font-semibold text-[#0F172A] dark:text-slate-50">
          Çalışma Alanı Ayarları
        </h2>
        <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
          Görünüm temasını, varsayılan analiz parametrelerini ve oturum verilerini yönetin.
        </p>
      </div>

      {/* Appearance / Theme */}
      <section className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-[#0F172A] dark:text-slate-50">
              Görünüm ve Tema
            </h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              Açık (#F8FAFC) veya Koyu (#0B1120) arayüz teması arasında geçiş yapın.
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0F172A] dark:text-slate-100 bg-[#F8FAFC] dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-[#E2E8F0] dark:border-slate-600 rounded-lg transition-colors self-start sm:self-auto"
          >
            {isDark ? (
              <>
                <Sun className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span>Açık Temaya Geç</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
                <span>Koyu Temaya Geç</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Default Analysis Preferences */}
      <section className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm rounded-xl p-5 sm:p-6">
        <h3 className="text-base font-semibold text-[#0F172A] dark:text-slate-50">
          Varsayılan Analiz Tercihleri
        </h3>
        <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
          Yeni analiz formunda otomatik doldurulacak hedef pazar ve odak alanlarını belirleyin.
        </p>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="settings-country"
                className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
              >
                Varsayılan Hedef Ülke / Pazar
              </label>
              <input
                id="settings-country"
                type="text"
                value={defaultCountry}
                onChange={(e) => setDefaultCountry(e.target.value)}
                placeholder="Türkiye"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900/60 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <div>
              <label
                htmlFor="settings-budget"
                className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
              >
                Varsayılan Bütçe Aralığı
              </label>
              <input
                id="settings-budget"
                type="text"
                value={defaultBudget}
                onChange={(e) => setDefaultBudget(e.target.value)}
                placeholder="Örn: 250.000 TL"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900/60 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-2">
              Varsayılan Odak Alanları
            </p>
            <div className="flex flex-wrap gap-2">
              {FOCUS_OPTIONS.map((area) => {
                const selected = defaultFocusAreas.includes(area);
                return (
                  <button
                    key={area}
                    type="button"
                    onClick={() => toggleFocus(area)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                      selected
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#0F172A] dark:text-slate-200 border-[#E2E8F0] dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:border-blue-300'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                    <span>{area}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            {savedNotice && (
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Tercihler kaydedildi
              </span>
            )}
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors"
            >
              Tercihleri Kaydet
            </button>
          </div>
        </form>
      </section>

      {/* Integration & Session Data */}
      <section className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700/80 shadow-sm rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <span className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-base font-semibold text-[#0F172A] dark:text-slate-50">
              Entegrasyon ve Oturum Verisi
            </h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1 leading-relaxed">
              {integrationStatus.googleSheetsReason}
            </p>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
            Oturumda saklanan toplam rapor: <strong className="text-[#0F172A] dark:text-slate-100">{reportsCount}</strong>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 border border-rose-200 dark:border-rose-900 rounded-lg transition-colors self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{resetDone ? 'Örnek Raporlara Sıfırlandı' : 'Oturum Geçmişini Sıfırla'}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
