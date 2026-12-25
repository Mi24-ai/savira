import { Droplets, Info, Leaf, Recycle, TrendingDown } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_TOOLTIP } from '../../lib/chartTheme';
import { formatIDR, formatNumber } from '../../shared/analytics';
import type { Business, SavingsBreakdown } from '../../shared/types';

interface SavingsImpactViewProps {
  business: Business;
  savings: SavingsBreakdown;
  onNavigateSettings: () => void;
}

export function SavingsImpactView({
  business,
  savings,
  onNavigateSettings,
}: SavingsImpactViewProps) {
  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <p className="text-xs text-muted">
          Dampak Finansial & Keberlanjutan {business.isDemo ? '· Estimasi Simulasi' : ''}
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-navy tracking-tight">
          Savings & Environmental Impact
        </h1>
      </div>

      {/* Financial Impact */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-navy">Financial Impact (Estimasi Bulanan)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-navy text-white rounded-xl p-5">
            <p className="text-xs text-ice/85 inline-flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5 text-gold" />
              Estimasi Hemat Terealisasi
            </p>
            <p className="mt-2 font-display text-2xl font-bold tabular-nums">
              {formatIDR(savings.completedSavingsIdr)}
            </p>
            <p className="mt-1 text-[11px] text-ice/75">
              Dari potensi {formatIDR(savings.projectedSavingsIdr)}/bln
            </p>
          </div>
          <div className="bg-white border border-line shadow-card rounded-xl p-5">
            <p className="text-xs text-muted">Penghematan Energi</p>
            <p className="mt-2 font-display text-2xl font-bold text-navy tabular-nums">
              {formatIDR(savings.energySavingsIdr)}
            </p>
            <p className="mt-1 text-[11px] text-muted">Potensi bulanan</p>
          </div>
          <div className="bg-white border border-line shadow-card rounded-xl p-5">
            <p className="text-xs text-muted">Penghematan Air</p>
            <p className="mt-2 font-display text-2xl font-bold text-navy tabular-nums">
              {formatIDR(savings.waterSavingsIdr)}
            </p>
            <p className="mt-1 text-[11px] text-muted">Potensi bulanan</p>
          </div>
          <div className="bg-white border border-line shadow-card rounded-xl p-5">
            <p className="text-xs text-muted">Reduksi Waste Bahan Baku</p>
            <p className="mt-2 font-display text-2xl font-bold text-navy tabular-nums">
              {formatIDR(savings.materialSavingsIdr)}
            </p>
            <p className="mt-1 text-[11px] text-muted">Potensi bulanan</p>
          </div>
        </div>
      </section>

      {/* Environmental Impact */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-navy">
          Environmental Impact (Estimasi — Bukan Pengukuran Emisi Langsung)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-line shadow-card rounded-xl p-5">
            <Leaf className="w-5 h-5 text-azure" />
            <p className="mt-3 text-xs text-muted">Estimasi Pengurangan Emisi CO₂e</p>
            <p className="mt-1 font-display text-2xl font-bold text-azure tabular-nums">
              {formatNumber(savings.co2ReductionKg, 1)}{' '}
              <span className="text-xs font-medium text-muted">kg CO₂e/bln</span>
            </p>
          </div>
          <div className="bg-white border border-line shadow-card rounded-xl p-5">
            <Droplets className="w-5 h-5 text-azure" />
            <p className="mt-3 text-xs text-muted">Pengurangan Penggunaan Air</p>
            <p className="mt-1 font-display text-2xl font-bold text-azure tabular-nums">
              {formatNumber(savings.waterSavedM3, 1)}{' '}
              <span className="text-xs font-medium text-muted">m³/bln</span>
            </p>
          </div>
          <div className="bg-white border border-line shadow-card rounded-xl p-5">
            <Recycle className="w-5 h-5 text-navy" />
            <p className="mt-3 text-xs text-muted">Pengurangan Material Waste</p>
            <p className="mt-1 font-display text-2xl font-bold text-navy tabular-nums">
              {formatNumber(savings.wasteReducedKg, 1)}{' '}
              <span className="text-xs font-medium text-muted">kg/bln</span>
            </p>
          </div>
        </div>
      </section>

      {/* Progress Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-line shadow-card rounded-2xl p-6">
          <h3 className="text-base font-semibold text-navy">
            Proyeksi Perkembangan Penghematan Biaya (IDR)
          </h3>
          <p className="text-xs text-muted mb-4">
            Akumulasi penghematan bulanan seiring implementasi rekomendasi
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={savings.monthlyTrend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="savGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1A5D94" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#1A5D94" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEDF1" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#56607A' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#56607A' }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                  tickFormatter={(v) => `${Math.round(Number(v) / 1000)}rb`}
                />
                <Tooltip
                  formatter={(val: unknown) => [formatIDR(Number(val)), 'Estimasi Hemat']}
                  {...CHART_TOOLTIP}
                />
                <Area type="monotone" dataKey="costSavingsIdr" stroke="#1A5D94" strokeWidth={2.2} fill="url(#savGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-line shadow-card rounded-2xl p-6">
          <h3 className="text-base font-semibold text-navy">
            Estimasi Penurunan Emisi CO₂e (kg)
          </h3>
          <p className="text-xs text-muted mb-4">
            Dihitung berdasarkan faktor konversi yang dikonfigurasi pada Settings
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={savings.monthlyTrend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEDF1" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#56607A' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#56607A' }} axisLine={false} tickLine={false} width={44} />
                <Tooltip
                  formatter={(val: unknown) => [`${formatNumber(Number(val), 1)} kg CO₂e`, 'Estimasi Reduksi']}
                  {...CHART_TOOLTIP}
                />
                <Bar dataKey="co2ReductionKg" fill="#142143" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Assumptions & Configurable Factors */}
      <div className="bg-white border border-line shadow-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-line-soft">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-azure" />
            <h3 className="text-sm font-semibold text-navy">
              Transparansi Faktor Konversi & Asumsi Perhitungan
            </h3>
          </div>
          <button
            type="button"
            onClick={onNavigateSettings}
            className="text-xs font-semibold text-azure hover:underline cursor-pointer"
          >
            Ubah Faktor Konversi
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-muted border-b border-line-soft">
                <th className="py-2 pr-4 font-semibold">Kategori</th>
                <th className="py-2 px-4 font-semibold text-right">Faktor Emisi</th>
                <th className="py-2 pl-4 font-semibold">Sumber / Asumsi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              <tr>
                <td className="py-2.5 pr-4 font-medium text-navy">Energi Listrik</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                  {business.conversionFactors.energyKgCo2PerKwh} kg CO₂e/kWh
                </td>
                <td className="py-2.5 pl-4 text-muted">{business.conversionFactors.energySource}</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-navy">Air Bersih</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                  {business.conversionFactors.waterKgCo2PerM3} kg CO₂e/m³
                </td>
                <td className="py-2.5 pl-4 text-muted">{business.conversionFactors.waterSource}</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-navy">Bahan Baku / Waste</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                  {business.conversionFactors.materialKgCo2PerKg} kg CO₂e/kg
                </td>
                <td className="py-2.5 pl-4 text-muted">{business.conversionFactors.materialSource}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
