import type { Business, RecommendationItem, ReportRecord, ResourceEntry } from '../src/shared/types';

export const DEMO_BUSINESS_ID = 'biz-demo-rasa-nusantara';
export const DEMO_USER_ID = 'usr-demo-owner';
export const DEMO_EMAIL = 'demo@rasanusantara.id';

export function createDemoBusiness(): Business {
  return {
    id: DEMO_BUSINESS_ID,
    name: 'CV Rasa Nusantara Pangan',
    businessType: 'UMKM',
    industry: 'Pengolahan Makanan',
    scale: 'Menengah (25-80 karyawan)',
    location: 'Bandung, Jawa Barat',
    unitEnergy: 'kWh',
    unitWater: 'm³',
    unitMaterial: 'kg',
    currency: 'IDR',
    isDemo: true,
    targets: {
      dailyEnergyKwh: 215,
      dailyWaterM3: 10.5,
      materialEfficiencyPct: 92,
      energyTariffIdr: 1445,
      waterTariffIdr: 8500,
      materialCostPerKgIdr: 18500,
    },
    conversionFactors: {
      energyKgCo2PerKwh: 0.85,
      energySource: 'Faktor emisi jaringan listrik Jawa-Bali (ESDM)',
      waterKgCo2PerM3: 0.344,
      waterSource: 'Referensi pengolahan & distribusi air bersih',
      materialKgCo2PerKg: 1.9,
      materialSource: 'Estimasi rata-rata limbah bahan pangan organik',
    },
    notifications: {
      anomalyAlerts: true,
      weeklyDigest: true,
      targetThresholdPct: 12,
    },
    iotApiKeyPrefix: 'ek_demo_live',
    createdAt: '2026-06-01T08:00:00.000Z',
  };
}

function deterministicNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function createDemoEntries(referenceIsoDate = '2026-12-22'): ResourceEntry[] {
  const entries: ResourceEntry[] = [];
  const [y, m, d] = referenceIsoDate.split('-').map(Number);

  // Build 65 days of realistic food processing SME operational records
  const totalDays = 65;
  const materialRotation = [
    'Tepung Terigu & Tapioka',
    'Bumbu Rempah & Saus Dasar',
    'Minyak Goreng & Margarin',
    'Sayuran & Bahan Segar',
  ];

  for (let offset = totalDays - 1; offset >= 0; offset--) {
    const dt = new Date(Date.UTC(y, m - 1, d - offset));
    const dateStr = dt.toISOString().slice(0, 10);
    const dow = dt.getUTCDay(); // 0 Sun, 6 Sat
    const dayIndex = totalDays - offset;

    // Slight weekday vs weekend cadence
    const weekendFactor = dow === 0 ? 0.72 : dow === 6 ? 0.88 : 1.02;
    const n1 = deterministicNoise(dayIndex * 3 + 1);
    const n2 = deterministicNoise(dayIndex * 3 + 2);
    const n3 = deterministicNoise(dayIndex * 3 + 3);

    const productionVolume = Math.round((560 + n1 * 90) * weekendFactor);

    // Base energy consumption with slight upward drift in last 10 days + 2 clear anomaly spikes
    let energyKwh = (204 + (n1 - 0.35) * 26) * weekendFactor;
    if (offset <= 9) {
      energyKwh += 18;
    }
    let energyNotes = 'Operasional shift pagi & siang (pengeringan, oven, chiller)';
    if (offset === 1) {
      energyKwh = 286;
      energyNotes = 'Simulasi anomali: Siklus defrost freezer dan oven standby aktif malam hari';
    } else if (offset === 5) {
      energyKwh = 274;
      energyNotes = 'Simulasi anomali: Beban puncak kompresor pendingin melebihi baseline';
    } else if (offset === 12) {
      energyKwh = 258;
      energyNotes = 'Simulasi anomali: Pemanasan tambahan lini penggorengan batch ekstra';
    }
    energyKwh = Math.round(energyKwh * 10) / 10;

    // Base water consumption (m³) with washing spike anomaly
    let waterM3 = (9.6 + (n2 - 0.3) * 1.9) * weekendFactor;
    let waterNotes = 'Pencucian bahan baku, sanitasi meja stainless, dan boiler';
    if (offset === 2) {
      waterM3 = 14.8;
      waterNotes = 'Simulasi anomali: Durasi pembilasan lini produksi meningkat & indikasi kran bocor';
    } else if (offset === 8) {
      waterM3 = 13.4;
      waterNotes = 'Simulasi anomali: Pembersihan menyeluruh tangki pencucian di luar jadwal';
    }
    waterM3 = Math.round(waterM3 * 100) / 100;

    // Raw material input, used, waste
    const materialName = materialRotation[dayIndex % materialRotation.length];
    const materialInputQty = Math.round((245 + n3 * 45) * weekendFactor * 10) / 10;
    let wasteRatio = 0.068 + (n2 * 0.024);
    let materialNotes = 'Batch produksi reguler';
    if (offset === 3) {
      wasteRatio = 0.132;
      materialNotes = 'Simulasi anomali: Reject pemotongan & over-portioning adonan shift siang';
    } else if (offset === 10) {
      wasteRatio = 0.118;
      materialNotes = 'Simulasi anomali: Kerusakan kemasan bahan segar sebelum produksi';
    }
    const materialWasteQty = Math.round(materialInputQty * wasteRatio * 10) / 10;
    const materialUsedQty = Math.round((materialInputQty - materialWasteQty) * 10) / 10;

    entries.push(
      {
        id: `demo-e-${dateStr}`,
        businessId: DEMO_BUSINESS_ID,
        date: dateStr,
        recordedAt: `${dateStr}T17:00:00.000Z`,
        type: 'energy',
        quantity: energyKwh,
        unit: 'kWh',
        costIdr: Math.round(energyKwh * 1445),
        productionVolume,
        productionUnit: 'kemasan',
        targetQuantity: 215,
        source: 'demo',
        notes: energyNotes,
      },
      {
        id: `demo-w-${dateStr}`,
        businessId: DEMO_BUSINESS_ID,
        date: dateStr,
        recordedAt: `${dateStr}T17:15:00.000Z`,
        type: 'water',
        quantity: waterM3,
        unit: 'm³',
        costIdr: Math.round(waterM3 * 8500),
        productionVolume,
        productionUnit: 'kemasan',
        targetQuantity: 10.5,
        source: 'demo',
        notes: waterNotes,
      },
      {
        id: `demo-m-${dateStr}`,
        businessId: DEMO_BUSINESS_ID,
        date: dateStr,
        recordedAt: `${dateStr}T17:30:00.000Z`,
        type: 'material',
        quantity: materialInputQty,
        unit: 'kg',
        costIdr: Math.round(materialInputQty * 18500),
        productionVolume,
        productionUnit: 'kemasan',
        targetQuantity: Math.round(materialInputQty * 0.92 * 10) / 10,
        materialName,
        materialInputQty,
        materialUsedQty,
        materialWasteQty,
        source: 'demo',
        notes: materialNotes,
      }
    );
  }

  return entries;
}

export function createInitialDemoRecommendations(): RecommendationItem[] {
  const now = '2026-12-22T09:00:00.000Z';
  return [
    {
      id: `rec-energy-offpeak-${DEMO_BUSINESS_ID}`,
      businessId: DEMO_BUSINESS_ID,
      resourceType: 'energy',
      title: 'Kurangi konsumsi listrik pada jam non-produksi',
      problemDetected:
        'Terdeteksi lonjakan listrik signifikan pada malam hari dan siklus defrost chiller melebihi baseline 7 hari.',
      recommendedAction:
        'Pasang timer otomatis pada lampu gudang, HVAC ruang produksi, dan atur ulang jadwal defrost freezer di luar jam beban puncak.',
      supportingData: '7 hari terakhir · selisih +24 kWh/hari dari target 215 kWh/hari',
      estimatedSavingsIdrPerMonth: 1040400,
      estimatedResourceReduction: '720 kWh/bulan',
      priority: 'Tinggi',
      status: 'In Progress',
      source: 'rule-based',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `rec-water-rinse-${DEMO_BUSINESS_ID}`,
      businessId: DEMO_BUSINESS_ID,
      resourceType: 'water',
      title: 'Evaluasi aktivitas operasional dengan intensitas air tinggi',
      problemDetected:
        'Penggunaan air area pencucian bahan baku meningkat di atas 10,5 m³/hari dengan puncak 14,8 m³.',
      recommendedAction:
        'Pasang aerator hemat air pada kran cuci, jadwalkan inspeksi kebocoran mingguan, dan gunakan sistem bilas bertahap.',
      supportingData: '2 anomali air terdeteksi · selisih +1,4 m³/hari',
      estimatedSavingsIdrPerMonth: 357000,
      estimatedResourceReduction: '42 m³/bulan',
      priority: 'Sedang',
      status: 'Completed',
      source: 'rule-based',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `rec-material-planning-${DEMO_BUSINESS_ID}`,
      businessId: DEMO_BUSINESS_ID,
      resourceType: 'material',
      title: 'Perbaiki perencanaan bahan baku untuk menekan sisa produksi',
      problemDetected:
        'Tingkat waste bahan baku mencapai 13,2% pada batch shift siang dibanding target efisiensi 92% (maksimal waste 8%).',
      recommendedAction:
        'Standarisasi takaran adonan dengan timbangan digital terkalibrasi, terapkan FIFO ketat, dan catat penyebab reject per shift.',
      supportingData: 'Efisiensi 7 hari terakhir di bawah target 92%',
      estimatedSavingsIdrPerMonth: 1998000,
      estimatedResourceReduction: '108 kg/bulan',
      priority: 'Tinggi',
      status: 'Pending',
      source: 'rule-based',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createInitialDemoReports(): ReportRecord[] {
  return [
    {
      id: 'rep-demo-2026-12',
      businessId: DEMO_BUSINESS_ID,
      title: 'Laporan Optimasi Sumber Daya Desember 2026 (Simulasi)',
      period: '30d',
      createdAt: '2026-12-22T08:30:00.000Z',
      createdBy: 'Rina Kusuma',
      summaryCostIdr: 146850000,
      anomaliesCount: 7,
      recommendationsCount: 3,
      estimatedSavingsIdr: 3395400,
    },
  ];
}
