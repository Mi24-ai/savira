import type {
  AIInsight,
  AnomalyItem,
  ConversionFactors,
  EfficiencyScore,
  ForecastHorizon,
  ForecastPoint,
  PeriodFilter,
  RecommendationItem,
  ResourceEntry,
  ResourceForecast,
  ResourceTargets,
  ResourceType,
  SavingsBreakdown,
  SeverityLevel,
} from './types';

export const MIN_FORECAST_POINTS = 7;
export const MIN_ANOMALY_POINTS = 5;

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function normalizeWaterToM3(quantity: number, unit: string): number {
  return unit === 'L' ? quantity / 1000 : quantity;
}

export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatShortIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}Rp${(abs / 1_000_000_000).toFixed(1).replace('.', ',')}M`;
  if (abs >= 1_000_000) return `${sign}Rp${(abs / 1_000_000).toFixed(1).replace('.', ',')}jt`;
  if (abs >= 1_000) return `${sign}Rp${Math.round(abs / 1_000)}rb`;
  return `${sign}Rp${Math.round(abs)}`;
}

export function formatNumber(n: number, decimals = 1): string {
  const safe = Number.isFinite(n) ? n : 0;
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals > 0 && Math.abs(safe % 1) > 0.001 ? 1 : 0,
  }).format(safe);
}

export interface EntryValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateConsumptionInput(input: {
  date?: string;
  type?: string;
  quantity?: number;
  unit?: string;
  costIdr?: number;
  productionVolume?: number;
  materialInputQty?: number;
  materialUsedQty?: number;
  materialWasteQty?: number;
}): EntryValidationResult {
  const errors: string[] = [];

  if (!input.date || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    errors.push('Tanggal harus berformat YYYY-MM-DD yang valid.');
  }

  if (!input.type || !['energy', 'water', 'material'].includes(input.type)) {
    errors.push('Jenis sumber daya harus energy, water, atau material.');
  }

  const allowedUnits: Record<string, string[]> = {
    energy: ['kWh'],
    water: ['m³', 'L'],
    material: ['kg'],
  };

  if (input.type && allowedUnits[input.type]) {
    if (!input.unit || !allowedUnits[input.type].includes(input.unit)) {
      errors.push(
        `Satuan untuk ${input.type} tidak valid. Gunakan: ${allowedUnits[input.type].join(' atau ')}.`
      );
    }
  }

  if (typeof input.quantity !== 'number' || !Number.isFinite(input.quantity) || input.quantity <= 0) {
    errors.push('Jumlah penggunaan harus berupa angka positif lebih dari 0.');
  } else if (input.quantity > 10_000_000) {
    errors.push('Jumlah penggunaan melampaui batas wajar sistem.');
  }

  if (
    input.costIdr !== undefined &&
    (typeof input.costIdr !== 'number' || !Number.isFinite(input.costIdr) || input.costIdr < 0)
  ) {
    errors.push('Biaya operasional tidak boleh bernilai negatif.');
  }

  if (
    input.productionVolume !== undefined &&
    (typeof input.productionVolume !== 'number' ||
      !Number.isFinite(input.productionVolume) ||
      input.productionVolume < 0)
  ) {
    errors.push('Volume produksi tidak boleh bernilai negatif.');
  }

  if (input.type === 'material') {
    if (
      input.materialWasteQty !== undefined &&
      input.materialInputQty !== undefined &&
      input.materialWasteQty > input.materialInputQty
    ) {
      errors.push('Jumlah sisa produksi (waste) tidak boleh melebihi bahan baku masuk.');
    }
  }

  return { valid: errors.length === 0, errors };
}

export function groupEntriesByDate(entries: ResourceEntry[]): Map<string, ResourceEntry[]> {
  const map = new Map<string, ResourceEntry[]>();
  for (const entry of entries) {
    const existing = map.get(entry.date);
    if (existing) existing.push(entry);
    else map.set(entry.date, [entry]);
  }
  return map;
}

export interface DailySeriesPoint {
  date: string;
  energy: number;
  energyCost: number;
  water: number; // m³
  waterCost: number;
  materialInput: number;
  materialUsed: number;
  materialWaste: number;
  materialCost: number;
  productionVolume: number;
}

export function buildDailySeries(entries: ResourceEntry[]): DailySeriesPoint[] {
  const byDate = groupEntriesByDate(entries);
  const dates = Array.from(byDate.keys()).sort();

  return dates.map((date) => {
    const list = byDate.get(date) ?? [];
    let energy = 0;
    let energyCost = 0;
    let water = 0;
    let waterCost = 0;
    let materialInput = 0;
    let materialUsed = 0;
    let materialWaste = 0;
    let materialCost = 0;
    let productionVolume = 0;

    for (const e of list) {
      if (e.type === 'energy') {
        energy += e.quantity;
        energyCost += e.costIdr;
      } else if (e.type === 'water') {
        water += normalizeWaterToM3(e.quantity, e.unit);
        waterCost += e.costIdr;
      } else if (e.type === 'material') {
        const inputQ = e.materialInputQty ?? e.quantity;
        const wasteQ = e.materialWasteQty ?? 0;
        const usedQ = e.materialUsedQty ?? Math.max(0, inputQ - wasteQ);
        materialInput += inputQ;
        materialUsed += usedQ;
        materialWaste += wasteQ;
        materialCost += e.costIdr;
      }
      if (e.productionVolume > productionVolume) {
        productionVolume = e.productionVolume;
      }
    }

    return {
      date,
      energy: round2(energy),
      energyCost: Math.round(energyCost),
      water: round2(water),
      waterCost: Math.round(waterCost),
      materialInput: round2(materialInput),
      materialUsed: round2(materialUsed),
      materialWaste: round2(materialWaste),
      materialCost: Math.round(materialCost),
      productionVolume: round2(productionVolume),
    };
  });
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function stdDev(values: number[], avg: number): number {
  if (values.length < 2) return 0;
  const variance =
    values.reduce((acc, v) => acc + (v - avg) * (v - avg), 0) / (values.length - 1);
  return Math.sqrt(variance);
}

function classifySeverity(deviationPct: number, zScore: number): SeverityLevel {
  if (deviationPct >= 25 || zScore >= 2.3) return 'Tinggi';
  if (deviationPct >= 14 || zScore >= 1.7) return 'Sedang';
  return 'Rendah';
}

export function detectAnomalies(
  entries: ResourceEntry[],
  targets: ResourceTargets
): AnomalyItem[] {
  const daily = buildDailySeries(entries);
  if (daily.length < MIN_ANOMALY_POINTS) {
    return [];
  }

  const anomalies: AnomalyItem[] = [];

  const checkSeries = (
    resourceType: ResourceType,
    getter: (d: DailySeriesPoint) => number,
    targetValue: number,
    unit: string,
    unitCost: number
  ) => {
    const nonZero = daily.filter((d) => getter(d) > 0);
    if (nonZero.length < MIN_ANOMALY_POINTS) return;

    for (let i = 0; i < nonZero.length; i++) {
      const current = nonZero[i];
      const val = getter(current);
      // Use trailing window up to 14 days excluding current point, or overall median fallback for early items
      const start = Math.max(0, i - 14);
      const historySlice =
        i >= 4
          ? nonZero.slice(start, i).map(getter)
          : nonZero.filter((_, idx) => idx !== i).slice(0, 14).map(getter);

      const baseline = mean(historySlice);
      if (baseline <= 0) continue;

      const sd = Math.max(stdDev(historySlice, baseline), baseline * 0.05);
      const zScore = round2((val - baseline) / sd);
      const deviationPct = round2(((val - baseline) / baseline) * 100);
      const overTargetPct = targetValue > 0 ? ((val - targetValue) / targetValue) * 100 : 0;

      // Only flag significant upward consumption or waste spikes
      if ((deviationPct >= 12 && zScore >= 1.45) || overTargetPct >= 20) {
        const excessQty = Math.max(0, val - Math.min(baseline, targetValue > 0 ? targetValue : baseline));
        const severity = classifySeverity(Math.max(deviationPct, overTargetPct), zScore);
        const potentialCostImpactIdr = Math.round(excessQty * unitCost);

        if (resourceType === 'energy') {
          anomalies.push({
            id: `anom-energy-${current.date}`,
            resourceType,
            date: current.date,
            actualValue: round2(val),
            baselineValue: round2(baseline),
            targetValue: round2(targetValue),
            deviationPct,
            zScore,
            unit,
            severity,
            title: `Lonjakan konsumsi listrik +${formatNumber(deviationPct, 1)}% dari baseline`,
            probableCause:
              deviationPct >= 22
                ? 'Kemungkinan mesin pemanas/pendingin beroperasi melebihi jam produksi atau siklus defrost tidak efisien.'
                : 'Beban puncak tambahan pada jadwal produksi atau peralatan standby belum dimatikan.',
            potentialCostImpactIdr,
            suggestedAction:
              'Audit jadwal operasi mesin beban tinggi, cek suhu chiller/freezer, dan matikan perangkat non-esensial di luar jam produksi.',
            method: 'statistical-ma7',
          });
        } else if (resourceType === 'water') {
          anomalies.push({
            id: `anom-water-${current.date}`,
            resourceType,
            date: current.date,
            actualValue: round2(val),
            baselineValue: round2(baseline),
            targetValue: round2(targetValue),
            deviationPct,
            zScore,
            unit,
            severity,
            title: `Penggunaan air melebihi pola normal (+${formatNumber(deviationPct, 1)}%)`,
            probableCause:
              'Durasi pembilasan bahan baku lebih panjang, tekanan katup tinggi, atau potensi kebocoran pipa/kran kecil.',
            potentialCostImpactIdr,
            suggestedAction:
              'Periksa sambungan pipa dan kran area pencucian serta terapkan jadwal pembilasan terukur (SOP air bersih).',
            method: 'statistical-ma7',
          });
        } else {
          const wasteRatio =
            current.materialInput > 0 ? (current.materialWaste / current.materialInput) * 100 : 0;
          anomalies.push({
            id: `anom-material-${current.date}`,
            resourceType,
            date: current.date,
            actualValue: round2(val),
            baselineValue: round2(baseline),
            targetValue: round2(targetValue),
            deviationPct,
            zScore,
            unit,
            severity,
            title: `Sisa bahan baku meningkat (${formatNumber(wasteRatio, 1)}% dari input)`,
            probableCause:
              'Over-portioning saat penimbangan, variasi kualitas bahan baku masuk, atau kesalahan kalibrasi mesin potong/kemas.',
            potentialCostImpactIdr,
            suggestedAction:
              'Evaluasi takaran batch standar, perketat inspeksi kualitas bahan masuk, dan optimalkan urutan produksi.',
            method: 'statistical-ma7',
          });
        }
      }
    }
  };

  checkSeries('energy', (d) => d.energy, targets.dailyEnergyKwh, 'kWh', targets.energyTariffIdr);
  checkSeries('water', (d) => d.water, targets.dailyWaterM3, 'm³', targets.waterTariffIdr);

  const avgMaterialInput = mean(daily.filter((d) => d.materialInput > 0).map((d) => d.materialInput));
  const targetMaxWasteKg = avgMaterialInput * ((100 - targets.materialEfficiencyPct) / 100);
  checkSeries(
    'material',
    (d) => d.materialWaste,
    round2(targetMaxWasteKg),
    'kg',
    targets.materialCostPerKgIdr
  );

  // Return most recent & highest severity first, capped cleanly at 12
  return anomalies
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      const sevOrder: Record<SeverityLevel, number> = { Tinggi: 3, Sedang: 2, Rendah: 1 };
      return sevOrder[b.severity] - sevOrder[a.severity];
    })
    .slice(0, 12);
}

function addDaysISO(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function shortDateLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export function generateResourceForecast(
  entries: ResourceEntry[],
  resourceType: ResourceType,
  horizon: ForecastHorizon,
  targets: ResourceTargets
): ResourceForecast {
  const daily = buildDailySeries(entries);
  const unit = resourceType === 'energy' ? 'kWh' : resourceType === 'water' ? 'm³' : 'kg';
  const unitCost =
    resourceType === 'energy'
      ? targets.energyTariffIdr
      : resourceType === 'water'
      ? targets.waterTariffIdr
      : targets.materialCostPerKgIdr;

  const series = daily
    .map((d) => ({
      date: d.date,
      value:
        resourceType === 'energy'
          ? d.energy
          : resourceType === 'water'
          ? d.water
          : d.materialInput,
    }))
    .filter((p) => p.value > 0);

  const defaultTarget =
    resourceType === 'energy'
      ? targets.dailyEnergyKwh
      : resourceType === 'water'
      ? targets.dailyWaterM3
      : mean(series.map((s) => s.value)) || 0;

  if (series.length < MIN_FORECAST_POINTS) {
    return {
      resourceType,
      unit,
      horizon,
      sufficientData: false,
      historicalCount: series.length,
      minRequiredPoints: MIN_FORECAST_POINTS,
      confidencePct: 0,
      confidenceLabel: 'Belum Cukup Data',
      method: 'Regresi Linear Berbobot + Penyesuaian Pola Mingguan',
      totalPredicted: 0,
      estimatedCostIdr: 0,
      vsTargetPct: 0,
      points: series.map((s) => ({
        date: s.date,
        label: shortDateLabel(s.date),
        historical: round2(s.value),
        target: round2(defaultTarget),
      })),
    };
  }

  // Ordinary least squares linear trend on recent up to 30 points
  const fitWindow = series.slice(-30);
  const n = fitWindow.length;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;

  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += fitWindow[i].value;
    sumXY += i * fitWindow[i].value;
    sumXX += i * i;
  }

  const denom = n * sumXX - sumX * sumX;
  const rawSlope = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0;
  // Dampen slope lightly to avoid runaway extrapolation
  const avgY = sumY / n;
  const maxSlope = avgY * 0.015;
  const slope = Math.max(-maxSlope, Math.min(maxSlope, rawSlope));
  const intercept = avgY - slope * ((n - 1) / 2);

  // Day-of-week multiplicative factors
  const dowSums = [0, 0, 0, 0, 0, 0, 0];
  const dowCounts = [0, 0, 0, 0, 0, 0, 0];
  fitWindow.forEach((p, idx) => {
    const [y, m, d] = p.date.split('-').map(Number);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const trendVal = Math.max(0.1, intercept + slope * idx);
    dowSums[dow] += p.value / trendVal;
    dowCounts[dow] += 1;
  });

  const dowFactor = dowSums.map((s, dow) => {
    if (dowCounts[dow] < 2) return 1;
    const raw = s / dowCounts[dow];
    return Math.max(0.82, Math.min(1.18, raw));
  });

  // Residual std dev for uncertainty interval
  const residuals = fitWindow.map((p, idx) => {
    const [y, m, d] = p.date.split('-').map(Number);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const fitted = (intercept + slope * idx) * dowFactor[dow];
    return p.value - fitted;
  });
  const residualSd = Math.max(stdDev(residuals, 0), avgY * 0.04);
  const cv = avgY > 0 ? residualSd / avgY : 0.25;

  const dataBonus = Math.min(14, (n - MIN_FORECAST_POINTS) * 0.7);
  const confidencePct = Math.round(Math.max(58, Math.min(93, 86 - cv * 75 + dataBonus)));
  const confidenceLabel =
    confidencePct >= 82 ? 'Tinggi' : confidencePct >= 70 ? 'Sedang' : 'Rendah';

  const historyDisplay = series.slice(-14);
  const points: ForecastPoint[] = historyDisplay.map((p) => ({
    date: p.date,
    label: shortDateLabel(p.date),
    historical: round2(p.value),
    target: round2(defaultTarget),
  }));

  const lastDate = fitWindow[fitWindow.length - 1].date;
  let totalPredicted = 0;

  for (let h = 1; h <= horizon; h++) {
    const nextDate = addDaysISO(lastDate, h);
    const [y, m, d] = nextDate.split('-').map(Number);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const base = intercept + slope * (n - 1 + h);
    const predicted = Math.max(0, round2(base * dowFactor[dow]));
    const spread = residualSd * (1 + h * 0.035) * 1.28; // ~80% interval
    totalPredicted += predicted;

    // Connect last historical point cleanly on the chart
    if (h === 1 && points.length > 0) {
      points[points.length - 1].predicted = points[points.length - 1].historical;
    }

    points.push({
      date: nextDate,
      label: shortDateLabel(nextDate),
      predicted,
      lowerBound: round2(Math.max(0, predicted - spread)),
      upperBound: round2(predicted + spread),
      target: round2(defaultTarget),
    });
  }

  const totalTarget = defaultTarget * horizon;
  const vsTargetPct = totalTarget > 0 ? round2(((totalPredicted - totalTarget) / totalTarget) * 100) : 0;

  return {
    resourceType,
    unit,
    horizon,
    sufficientData: true,
    historicalCount: series.length,
    minRequiredPoints: MIN_FORECAST_POINTS,
    confidencePct,
    confidenceLabel,
    method: 'Regresi Linear Berbobot + Pola Musiman Mingguan',
    totalPredicted: round2(totalPredicted),
    estimatedCostIdr: Math.round(totalPredicted * unitCost),
    vsTargetPct,
    points,
  };
}

export function generateRuleBasedRecommendations(
  businessId: string,
  entries: ResourceEntry[],
  targets: ResourceTargets,
  anomalies: AnomalyItem[],
  existing: RecommendationItem[]
): RecommendationItem[] {
  const daily = buildDailySeries(entries);
  if (daily.length < 3) {
    return existing;
  }

  const existingByKey = new Map<string, RecommendationItem>();
  for (const r of existing) {
    existingByKey.set(r.id, r);
  }

  const recent7 = daily.slice(-7);
  const avgEnergy = mean(recent7.filter((d) => d.energy > 0).map((d) => d.energy));
  const avgWater = mean(recent7.filter((d) => d.water > 0).map((d) => d.water));
  const totalMatIn = recent7.reduce((s, d) => s + d.materialInput, 0);
  const totalMatWaste = recent7.reduce((s, d) => s + d.materialWaste, 0);
  const matEff = totalMatIn > 0 ? ((totalMatIn - totalMatWaste) / totalMatIn) * 100 : 100;

  const energyAnomalies = anomalies.filter((a) => a.resourceType === 'energy');
  const waterAnomalies = anomalies.filter((a) => a.resourceType === 'water');
  const materialAnomalies = anomalies.filter((a) => a.resourceType === 'material');

  const now = new Date().toISOString();
  const next: RecommendationItem[] = [];

  if (avgEnergy > targets.dailyEnergyKwh * 1.04 || energyAnomalies.length > 0) {
    const id = `rec-energy-offpeak-${businessId}`;
    const excessPerDay = Math.max(targets.dailyEnergyKwh * 0.08, avgEnergy - targets.dailyEnergyKwh);
    const estMonthlyIdr = Math.round(excessPerDay * 30 * targets.energyTariffIdr);
    const prev = existingByKey.get(id);
    next.push({
      id,
      businessId,
      resourceType: 'energy',
      title: 'Kurangi konsumsi listrik pada jam non-produksi',
      problemDetected:
        energyAnomalies.length > 0
          ? `Terdeteksi ${energyAnomalies.length} anomali lonjakan listrik. Rata-rata 7 hari: ${formatNumber(avgEnergy, 1)} kWh/hari (target ${formatNumber(targets.dailyEnergyKwh, 0)} kWh/hari).`
          : `Rata-rata konsumsi listrik ${formatNumber(avgEnergy, 1)} kWh/hari melampaui target operasional.`,
      recommendedAction:
        'Terapkan timer otomatis pada lampu gudang, HVAC area produksi, dan mesin pemanas selama shift malam serta jadwalkan defrost chiller di luar beban puncak.',
      supportingData: `${recent7.length} hari operasional terakhir · selisih +${formatNumber(excessPerDay, 1)} kWh/hari`,
      estimatedSavingsIdrPerMonth: estMonthlyIdr,
      estimatedResourceReduction: `${formatNumber(excessPerDay * 30, 0)} kWh/bulan`,
      priority: energyAnomalies.some((a) => a.severity === 'Tinggi') ? 'Tinggi' : 'Sedang',
      status: prev?.status ?? 'Pending',
      source: 'rule-based',
      createdAt: prev?.createdAt ?? now,
      updatedAt: prev?.updatedAt ?? now,
    });
  }

  if (avgWater > targets.dailyWaterM3 * 1.04 || waterAnomalies.length > 0) {
    const id = `rec-water-rinse-${businessId}`;
    const excessPerDay = Math.max(targets.dailyWaterM3 * 0.07, avgWater - targets.dailyWaterM3);
    const estMonthlyIdr = Math.round(excessPerDay * 30 * targets.waterTariffIdr);
    const prev = existingByKey.get(id);
    next.push({
      id,
      businessId,
      resourceType: 'water',
      title: 'Evaluasi aktivitas operasional dengan intensitas air tinggi',
      problemDetected:
        waterAnomalies.length > 0
          ? `Terdeteksi ${waterAnomalies.length} pola pemakaian air berlebih. Rata-rata 7 hari: ${formatNumber(avgWater, 2)} m³/hari (target ${formatNumber(targets.dailyWaterM3, 1)} m³/hari).`
          : `Konsumsi air rata-rata ${formatNumber(avgWater, 2)} m³/hari di atas target efisiensi.`,
      recommendedAction:
        'Pasang aerator hemat air pada kran pencucian bahan baku, lakukan uji kebocoran malam hari dari meteran utama, dan terapkan sistem pembilasan bertahap.',
      supportingData: `${recent7.length} hari operasional terakhir · selisih +${formatNumber(excessPerDay, 2)} m³/hari`,
      estimatedSavingsIdrPerMonth: estMonthlyIdr,
      estimatedResourceReduction: `${formatNumber(excessPerDay * 30, 1)} m³/bulan`,
      priority: waterAnomalies.some((a) => a.severity === 'Tinggi') ? 'Tinggi' : 'Sedang',
      status: prev?.status ?? 'Pending',
      source: 'rule-based',
      createdAt: prev?.createdAt ?? now,
      updatedAt: prev?.updatedAt ?? now,
    });
  }

  if (totalMatIn > 0 && (matEff < targets.materialEfficiencyPct || materialAnomalies.length > 0)) {
    const id = `rec-material-planning-${businessId}`;
    const avgWasteDay = totalMatWaste / Math.max(1, recent7.length);
    const reducibleKgPerDay = Math.max(avgWasteDay * 0.35, 1.5);
    const estMonthlyIdr = Math.round(reducibleKgPerDay * 30 * targets.materialCostPerKgIdr);
    const prev = existingByKey.get(id);
    next.push({
      id,
      businessId,
      resourceType: 'material',
      title: 'Perbaiki perencanaan bahan baku untuk menekan sisa produksi',
      problemDetected: `Efisiensi bahan baku saat ini ${formatNumber(matEff, 1)}% dibanding target ${formatNumber(targets.materialEfficiencyPct, 0)}%, dengan rata-rata waste ${formatNumber(avgWasteDay, 1)} kg/hari.`,
      recommendedAction:
        'Standarisasi takaran batch dengan timbangan digital terkalibrasi, terapkan FIFO pada gudang bahan segar, dan catat alasan reject di akhir setiap shift.',
      supportingData: `${recent7.length} hari produksi · total waste ${formatNumber(totalMatWaste, 1)} kg`,
      estimatedSavingsIdrPerMonth: estMonthlyIdr,
      estimatedResourceReduction: `${formatNumber(reducibleKgPerDay * 30, 0)} kg/bulan`,
      priority: materialAnomalies.length > 0 || matEff < targets.materialEfficiencyPct - 3 ? 'Tinggi' : 'Sedang',
      status: prev?.status ?? 'Pending',
      source: 'rule-based',
      createdAt: prev?.createdAt ?? now,
      updatedAt: prev?.updatedAt ?? now,
    });
  }

  // Keep any user-triggered Gemini recommendations intact
  const geminiRecs = existing.filter((r) => r.source === 'gemini-ai');
  return [...next, ...geminiRecs];
}

export function calculateEfficiencyScore(
  energyAvg: number,
  waterAvg: number,
  materialEffPct: number,
  targets: ResourceTargets,
  hasData: boolean
): EfficiencyScore {
  if (!hasData) {
    return {
      overall: 0,
      energyScore: 0,
      waterScore: 0,
      materialScore: 0,
      label: 'Belum Cukup Data',
    };
  }

  const ratioScore = (actual: number, target: number) => {
    if (actual <= 0 || target <= 0) return 80;
    const ratio = actual / target;
    if (ratio <= 0.92) return Math.min(98, Math.round(90 + (0.92 - ratio) * 35));
    if (ratio <= 1.0) return Math.round(84 + (1.0 - ratio) * 75);
    return Math.max(35, Math.round(84 - (ratio - 1) * 165));
  };

  const energyScore = ratioScore(energyAvg, targets.dailyEnergyKwh);
  const waterScore = ratioScore(waterAvg, targets.dailyWaterM3);
  const materialScore =
    materialEffPct > 0
      ? Math.max(
          35,
          Math.min(
            98,
            Math.round(84 + (materialEffPct - targets.materialEfficiencyPct) * 5.5)
          )
        )
      : 80;

  const overall = Math.round(energyScore * 0.4 + waterScore * 0.25 + materialScore * 0.35);
  const label = overall >= 85 ? 'Sangat Baik' : overall >= 72 ? 'Baik' : 'Perlu Perhatian';

  return { overall, energyScore, waterScore, materialScore, label };
}

export function calculateSavingsAndImpact(
  recommendations: RecommendationItem[],
  targets: ResourceTargets,
  factors: ConversionFactors,
  daily: DailySeriesPoint[]
): SavingsBreakdown {
  let completedSavingsIdr = 0;
  let projectedSavingsIdr = 0;
  let energySavingsIdr = 0;
  let waterSavingsIdr = 0;
  let materialSavingsIdr = 0;
  let completedCount = 0;

  for (const r of recommendations) {
    const val = Math.max(0, r.estimatedSavingsIdrPerMonth);
    projectedSavingsIdr += val;
    const weight = r.status === 'Completed' ? 1 : r.status === 'In Progress' ? 0.5 : 0;
    if (r.status === 'Completed') completedCount += 1;
    const realized = val * weight;
    completedSavingsIdr += realized;

    if (r.resourceType === 'energy') energySavingsIdr += val;
    else if (r.resourceType === 'water') waterSavingsIdr += val;
    else materialSavingsIdr += val;
  }

  // Fallback baseline realization from active optimization potential if none completed yet
  const effectiveMonthlyIdr = completedSavingsIdr > 0 ? completedSavingsIdr : 0;
  const activeRatio =
    projectedSavingsIdr > 0 ? effectiveMonthlyIdr / projectedSavingsIdr : 0;

  const energySavedKwh =
    targets.energyTariffIdr > 0 ? (energySavingsIdr * (completedSavingsIdr > 0 ? activeRatio : 1)) / targets.energyTariffIdr : 0;
  const waterSavedM3 =
    targets.waterTariffIdr > 0 ? (waterSavingsIdr * (completedSavingsIdr > 0 ? activeRatio : 1)) / targets.waterTariffIdr : 0;
  const wasteReducedKg =
    targets.materialCostPerKgIdr > 0
      ? (materialSavingsIdr * (completedSavingsIdr > 0 ? activeRatio : 1)) / targets.materialCostPerKgIdr
      : 0;

  const co2ReductionKg = round2(
    energySavedKwh * factors.energyKgCo2PerKwh +
      waterSavedM3 * factors.waterKgCo2PerM3 +
      wasteReducedKg * factors.materialKgCo2PerKg
  );

  // Build 6-month savings projection trend based on latest monthly operational scale
  const months = ['Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const baseSavings = Math.max(0, completedSavingsIdr > 0 ? completedSavingsIdr : projectedSavingsIdr * 0.55);
  const rampFactors = daily.length >= 7 ? [0.22, 0.36, 0.52, 0.68, 0.84, 1] : [0, 0, 0, 0, 0, 0];
  const monthlyTrend = months.map((month, idx) => ({
    month,
    costSavingsIdr: Math.round(baseSavings * rampFactors[idx]),
    co2ReductionKg: round2(co2ReductionKg * rampFactors[idx]),
  }));

  return {
    completedSavingsIdr: Math.round(completedSavingsIdr),
    projectedSavingsIdr: Math.round(projectedSavingsIdr),
    energySavingsIdr: Math.round(energySavingsIdr),
    waterSavingsIdr: Math.round(waterSavingsIdr),
    materialSavingsIdr: Math.round(materialSavingsIdr),
    co2ReductionKg,
    waterSavedM3: round2(waterSavedM3),
    wasteReducedKg: round2(wasteReducedKg),
    monthlyTrend,
    assumptionsNote: `Estimasi dihitung menggunakan faktor emisi yang dapat dikonfigurasi: Listrik ${factors.energyKgCo2PerKwh} kg CO₂e/kWh (${factors.energySource}), Air ${factors.waterKgCo2PerM3} kg CO₂e/m³ (${factors.waterSource}), Bahan baku/waste ${factors.materialKgCo2PerKg} kg CO₂e/kg (${factors.materialSource}).`,
    completedCount,
    totalRecommendations: recommendations.length,
  };
}

export function buildRuleBasedInsights(
  daily: DailySeriesPoint[],
  targets: ResourceTargets,
  anomalies: AnomalyItem[]
): AIInsight[] {
  if (daily.length < 3) {
    return [
      {
        id: 'ins-empty',
        resourceType: 'general',
        severity: 'Rendah',
        message: 'Analisis AI membutuhkan minimal 5–7 hari data operasional untuk mendeteksi anomali secara akurat.',
        supportingMetric: `${daily.length} hari tercatat`,
        source: 'rule-based',
      },
    ];
  }

  const insights: AIInsight[] = [];
  const last7 = daily.slice(-7);
  const prev7 = daily.slice(-14, -7);

  if (prev7.length >= 3) {
    const eNow = mean(last7.map((d) => d.energy));
    const ePrev = mean(prev7.map((d) => d.energy));
    if (ePrev > 0) {
      const pct = round2(((eNow - ePrev) / ePrev) * 100);
      if (Math.abs(pct) >= 3) {
        insights.push({
          id: 'ins-energy-wow',
          resourceType: 'energy',
          severity: pct >= 10 ? 'Tinggi' : pct > 0 ? 'Sedang' : 'Rendah',
          message:
            pct > 0
              ? `Konsumsi energi meningkat ${formatNumber(pct, 1)}% dibanding minggu sebelumnya.`
              : `Konsumsi energi turun ${formatNumber(Math.abs(pct), 1)}% dibanding minggu sebelumnya.`,
          supportingMetric: `${formatNumber(eNow, 1)} vs ${formatNumber(ePrev, 1)} kWh/hari`,
          source: 'rule-based',
        });
      }
    }
  }

  const wNow = mean(last7.map((d) => d.water));
  if (wNow > targets.dailyWaterM3) {
    const pct = round2(((wNow - targets.dailyWaterM3) / targets.dailyWaterM3) * 100);
    insights.push({
      id: 'ins-water-target',
      resourceType: 'water',
      severity: pct >= 15 ? 'Tinggi' : 'Sedang',
      message: `Penggunaan air lebih tinggi ${formatNumber(pct, 1)}% dari target operasional harian.`,
      supportingMetric: `${formatNumber(wNow, 2)} vs target ${formatNumber(targets.dailyWaterM3, 1)} m³/hari`,
      source: 'rule-based',
    });
  }

  const matIn = last7.reduce((s, d) => s + d.materialInput, 0);
  const matWaste = last7.reduce((s, d) => s + d.materialWaste, 0);
  if (matIn > 0) {
    const eff = ((matIn - matWaste) / matIn) * 100;
    if (eff < targets.materialEfficiencyPct) {
      insights.push({
        id: 'ins-material-waste',
        resourceType: 'material',
        severity: eff < targets.materialEfficiencyPct - 3 ? 'Tinggi' : 'Sedang',
        message: 'Potensi pemborosan bahan baku terdeteksi pada proses produksi 7 hari terakhir.',
        supportingMetric: `Efisiensi ${formatNumber(eff, 1)}% (target ${formatNumber(targets.materialEfficiencyPct, 0)}%)`,
        source: 'rule-based',
      });
    }
  }

  if (anomalies.length > 0 && insights.length < 4) {
    const top = anomalies[0];
    insights.push({
      id: `ins-top-${top.id}`,
      resourceType: top.resourceType,
      severity: top.severity,
      message: `${top.title} pada ${shortDateLabel(top.date)}.`,
      supportingMetric: `Potensi dampak ${formatIDR(top.potentialCostImpactIdr)}`,
      source: 'rule-based',
    });
  }

  return insights.slice(0, 4);
}

export function sliceByPeriod(daily: DailySeriesPoint[], period: PeriodFilter): {
  current: DailySeriesPoint[];
  previous: DailySeriesPoint[];
} {
  if (daily.length === 0) return { current: [], previous: [] };
  if (period === 'today') {
    return {
      current: daily.slice(-1),
      previous: daily.slice(-2, -1),
    };
  }
  if (period === '7d') {
    return {
      current: daily.slice(-7),
      previous: daily.slice(-14, -7),
    };
  }
  if (period === '30d') {
    return {
      current: daily.slice(-30),
      previous: daily.slice(-60, -30),
    };
  }
  return {
    current: daily,
    previous: [],
  };
}

export interface CsvParseResult {
  validRows: Array<Omit<ResourceEntry, 'id' | 'businessId' | 'recordedAt' | 'source'>>;
  errors: Array<{ row: number; message: string }>;
}

export function parseConsumptionCsv(csvText: string): CsvParseResult {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      validRows: [],
      errors: [{ row: 1, message: 'File CSV harus memiliki baris header dan minimal 1 baris data.' }],
    };
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const required = ['date', 'type', 'quantity', 'unit', 'cost_idr'];
  const missing = required.filter((r) => !headers.includes(r));
  if (missing.length > 0) {
    return {
      validRows: [],
      errors: [{ row: 1, message: `Header CSV wajib tidak lengkap: ${missing.join(', ')}` }],
    };
  }

  const idx = (name: string) => headers.indexOf(name);
  const validRows: CsvParseResult['validRows'] = [];
  const errors: CsvParseResult['errors'] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    const date = cols[idx('date')] ?? '';
    const type = (cols[idx('type')] ?? '').toLowerCase();
    const quantity = Number(cols[idx('quantity')]);
    const unit = (cols[idx('unit')] ?? '') as ResourceEntry['unit'];
    const costIdr = Number(cols[idx('cost_idr')]);
    const productionVolume = idx('production_volume') >= 0 ? Number(cols[idx('production_volume')] || 0) : 0;
    const materialName = idx('material_name') >= 0 ? cols[idx('material_name')] : undefined;
    const materialWasteQty = idx('waste_qty') >= 0 ? Number(cols[idx('waste_qty')] || 0) : 0;
    const notes = idx('notes') >= 0 ? cols[idx('notes')] : undefined;

    const validation = validateConsumptionInput({
      date,
      type,
      quantity,
      unit,
      costIdr,
      productionVolume,
      materialInputQty: type === 'material' ? quantity : undefined,
      materialWasteQty: type === 'material' ? materialWasteQty : undefined,
    });

    if (!validation.valid) {
      errors.push({ row: i + 1, message: validation.errors[0] });
      continue;
    }

    validRows.push({
      date,
      type: type as ResourceType,
      quantity,
      unit,
      costIdr,
      productionVolume: Number.isFinite(productionVolume) ? productionVolume : 0,
      productionUnit: 'unit',
      materialName: materialName || undefined,
      materialInputQty: type === 'material' ? quantity : undefined,
      materialUsedQty: type === 'material' ? Math.max(0, quantity - materialWasteQty) : undefined,
      materialWasteQty: type === 'material' ? materialWasteQty : undefined,
      notes: notes || undefined,
    });
  }

  return { validRows, errors };
}

export function buildCsvExport(rows: ResourceEntry[]): string {
  const escape = (val: string | number | undefined) => {
    const s = String(val ?? '');
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const header = [
    'date',
    'type',
    'quantity',
    'unit',
    'cost_idr',
    'production_volume',
    'material_name',
    'waste_qty',
    'source',
    'notes',
  ].join(',');
  const body = rows.map((r) =>
    [
      escape(r.date),
      escape(r.type),
      escape(r.quantity),
      escape(r.unit),
      escape(r.costIdr),
      escape(r.productionVolume),
      escape(r.materialName),
      escape(r.materialWasteQty ?? 0),
      escape(r.source),
      escape(r.notes),
    ].join(',')
  );
  return [header, ...body].join('\n');
}
