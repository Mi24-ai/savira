import { useState, type FormEvent } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { api } from '../../lib/api';
import type { Business, UserProfile } from '../../shared/types';

interface SettingsViewProps {
  business: Business;
  user: UserProfile;
  onUpdated: (biz: Business) => Promise<void>;
}

export function SettingsView({ business, user, onUpdated }: SettingsViewProps) {
  const [name, setName] = useState(business.name);
  const [businessType, setBusinessType] = useState(business.businessType);
  const [industry, setIndustry] = useState(business.industry);
  const [scale, setScale] = useState(business.scale);
  const [location, setLocation] = useState(business.location);
  const [unitWater, setUnitWater] = useState<'m³' | 'L'>(business.unitWater);

  const [dailyEnergyKwh, setDailyEnergyKwh] = useState(String(business.targets.dailyEnergyKwh));
  const [dailyWaterM3, setDailyWaterM3] = useState(String(business.targets.dailyWaterM3));
  const [materialEfficiencyPct, setMaterialEfficiencyPct] = useState(
    String(business.targets.materialEfficiencyPct)
  );
  const [energyTariffIdr, setEnergyTariffIdr] = useState(String(business.targets.energyTariffIdr));
  const [waterTariffIdr, setWaterTariffIdr] = useState(String(business.targets.waterTariffIdr));
  const [materialCostPerKgIdr, setMaterialCostPerKgIdr] = useState(
    String(business.targets.materialCostPerKgIdr)
  );

  const [energyFactor, setEnergyFactor] = useState(String(business.conversionFactors.energyKgCo2PerKwh));
  const [waterFactor, setWaterFactor] = useState(String(business.conversionFactors.waterKgCo2PerM3));
  const [materialFactor, setMaterialFactor] = useState(
    String(business.conversionFactors.materialKgCo2PerKg)
  );

  const [anomalyAlerts, setAnomalyAlerts] = useState(business.notifications.anomalyAlerts);
  const [weeklyDigest, setWeeklyDigest] = useState(business.notifications.weeklyDigest);
  const [targetThresholdPct, setTargetThresholdPct] = useState(
    String(business.notifications.targetThresholdPct)
  );

  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await api.updateSettings({
        name,
        businessType,
        industry,
        scale,
        location,
        unitWater,
        targets: {
          dailyEnergyKwh: Number(dailyEnergyKwh),
          dailyWaterM3: Number(dailyWaterM3),
          materialEfficiencyPct: Number(materialEfficiencyPct),
          energyTariffIdr: Number(energyTariffIdr),
          waterTariffIdr: Number(waterTariffIdr),
          materialCostPerKgIdr: Number(materialCostPerKgIdr),
        },
        conversionFactors: {
          energyKgCo2PerKwh: Number(energyFactor),
          energySource: business.conversionFactors.energySource,
          waterKgCo2PerM3: Number(waterFactor),
          waterSource: business.conversionFactors.waterSource,
          materialKgCo2PerKg: Number(materialFactor),
          materialSource: business.conversionFactors.materialSource,
        },
        notifications: {
          anomalyAlerts,
          weeklyDigest,
          targetThresholdPct: Number(targetThresholdPct),
        },
      });
      await onUpdated(res.business);
      setFeedback({
        type: 'ok',
        text: 'Pengaturan bisnis, target sumber daya, dan faktor konversi berhasil disimpan.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDemo = async () => {
    setResetting(true);
    setFeedback(null);
    try {
      const res = await api.resetDemo();
      await onUpdated(business);
      setFeedback({ type: 'ok', text: res.message });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Gagal reset demo.' });
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-up max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-muted">Konfigurasi Akun & Target Operasional</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-navy tracking-tight">
            Settings & Business Profile
          </h1>
        </div>
        {business.isDemo && (
          <button
            type="button"
            onClick={handleResetDemo}
            disabled={resetting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-navy bg-white border border-line rounded-lg hover:bg-ice-soft cursor-pointer disabled:opacity-60"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {resetting ? 'Mereset...' : 'Reset Data Demo'}
          </button>
        )}
      </div>

      {feedback && (
        <div
          role={feedback.type === 'err' ? 'alert' : 'status'}
          className={`px-4 py-3 rounded-xl border text-sm ${
            feedback.type === 'err'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-ice-soft border-ice-line text-navy'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Business Profile */}
        <section className="bg-white border border-line shadow-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-navy">Profil Bisnis</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="s-name" className="block text-xs font-semibold text-ink mb-1">
                Nama Bisnis
              </label>
              <input
                id="s-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-line rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="s-type" className="block text-xs font-semibold text-ink mb-1">
                Jenis Usaha
              </label>
              <input
                id="s-type"
                type="text"
                required
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-line rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="s-industry" className="block text-xs font-semibold text-ink mb-1">
                Bidang Industri
              </label>
              <input
                id="s-industry"
                type="text"
                required
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-line rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="s-location" className="block text-xs font-semibold text-ink mb-1">
                Lokasi Bisnis
              </label>
              <input
                id="s-location"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-line rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="s-scale" className="block text-xs font-semibold text-ink mb-1">
                Skala Usaha
              </label>
              <input
                id="s-scale"
                type="text"
                required
                value={scale}
                onChange={(e) => setScale(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-line rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="s-water-unit" className="block text-xs font-semibold text-ink mb-1">
                Satuan Air Utama
              </label>
              <select
                id="s-water-unit"
                value={unitWater}
                onChange={(e) => setUnitWater(e.target.value as 'm³' | 'L')}
                className="w-full px-3.5 py-2 text-sm border border-line rounded-lg bg-white"
              >
                <option value="m³">Meter Kubik (m³)</option>
                <option value="L">Liter (L)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Targets & Tariffs */}
        <section className="bg-white border border-line shadow-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-navy">
            Target Konsumsi & Tarif Operasional
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="s-et" className="block text-xs font-semibold text-ink mb-1">
                Target Energi (kWh/hari)
              </label>
              <input
                id="s-et"
                type="number"
                step="any"
                required
                value={dailyEnergyKwh}
                onChange={(e) => setDailyEnergyKwh(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-line rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="s-wt" className="block text-xs font-semibold text-ink mb-1">
                Target Air (m³/hari)
              </label>
              <input
                id="s-wt"
                type="number"
                step="any"
                required
                value={dailyWaterM3}
                onChange={(e) => setDailyWaterM3(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-line rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="s-mt" className="block text-xs font-semibold text-ink mb-1">
                Target Efisiensi Bahan (%)
              </label>
              <input
                id="s-mt"
                type="number"
                min="50"
                max="100"
                step="any"
                required
                value={materialEfficiencyPct}
                onChange={(e) => setMaterialEfficiencyPct(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-line rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="s-ec" className="block text-xs font-semibold text-ink mb-1">
                Tarif Listrik (IDR/kWh)
              </label>
              <input
                id="s-ec"
                type="number"
                required
                value={energyTariffIdr}
                onChange={(e) => setEnergyTariffIdr(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-line rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="s-wc" className="block text-xs font-semibold text-ink mb-1">
                Tarif Air (IDR/m³)
              </label>
              <input
                id="s-wc"
                type="number"
                required
                value={waterTariffIdr}
                onChange={(e) => setWaterTariffIdr(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-line rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="s-mc" className="block text-xs font-semibold text-ink mb-1">
                Biaya Bahan Baku (IDR/kg)
              </label>
              <input
                id="s-mc"
                type="number"
                required
                value={materialCostPerKgIdr}
                onChange={(e) => setMaterialCostPerKgIdr(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-line rounded-lg tabular-nums"
              />
            </div>
          </div>
        </section>

        {/* Conversion Factors */}
        <section className="bg-white border border-line shadow-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-navy">
            Faktor Konversi Emisi CO₂e
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="s-ef" className="block text-xs font-semibold text-ink mb-1">
                Listrik (kg CO₂e/kWh)
              </label>
              <input
                id="s-ef"
                type="number"
                step="0.001"
                required
                value={energyFactor}
                onChange={(e) => setEnergyFactor(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-line rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="s-wf" className="block text-xs font-semibold text-ink mb-1">
                Air Bersih (kg CO₂e/m³)
              </label>
              <input
                id="s-wf"
                type="number"
                step="0.001"
                required
                value={waterFactor}
                onChange={(e) => setWaterFactor(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-line rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="s-mf" className="block text-xs font-semibold text-ink mb-1">
                Bahan / Waste (kg CO₂e/kg)
              </label>
              <input
                id="s-mf"
                type="number"
                step="0.01"
                required
                value={materialFactor}
                onChange={(e) => setMaterialFactor(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-line rounded-lg tabular-nums"
              />
            </div>
          </div>
        </section>

        {/* Notifications & Account Info */}
        <section className="bg-white border border-line shadow-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-navy">Notifikasi & Informasi Akun</h2>
          <div className="space-y-3 text-sm text-ink">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={anomalyAlerts}
                onChange={(e) => setAnomalyAlerts(e.target.checked)}
                className="w-4 h-4 accent-azure"
              />
              <span>Peringatan deteksi anomali konsumsi sumber daya</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={weeklyDigest}
                onChange={(e) => setWeeklyDigest(e.target.checked)}
                className="w-4 h-4 accent-azure"
              />
              <span>Ringkasan mingguan efisiensi & rekomendasi</span>
            </label>
            <div className="max-w-xs pt-1">
              <label htmlFor="s-thresh" className="block text-xs font-semibold text-ink mb-1">
                Ambang batas deviasi peringatan (%)
              </label>
              <input
                id="s-thresh"
                type="number"
                min="5"
                max="50"
                value={targetThresholdPct}
                onChange={(e) => setTargetThresholdPct(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-line rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-line-soft text-xs text-muted flex flex-wrap gap-4">
            <span>Akun: <strong className="text-navy">{user.name}</strong> ({user.role})</span>
            <span>Email: {user.email}</span>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-navy rounded-lg hover:bg-azure transition-colors cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </div>
      </form>
    </div>
  );
}
