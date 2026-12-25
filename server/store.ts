import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  Business,
  RecommendationItem,
  ReportRecord,
  ResourceEntry,
  UserProfile,
} from '../src/shared/types';
import {
  DEMO_BUSINESS_ID,
  DEMO_EMAIL,
  DEMO_USER_ID,
  createDemoBusiness,
  createDemoEntries,
  createInitialDemoRecommendations,
  createInitialDemoReports,
} from './demoData';

export interface StoredUser extends UserProfile {
  passwordHash: string;
  passwordSalt: string;
}

export interface ResetToken {
  email: string;
  token: string;
  expiresAt: number;
}

export interface StoreData {
  users: StoredUser[];
  businesses: Business[];
  entries: ResourceEntry[];
  recommendations: RecommendationItem[];
  reports: ReportRecord[];
  resetTokens: ResetToken[];
}

// Di Vercel hanya /tmp yang bisa ditulis, dan isinya sementara.
const DATA_DIR = process.env.VERCEL ? '/tmp/savira-data' : path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'ecosynk-store.json');

if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid store path configuration');
}

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function signSessionToken(payload: {
  userId: string;
  businessId: string;
  isDemo: boolean;
}): string {
  const data = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const encoded = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token: string
): { userId: string; businessId: string; isDemo: boolean } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
    if (typeof parsed.userId !== 'string' || typeof parsed.businessId !== 'string') return null;
    return {
      userId: parsed.userId,
      businessId: parsed.businessId,
      isDemo: Boolean(parsed.isDemo),
    };
  } catch {
    return null;
  }
}

// Nama yang disapa di mode demo. Ganti di sini bila perlu.
const DEMO_USER_NAME = 'April';

function seedStore(): StoreData {
  const demoBusiness = createDemoBusiness();
  const demoPassword = crypto.randomBytes(24).toString('hex');
  const { hash, salt } = hashPassword(demoPassword);

  const demoUser: StoredUser = {
    id: DEMO_USER_ID,
    businessId: DEMO_BUSINESS_ID,
    name: DEMO_USER_NAME,
    email: DEMO_EMAIL,
    role: 'Owner',
    passwordHash: hash,
    passwordSalt: salt,
    createdAt: '2026-06-01T08:00:00.000Z',
  };

  return {
    users: [demoUser],
    businesses: [demoBusiness],
    entries: createDemoEntries('2026-12-22'),
    recommendations: createInitialDemoRecommendations(),
    reports: createInitialDemoReports(),
    resetTokens: [],
  };
}

let cachedStore: StoreData | null = null;

export function getStore(): StoreData {
  if (cachedStore) return cachedStore;

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as StoreData;
      if (parsed && Array.isArray(parsed.businesses) && Array.isArray(parsed.users)) {
        // Data demo lama di disk ikut memakai nama terbaru.
        const demoUser = parsed.users.find((u) => u.id === DEMO_USER_ID);
        if (demoUser) demoUser.name = DEMO_USER_NAME;
        cachedStore = parsed;
        return cachedStore;
      }
    }
  } catch (err) {
    console.error('[ECOSYNK] Failed to load existing store, initializing fresh seed:', err);
  }

  cachedStore = seedStore();
  saveStore(cachedStore);
  return cachedStore;
}

export function saveStore(store: StoreData): void {
  cachedStore = store;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, `ecosynk-store.${process.pid}.tmp`);
  if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp store path');
  }
  const json = JSON.stringify(store, null, 2);
  try {
    fs.writeFileSync(tmpPath, json, 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (renameErr) {
    // Di Windows, OneDrive atau antivirus bisa mengunci file sehingga rename gagal (EPERM/EBUSY).
    try {
      fs.writeFileSync(STORE_PATH, json, 'utf8');
      fs.rmSync(tmpPath, { force: true });
    } catch {
      console.error('[SAVIRA] Data belum tersimpan ke disk, hanya ada di memori:', renameErr);
    }
  }
}

export function toPublicUser(u: StoredUser): UserProfile {
  return {
    id: u.id,
    businessId: u.businessId,
    name: u.name,
    email: u.email,
    role: u.role,
    createdAt: u.createdAt,
  };
}

export function resetDemoWorkspace(): void {
  const store = getStore();
  store.businesses = store.businesses.filter((b) => b.id !== DEMO_BUSINESS_ID);
  store.entries = store.entries.filter((e) => e.businessId !== DEMO_BUSINESS_ID);
  store.recommendations = store.recommendations.filter((r) => r.businessId !== DEMO_BUSINESS_ID);
  store.reports = store.reports.filter((r) => r.businessId !== DEMO_BUSINESS_ID);

  store.businesses.push(createDemoBusiness());
  store.entries.push(...createDemoEntries('2026-12-22'));
  store.recommendations.push(...createInitialDemoRecommendations());
  store.reports.push(...createInitialDemoReports());
  saveStore(store);
}
