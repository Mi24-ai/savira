import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import {
  buildDailySeries,
  buildRuleBasedInsights,
  calculateEfficiencyScore,
  calculateSavingsAndImpact,
  detectAnomalies,
  generateResourceForecast,
  generateRuleBasedRecommendations,
  normalizeWaterToM3,
  parseConsumptionCsv,
  round2,
  sliceByPeriod,
  validateConsumptionInput,
} from './src/shared/analytics';
import type {
  Business,
  DashboardPayload,
  ForecastHorizon,
  PeriodFilter,
  RecommendationItem,
  ReportRecord,
  ResourceEntry,
  ResourceType,
  UserProfile,
} from './src/shared/types';
import { DEMO_BUSINESS_ID, DEMO_USER_ID } from './server/demoData';
import { runGeminiResourceAnalysis } from './server/gemini';
import {
  getStore,
  hashPassword,
  resetDemoWorkspace,
  saveStore,
  signSessionToken,
  toPublicUser,
  verifyPassword,
  verifySessionToken,
} from './server/store';

interface AuthenticatedRequest extends Request {
  auth?: {
    user: UserProfile;
    business: Business;
    isDemo: boolean;
  };
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

// Security headers suitable for embedded preview
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice('Bearer '.length).trim() || null;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan masuk terlebih dahulu.' });
    return;
  }

  const decoded = verifySessionToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.' });
    return;
  }

  const store = getStore();
  const user = store.users.find((u) => u.id === decoded.userId);
  const business = store.businesses.find((b) => b.id === decoded.businessId);
  if (!user || !business || user.businessId !== business.id) {
    res.status(401).json({ error: 'Akun atau profil bisnis tidak ditemukan.' });
    return;
  }

  req.auth = {
    user: toPublicUser(user),
    business,
    isDemo: business.isDemo,
  };
  next();
}

function buildDashboardData(business: Business, user: UserProfile, period: PeriodFilter): DashboardPayload {
  const store = getStore();
  const entries = store.entries
    .filter((e) => e.businessId === business.id)
    .sort((a, b) => a.date.localeCompare(b.date));

  const daily = buildDailySeries(entries);
  const anomalies = detectAnomalies(entries, business.targets);

  const existingRecs = store.recommendations.filter((r) => r.businessId === business.id);
  const recs = generateRuleBasedRecommendations(
    business.id,
    entries,
    business.targets,
    anomalies,
    existingRecs
  );

  // Persist refreshed rule-based recommendations only when IDs change
  const otherRecs = store.recommendations.filter((r) => r.businessId !== business.id);
  const recsChanged =
    recs.length !== existingRecs.length ||
    recs.some((r, i) => !existingRecs[i] || existingRecs[i].id !== r.id);
  if (recsChanged) {
    store.recommendations = [...otherRecs, ...recs];
    saveStore(store);
  }

  const { current, previous } = sliceByPeriod(daily, period);

  const sumField = (arr: typeof daily, fn: (d: (typeof daily)[number]) => number) =>
    arr.reduce((acc, d) => acc + fn(d), 0);

  const pctChangeAvg = (nowVal: number, nowDays: number, prevVal: number, prevDays: number) => {
    if (prevVal <= 0 || prevDays <= 0 || nowDays <= 0) return 0;
    const nowAvg = nowVal / nowDays;
    const prevAvg = prevVal / prevDays;
    if (prevAvg <= 0) return 0;
    return round2(((nowAvg - prevAvg) / prevAvg) * 100);
  };

  const currDays = Math.max(1, current.length);
  const prevDays = previous.length;

  const energyKwh = round2(sumField(current, (d) => d.energy));
  const energyCostIdr = Math.round(sumField(current, (d) => d.energyCost));
  const prevEnergy = sumField(previous, (d) => d.energy);

  const waterM3 = round2(sumField(current, (d) => d.water));
  const waterCostIdr = Math.round(sumField(current, (d) => d.waterCost));
  const prevWater = sumField(previous, (d) => d.water);

  const materialKg = round2(sumField(current, (d) => d.materialInput));
  const materialWasteKg = round2(sumField(current, (d) => d.materialWaste));
  const materialCostIdr = Math.round(sumField(current, (d) => d.materialCost));
  const prevMaterial = sumField(previous, (d) => d.materialInput);

  const materialEfficiencyPct =
    materialKg > 0 ? round2(((materialKg - materialWasteKg) / materialKg) * 100) : 0;

  const totalCostIdr = energyCostIdr + waterCostIdr + materialCostIdr;
  const prevTotalCost =
    sumField(previous, (d) => d.energyCost + d.waterCost + d.materialCost);

  const daysCount = currDays;
  const avgEnergy = energyKwh / daysCount;
  const avgWater = waterM3 / daysCount;

  const efficiencyScore = calculateEfficiencyScore(
    avgEnergy,
    avgWater,
    materialEfficiencyPct,
    business.targets,
    current.length > 0
  );

  const savings = calculateSavingsAndImpact(recs, business.targets, business.conversionFactors, daily);

  // Format chart trend points (grouped by month for 12m, daily otherwise)
  let trends: DashboardPayload['trends'] = [];
  if (period === '12m') {
    const monthBuckets = new Map<string, typeof daily>();
    for (const d of daily) {
      const mKey = d.date.slice(0, 7);
      const bucket = monthBuckets.get(mKey) ?? [];
      bucket.push(d);
      monthBuckets.set(mKey, bucket);
    }
    trends = Array.from(monthBuckets.entries()).map(([mKey, list]) => {
      const [y, m] = mKey.split('-').map(Number);
      const label = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('id-ID', {
        month: 'short',
        year: '2-digit',
        timeZone: 'UTC',
      });
      const matIn = sumField(list, (x) => x.materialInput);
      const matW = sumField(list, (x) => x.materialWaste);
      return {
        label,
        date: mKey,
        energy: round2(sumField(list, (x) => x.energy)),
        energyTarget: round2(business.targets.dailyEnergyKwh * list.length),
        water: round2(sumField(list, (x) => x.water)),
        waterTarget: round2(business.targets.dailyWaterM3 * list.length),
        material: round2(matIn),
        materialWaste: round2(matW),
        materialEfficiency: matIn > 0 ? round2(((matIn - matW) / matIn) * 100) : 0,
      };
    });
  } else {
    trends = current.map((d) => {
      const [y, m, day] = d.date.split('-').map(Number);
      const label = new Date(Date.UTC(y, m - 1, day)).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
      });
      return {
        label,
        date: d.date,
        energy: d.energy,
        energyTarget: business.targets.dailyEnergyKwh,
        water: d.water,
        waterTarget: business.targets.dailyWaterM3,
        material: d.materialInput,
        materialWaste: d.materialWaste,
        materialEfficiency:
          d.materialInput > 0
            ? round2(((d.materialInput - d.materialWaste) / d.materialInput) * 100)
            : 0,
      };
    });
  }

  const sparkWindow = daily.slice(-10);
  const insights = buildRuleBasedInsights(daily, business.targets, anomalies);

  return {
    business,
    user,
    period,
    hasData: entries.length > 0,
    totalEntries: entries.length,
    kpis: {
      totalCostIdr,
      totalCostChangePct: pctChangeAvg(totalCostIdr, currDays, prevTotalCost, prevDays),
      energyKwh,
      energyCostIdr,
      energyChangePct: pctChangeAvg(energyKwh, currDays, prevEnergy, prevDays),
      waterM3,
      waterCostIdr,
      waterChangePct: pctChangeAvg(waterM3, currDays, prevWater, prevDays),
      materialKg,
      materialWasteKg,
      materialEfficiencyPct,
      materialCostIdr,
      materialChangePct: pctChangeAvg(materialKg, currDays, prevMaterial, prevDays),
      estimatedSavingsIdr:
        savings.completedSavingsIdr > 0
          ? savings.completedSavingsIdr
          : savings.projectedSavingsIdr,
      efficiencyScore,
    },
    trends,
    sparklines: {
      energy: sparkWindow.map((d) => d.energy),
      water: sparkWindow.map((d) => d.water),
      material: sparkWindow.map((d) => d.materialInput),
      cost: sparkWindow.map((d) => d.energyCost + d.waterCost + d.materialCost),
      savings: savings.monthlyTrend.map((m) => m.costSavingsIdr),
      score: sparkWindow.map((d) =>
        calculateEfficiencyScore(
          d.energy,
          d.water,
          d.materialInput > 0 ? ((d.materialInput - d.materialWaste) / d.materialInput) * 100 : 0,
          business.targets,
          true
        ).overall
      ),
    },
    insights,
    anomalies,
    recommendations: recs,
    savings,
  };
}

// ---------- AUTH ROUTES ----------

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter').max(80),
  email: z.string().trim().email('Format email tidak valid').max(120),
  password: z.string().min(8, 'Password minimal 8 karakter').max(120),
  businessName: z.string().trim().min(2, 'Nama bisnis minimal 2 karakter').max(100),
  businessType: z.string().trim().min(2).max(60),
  industry: z.string().trim().min(2).max(80),
  scale: z.string().trim().min(2).max(80),
  location: z.string().trim().min(2).max(100),
});

app.post('/api/auth/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Data registrasi tidak valid.' });
    return;
  }

  const store = getStore();
  const normalizedEmail = parsed.data.email.toLowerCase();
  if (store.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    res.status(409).json({ error: 'Email tersebut sudah terdaftar. Silakan masuk.' });
    return;
  }

  const now = new Date().toISOString();
  const businessId = `biz-${crypto.randomUUID()}`;
  const userId = `usr-${crypto.randomUUID()}`;
  const { hash, salt } = hashPassword(parsed.data.password);

  const business: Business = {
    id: businessId,
    name: parsed.data.businessName,
    businessType: parsed.data.businessType,
    industry: parsed.data.industry,
    scale: parsed.data.scale,
    location: parsed.data.location,
    unitEnergy: 'kWh',
    unitWater: 'm³',
    unitMaterial: 'kg',
    currency: 'IDR',
    isDemo: false,
    targets: {
      dailyEnergyKwh: 180,
      dailyWaterM3: 8,
      materialEfficiencyPct: 92,
      energyTariffIdr: 1445,
      waterTariffIdr: 8500,
      materialCostPerKgIdr: 18000,
    },
    conversionFactors: {
      energyKgCo2PerKwh: 0.85,
      energySource: 'Faktor emisi jaringan listrik Jawa-Bali (ESDM)',
      waterKgCo2PerM3: 0.344,
      waterSource: 'Referensi pengolahan & distribusi air bersih',
      materialKgCo2PerKg: 1.9,
      materialSource: 'Estimasi rata-rata limbah bahan baku organik',
    },
    notifications: {
      anomalyAlerts: true,
      weeklyDigest: true,
      targetThresholdPct: 12,
    },
    iotApiKeyPrefix: `ek_${crypto.randomBytes(4).toString('hex')}`,
    createdAt: now,
  };

  const user = {
    id: userId,
    businessId,
    name: parsed.data.name,
    email: normalizedEmail,
    role: 'Owner' as const,
    passwordHash: hash,
    passwordSalt: salt,
    createdAt: now,
  };

  store.businesses.push(business);
  store.users.push(user);
  saveStore(store);

  const token = signSessionToken({ userId, businessId, isDemo: false });
  res.status(201).json({
    token,
    user: toPublicUser(user),
    business,
  });
});

const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
});

app.post('/api/auth/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Email dan password wajib diisi.' });
    return;
  }

  const store = getStore();
  const normalizedEmail = parsed.data.email.toLowerCase();
  const user = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!user || !verifyPassword(parsed.data.password, user.passwordSalt, user.passwordHash)) {
    res.status(401).json({ error: 'Email atau password tidak sesuai.' });
    return;
  }

  const business = store.businesses.find((b) => b.id === user.businessId);
  if (!business) {
    res.status(404).json({ error: 'Profil bisnis tidak ditemukan.' });
    return;
  }

  const token = signSessionToken({
    userId: user.id,
    businessId: business.id,
    isDemo: business.isDemo,
  });

  res.json({
    token,
    user: toPublicUser(user),
    business,
  });
});

app.post('/api/auth/demo', (_req, res) => {
  const store = getStore();
  const user = store.users.find((u) => u.id === DEMO_USER_ID);
  const business = store.businesses.find((b) => b.id === DEMO_BUSINESS_ID);
  if (!user || !business) {
    resetDemoWorkspace();
  }
  const freshStore = getStore();
  const freshUser = freshStore.users.find((u) => u.id === DEMO_USER_ID)!;
  const freshBiz = freshStore.businesses.find((b) => b.id === DEMO_BUSINESS_ID)!;

  const token = signSessionToken({
    userId: freshUser.id,
    businessId: freshBiz.id,
    isDemo: true,
  });

  res.json({
    token,
    user: toPublicUser(freshUser),
    business: freshBiz,
  });
});

app.post('/api/auth/demo/reset', requireAuth, (req: AuthenticatedRequest, res) => {
  if (!req.auth?.isDemo) {
    res.status(403).json({ error: 'Reset hanya tersedia pada mode demo.' });
    return;
  }
  resetDemoWorkspace();
  res.json({ ok: true, message: 'Data simulasi demo telah dikembalikan ke kondisi awal.' });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const emailSchema = z.object({ email: z.string().trim().email('Masukkan email yang valid.') });
  const parsed = emailSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Email tidak valid.' });
    return;
  }

  const store = getStore();
  const normalized = parsed.data.email.toLowerCase();
  const exists = store.users.some((u) => u.email.toLowerCase() === normalized);
  if (exists) {
    store.resetTokens = store.resetTokens.filter((t) => t.expiresAt > Date.now());
    store.resetTokens.push({
      email: normalized,
      token: crypto.randomBytes(24).toString('hex'),
      expiresAt: Date.now() + 15 * 60 * 1000,
    });
    saveStore(store);
  }

  res.json({
    ok: true,
    message:
      'Jika email terdaftar, tautan reset password akan dikirim. Pada lingkungan demo lokal, pengiriman email SMTP belum dikonfigurasi.',
  });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    user: req.auth!.user,
    business: req.auth!.business,
  });
});

// ---------- DASHBOARD ROUTE ----------

app.get('/api/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
  const rawPeriod = String(req.query.period ?? '30d');
  const period: PeriodFilter =
    rawPeriod === 'today' || rawPeriod === '7d' || rawPeriod === '30d' || rawPeriod === '12m'
      ? rawPeriod
      : '30d';

  const payload = buildDashboardData(req.auth!.business, req.auth!.user, period);
  res.json(payload);
});

// ---------- RESOURCE MONITORING ROUTES ----------

app.get('/api/resources', requireAuth, (req: AuthenticatedRequest, res) => {
  const typeParam = String(req.query.type ?? 'all');
  const store = getStore();
  let entries = store.entries.filter((e) => e.businessId === req.auth!.business.id);
  if (typeParam === 'energy' || typeParam === 'water' || typeParam === 'material') {
    entries = entries.filter((e) => e.type === typeParam);
  }
  entries.sort((a, b) => b.date.localeCompare(a.date) || b.recordedAt.localeCompare(a.recordedAt));
  res.json({ entries });
});

const resourceEntrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal harus berformat YYYY-MM-DD'),
  type: z.enum(['energy', 'water', 'material']),
  quantity: z.number().finite().positive('Jumlah penggunaan harus lebih dari 0'),
  unit: z.enum(['kWh', 'm³', 'L', 'kg']),
  costIdr: z.number().finite().min(0, 'Biaya tidak boleh negatif'),
  productionVolume: z.number().finite().min(0).optional().default(0),
  productionUnit: z.string().max(30).optional().default('unit'),
  targetQuantity: z.number().finite().min(0).optional(),
  materialName: z.string().max(80).optional(),
  materialInputQty: z.number().finite().min(0).optional(),
  materialUsedQty: z.number().finite().min(0).optional(),
  materialWasteQty: z.number().finite().min(0).optional(),
  notes: z.string().max(300).optional(),
});

app.post('/api/resources', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = resourceEntrySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' });
    return;
  }

  const d = parsed.data;
  const domainCheck = validateConsumptionInput({
    date: d.date,
    type: d.type,
    quantity: d.quantity,
    unit: d.unit,
    costIdr: d.costIdr,
    productionVolume: d.productionVolume,
    materialInputQty: d.type === 'material' ? d.materialInputQty ?? d.quantity : undefined,
    materialWasteQty: d.type === 'material' ? d.materialWasteQty ?? 0 : undefined,
  });

  if (!domainCheck.valid) {
    res.status(400).json({ error: domainCheck.errors[0] });
    return;
  }

  const business = req.auth!.business;
  const store = getStore();
  const entry: ResourceEntry = {
    id: `ent-${crypto.randomUUID()}`,
    businessId: business.id,
    date: d.date,
    recordedAt: new Date().toISOString(),
    type: d.type,
    quantity: round2(d.quantity),
    unit: d.unit,
    costIdr: Math.round(d.costIdr),
    productionVolume: d.productionVolume,
    productionUnit: d.productionUnit,
    targetQuantity:
      d.targetQuantity ??
      (d.type === 'energy'
        ? business.targets.dailyEnergyKwh
        : d.type === 'water'
        ? business.targets.dailyWaterM3
        : undefined),
    materialName: d.materialName,
    materialInputQty: d.type === 'material' ? round2(d.materialInputQty ?? d.quantity) : undefined,
    materialUsedQty:
      d.type === 'material'
        ? round2(
            d.materialUsedQty ?? Math.max(0, (d.materialInputQty ?? d.quantity) - (d.materialWasteQty ?? 0))
          )
        : undefined,
    materialWasteQty: d.type === 'material' ? round2(d.materialWasteQty ?? 0) : undefined,
    source: 'manual',
    notes: d.notes,
  };

  store.entries.push(entry);
  saveStore(store);

  res.status(201).json({ entry });
});

app.delete('/api/resources/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const store = getStore();
  const idx = store.entries.findIndex(
    (e) => e.id === req.params.id && e.businessId === req.auth!.business.id
  );
  if (idx === -1) {
    res.status(404).json({ error: 'Data tidak ditemukan atau tidak memiliki akses.' });
    return;
  }
  store.entries.splice(idx, 1);
  saveStore(store);
  res.json({ ok: true });
});

app.post('/api/resources/csv', requireAuth, (req: AuthenticatedRequest, res) => {
  const schema = z.object({ csvText: z.string().min(10, 'Konten CSV kosong').max(500_000) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'CSV tidak valid.' });
    return;
  }

  const result = parseConsumptionCsv(parsed.data.csvText);
  if (result.validRows.length === 0) {
    res.status(400).json({
      error: 'Tidak ada baris CSV valid yang dapat diimpor.',
      errors: result.errors,
    });
    return;
  }

  const store = getStore();
  const now = new Date().toISOString();
  const inserted: ResourceEntry[] = result.validRows.slice(0, 500).map((row) => ({
    ...row,
    id: `csv-${crypto.randomUUID()}`,
    businessId: req.auth!.business.id,
    recordedAt: now,
    source: 'csv',
  }));

  store.entries.push(...inserted);
  saveStore(store);

  res.status(201).json({
    importedCount: inserted.length,
    skippedCount: result.errors.length,
    errors: result.errors.slice(0, 20),
  });
});

// IoT-ready ingestion endpoint (requires authenticated business session)
app.post('/api/iot/ingest', requireAuth, (req: AuthenticatedRequest, res) => {
  const schema = z.object({
    deviceId: z.string().min(2).max(60),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    type: z.enum(['energy', 'water', 'material']),
    value: z.number().finite().positive(),
    unit: z.enum(['kWh', 'm³', 'L', 'kg']),
    productionVolume: z.number().finite().min(0).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Payload sensor tidak valid.' });
    return;
  }

  const b = req.auth!.business;
  const d = parsed.data;
  const costIdr =
    d.type === 'energy'
      ? d.value * b.targets.energyTariffIdr
      : d.type === 'water'
      ? normalizeWaterToM3(d.value, d.unit) * b.targets.waterTariffIdr
      : d.value * b.targets.materialCostPerKgIdr;

  const store = getStore();
  const entry: ResourceEntry = {
    id: `iot-${crypto.randomUUID()}`,
    businessId: b.id,
    date: d.date,
    recordedAt: new Date().toISOString(),
    type: d.type,
    quantity: round2(d.value),
    unit: d.unit,
    costIdr: Math.round(costIdr),
    productionVolume: d.productionVolume ?? 0,
    productionUnit: 'unit',
    source: 'iot',
    notes: `Ingest otomatis dari sensor ${d.deviceId}`,
  };
  store.entries.push(entry);
  saveStore(store);

  res.status(201).json({ accepted: true, entry });
});

// ---------- FORECASTING ----------

app.get('/api/forecast', requireAuth, (req: AuthenticatedRequest, res) => {
  const rawH = Number(req.query.horizon ?? 7);
  const horizon: ForecastHorizon = rawH === 14 ? 14 : rawH === 30 ? 30 : 7;
  const store = getStore();
  const entries = store.entries.filter((e) => e.businessId === req.auth!.business.id);
  const targets = req.auth!.business.targets;

  res.json({
    horizon,
    energy: generateResourceForecast(entries, 'energy', horizon, targets),
    water: generateResourceForecast(entries, 'water', horizon, targets),
    material: generateResourceForecast(entries, 'material', horizon, targets),
  });
});

// ---------- RECOMMENDATIONS ----------

app.get('/api/recommendations', requireAuth, (req: AuthenticatedRequest, res) => {
  const store = getStore();
  const recs = store.recommendations.filter((r) => r.businessId === req.auth!.business.id);
  res.json({ recommendations: recs });
});

app.patch('/api/recommendations/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const statusSchema = z.object({
    status: z.enum(['Pending', 'In Progress', 'Completed']),
  });
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Status tindakan tidak valid.' });
    return;
  }

  const store = getStore();
  const rec = store.recommendations.find(
    (r) => r.id === req.params.id && r.businessId === req.auth!.business.id
  );
  if (!rec) {
    res.status(404).json({ error: 'Rekomendasi tidak ditemukan.' });
    return;
  }

  rec.status = parsed.data.status;
  rec.updatedAt = new Date().toISOString();
  saveStore(store);

  res.json({ recommendation: rec });
});

// ---------- GEMINI AI DEEP ANALYSIS ----------

app.post('/api/ai/analyze', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const store = getStore();
    const business = req.auth!.business;
    const entries = store.entries
      .filter((e) => e.businessId === business.id)
      .sort((a, b) => a.date.localeCompare(b.date));

    if (entries.length < 3) {
      res.status(400).json({
        error:
          'Data operasional belum mencukupi untuk analisis AI mendalam. Tambahkan minimal 3 catatan konsumsi terlebih dahulu.',
      });
      return;
    }

    const daily = buildDailySeries(entries);
    const anomalies = detectAnomalies(entries, business.targets);
    const energyForecast = generateResourceForecast(entries, 'energy', 7, business.targets);
    const waterForecast = generateResourceForecast(entries, 'water', 7, business.targets);

    const aiResult = await runGeminiResourceAnalysis({
      business,
      recentDaily: daily,
      anomalies,
      energyForecast,
      waterForecast,
    });

    // Save generated AI recommendations cleanly without duplicating existing rule-based items
    const now = new Date().toISOString();
    const keptExisting = store.recommendations.filter(
      (r) => r.businessId !== business.id || r.source === 'rule-based'
    );
    const newAiRecs: RecommendationItem[] = aiResult.recommendations.slice(0, 3).map((rec, i) => ({
      id: `rec-ai-${business.id}-${Date.now()}-${i}`,
      businessId: business.id,
      resourceType: rec.resourceType as ResourceType,
      title: rec.title,
      problemDetected: rec.problemDetected,
      recommendedAction: rec.recommendedAction,
      supportingData: rec.supportingData,
      estimatedSavingsIdrPerMonth: Math.max(0, Math.round(rec.estimatedSavingsIdrPerMonth)),
      estimatedResourceReduction: rec.estimatedResourceReduction,
      priority: rec.priority,
      status: 'Pending',
      source: 'gemini-ai',
      createdAt: now,
      updatedAt: now,
    }));

    store.recommendations = [...keptExisting, ...newAiRecs];
    saveStore(store);

    res.json({ analysis: aiResult, addedRecommendations: newAiRecs });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menjalankan analisis AI.';
    console.error('[ECOSYNK] Gemini analysis error:', message);
    res.status(502).json({ error: message });
  }
});

// ---------- REPORTS ----------

app.get('/api/reports', requireAuth, (req: AuthenticatedRequest, res) => {
  const store = getStore();
  const reports = store.reports
    .filter((r) => r.businessId === req.auth!.business.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ reports });
});

app.post('/api/reports', requireAuth, (req: AuthenticatedRequest, res) => {
  const schema = z.object({
    title: z.string().trim().min(3).max(140),
    period: z.enum(['today', '7d', '30d', '12m']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Judul atau periode laporan tidak valid.' });
    return;
  }

  const dash = buildDashboardData(req.auth!.business, req.auth!.user, parsed.data.period);
  const record: ReportRecord = {
    id: `rep-${crypto.randomUUID()}`,
    businessId: req.auth!.business.id,
    title: parsed.data.title,
    period: parsed.data.period,
    createdAt: new Date().toISOString(),
    createdBy: req.auth!.user.name,
    summaryCostIdr: dash.kpis.totalCostIdr,
    anomaliesCount: dash.anomalies.length,
    recommendationsCount: dash.recommendations.length,
    estimatedSavingsIdr: dash.savings.projectedSavingsIdr,
  };

  const store = getStore();
  store.reports.push(record);
  saveStore(store);

  res.status(201).json({ report: record });
});

// ---------- SETTINGS ----------

const settingsSchema = z.object({
  name: z.string().trim().min(2).max(100),
  businessType: z.string().trim().min(2).max(60),
  industry: z.string().trim().min(2).max(80),
  scale: z.string().trim().min(2).max(80),
  location: z.string().trim().min(2).max(100),
  unitWater: z.enum(['m³', 'L']),
  targets: z.object({
    dailyEnergyKwh: z.number().finite().positive().max(1_000_000),
    dailyWaterM3: z.number().finite().positive().max(100_000),
    materialEfficiencyPct: z.number().finite().min(50).max(100),
    energyTariffIdr: z.number().finite().positive().max(100_000),
    waterTariffIdr: z.number().finite().positive().max(500_000),
    materialCostPerKgIdr: z.number().finite().positive().max(5_000_000),
  }),
  conversionFactors: z.object({
    energyKgCo2PerKwh: z.number().finite().positive().max(10),
    energySource: z.string().trim().min(2).max(120),
    waterKgCo2PerM3: z.number().finite().positive().max(10),
    waterSource: z.string().trim().min(2).max(120),
    materialKgCo2PerKg: z.number().finite().positive().max(25),
    materialSource: z.string().trim().min(2).max(120),
  }),
  notifications: z.object({
    anomalyAlerts: z.boolean(),
    weeklyDigest: z.boolean(),
    targetThresholdPct: z.number().finite().min(5).max(50),
  }),
});

app.put('/api/settings', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Pengaturan tidak valid.' });
    return;
  }

  const store = getStore();
  const biz = store.businesses.find((b) => b.id === req.auth!.business.id);
  if (!biz) {
    res.status(404).json({ error: 'Profil bisnis tidak ditemukan.' });
    return;
  }

  biz.name = parsed.data.name;
  biz.businessType = parsed.data.businessType;
  biz.industry = parsed.data.industry;
  biz.scale = parsed.data.scale;
  biz.location = parsed.data.location;
  biz.unitWater = parsed.data.unitWater;
  biz.targets = parsed.data.targets;
  biz.conversionFactors = parsed.data.conversionFactors;
  biz.notifications = parsed.data.notifications;
  saveStore(store);

  res.json({ business: biz });
});

// Fallback for unknown API routes
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
});

async function startServer() {
  const PORT = Number(process.env.PORT ?? 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[ECOSYNK] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[ECOSYNK] Failed to start server:', err);
  process.exit(1);
});
