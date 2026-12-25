import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatIDR, formatNumber } from '../shared/analytics';
import type { DashboardPayload } from '../shared/types';
import { BRAND_ASSETS, BRAND_NAME } from './brand';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function exportDashboardPdf(data: DashboardPayload, reportTitle: string): Promise<void> {
  const logo = await loadImage(BRAND_ASSETS.logo);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(20, 33, 67);
  doc.rect(0, 0, pageWidth, 32, 'F');
  if (logo) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(14, 4.5, 52, 17, 2.5, 2.5, 'F');
    doc.addImage(logo, 'PNG', 17, 5.8, 46, (46 * logo.naturalHeight) / logo.naturalWidth);
  }
  doc.setFillColor(255, 175, 0);
  doc.rect(0, 32, pageWidth, 1.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  if (!logo) doc.text(BRAND_NAME, 14, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Smart Resource, Smarter Business', 14, 27.5);
  doc.setFontSize(9);
  doc.text(
    `Dibuat: ${new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })}`,
    pageWidth - 14,
    14,
    { align: 'right' }
  );
  if (data.business.isDemo) {
    doc.text('DATA SIMULASI / DEMO', pageWidth - 14, 21, { align: 'right' });
  }

  // Title & Business Meta
  doc.setTextColor(27, 34, 54);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(reportTitle, 14, 44);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(86, 96, 122);
  doc.text(
    `${data.business.name} · ${data.business.businessType} · ${data.business.industry} · ${data.business.location}`,
    14,
    51
  );
  doc.text(`Periode analisis: ${data.period.toUpperCase()}`, 14, 57);

  // KPI Summary Table
  autoTable(doc, {
    startY: 64,
    head: [['Indikator', 'Nilai', 'Keterangan']],
    body: [
      ['Total Biaya Sumber Daya', formatIDR(data.kpis.totalCostIdr), 'Energi, air, dan bahan baku'],
      ['Konsumsi Energi Listrik', `${formatNumber(data.kpis.energyKwh)} kWh`, formatIDR(data.kpis.energyCostIdr)],
      ['Konsumsi Air Bersih', `${formatNumber(data.kpis.waterM3, 2)} m³`, formatIDR(data.kpis.waterCostIdr)],
      ['Bahan Baku Masuk / Waste', `${formatNumber(data.kpis.materialKg)} kg / ${formatNumber(data.kpis.materialWasteKg)} kg`, `Efisiensi ${formatNumber(data.kpis.materialEfficiencyPct)}%`],
      ['Estimasi Penghematan / bln', formatIDR(data.savings.projectedSavingsIdr), `Terealisasi: ${formatIDR(data.savings.completedSavingsIdr)}`],
      ['Estimasi Penurunan CO₂e', `${formatNumber(data.savings.co2ReductionKg)} kg CO₂e/bln`, 'Berdasarkan faktor konversi konfigurasi'],
      ['Skor Efisiensi', `${data.kpis.efficiencyScore.overall}/100`, data.kpis.efficiencyScore.label],
    ],
    headStyles: { fillColor: [26, 93, 148] },
    styles: { fontSize: 9, cellPadding: 3 },
  });

  const afterKpiY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 125;

  // Anomalies Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(20, 33, 67);
  doc.text(`Temuan Anomali & Potensi Pemborosan (${data.anomalies.length})`, 14, afterKpiY + 10);

  autoTable(doc, {
    startY: afterKpiY + 14,
    head: [['Tanggal', 'Sumber Daya', 'Tingkat', 'Deviasi', 'Dampak Biaya']],
    body:
      data.anomalies.length > 0
        ? data.anomalies.slice(0, 8).map((a) => [
            a.date,
            a.resourceType === 'energy' ? 'Energi' : a.resourceType === 'water' ? 'Air' : 'Bahan Baku',
            a.severity,
            `+${formatNumber(a.deviationPct)}%`,
            formatIDR(a.potentialCostImpactIdr),
          ])
        : [['-', '-', '-', 'Tidak ada anomali signifikan', '-']],
    headStyles: { fillColor: [20, 33, 67] },
    styles: { fontSize: 8.5, cellPadding: 2.5 },
  });

  const afterAnomY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 185;

  // Recommendations Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(20, 33, 67);
  doc.text(`Rekomendasi Penghematan (${data.recommendations.length})`, 14, afterAnomY + 10);

  autoTable(doc, {
    startY: afterAnomY + 14,
    head: [['Rekomendasi', 'Prioritas', 'Status', 'Est. Hemat / bln']],
    body:
      data.recommendations.length > 0
        ? data.recommendations.map((r) => [
            r.title,
            r.priority,
            r.status,
            formatIDR(r.estimatedSavingsIdrPerMonth),
          ])
        : [['Belum cukup data untuk rekomendasi', '-', '-', '-']],
    headStyles: { fillColor: [26, 93, 148] },
    styles: { fontSize: 8.5, cellPadding: 2.5 },
  });

  const footerY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 240;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(86, 96, 122);
  const splitNote = doc.splitTextToSize(data.savings.assumptionsNote, pageWidth - 28);
  doc.text(splitNote, 14, Math.min(272, footerY + 10));

  const slug = data.business.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`SAVIRA-${slug}-${data.period}.pdf`);
}
