import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDailySeries,
  calculateEfficiencyScore,
  calculateSavingsAndImpact,
  detectAnomalies,
  generateResourceForecast,
  generateRuleBasedRecommendations,
  parseConsumptionCsv,
  validateConsumptionInput,
} from './analytics';
import type { ConversionFactors, ResourceEntry, ResourceTargets } from './types';

const TARGETS: ResourceTargets = {
  dailyEnergyKwh: 200,
  dailyWaterM3: 10,
  materialEfficiencyPct: 92,
  energyTariffIdr: 1445,
  waterTariffIdr: 8500,
  materialCostPerKgIdr: 18000,
};

const FACTORS: ConversionFactors = {
  energyKgCo2PerKwh: 0.85,
  energySource: 'ESDM Grid Jawa-Bali',
  waterKgCo2PerM3: 0.344,
  waterSource: 'Referensi pengolahan air bersih',
  materialKgCo2PerKg: 1.9,
  materialSource: 'Estimasi rata-rata bahan pangan',
};

function makeDay(date: string, energy: number, water: number, matIn: number, waste: number): ResourceEntry[] {
  return [
    {
      id: `e-${date}`,
      businessId: 'biz-1',
      date,
      recordedAt: `${date}T08:00:00Z`,
      type: 'energy',
      quantity: energy,
      unit: 'kWh',
      costIdr: energy * TARGETS.energyTariffIdr,
      productionVolume: 500,
      productionUnit: 'pack',
      source: 'demo',
    },
    {
      id: `w-${date}`,
      businessId: 'biz-1',
      date,
      recordedAt: `${date}T08:00:00Z`,
      type: 'water',
      quantity: water,
      unit: 'm³',
      costIdr: water * TARGETS.waterTariffIdr,
      productionVolume: 500,
      productionUnit: 'pack',
      source: 'demo',
    },
    {
      id: `m-${date}`,
      businessId: 'biz-1',
      date,
      recordedAt: `${date}T08:00:00Z`,
      type: 'material',
      quantity: matIn,
      unit: 'kg',
      costIdr: matIn * TARGETS.materialCostPerKgIdr,
      productionVolume: 500,
      productionUnit: 'pack',
      materialName: 'Tepung & Bumbu',
      materialInputQty: matIn,
      materialUsedQty: matIn - waste,
      materialWasteQty: waste,
      source: 'demo',
    },
  ];
}

test('validateConsumptionInput rejects mismatched unit and negative quantity', () => {
  const badUnit = validateConsumptionInput({
    date: '2026-12-01',
    type: 'energy',
    quantity: 100,
    unit: 'kg',
  });
  assert.equal(badUnit.valid, false);

  const badQty = validateConsumptionInput({
    date: '2026-12-01',
    type: 'water',
    quantity: -5,
    unit: 'm³',
  });
  assert.equal(badQty.valid, false);

  const ok = validateConsumptionInput({
    date: '2026-12-01',
    type: 'water',
    quantity: 1200,
    unit: 'L',
    costIdr: 10000,
  });
  assert.equal(ok.valid, true);
});

test('detectAnomalies flags large energy spike above baseline and target', () => {
  const entries: ResourceEntry[] = [];
  for (let d = 1; d <= 10; d++) {
    const dayStr = `2026-12-${String(d).padStart(2, '0')}`;
    const energy = d === 10 ? 310 : 195 + (d % 3) * 4;
    entries.push(...makeDay(dayStr, energy, 9.5, 250, 14));
  }

  const anomalies = detectAnomalies(entries, TARGETS);
  const energyAnom = anomalies.find((a) => a.resourceType === 'energy' && a.date === '2026-12-10');
  assert.ok(energyAnom, 'Expected anomaly on 2026-12-10');
  assert.equal(energyAnom.severity, 'Tinggi');
  assert.ok(energyAnom.deviationPct > 40);
  assert.ok(energyAnom.potentialCostImpactIdr > 0);
});

test('generateResourceForecast marks insufficient data when fewer than 7 points exist', () => {
  const entries: ResourceEntry[] = [
    ...makeDay('2026-12-01', 190, 9, 200, 10),
    ...makeDay('2026-12-02', 200, 9.5, 210, 11),
  ];
  const forecast = generateResourceForecast(entries, 'energy', 7, TARGETS);
  assert.equal(forecast.sufficientData, false);
  assert.equal(forecast.confidenceLabel, 'Belum Cukup Data');
});

test('generateResourceForecast creates bounded 14-day forecast with sufficient data', () => {
  const entries: ResourceEntry[] = [];
  for (let d = 1; d <= 15; d++) {
    const dayStr = `2026-12-${String(d).padStart(2, '0')}`;
    entries.push(...makeDay(dayStr, 195 + d * 1.5, 9.8, 250, 15));
  }
  const forecast = generateResourceForecast(entries, 'energy', 14, TARGETS);
  assert.equal(forecast.sufficientData, true);
  assert.ok(forecast.totalPredicted > 0);
  assert.ok(forecast.estimatedCostIdr > 0);
  const futurePts = forecast.points.filter((p) => p.lowerBound !== undefined);
  assert.equal(futurePts.length, 14);
  for (const pt of futurePts) {
    assert.ok((pt.lowerBound ?? 0) <= (pt.predicted ?? 0));
    assert.ok((pt.predicted ?? 0) <= (pt.upperBound ?? 0));
  }
});

test('recommendations and savings calculate properly from anomalies and statuses', () => {
  const entries: ResourceEntry[] = [];
  for (let d = 1; d <= 10; d++) {
    const dayStr = `2026-12-${String(d).padStart(2, '0')}`;
    entries.push(...makeDay(dayStr, 255, 13, 250, 32));
  }
  const anomalies = detectAnomalies(entries, TARGETS);
  const recs = generateRuleBasedRecommendations('biz-1', entries, TARGETS, anomalies, []);
  assert.ok(recs.length >= 2);
  recs[0].status = 'Completed';
  const savings = calculateSavingsAndImpact(recs, TARGETS, FACTORS, buildDailySeries(entries));
  assert.ok(savings.completedSavingsIdr > 0);
  assert.ok(savings.co2ReductionKg > 0);
});

test('efficiency score reflects under-target performance', () => {
  const good = calculateEfficiencyScore(180, 8.5, 94, TARGETS, true);
  const bad = calculateEfficiencyScore(280, 15, 78, TARGETS, true);
  assert.ok(good.overall > bad.overall);
  assert.equal(good.label, 'Sangat Baik');
});

test('parseConsumptionCsv validates rows and reports line errors', () => {
  const csv = [
    'date,type,quantity,unit,cost_idr,production_volume,material_name,waste_qty,notes',
    '2026-12-01,energy,210,kWh,303450,500,,,Shift pagi',
    '2026-12-02,water,10,kg,85000,500,,,Unit salah',
  ].join('\n');
  const res = parseConsumptionCsv(csv);
  assert.equal(res.validRows.length, 1);
  assert.equal(res.errors.length, 1);
  assert.equal(res.errors[0].row, 3);
});
