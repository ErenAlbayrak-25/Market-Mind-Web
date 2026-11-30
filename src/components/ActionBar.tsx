import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  MessageSquareText,
  X,
} from 'lucide-react';
import type {
  AnalysisReport,
  IntegrationStatus,
  StrategicRecommendation,
} from '../types/analysis.ts';
import {
  buildCompetitorsTsv,
  buildGoogleCalendarUrl,
  buildWhatsAppSummary,
  copyToClipboard,
  downloadCompetitorsCsv,
} from '../utils/exportUtils.ts';

interface ActionBarProps {
  report: AnalysisReport;
  preselectedRec?: StrategicRecommendation | null;
  onClearPreselectedRec?: () => void;
}

function getDefaultTomorrowIso(): string {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  d.setHours(10, 0, 0, 0);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T10:00`;
}

export function ActionBar({
  report,
  preselectedRec,
  onClearPreselectedRec,
}: ActionBarProps) {
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [sheetsModalOpen, setSheetsModalOpen] = useState(false);
  const [whatsappCopied, setWhatsappCopied] = useState(false);
  const [tsvCopied, setTsvCopied] = useState(false);
  const [csvDownloaded, setCsvDownloaded] = useState(false);

  const [selectedRecIndex, setSelectedRecIndex] = useState(0);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [eventStartIso, setEventStartIso] = useState(getDefaultTomorrowIso);
  const [eventDuration, setEventDuration] = useState(60);

  const [integrationStatus, setIntegrationStatus] = useState<IntegrationStatus>({
    googleSheetsConfigured: false,
    googleSheetsReason:
      'Google Sheets OAuth bağlantısı bu çalışma ortamında yapılandırılmamış. CSV indirip Google Sheets’e aktarabilirsiniz.',
  });

  useEffect(() => {
    fetch('/api/integrations/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.googleSheetsConfigured === 'boolean') {
          setIntegrationStatus(data);
        }
      })
      .catch(() => {
        // Keep honest default unconfigured state
      });
  }, []);

  const populateCalendarFields = (rec: StrategicRecommendation | undefined) => {
    if (!rec) return;
    setEventTitle(`[MarketMind] ${report.sirketOzeti.sirketAdi}: ${rec.baslik}`);
    setEventDescription(
      [
        `Strateji Türü: ${rec.etiket}`,
        `Zamanlama: ${rec.zamanlama}`,
        ``,
        `Önerilen Eylem:`,
        rec.aksiyon,
        ``,
        `Gerekçe:`,
        rec.gerekce,
        ``,
        `Olası Risk:`,
        rec.olasiRisk,
      ].join('\n'),
    );
  };

  useEffect(() => {
    if (preselectedRec) {
      const idx = report.stratejikOneriler.findIndex((r) => r.baslik === preselectedRec.baslik);
      setSelectedRecIndex(idx >= 0 ? idx : 0);
      populateCalendarFields(preselectedRec);
      setCalendarModalOpen(true);
    }
  }, [preselectedRec, report]);

  const openCalendarModal = () => {
    const rec = report.stratejikOneriler[selectedRecIndex] || report.stratejikOneriler[0];
    populateCalendarFields(rec);
    setCalendarModalOpen(true);
  };

  const handleRecSelectionChange = (index: number) => {
    setSelectedRecIndex(index);
    populateCalendarFields(report.stratejikOneriler[index]);
  };

  const handleCopyWhatsApp = async () => {
    const text = buildWhatsAppSummary(report);
    const ok = await copyToClipboard(text);
    if (ok) {
      setWhatsappCopied(true);
      window.setTimeout(() => setWhatsappCopied(false), 3000);
    }
  };

  const handleDownloadCsv = () => {
    downloadCompetitorsCsv(report);
    setCsvDownloaded(true);
    window.setTimeout(() => setCsvDownloaded(false), 3000);
  };

  const handleCopyTsvForSheets = async () => {
    const tsv = buildCompetitorsTsv(report);
    const ok = await copyToClipboard(tsv);
    if (ok) {
      setTsvCopied(true);
      window.setTimeout(() => setTsvCopied(false), 3000);
    }
  };

  const calendarDraftUrl = buildGoogleCalendarUrl({
    title: eventTitle || `${report.sirketOzeti.sirketAdi} Strateji Aksiyonu`,
    description: eventDescription,
    startDateIso: eventStartIso,
    durationMinutes: eventDuration,
  });

  return (
    <>
      <section
        aria-label="Rapor Dışa Aktarım ve Aksiyonlar"
        className="bg-[#0B1528] dark:bg-[#1E293B] text-white border border-slate-800 dark:border-slate-700/80 shadow-sm rounded-xl p-5 sm:p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-white">
              Raporu Dışa Aktar ve Aksiyon Al
            </h3>
            <p className="text-xs text-slate-300 dark:text-slate-400 mt-1">
              Stratejik aksiyonları takviminize ekleyin, rakip tablosunu CSV olarak indirin veya WhatsApp özetini paylaşın.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={openCalendarModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Google Takvim’de Etkinlik Taslağı Oluştur</span>
            </button>

            <button
              type="button"
              onClick={() => setSheetsModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-100 bg-slate-800 dark:bg-slate-900/80 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>CSV indir / Google Sheets’e aktar</span>
            </button>

            <button
              type="button"
              onClick={handleCopyWhatsApp}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                whatsappCopied
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : 'bg-white text-[#0F172A] border-white hover:bg-slate-100'
              }`}
            >
              {whatsappCopied ? (
                <>
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>WhatsApp Özeti Kopyalandı</span>
                </>
              ) : (
                <>
                  <MessageSquareText className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>WhatsApp Özetini Kopyala</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Google Calendar Draft Modal */}
      {calendarModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gcal-modal-title"
        >
          <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700 rounded-xl w-full max-w-xl p-5 sm:p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-700/70">
              <div>
                <h4
                  id="gcal-modal-title"
                  className="text-base font-bold text-[#0F172A] dark:text-slate-50"
                >
                  Google Takvim’de Etkinlik Taslağı Oluştur
                </h4>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                  Stratejik öneriyi seçin, detayları kontrol edin ve Google Takvim taslağını açın.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCalendarModalOpen(false);
                  onClearPreselectedRec?.();
                }}
                className="p-1.5 text-slate-400 hover:text-[#0F172A] dark:hover:text-white rounded-md"
                aria-label="Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="gcal-strategy-select"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1"
                >
                  Eylem Seçimi (Stratejik Öneriler)
                </label>
                <select
                  id="gcal-strategy-select"
                  value={selectedRecIndex}
                  onChange={(e) => handleRecSelectionChange(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                >
                  {report.stratejikOneriler.map((rec, idx) => (
                    <option key={`${rec.tur}-${idx}`} value={idx}>
                      {rec.etiket} — {rec.baslik}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="gcal-title"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1"
                >
                  Etkinlik Başlığı
                </label>
                <input
                  id="gcal-title"
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900/60 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="gcal-start"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1"
                  >
                    Başlangıç Tarih & Saat
                  </label>
                  <input
                    id="gcal-start"
                    type="datetime-local"
                    value={eventStartIso}
                    onChange={(e) => setEventStartIso(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900/60 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-slate-100 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="gcal-duration"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1"
                  >
                    Süre
                  </label>
                  <select
                    id="gcal-duration"
                    value={eventDuration}
                    onChange={(e) => setEventDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900/60 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    <option value={30}>30 dakika</option>
                    <option value={60}>60 dakika</option>
                    <option value={90}>90 dakika</option>
                    <option value={120}>2 saat</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="gcal-details"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1"
                >
                  Etkinlik Açıklaması
                </label>
                <textarea
                  id="gcal-details"
                  rows={5}
                  value={eventDescription}
                  onChange={(e) => setEventDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900/60 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-slate-200 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCalendarModalOpen(false);
                  onClearPreselectedRec?.();
                }}
                className="px-4 py-2 text-xs font-medium text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg"
              >
                Vazgeç
              </button>
              <a
                href={calendarDraftUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors"
              >
                <span>Google Takvim Taslağını Aç</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* CSV & Google Sheets Modal */}
      {sheetsModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sheets-modal-title"
        >
          <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-slate-700 rounded-xl w-full max-w-lg p-5 sm:p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-700/70">
              <div>
                <h4
                  id="sheets-modal-title"
                  className="text-base font-bold text-[#0F172A] dark:text-slate-50"
                >
                  CSV İndir / Google Sheets’e Aktar
                </h4>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                  Rakip analiz tablosu ({report.rakipler.length} kayıt) Türkçe karakter uyumlu UTF-8 BOM biçiminde hazırlanır.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheetsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-[#0F172A] dark:hover:text-white rounded-md"
                aria-label="Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="border border-[#E2E8F0] dark:border-slate-700 rounded-lg p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                      1. CSV Dosyası Olarak İndir
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                      Excel ve Google Sheets için UTF-8 (Türkçe ç, ğ, ı, ö, ş, ü destekli)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadCsv}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg shrink-0"
                  >
                    {csvDownloaded ? (
                      <>
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>İndirildi</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5 shrink-0" />
                        <span>CSV İndir</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="border border-[#E2E8F0] dark:border-slate-700 rounded-lg p-4 bg-[#F8FAFC] dark:bg-slate-800/60 space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                      2. Google Sheets’e Aktarım Seçenekleri
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-slate-300 mt-1 leading-relaxed">
                      {integrationStatus.googleSheetsReason}
                    </p>
                  </div>
                </div>

                <div className="text-xs text-[#64748B] dark:text-slate-300 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-slate-700 rounded-lg p-3 space-y-1.5">
                  <p className="font-semibold text-[#0F172A] dark:text-slate-100">
                    Google Sheets’e Hızlı Yükleme Adımları:
                  </p>
                  <p>
                    • Yukarıdan <strong>CSV İndir</strong> butonuna basın, ardından{' '}
                    <strong>Yeni Google E-Tablo Aç</strong> bağlantısından{' '}
                    <em>Dosya &gt; İçe Aktar &gt; Yükle</em> ile CSV dosyasını seçin.
                  </p>
                  <p>
                    • Veya aşağıdaki <strong>Tablo Verisini Kopyala</strong> butonuna basıp yeni bir Google Sheet hücresine <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded">Ctrl+V</code> ile doğrudan yapıştırın.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyTsvForSheets}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F172A] dark:text-slate-100 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
                  >
                    {tsvCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>Tablo Panoya Kopyalandı</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span>Tablo Verisini Kopyala</span>
                      </>
                    )}
                  </button>

                  <a
                    href="https://sheets.new"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#2563EB] dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-950/80 rounded-lg"
                  >
                    <span>Yeni Google E-Tablo Aç (sheets.new)</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
