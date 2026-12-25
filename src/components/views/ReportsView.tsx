import { useState } from 'react';
import { Download, FileSpreadsheet, FileText, Plus } from 'lucide-react';
import { api } from '../../lib/api';
import { downloadTextFile, exportDashboardPdf } from '../../lib/exportUtils';
import { buildCsvExport, formatIDR } from '../../shared/analytics';
import type { DashboardPayload, PeriodFilter, ReportRecord, ResourceEntry } from '../../shared/types';

interface ReportsViewProps {
  dashboard: DashboardPayload;
  entries: ResourceEntry[];
  reports: ReportRecord[];
  onRefresh: () => Promise<void>;
}

export function ReportsView({ dashboard, entries, reports, onRefresh }: ReportsViewProps) {
  const [title, setTitle] = useState(
    `Laporan Efisiensi ${dashboard.business.name} (${new Date().toLocaleDateString('id-ID', {
      month: 'long',
      year: 'numeric',
    })})`
  );
  const [period, setPeriod] = useState<PeriodFilter>('30d');
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSaveReport = async () => {
    if (title.trim().length < 3) return;
    setCreating(true);
    setMessage(null);
    try {
      await api.createReport(title.trim(), period);
      await onRefresh();
      setMessage('Snapshot laporan berhasil disimpan ke riwayat.');
    } finally {
      setCreating(false);
    }
  };

  const handleDownloadPdf = async () => {
    await exportDashboardPdf(dashboard, title.trim() || 'Laporan Optimasi SAVIRA');
    setMessage('File PDF laporan telah dibuat dan diunduh.');
  };

  const handleDownloadCsv = () => {
    const csv = buildCsvExport(entries);
    const slug = dashboard.business.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadTextFile(`SAVIRA-${slug}-data.csv`, csv, 'text/csv;charset=utf-8');
    setMessage('File CSV seluruh data konsumsi telah diunduh.');
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <p className="text-xs text-muted">Pelaporan & Ekspor Data</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-navy tracking-tight">
          Report & Export
        </h1>
      </div>

      {message && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-ice-soft border border-ice-line text-sm text-navy"
        >
          {message}
        </div>
      )}

      {/* Generator Card */}
      <div className="bg-white border border-line shadow-card rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-6">
            <label htmlFor="rep-title" className="block text-xs font-semibold text-ink mb-1.5">
              Judul Laporan
            </label>
            <input
              id="rep-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-line rounded-lg"
            />
          </div>
          <div className="lg:col-span-3">
            <label htmlFor="rep-period" className="block text-xs font-semibold text-ink mb-1.5">
              Periode Laporan
            </label>
            <select
              id="rep-period"
              value={period}
              onChange={(e) => setPeriod(e.target.value as PeriodFilter)}
              className="w-full px-3.5 py-2.5 text-sm border border-line rounded-lg bg-white"
            >
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="12m">Last 12 Months</option>
            </select>
          </div>
          <div className="lg:col-span-3">
            <button
              type="button"
              onClick={handleSaveReport}
              disabled={creating}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-navy rounded-lg hover:bg-azure transition-colors cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {creating ? 'Menyimpan...' : 'Simpan Riwayat'}
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-line-soft flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-azure rounded-lg hover:bg-azure-deep transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            Unduh Laporan PDF
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-navy bg-white border border-line rounded-lg hover:bg-ice-soft transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Unduh Data CSV ({entries.length} baris)
          </button>
        </div>
      </div>

      {/* Live Preview Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-line shadow-card rounded-xl p-5">
          <p className="text-xs text-muted">Biaya Periode Aktif</p>
          <p className="mt-1 font-display text-xl font-bold text-navy tabular-nums">
            {formatIDR(dashboard.kpis.totalCostIdr)}
          </p>
        </div>
        <div className="bg-white border border-line shadow-card rounded-xl p-5">
          <p className="text-xs text-muted">Temuan Anomali</p>
          <p className="mt-1 font-display text-xl font-bold text-warn tabular-nums">
            {dashboard.anomalies.length} kejadian
          </p>
        </div>
        <div className="bg-white border border-line shadow-card rounded-xl p-5">
          <p className="text-xs text-muted">Rekomendasi AI</p>
          <p className="mt-1 font-display text-xl font-bold text-navy tabular-nums">
            {dashboard.recommendations.length} tindakan
          </p>
        </div>
        <div className="bg-white border border-line shadow-card rounded-xl p-5">
          <p className="text-xs text-muted">Potensi Penghematan / bln</p>
          <p className="mt-1 font-display text-xl font-bold text-azure tabular-nums">
            {formatIDR(dashboard.savings.projectedSavingsIdr)}
          </p>
        </div>
      </div>

      {/* Archive Table */}
      <div className="bg-white border border-line shadow-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-line-soft">
          <h2 className="text-base font-semibold text-navy">
            Riwayat Laporan Tersimpan ({reports.length})
          </h2>
        </div>

        {reports.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">
            Belum ada laporan tersimpan. Klik Simpan Riwayat untuk mencatat snapshot periode saat ini.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-canvas border-b border-line-soft text-xs text-muted text-left">
                  <th className="py-3 px-6 font-semibold">Judul</th>
                  <th className="py-3 px-4 font-semibold">Periode</th>
                  <th className="py-3 px-4 font-semibold">Tanggal Dibuat</th>
                  <th className="py-3 px-4 font-semibold text-right">Biaya Tercatat</th>
                  <th className="py-3 px-4 font-semibold text-right">Est. Hemat</th>
                  <th className="py-3 px-6 font-semibold text-right">Unduh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {reports.map((rep) => (
                  <tr key={rep.id} className="hover:bg-canvas">
                    <td className="py-3 px-6 font-medium text-navy">{rep.title}</td>
                    <td className="py-3 px-4 text-xs text-muted uppercase">{rep.period}</td>
                    <td className="py-3 px-4 text-xs font-mono text-muted">
                      {new Date(rep.createdAt).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3 px-4 text-right text-xs font-mono tabular-nums">
                      {formatIDR(rep.summaryCostIdr)}
                    </td>
                    <td className="py-3 px-4 text-right text-xs font-mono tabular-nums text-azure">
                      {formatIDR(rep.estimatedSavingsIdr)}
                    </td>
                    <td className="py-3 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => void exportDashboardPdf(dashboard, rep.title)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-azure hover:underline cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
