import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  Cpu,
  Download,
  Droplets,
  Package,
  Plus,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_TOOLTIP } from '../../lib/chartTheme';
import { api } from '../../lib/api';
import { downloadTextFile } from '../../lib/exportUtils';
import {
  formatIDR,
  formatNumber,
  normalizeWaterToM3,
  validateConsumptionInput,
} from '../../shared/analytics';
import type { AnomalyItem, Business, ResourceEntry, ResourceType } from '../../shared/types';

interface ResourceMonitoringViewProps {
  business: Business;
  entries: ResourceEntry[];
  anomalies: AnomalyItem[];
  onRefresh: () => Promise<void>;
}

const CSV_TEMPLATE = [
  'date,type,quantity,unit,cost_idr,production_volume,material_name,waste_qty,notes',
  '2026-12-23,energy,225,kWh,325125,580,,,Shift pagi dan siang',
  '2026-12-23,water,10.2,m³,86700,580,,,Pencucian bahan baku',
  '2026-12-23,material,260,kg,4810000,580,Tepung Terigu,18,Batch produksi reguler',
].join('\n');

export function ResourceMonitoringView({
  business,
  entries,
  anomalies,
  onRefresh,
}: ResourceMonitoringViewProps) {
  const [category, setCategory] = useState<ResourceType>('energy');
  const [inputPanel, setInputPanel] = useState<'none' | 'manual' | 'csv' | 'iot'>('none');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Manual form state
  const [date, setDate] = useState('2026-12-23');
  const [entryType, setEntryType] = useState<ResourceType>('energy');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<'kWh' | 'm³' | 'L' | 'kg'>('kWh');
  const [costIdr, setCostIdr] = useState('');
  const [productionVolume, setProductionVolume] = useState('560');
  const [materialName, setMaterialName] = useState('Tepung & Bumbu');
  const [wasteQty, setWasteQty] = useState('');
  const [notes, setNotes] = useState('');

  // CSV state
  const [csvText, setCsvText] = useState('');

  // IoT simulation payload state
  const [iotDeviceId, setIotDeviceId] = useState('METER-PLN-01');
  const [iotValue, setIotValue] = useState('248');

  const handleEntryTypeChange = (next: ResourceType) => {
    setEntryType(next);
    setUnit(next === 'energy' ? 'kWh' : next === 'water' ? 'm³' : 'kg');
  };

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const qtyNum = Number(quantity);
    const costNum = costIdr.trim()
      ? Number(costIdr)
      : entryType === 'energy'
      ? Math.round(qtyNum * business.targets.energyTariffIdr)
      : entryType === 'water'
      ? Math.round(normalizeWaterToM3(qtyNum, unit) * business.targets.waterTariffIdr)
      : Math.round(qtyNum * business.targets.materialCostPerKgIdr);
    const prodNum = Number(productionVolume || 0);
    const wasteNum = entryType === 'material' ? Number(wasteQty || 0) : 0;

    const check = validateConsumptionInput({
      date,
      type: entryType,
      quantity: qtyNum,
      unit,
      costIdr: costNum,
      productionVolume: prodNum,
      materialInputQty: entryType === 'material' ? qtyNum : undefined,
      materialWasteQty: entryType === 'material' ? wasteNum : undefined,
    });

    if (!check.valid) {
      setFeedback({ type: 'err', text: check.errors[0] });
      return;
    }

    setSubmitting(true);
    try {
      await api.addResource({
        date,
        type: entryType,
        quantity: qtyNum,
        unit,
        costIdr: costNum,
        productionVolume: prodNum,
        productionUnit: 'kemasan',
        materialName: entryType === 'material' ? materialName : undefined,
        materialInputQty: entryType === 'material' ? qtyNum : undefined,
        materialUsedQty: entryType === 'material' ? Math.max(0, qtyNum - wasteNum) : undefined,
        materialWasteQty: entryType === 'material' ? wasteNum : undefined,
        notes: notes.trim() || undefined,
      });
      setCategory(entryType);
      setQuantity('');
      setCostIdr('');
      setWasteQty('');
      setNotes('');
      setFeedback({ type: 'ok', text: 'Data konsumsi berhasil disimpan dan analisis telah diperbarui.' });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Gagal menyimpan data.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result ?? ''));
    };
    reader.readAsText(file);
  };

  const handleCsvSubmit = async () => {
    setFeedback(null);
    if (!csvText.trim()) {
      setFeedback({ type: 'err', text: 'Pilih file CSV atau tempel data CSV terlebih dahulu.' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.importCsv(csvText);
      setCsvText('');
      setFeedback({
        type: 'ok',
        text: `Berhasil mengimpor ${res.importedCount} baris data (${res.skippedCount} baris dilewati karena format tidak sesuai).`,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Gagal mengimpor CSV.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleIotTest = async () => {
    setFeedback(null);
    const val = Number(iotValue);
    if (!Number.isFinite(val) || val <= 0) {
      setFeedback({ type: 'err', text: 'Nilai pembacaan sensor harus angka positif.' });
      return;
    }
    setSubmitting(true);
    try {
      await api.ingestIotSample({
        deviceId: iotDeviceId,
        date,
        type: 'energy',
        value: val,
        unit: 'kWh',
        productionVolume: 560,
      });
      setCategory('energy');
      setFeedback({
        type: 'ok',
        text: `Payload sensor ${iotDeviceId} (${val} kWh) berhasil masuk melalui endpoint /api/iot/ingest.`,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Gagal mengirim data sensor.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setFeedback(null);
    try {
      await api.deleteResource(id);
      setFeedback({ type: 'ok', text: 'Catatan konsumsi telah dihapus.' });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Gagal menghapus data.' });
    }
  };

  const filtered = entries
    .filter((e) => e.type === category)
    .sort((a, b) => b.date.localeCompare(a.date));

  const recentChart = [...filtered]
    .slice(0, 14)
    .reverse()
    .map((e) => ({
      label: e.date.slice(5),
      actual: e.type === 'water' ? normalizeWaterToM3(e.quantity, e.unit) : e.quantity,
      target:
        e.type === 'energy'
          ? business.targets.dailyEnergyKwh
          : e.type === 'water'
          ? business.targets.dailyWaterM3
          : e.targetQuantity ?? e.quantity * 0.92,
      waste: e.materialWasteQty ?? 0,
      used: e.materialUsedQty ?? e.quantity,
    }));

  const totalQty = filtered.reduce(
    (s, e) => s + (category === 'water' ? normalizeWaterToM3(e.quantity, e.unit) : e.quantity),
    0
  );
  const totalCost = filtered.reduce((s, e) => s + e.costIdr, 0);
  const totalWaste = filtered.reduce((s, e) => s + (e.materialWasteQty ?? 0), 0);
  const totalUsed = filtered.reduce((s, e) => s + (e.materialUsedQty ?? e.quantity), 0);
  const materialEff = totalQty > 0 ? ((totalQty - totalWaste) / totalQty) * 100 : 0;
  const catAnomalies = anomalies.filter((a) => a.resourceType === category);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-muted">Pemantauan & Input Data</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-navy tracking-tight">
            Resource Monitoring
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setEntryType(category);
              setUnit(category === 'energy' ? 'kWh' : category === 'water' ? 'm³' : 'kg');
              setInputPanel(inputPanel === 'manual' ? 'none' : 'manual');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-navy rounded-lg hover:bg-azure transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Input Manual
          </button>
          <button
            type="button"
            onClick={() => setInputPanel(inputPanel === 'csv' ? 'none' : 'csv')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-navy bg-white border border-line rounded-lg hover:bg-ice-soft transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            Unggah CSV
          </button>
          <button
            type="button"
            onClick={() => setInputPanel(inputPanel === 'iot' ? 'none' : 'iot')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-navy bg-white border border-line rounded-lg hover:bg-ice-soft transition-colors cursor-pointer whitespace-nowrap"
          >
            <Cpu className="w-4 h-4" />
            IoT Ready
          </button>
        </div>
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

      {/* Expandable Input Panels */}
      {inputPanel === 'manual' && (
        <form
          onSubmit={handleManualSubmit}
          className="bg-white border border-line shadow-card rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy">Tambah Data Konsumsi Manual</h2>
            <button
              type="button"
              onClick={() => setInputPanel('none')}
              className="text-xs text-muted hover:text-navy cursor-pointer"
            >
              Tutup
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="m-date" className="block text-xs font-semibold text-ink mb-1">
                Tanggal
              </label>
              <input
                id="m-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-line rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="m-type" className="block text-xs font-semibold text-ink mb-1">
                Jenis Sumber Daya
              </label>
              <select
                id="m-type"
                value={entryType}
                onChange={(e) => handleEntryTypeChange(e.target.value as ResourceType)}
                className="w-full px-3 py-2 text-sm border border-line rounded-lg bg-white"
              >
                <option value="energy">Energi Listrik</option>
                <option value="water">Air Bersih</option>
                <option value="material">Bahan Baku</option>
              </select>
            </div>
            <div>
              <label htmlFor="m-qty" className="block text-xs font-semibold text-ink mb-1">
                Jumlah ({entryType === 'material' ? 'Masuk' : 'Konsumsi'})
              </label>
              <input
                id="m-qty"
                type="number"
                step="any"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder={entryType === 'energy' ? 'Misal: 265' : entryType === 'water' ? 'Misal: 11.5' : 'Misal: 250'}
                className="w-full px-3 py-2 text-sm border border-line rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="m-unit" className="block text-xs font-semibold text-ink mb-1">
                Satuan
              </label>
              <select
                id="m-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value as 'kWh' | 'm³' | 'L' | 'kg')}
                className="w-full px-3 py-2 text-sm border border-line rounded-lg bg-white"
              >
                {entryType === 'energy' && <option value="kWh">kWh</option>}
                {entryType === 'water' && (
                  <>
                    <option value="m³">m³</option>
                    <option value="L">Liter (L)</option>
                  </>
                )}
                {entryType === 'material' && <option value="kg">kg</option>}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="m-cost" className="block text-xs font-semibold text-ink mb-1">
                Biaya (IDR, opsional)
              </label>
              <input
                id="m-cost"
                type="number"
                step="any"
                value={costIdr}
                onChange={(e) => setCostIdr(e.target.value)}
                placeholder="Otomatis dari tarif"
                className="w-full px-3 py-2 text-sm border border-line rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="m-prod" className="block text-xs font-semibold text-ink mb-1">
                Volume Produksi (unit)
              </label>
              <input
                id="m-prod"
                type="number"
                step="any"
                value={productionVolume}
                onChange={(e) => setProductionVolume(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-line rounded-lg tabular-nums"
              />
            </div>
            {entryType === 'material' && (
              <>
                <div>
                  <label htmlFor="m-matname" className="block text-xs font-semibold text-ink mb-1">
                    Nama Bahan Baku
                  </label>
                  <input
                    id="m-matname"
                    type="text"
                    value={materialName}
                    onChange={(e) => setMaterialName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-line rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="m-waste" className="block text-xs font-semibold text-ink mb-1">
                    Sisa Produksi / Waste (kg)
                  </label>
                  <input
                    id="m-waste"
                    type="number"
                    step="any"
                    value={wasteQty}
                    onChange={(e) => setWasteQty(e.target.value)}
                    placeholder="Misal: 18"
                    className="w-full px-3 py-2 text-sm border border-line rounded-lg tabular-nums"
                  />
                </div>
              </>
            )}
            <div className={entryType === 'material' ? 'sm:col-span-2 lg:col-span-4' : 'sm:col-span-2'}>
              <label htmlFor="m-notes" className="block text-xs font-semibold text-ink mb-1">
                Keterangan Operasional
              </label>
              <input
                id="m-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Beban tambahan oven shift sore"
                className="w-full px-3 py-2 text-sm border border-line rounded-lg"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setInputPanel('none')}
              className="px-4 py-2 text-xs font-semibold text-muted hover:text-navy cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-azure rounded-lg hover:bg-azure-deep cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Data'}
            </button>
          </div>
        </form>
      )}

      {inputPanel === 'csv' && (
        <div className="bg-white border border-line shadow-card rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-navy">Unggah Data CSV Spreadsheet</h2>
              <p className="text-xs text-muted">
                Header wajib: <span className="font-mono">date,type,quantity,unit,cost_idr</span>. Sistem memvalidasi setiap baris secara otomatis.
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadTextFile('savira-template.csv', CSV_TEMPLATE, 'text/csv;charset=utf-8')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-azure hover:underline cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh Template CSV
            </button>
          </div>

          <input
            type="file"
            accept=".csv,text/csv"
            aria-label="Pilih file CSV"
            onChange={handleFileUpload}
            className="block text-xs text-muted file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-line file:bg-canvas file:text-navy file:font-semibold file:cursor-pointer"
          />

          <textarea
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder={CSV_TEMPLATE}
            aria-label="Konten CSV"
            className="w-full p-3 text-xs font-mono border border-line rounded-lg bg-canvas"
          />

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setCsvText(CSV_TEMPLATE)}
              className="px-4 py-2 text-xs font-semibold text-muted hover:text-navy cursor-pointer"
            >
              Isi Contoh Data
            </button>
            <button
              type="button"
              onClick={handleCsvSubmit}
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-navy rounded-lg hover:bg-azure cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Mengimpor...' : 'Validasi & Impor CSV'}
            </button>
          </div>
        </div>
      )}

      {inputPanel === 'iot' && (
        <div className="bg-white border border-line shadow-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-navy">IoT Integration Ready</h2>
              <p className="text-xs text-muted">
                Kirim pembacaan smart meter secara terautentikasi ke endpoint{' '}
                <span className="font-mono text-navy">POST /api/iot/ingest</span>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setInputPanel('none')}
              className="text-xs text-muted cursor-pointer"
            >
              Tutup
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            <pre className="p-4 rounded-xl bg-navy text-ice text-xs font-mono overflow-x-auto">
{`POST /api/iot/ingest
Authorization: Bearer <TOKEN_BISNIS>
Content-Type: application/json

{
  "deviceId": "${iotDeviceId}",
  "date": "${date}",
  "type": "energy",
  "value": ${Number(iotValue) || 248},
  "unit": "kWh",
  "productionVolume": 560
}`}
            </pre>
            <div className="space-y-3">
              <p className="text-xs text-muted">
                Prefix kunci perangkat bisnis: <span className="font-mono text-navy">{business.iotApiKeyPrefix}_****</span>.
                Uji kirim sampel pembacaan sensor energi ke akun ini:
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="iot-dev" className="block text-xs font-semibold text-ink mb-1">
                    Device ID
                  </label>
                  <input
                    id="iot-dev"
                    type="text"
                    value={iotDeviceId}
                    onChange={(e) => setIotDeviceId(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-line rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="iot-val" className="block text-xs font-semibold text-ink mb-1">
                    Nilai kWh
                  </label>
                  <input
                    id="iot-val"
                    type="number"
                    value={iotValue}
                    onChange={(e) => setIotValue(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-line rounded-lg tabular-nums"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleIotTest}
                disabled={submitting}
                className="px-4 py-2 text-xs font-semibold text-white bg-azure rounded-lg hover:bg-azure-deep cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Mengirim...' : 'Uji Kirim Data Sensor'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category Switcher */}
      <div
        role="tablist"
        aria-label="Kategori pemantauan sumber daya"
        className="inline-flex items-center gap-1 p-1 bg-line-soft rounded-lg max-w-full overflow-x-auto"
      >
        {([
          { id: 'energy', label: 'Energy Monitoring', icon: Zap },
          { id: 'water', label: 'Water Monitoring', icon: Droplets },
          { id: 'material', label: 'Raw Material Monitoring', icon: Package },
        ] as const).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={category === tab.id}
              onClick={() => setCategory(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                category === tab.id
                  ? 'bg-navy text-white shadow-xs'
                  : 'text-muted hover:text-navy'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Category KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-line shadow-card rounded-xl p-5">
          <p className="text-xs text-muted">
            {category === 'energy'
              ? 'Total Energi Tercatat'
              : category === 'water'
              ? 'Total Penggunaan Air'
              : 'Total Bahan Baku Masuk'}
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-navy tabular-nums">
            {formatNumber(totalQty, category === 'water' ? 2 : 1)}{' '}
            <span className="text-xs font-medium text-muted">
              {category === 'energy' ? 'kWh' : category === 'water' ? 'm³' : 'kg'}
            </span>
          </p>
        </div>

        <div className="bg-white border border-line shadow-card rounded-xl p-5">
          <p className="text-xs text-muted">Total Biaya Operasional</p>
          <p className="mt-1 font-display text-2xl font-bold text-navy tabular-nums">
            {formatIDR(totalCost)}
          </p>
        </div>

        <div className="bg-white border border-line shadow-card rounded-xl p-5">
          <p className="text-xs text-muted">
            {category === 'material' ? 'Total Terpakai / Waste' : 'Target Harian'}
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-navy tabular-nums">
            {category === 'energy'
              ? `${formatNumber(business.targets.dailyEnergyKwh, 0)} kWh`
              : category === 'water'
              ? `${formatNumber(business.targets.dailyWaterM3, 1)} m³`
              : `${formatNumber(totalUsed, 0)} / ${formatNumber(totalWaste, 1)} kg`}
          </p>
        </div>

        <div className="bg-white border border-line shadow-card rounded-xl p-5">
          <p className="text-xs text-muted">
            {category === 'material' ? 'Efisiensi Pemanfaatan' : 'Indikasi Anomali'}
          </p>
          <p
            className={`mt-1 font-display text-2xl font-bold tabular-nums ${
              category === 'material'
                ? materialEff >= business.targets.materialEfficiencyPct
                  ? 'text-azure'
                  : 'text-warn'
                : catAnomalies.length > 0
                ? 'text-warn'
                : 'text-azure'
            }`}
          >
            {category === 'material'
              ? `${formatNumber(materialEff, 1)}%`
              : `${catAnomalies.length} kejadian`}
          </p>
        </div>
      </div>

      {/* Category Chart */}
      <div className="bg-white border border-line shadow-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-navy">
              {category === 'energy'
                ? 'Perbandingan Konsumsi Listrik Aktual vs Target (14 Hari Terakhir)'
                : category === 'water'
                ? 'Perbandingan Penggunaan Air Aktual vs Target (14 Hari Terakhir)'
                : 'Bahan Baku Terpakai vs Sisa Produksi / Waste (14 Hari Terakhir)'}
            </h2>
          </div>
          {catAnomalies.length > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-warn">
              <AlertTriangle className="w-3.5 h-3.5" />
              {catAnomalies.length} anomali terdeteksi
            </span>
          )}
        </div>

        {recentChart.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted">
            Belum ada catatan pada kategori ini. Klik Input Manual atau Unggah CSV untuk memulai.
          </p>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {category === 'material' ? (
                <BarChart data={recentChart} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEDF1" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#56607A' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#56607A' }} axisLine={false} tickLine={false} width={44} />
                  <Tooltip
                    {...CHART_TOOLTIP}
                  />
                  <Bar dataKey="used" name="Terpakai (kg)" fill="#142143" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="waste" name="Waste (kg)" fill="#FFAF00" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : (
                <LineChart data={recentChart} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEDF1" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#56607A' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#56607A' }} axisLine={false} tickLine={false} width={44} />
                  <Tooltip
                    {...CHART_TOOLTIP}
                  />
                  <Line
                    type="monotone"
                    dataKey="actual"
                    name={`Aktual (${category === 'energy' ? 'kWh' : 'm³'})`}
                    stroke={category === 'energy' ? '#FFAF00' : '#1A5D94'}
                    strokeWidth={2.4}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="target"
                    name="Target"
                    stroke="#9AA3B5"
                    strokeDasharray="4 4"
                    strokeWidth={1.6}
                    dot={false}
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Data Table */}
      <div className="bg-white border border-line shadow-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-line-soft flex items-center justify-between">
          <h2 className="text-base font-semibold text-navy">
            Riwayat Pencatatan ({filtered.length} baris)
          </h2>
          <span className="text-xs text-muted">Menampilkan 20 catatan terbaru</span>
        </div>

        {filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">
            Belum ada data operasional untuk kategori ini.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-canvas border-b border-line-soft text-xs text-muted text-left">
                  <th className="py-3 px-6 font-semibold">Tanggal</th>
                  {category === 'material' && <th className="py-3 px-4 font-semibold">Jenis Bahan</th>}
                  <th className="py-3 px-4 font-semibold text-right">
                    {category === 'material' ? 'Masuk' : 'Konsumsi'}
                  </th>
                  {category === 'material' && (
                    <th className="py-3 px-4 font-semibold text-right">Waste</th>
                  )}
                  <th className="py-3 px-4 font-semibold text-right">Biaya</th>
                  <th className="py-3 px-4 font-semibold">Sumber</th>
                  <th className="py-3 px-4 font-semibold">Catatan</th>
                  <th className="py-3 px-6 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {filtered.slice(0, 20).map((row) => (
                  <tr key={row.id} className="hover:bg-canvas transition-colors">
                    <td className="py-3 px-6 font-mono text-xs text-ink whitespace-nowrap">
                      {row.date}
                    </td>
                    {category === 'material' && (
                      <td className="py-3 px-4 text-xs font-medium text-navy">
                        {row.materialName ?? 'Bahan Baku'}
                      </td>
                    )}
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-navy whitespace-nowrap">
                      {formatNumber(row.quantity, category === 'water' ? 2 : 1)} {row.unit}
                    </td>
                    {category === 'material' && (
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-warn whitespace-nowrap">
                        {formatNumber(row.materialWasteQty ?? 0, 1)} kg
                      </td>
                    )}
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-ink whitespace-nowrap">
                      {formatIDR(row.costIdr)}
                    </td>
                    <td className="py-3 px-4 text-xs text-muted capitalize">
                      {row.source}
                    </td>
                    <td className="py-3 px-4 text-xs text-muted max-w-xs truncate">
                      {row.notes ?? '—'}
                    </td>
                    <td className="py-3 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(row.id)}
                        aria-label={`Hapus catatan ${row.date}`}
                        className="p-1.5 text-muted hover:text-danger transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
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
