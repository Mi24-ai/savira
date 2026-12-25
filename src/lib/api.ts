import type {
  Business,
  DashboardPayload,
  ForecastHorizon,
  GeminiAnalysisResponse,
  PeriodFilter,
  RecommendationItem,
  RecommendationStatus,
  ReportRecord,
  ResourceEntry,
  ResourceForecast,
  UserProfile,
} from '../shared/types';

export interface AuthSession {
  token: string;
  user: UserProfile;
  business: Business;
}

let inMemoryToken: string | null = null;

export function setSessionToken(token: string | null): void {
  inMemoryToken = token;
}

export function getSessionToken(): string | null {
  return inMemoryToken;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string> | undefined) ?? {}),
  };

  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }

  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      headers,
    });
  } catch {
    const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
    throw new Error(
      isLocal
        ? 'Server tidak merespons. Jalankan "npm run dev" di terminal, lalu coba lagi.'
        : 'Server tidak merespons. Periksa koneksi internet, lalu coba lagi.'
    );
  }

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const errMsg =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Permintaan gagal (status ${res.status}).`;
    throw new Error(errMsg);
  }

  return data as T;
}

export const api = {
  login(email: string, password: string): Promise<AuthSession> {
    return apiFetch<AuthSession>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  register(payload: {
    name: string;
    email: string;
    password: string;
    businessName: string;
    businessType: string;
    industry: string;
    scale: string;
    location: string;
  }): Promise<AuthSession> {
    return apiFetch<AuthSession>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  startDemo(): Promise<AuthSession> {
    return apiFetch<AuthSession>('/api/auth/demo', { method: 'POST' });
  },

  resetDemo(): Promise<{ ok: boolean; message: string }> {
    return apiFetch('/api/auth/demo/reset', { method: 'POST' });
  },

  forgotPassword(email: string): Promise<{ ok: boolean; message: string }> {
    return apiFetch('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  getDashboard(period: PeriodFilter): Promise<DashboardPayload> {
    return apiFetch<DashboardPayload>(`/api/dashboard?period=${encodeURIComponent(period)}`);
  },

  getResources(type: 'all' | 'energy' | 'water' | 'material' = 'all'): Promise<{ entries: ResourceEntry[] }> {
    return apiFetch(`/api/resources?type=${encodeURIComponent(type)}`);
  },

  addResource(payload: {
    date: string;
    type: 'energy' | 'water' | 'material';
    quantity: number;
    unit: 'kWh' | 'm³' | 'L' | 'kg';
    costIdr: number;
    productionVolume?: number;
    productionUnit?: string;
    targetQuantity?: number;
    materialName?: string;
    materialInputQty?: number;
    materialUsedQty?: number;
    materialWasteQty?: number;
    notes?: string;
  }): Promise<{ entry: ResourceEntry }> {
    return apiFetch('/api/resources', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteResource(id: string): Promise<{ ok: boolean }> {
    return apiFetch(`/api/resources/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  importCsv(csvText: string): Promise<{
    importedCount: number;
    skippedCount: number;
    errors: Array<{ row: number; message: string }>;
  }> {
    return apiFetch('/api/resources/csv', {
      method: 'POST',
      body: JSON.stringify({ csvText }),
    });
  },

  ingestIotSample(payload: {
    deviceId: string;
    date: string;
    type: 'energy' | 'water' | 'material';
    value: number;
    unit: 'kWh' | 'm³' | 'L' | 'kg';
    productionVolume?: number;
  }): Promise<{ accepted: boolean; entry: ResourceEntry }> {
    return apiFetch('/api/iot/ingest', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getForecast(horizon: ForecastHorizon): Promise<{
    horizon: ForecastHorizon;
    energy: ResourceForecast;
    water: ResourceForecast;
    material: ResourceForecast;
  }> {
    return apiFetch(`/api/forecast?horizon=${horizon}`);
  },

  updateRecommendationStatus(
    id: string,
    status: RecommendationStatus
  ): Promise<{ recommendation: RecommendationItem }> {
    return apiFetch(`/api/recommendations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  runGeminiAnalysis(): Promise<{
    analysis: GeminiAnalysisResponse;
    addedRecommendations: RecommendationItem[];
  }> {
    return apiFetch('/api/ai/analyze', { method: 'POST' });
  },

  getReports(): Promise<{ reports: ReportRecord[] }> {
    return apiFetch('/api/reports');
  },

  createReport(title: string, period: PeriodFilter): Promise<{ report: ReportRecord }> {
    return apiFetch('/api/reports', {
      method: 'POST',
      body: JSON.stringify({ title, period }),
    });
  },

  updateSettings(payload: {
    name: string;
    businessType: string;
    industry: string;
    scale: string;
    location: string;
    unitWater: 'm³' | 'L';
    targets: Business['targets'];
    conversionFactors: Business['conversionFactors'];
    notifications: Business['notifications'];
  }): Promise<{ business: Business }> {
    return apiFetch('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
};
