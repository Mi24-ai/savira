import { useEffect, useState } from 'react';
import { AlertCircle, LineChart as LineChartIcon } from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_TOOLTIP } from '../../lib/chartTheme';
import { api } from '../../lib/api';
import { formatIDR, formatNumber } from '../../shared/analytics';
import type { ForecastHorizon, ResourceForecast } from '../../shared/types';

interface ForecastingViewProps {
  isDemo: boolean;
}

const HORIZONS: ForecastHorizon[] = [7, 14, 30];

export function ForecastingView({ isDemo }: ForecastingViewProps) {
  const [horizon, setHorizon] = useState<ForecastHorizon>(7);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [forecasts, setForecasts] = useState<{
    energy: ResourceForecast;
    water: ResourceForecast;
    material: ResourceForecast;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getForecast(horizon)
      .then((res) => {
        if (!active) return;
        setForecasts({
          energy: res.energy,
          water: res.water,
          material: res.material,
        });
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Gagal memuat prediksi kebutuhan.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [horizon]);

  const renderCard = (title: string, forecast: ResourceForecast, strokeColor: string) => {
    if (!forecast.sufficientData) {
      return (
        <div
          key={forecast.resourceType}
          className="bg-white border border-line shadow-card rounded-2xl p-6"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-warn shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-semibold text-navy">{title}</h2>
              <p className="mt-1 text-sm font-semibold text-warn">
                Insufficient Data for Reliable Forecasting
              </p>
              <p className="mt-1 text-xs text-muted leading-relaxed">
                Tersedia {forecast.historicalCount} titik data historis. Diperlukan minimal{' '}
                {forecast.minRequiredPoints} hari data untuk menghasilkan prediksi dengan rentang
                keyakinan yang dapat dipertanggungjawabkan.
              </p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        key={forecast.resourceType}
        className="bg-white border border-line shadow-card rounded-2xl p-6 space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-navy">{title}</h2>
            <p className="text-xs text-muted mt-0.5">
              {forecast.method} · {forecast.historicalCount} data historis digunakan
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs">
            <div>
              <p className="text-muted">Prediksi Total ({forecast.horizon} hari)</p>
              <p className="font-display text-lg font-bold text-navy tabular-nums">
                {formatNumber(forecast.totalPredicted, forecast.resourceType === 'water' ? 1 : 0)}{' '}
                <span className="text-xs font-normal text-muted">{forecast.unit}</span>
              </p>
            </div>
            <div>
              <p className="text-muted">Estimasi Biaya</p>
              <p className="font-mono text-sm font-semibold text-navy tabular-nums">
                {formatIDR(forecast.estimatedCostIdr)}
              </p>
            </div>
            <div>
              <p className="text-muted">Tingkat Keyakinan</p>
              <p className="font-mono text-sm font-semibold text-azure tabular-nums">
                {forecast.confidencePct}% ({forecast.confidenceLabel})
              </p>
            </div>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={forecast.points} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ECEDF1" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#56607A' }}
                axisLine={false}
                tickLine={false}
                minTickGap={16}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#56607A' }}
                axisLine={false}
                tickLine={false}
                width={46}
              />
              <Tooltip
                formatter={(value: unknown, name: unknown) => [
                  `${formatNumber(Number(value), forecast.resourceType === 'water' ? 2 : 1)} ${forecast.unit}`,
                  String(name),
                ]}
                {...CHART_TOOLTIP}
              />
              <Area
                type="monotone"
                dataKey="upperBound"
                name="Batas Atas (Expected Range)"
                stroke="none"
                fill="#DCE7F1"
                fillOpacity={0.75}
                connectNulls={false}
              />
              <Area
                type="monotone"
                dataKey="lowerBound"
                name="Batas Bawah (Expected Range)"
                stroke="none"
                fill="#FFFFFF"
                fillOpacity={1}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="historical"
                name="Historical Data"
                stroke="#142143"
                strokeWidth={2.2}
                dot={{ r: 2.5 }}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="predicted"
                name="Predicted Consumption"
                stroke={strokeColor}
                strokeWidth={2.4}
                strokeDasharray="6 4"
                dot={{ r: 2.5 }}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="target"
                name="Target Harian"
                stroke="#9AA3B5"
                strokeDasharray="3 3"
                strokeWidth={1.3}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] text-muted pt-2 border-t border-line-soft">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-navy inline-block" /> Historical Data
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-4 h-0.5 border-t-2 border-dashed inline-block"
              style={{ borderColor: strokeColor }}
            /> Predicted Consumption
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 bg-ice border border-ice-line inline-block rounded-xs" /> Expected Range (~80%)
          </span>
          <span className="ml-auto font-mono tabular-nums">
            Vs target: {forecast.vsTargetPct > 0 ? '+' : ''}
            {formatNumber(forecast.vsTargetPct, 1)}%
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-muted">
            Predictive Analytics {isDemo ? '· Simulasi UMKM' : ''}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-navy tracking-tight">
            Resource Forecasting
          </h1>
        </div>

        <div
          role="group"
          aria-label="Horizon prediksi"
          className="inline-flex items-center gap-1 p-1 bg-line-soft rounded-lg self-start sm:self-auto"
        >
          {HORIZONS.map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHorizon(h)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                horizon === h
                  ? 'bg-navy text-white shadow-xs'
                  : 'text-muted hover:text-navy'
              }`}
            >
              {h} Days
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="space-y-4">
          {[1, 2].map((k) => (
            <div
              key={k}
              className="bg-white border border-line shadow-card rounded-2xl p-6 h-72 animate-pulse"
            />
          ))}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {!loading && forecasts && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-line shadow-card rounded-xl p-5">
              <p className="text-xs text-muted">Total Estimasi Biaya Mendatang ({horizon} Hari)</p>
              <p className="mt-1 font-display text-2xl font-bold text-navy tabular-nums">
                {formatIDR(
                  forecasts.energy.estimatedCostIdr +
                    forecasts.water.estimatedCostIdr +
                    forecasts.material.estimatedCostIdr
                )}
              </p>
            </div>
            <div className="bg-white border border-line shadow-card rounded-xl p-5">
              <p className="text-xs text-muted">Proyeksi Energi ({horizon} Hari)</p>
              <p className="mt-1 font-display text-2xl font-bold text-navy tabular-nums">
                {forecasts.energy.sufficientData
                  ? `${formatNumber(forecasts.energy.totalPredicted, 0)} kWh`
                  : 'Data Belum Cukup'}
              </p>
            </div>
            <div className="bg-white border border-line shadow-card rounded-xl p-5">
              <p className="text-xs text-muted">Proyeksi Air ({horizon} Hari)</p>
              <p className="mt-1 font-display text-2xl font-bold text-azure tabular-nums">
                {forecasts.water.sufficientData
                  ? `${formatNumber(forecasts.water.totalPredicted, 1)} m³`
                  : 'Data Belum Cukup'}
              </p>
            </div>
          </div>

          {renderCard('Prediksi Konsumsi Energi Listrik (kWh)', forecasts.energy, '#FFAF00')}
          {renderCard('Prediksi Konsumsi Air Bersih (m³)', forecasts.water, '#1A5D94')}
          {renderCard('Prediksi Kebutuhan Bahan Baku (kg)', forecasts.material, '#142143')}

          <div className="flex items-center gap-2 text-xs text-muted">
            <LineChartIcon className="w-4 h-4 text-azure shrink-0" />
            <span>
              Prediksi ini dihitung menggunakan regresi linear berbobot dengan penyesuaian pola
              musiman harian berdasarkan riwayat operasional Anda.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
