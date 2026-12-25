import type { ReactNode } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  Droplets,
  Package,
  TrendingDown,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART, CHART_TOOLTIP } from '../../lib/chartTheme';
import { formatIDR, formatNumber, formatShortIDR } from '../../shared/analytics';
import type { DashboardPayload, PeriodFilter } from '../../shared/types';
import { Blobs } from '../Blobs';
import { Mascot } from '../Mascot';
import { Sparkline } from '../Sparkline';

interface DashboardOverviewProps {
  data: DashboardPayload;
  period: PeriodFilter;
  onPeriodChange: (period: PeriodFilter) => void;
  onNavigate: (view: string) => void;
}

const PERIOD_OPTIONS: Array<{ value: PeriodFilter; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '12m', label: 'Last 12 Months' },
];

interface KpiCardProps {
  icon: LucideIcon;
  iconClass: string;
  label: string;
  value: string;
  unit?: string;
  detail: ReactNode;
  note: string;
  spark: number[];
  sparkColor: string;
}

function KpiCard({ icon: Icon, iconClass, label, value, unit, detail, note, spark, sparkColor }: KpiCardProps) {
  return (
    <div className="bg-white border border-line shadow-card rounded-xl p-5">
      <div className="flex items-center gap-3">
        <span className={`w-9 h-9 shrink-0 rounded-lg flex items-center justify-center ${iconClass}`}>
          <Icon className="w-4.5 h-4.5" />
        </span>
        <p className="text-xs font-medium text-muted">{label}</p>
      </div>
      <div className="mt-4 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-display text-2xl font-bold text-navy tabular-nums truncate">
            {value} {unit && <span className="text-sm font-medium text-muted">{unit}</span>}
          </p>
          <div className="mt-1.5">{detail}</div>
          <p className="mt-1 text-[11px] text-muted tabular-nums">{note}</p>
        </div>
        <Sparkline values={spark} color={sparkColor} />
      </div>
    </div>
  );
}

function ScoreRing({ score }: { score: number }) {
  const circumference = 2 * Math.PI * 40;
  const filled = (Math.max(0, Math.min(100, score)) / 100) * circumference;
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={`Skor ${score} dari 100`} className="w-26 h-26 shrink-0">
      <circle cx="50" cy="50" r="40" fill="none" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="9" />
      <circle
        cx="50"
        cy="50"
        r="40"
        fill="none"
        stroke={CHART.gold}
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={`${filled} ${circumference}`}
        transform="rotate(-90 50 50)"
      />
      <text x="50" y="52" textAnchor="middle" className="font-display" fontSize="26" fontWeight="700" fill="#FFFFFF">
        {score}
      </text>
      <text x="50" y="66" textAnchor="middle" fontSize="10" fill="#DCE7F1">
        / 100
      </text>
    </svg>
  );
}

export function DashboardOverview({
  data,
  period,
  onPeriodChange,
  onNavigate,
}: DashboardOverviewProps) {
  const { kpis, trends, sparklines, insights, hasData, business } = data;

  const renderDelta = (pct: number, invertGood = false) => {
    if (Math.abs(pct) < 0.05) {
      return <span className="text-xs text-muted tabular-nums">Stabil dibanding periode lalu</span>;
    }
    const isUp = pct > 0;
    const isPositiveOutcome = invertGood ? !isUp : isUp;
    const Icon = isUp ? ArrowUpRight : ArrowDownRight;
    return (
      <span
        className={`inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums ${
          isPositiveOutcome ? 'text-azure' : 'text-warn'
        }`}
      >
        <Icon className="w-3.5 h-3.5" />
        {isUp ? '+' : ''}
        {formatNumber(pct, 1)}% vs lalu
      </span>
    );
  };

  if (!hasData) {
    return (
      <div className="bg-white border border-line shadow-card rounded-2xl p-10 text-center max-w-2xl mx-auto mt-8">
        <Mascot className="w-40 mx-auto" />
        <h2 className="mt-4 font-display text-xl font-bold text-navy">
          Belum Ada Data Konsumsi Sumber Daya
        </h2>
        <p className="mt-2 text-sm text-muted leading-relaxed">
          Mulai catat konsumsi listrik, air, atau bahan baku secara manual maupun unggah file CSV
          agar SAVIRA dapat membangun grafik tren, mendeteksi anomali, dan memprediksi kebutuhan
          bisnis Anda.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('monitoring')}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-navy rounded-lg hover:bg-azure transition-colors cursor-pointer"
        >
          Tambah Data Pertama
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span>{business.industry}</span>
            <span aria-hidden="true">·</span>
            <span>{business.location}</span>
            {business.isDemo && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-azure">Demo Data / Simulasi</span>
              </>
            )}
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-navy tracking-tight">
            Ringkasan Sumber Daya Operasional
          </h1>
        </div>

        <div
          role="group"
          aria-label="Filter periode dashboard"
          className="inline-flex items-center gap-1 p-1 bg-line-soft rounded-lg self-start sm:self-auto max-w-full overflow-x-auto"
        >
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onPeriodChange(opt.value)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                period === opt.value
                  ? 'bg-navy text-white shadow-xs'
                  : 'text-muted hover:text-navy'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sapaan maskot */}
      <div className="relative bg-navy text-white rounded-2xl sm:mt-10">
        <Blobs className="rounded-2xl opacity-60 [&>svg:last-child]:hidden" />
        <div className="relative flex items-center gap-4 sm:gap-7 px-5 sm:px-8">
          <Mascot className="w-24 sm:w-36 self-end mb-3 sm:-mt-10" />
          <div className="min-w-0 flex-1 py-5">
            <h2 className="font-display text-lg sm:text-xl font-bold">
              Halo, {data.user.name.split(' ')[0]}!{' '}
              {data.anomalies.length > 0
                ? `Skormu ${kpis.efficiencyScore.overall}, tapi ada ${data.anomalies.length} lonjakan terbaru yang perlu dicek.`
                : 'Pemakaian sumber dayamu terlihat normal.'}
            </h2>
            <p className="mt-1 text-sm text-ice/85">
              {data.savings.projectedSavingsIdr > 0
                ? `Potensi hematmu sekitar ${formatIDR(data.savings.projectedSavingsIdr)} per bulan.`
                : 'Terus catat data harian supaya analisisnya makin akurat.'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate(data.recommendations.length > 0 ? 'ai-analytics' : 'monitoring')}
              className="mt-3 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-navy bg-gold rounded-lg hover:bg-gold-hover transition-colors cursor-pointer"
            >
              {data.recommendations.length > 0 ? 'Lihat rekomendasi' : 'Tambah data'}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 6 KPI Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <KpiCard
          icon={Wallet}
          iconClass="bg-panel text-navy"
          label="Total Resource Consumption"
          value={formatShortIDR(kpis.totalCostIdr)}
          detail={renderDelta(kpis.totalCostChangePct, true)}
          note={formatIDR(kpis.totalCostIdr)}
          spark={sparklines.cost}
          sparkColor={CHART.navy}
        />
        <KpiCard
          icon={Zap}
          iconClass="bg-gold text-navy"
          label="Energy Consumption"
          value={formatNumber(kpis.energyKwh, 1)}
          unit="kWh"
          detail={renderDelta(kpis.energyChangePct, true)}
          note={`Biaya ${formatIDR(kpis.energyCostIdr)}`}
          spark={sparklines.energy}
          sparkColor={CHART.gold}
        />
        <KpiCard
          icon={Droplets}
          iconClass="bg-azure text-white"
          label="Water Consumption"
          value={formatNumber(kpis.waterM3, 2)}
          unit="m³"
          detail={renderDelta(kpis.waterChangePct, true)}
          note={`Biaya ${formatIDR(kpis.waterCostIdr)}`}
          spark={sparklines.water}
          sparkColor={CHART.azure}
        />
        <KpiCard
          icon={Package}
          iconClass="bg-navy text-white"
          label="Raw Material Consumption"
          value={formatNumber(kpis.materialKg, 1)}
          unit="kg"
          detail={
            <span className="text-xs text-muted tabular-nums">
              <span className="font-semibold text-azure">
                Efisiensi {formatNumber(kpis.materialEfficiencyPct, 1)}%
              </span>{' '}
              <span className="whitespace-nowrap">Waste {formatNumber(kpis.materialWasteKg, 1)} kg</span>
            </span>
          }
          note={`Biaya ${formatIDR(kpis.materialCostIdr)}`}
          spark={sparklines.material}
          sparkColor={CHART.navy}
        />
        <KpiCard
          icon={TrendingDown}
          iconClass="bg-ice text-azure"
          label="Estimated Operational Savings"
          value={formatShortIDR(kpis.estimatedSavingsIdr)}
          unit="/bln"
          detail={
            <span className="text-xs text-muted tabular-nums">
              {data.savings.completedCount} selesai ·{' '}
              {data.recommendations.filter((r) => r.status === 'In Progress').length} berjalan
            </span>
          }
          note={`Potensi penuh ${formatIDR(data.savings.projectedSavingsIdr)}/bln`}
          spark={sparklines.savings}
          sparkColor={CHART.azure}
        />

        {/* Resource Efficiency Score */}
        <div className="bg-navy text-white rounded-xl p-5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-ice/85">Resource Efficiency Score</p>
            <p className="mt-2 font-display text-xl font-bold text-gold">
              {kpis.efficiencyScore.label}
            </p>
            <dl className="mt-3 flex gap-4 text-[11px] text-ice/80 tabular-nums">
              {[
                ['Energi', kpis.efficiencyScore.energyScore],
                ['Air', kpis.efficiencyScore.waterScore],
                ['Bahan', kpis.efficiencyScore.materialScore],
              ].map(([name, score]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd className="text-sm font-semibold text-white">{score}</dd>
                </div>
              ))}
            </dl>
          </div>
          <ScoreRing score={kpis.efficiencyScore.overall} />
        </div>
      </div>

      {/* Main Trends + AI Insights */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Energy Usage Trend */}
        <div className="xl:col-span-8 bg-white border border-line shadow-card rounded-2xl p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-navy">Energy Usage Trend (kWh)</h2>
              <p className="text-xs text-muted">
                Perbandingan konsumsi listrik aktual dengan target operasional ({formatNumber(business.targets.dailyEnergyKwh, 0)} kWh/hari)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('monitoring')}
              className="text-xs font-semibold text-azure hover:underline cursor-pointer"
            >
              Detail Monitoring
            </button>
          </div>
          <div className="h-64 xl:h-auto xl:min-h-64 xl:flex-1 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trends} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashEnergyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART.gold} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={CHART.gold} stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEDF1" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#56607A' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#56607A' }} axisLine={false} tickLine={false} width={44} />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    `${formatNumber(Number(value), 1)} kWh`,
                    name === 'energy' ? 'Aktual' : 'Target',
                  ]}
                  {...CHART_TOOLTIP}
                />
                <Area
                  type="monotone"
                  dataKey="energy"
                  stroke={CHART.gold}
                  strokeWidth={2.6}
                  fill="url(#dashEnergyGrad)"
                />
                <Line
                  type="monotone"
                  dataKey="energyTarget"
                  stroke="#9AA3B5"
                  strokeDasharray="4 4"
                  strokeWidth={1.6}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Insights Panel */}
        <div className="xl:col-span-4 bg-white border border-line shadow-card rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-line-soft">
            <div className="flex items-center gap-2">
              <BrainCircuit className="w-4 h-4 text-azure" />
              <h2 className="text-base font-semibold text-navy">AI Insights</h2>
            </div>
            <span className="text-[11px] text-muted">Analisis statistik</span>
          </div>

          <div className="mt-3 space-y-3 flex-1">
            {insights.slice(0, 3).map((item) => (
              <div key={item.id} className="pb-3 border-b border-line-soft last:border-b-0 last:pb-0">
                <div className="flex items-center gap-2 text-[11px] text-muted">
                  <span
                    className={`font-semibold ${
                      item.severity === 'Tinggi'
                        ? 'text-danger'
                        : item.severity === 'Sedang'
                        ? 'text-warn'
                        : 'text-azure'
                    }`}
                  >
                    Prioritas {item.severity}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {item.resourceType === 'energy'
                      ? 'Energi'
                      : item.resourceType === 'water'
                      ? 'Air'
                      : item.resourceType === 'material'
                      ? 'Bahan Baku'
                      : 'Umum'}
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-ink leading-snug">{item.message}</p>
                <p className="mt-0.5 text-xs font-mono text-muted tabular-nums">
                  {item.supportingMetric}
                </p>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('ai-analytics')}
            className="mt-5 w-full py-2.5 px-4 text-xs font-semibold text-navy bg-ice-soft rounded-lg hover:bg-ice transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            Buka AI Analytics & Rekomendasi
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Water & Material Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-line shadow-card rounded-2xl p-6">
          <h2 className="text-base font-semibold text-navy">Water Usage Trend (m³)</h2>
          <p className="text-xs text-muted mb-4">
            Konsumsi air aktual dibandingkan target harian ({formatNumber(business.targets.dailyWaterM3, 1)} m³/hari)
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEDF1" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#56607A' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#56607A' }} axisLine={false} tickLine={false} width={40} />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    `${formatNumber(Number(value), 2)} m³`,
                    name === 'water' ? 'Aktual' : 'Target',
                  ]}
                  {...CHART_TOOLTIP}
                />
                <Line type="monotone" dataKey="water" stroke="#1A5D94" strokeWidth={2.2} dot={{ r: 2.5 }} />
                <Line type="monotone" dataKey="waterTarget" stroke="#9AA3B5" strokeDasharray="4 4" strokeWidth={1.6} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-line shadow-card rounded-2xl p-6">
          <h2 className="text-base font-semibold text-navy">Raw Material Usage Trend (kg)</h2>
          <p className="text-xs text-muted mb-4">
            Perbandingan bahan baku masuk dan jumlah sisa produksi (waste)
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trends} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEDF1" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#56607A' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#56607A' }} axisLine={false} tickLine={false} width={44} />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    `${formatNumber(Number(value), 1)} kg`,
                    name === 'material' ? 'Bahan Masuk' : 'Sisa Produksi (Waste)',
                  ]}
                  {...CHART_TOOLTIP}
                />
                <Bar dataKey="material" fill="#142143" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="materialWaste" fill="#FFAF00" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
