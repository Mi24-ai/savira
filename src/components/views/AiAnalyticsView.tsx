import { useState } from 'react';
import { AlertTriangle, BrainCircuit, Sparkles } from 'lucide-react';
import { api } from '../../lib/api';
import { formatIDR, formatNumber } from '../../shared/analytics';
import { Mascot } from '../Mascot';
import type {
  AnomalyItem,
  GeminiAnalysisResponse,
  RecommendationItem,
  RecommendationStatus,
} from '../../shared/types';

interface AiAnalyticsViewProps {
  totalEntries: number;
  anomalies: AnomalyItem[];
  recommendations: RecommendationItem[];
  isDemo: boolean;
  onRefresh: () => Promise<void>;
}

const STATUS_OPTIONS: RecommendationStatus[] = ['Pending', 'In Progress', 'Completed'];

export function AiAnalyticsView({
  totalEntries,
  anomalies,
  recommendations,
  isDemo,
  onRefresh,
}: AiAnalyticsViewProps) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<GeminiAnalysisResponse | null>(null);

  const handleStatusChange = async (id: string, status: RecommendationStatus) => {
    setUpdatingId(id);
    try {
      await api.updateRecommendationStatus(id, status);
      await onRefresh();
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRunGemini = async () => {
    setAiError(null);
    setAiLoading(true);
    try {
      const res = await api.runGeminiAnalysis();
      setAiSummary(res.analysis);
      await onRefresh();
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Gagal menjalankan analisis AI lanjutan. Analisis statistik lokal tetap tersedia.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const hasEnoughData = totalEntries >= 3;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-muted">
            Mesin Analisis & Rekomendasi {isDemo ? '· Demo Data' : ''}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-navy tracking-tight">
            AI Analytics & Smart Recommendation
          </h1>
        </div>

        <button
          type="button"
          onClick={handleRunGemini}
          disabled={aiLoading || !hasEnoughData}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-navy rounded-lg hover:bg-azure transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap self-start sm:self-auto"
        >
          <Sparkles className="w-4 h-4 text-gold" />
          {aiLoading ? 'Menganalisis dengan AI...' : 'Jalankan Analisis AI Mendalam'}
        </button>
      </div>

      {/* Transparency banner explaining statistical + Gemini hybrid engine */}
      <div className="bg-ice-soft border border-ice-line rounded-xl px-5 py-3.5 text-xs text-navy leading-relaxed">
        <strong>Transparansi Metode:</strong> Deteksi anomali dan rekomendasi dasar berjalan
        langsung dengan algoritma statistik lokal (<em>rolling baseline</em>, <em>z-score</em>, dan
        aturan efisiensi industri). Tombol <em>Jalankan Analisis AI Mendalam</em> menggunakan model
        bahasa Gemini di server untuk sintesis naratif tambahan.
      </div>

      {aiError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800"
        >
          {aiError}
        </div>
      )}

      {aiSummary && (
        <div className="bg-navy text-white rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs text-ice">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <BrainCircuit className="w-4 h-4 text-gold" />
              Ringkasan Analisis AI Terbaru
            </span>
            <span>Model: {aiSummary.model}</span>
          </div>
          <p className="text-sm leading-relaxed text-white/95">{aiSummary.summary}</p>
        </div>
      )}

      {/* 1. AI Waste Detection */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-navy">
            1. AI Waste Detection ({anomalies.length})
          </h2>
          <span className="text-xs text-muted">Metode: Rolling Baseline + Z-Score</span>
        </div>

        {!hasEnoughData || anomalies.length === 0 ? (
          <div className="bg-white border border-line shadow-card rounded-2xl p-8 text-center">
            <Mascot className="w-28 mx-auto" />
            <p className="mt-3 text-sm font-semibold text-navy">
              {!hasEnoughData
                ? 'Analisis Masih Membutuhkan Data Tambahan'
                : 'Tidak Ada Anomali Signifikan Terdeteksi'}
            </p>
            <p className="mt-1 text-xs text-muted">
              {!hasEnoughData
                ? 'Tambahkan minimal 5 hari data operasional agar deteksi anomali statistik dapat berjalan akurat.'
                : 'Seluruh konsumsi sumber daya berada dalam kisaran baseline dan target operasional.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {anomalies.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-line shadow-card rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-navy">
                      <AlertTriangle
                        className={`w-3.5 h-3.5 ${
                          item.severity === 'Tinggi'
                            ? 'text-danger'
                            : item.severity === 'Sedang'
                            ? 'text-warn'
                            : 'text-azure'
                        }`}
                      />
                      {item.resourceType === 'energy'
                        ? 'Energi Listrik'
                        : item.resourceType === 'water'
                        ? 'Air Bersih'
                        : 'Bahan Baku'}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-muted">{item.date}</span>
                    </span>
                    <span
                      className={`font-semibold ${
                        item.severity === 'Tinggi'
                          ? 'text-danger'
                          : item.severity === 'Sedang'
                          ? 'text-warn'
                          : 'text-azure'
                      }`}
                    >
                      Anomali {item.severity}
                    </span>
                  </div>

                  <h3 className="mt-2.5 text-sm font-semibold text-navy">{item.title}</h3>
                  <p className="mt-1.5 text-xs text-muted leading-relaxed">
                    <strong>Kemungkinan penyebab:</strong> {item.probableCause}
                  </p>
                  <p className="mt-1.5 text-xs text-ink leading-relaxed">
                    <strong>Saran tindakan:</strong> {item.suggestedAction}
                  </p>
                </div>

                <div className="pt-3 border-t border-line-soft grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <p className="text-muted">Aktual / Baseline</p>
                    <p className="font-mono font-semibold text-navy tabular-nums">
                      {formatNumber(item.actualValue, 1)} / {formatNumber(item.baselineValue, 1)} {item.unit}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted">Deviasi (Z)</p>
                    <p className="font-mono font-semibold text-warn tabular-nums">
                      +{formatNumber(item.deviationPct, 1)}% ({item.zScore})
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-muted">Dampak Biaya</p>
                    <p className="font-mono font-semibold text-navy tabular-nums">
                      {formatIDR(item.potentialCostImpactIdr)}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 2. Smart Recommendation */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-navy">
            2. AI Smart Recommendation ({recommendations.length})
          </h2>
          <span className="text-xs text-muted">
            Ubah status tindakan untuk menghitung estimasi penghematan terealisasi
          </span>
        </div>

        {recommendations.length === 0 ? (
          <div className="bg-white border border-line shadow-card rounded-2xl p-8 text-center">
            <Mascot className="w-28 mx-auto" />
            <p className="mt-3 text-sm font-semibold text-navy">
              Belum Ada Rekomendasi yang Didukung Data
            </p>
            <p className="mt-1 text-xs text-muted">
              SAVIRA tidak menampilkan saran tanpa bukti data. Tambahkan data operasional harian
              terlebih dahulu agar mesin rekomendasi dapat bekerja.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {recommendations.map((rec) => (
              <article
                key={rec.id}
                className="bg-white border border-line shadow-card rounded-2xl p-6 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="font-semibold text-azure">
                        {rec.resourceType === 'energy'
                          ? 'Energi'
                          : rec.resourceType === 'water'
                          ? 'Air'
                          : 'Bahan Baku'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          rec.priority === 'Tinggi'
                            ? 'font-semibold text-danger'
                            : 'font-semibold text-warn'
                        }
                      >
                        Prioritas {rec.priority}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {rec.source === 'gemini-ai' ? 'Gemini AI' : 'Analisis Berbasis Aturan'}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-navy">{rec.title}</h3>
                    <p className="mt-2 text-sm text-muted leading-relaxed">
                      <strong className="text-ink">Masalah ditemukan:</strong> {rec.problemDetected}
                    </p>
                    <p className="mt-1.5 text-sm text-ink leading-relaxed">
                      <strong>Rekomendasi tindakan:</strong> {rec.recommendedAction}
                    </p>
                    <p className="mt-1.5 text-xs text-muted font-mono">
                      Data pendukung: {rec.supportingData}
                    </p>
                  </div>

                  <div className="lg:text-right shrink-0 space-y-3">
                    <div>
                      <p className="text-xs text-muted">Estimasi Penghematan</p>
                      <p className="font-display text-xl font-bold text-azure tabular-nums">
                        {formatIDR(rec.estimatedSavingsIdrPerMonth)}
                        <span className="text-xs font-normal text-muted">/bln</span>
                      </p>
                      <p className="text-xs text-muted tabular-nums">
                        {rec.estimatedResourceReduction}
                      </p>
                    </div>

                    <div
                      role="group"
                      aria-label={`Status untuk ${rec.title}`}
                      className="inline-flex items-center gap-1 p-1 bg-panel rounded-lg"
                    >
                      {STATUS_OPTIONS.map((status) => (
                        <button
                          key={status}
                          type="button"
                          disabled={updatingId === rec.id}
                          onClick={() => handleStatusChange(rec.id, status)}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                            rec.status === status
                              ? status === 'Completed'
                                ? 'bg-azure text-white'
                                : 'bg-navy text-white shadow-xs'
                              : 'text-muted hover:text-navy'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
