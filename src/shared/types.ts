export type ResourceType = 'energy' | 'water' | 'material';
export type PeriodFilter = 'today' | '7d' | '30d' | '12m';
export type ForecastHorizon = 7 | 14 | 30;
export type RecommendationStatus = 'Pending' | 'In Progress' | 'Completed';
export type SeverityLevel = 'Rendah' | 'Sedang' | 'Tinggi';

export interface ConversionFactors {
  energyKgCo2PerKwh: number;
  energySource: string;
  waterKgCo2PerM3: number;
  waterSource: string;
  materialKgCo2PerKg: number;
  materialSource: string;
}

export interface ResourceTargets {
  dailyEnergyKwh: number;
  dailyWaterM3: number;
  materialEfficiencyPct: number;
  energyTariffIdr: number;
  waterTariffIdr: number;
  materialCostPerKgIdr: number;
}

export interface NotificationSettings {
  anomalyAlerts: boolean;
  weeklyDigest: boolean;
  targetThresholdPct: number;
}

export interface Business {
  id: string;
  name: string;
  businessType: string;
  industry: string;
  scale: string;
  location: string;
  unitEnergy: 'kWh';
  unitWater: 'm³' | 'L';
  unitMaterial: 'kg';
  currency: 'IDR';
  isDemo: boolean;
  targets: ResourceTargets;
  conversionFactors: ConversionFactors;
  notifications: NotificationSettings;
  iotApiKeyPrefix: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  businessId: string;
  name: string;
  email: string;
  role: 'Owner' | 'Manager' | 'Operator';
  createdAt: string;
}

export interface ResourceEntry {
  id: string;
  businessId: string;
  date: string; // YYYY-MM-DD
  recordedAt: string; // ISO string
  type: ResourceType;
  quantity: number;
  unit: 'kWh' | 'm³' | 'L' | 'kg';
  costIdr: number;
  productionVolume: number;
  productionUnit: string;
  targetQuantity?: number;
  materialName?: string;
  materialInputQty?: number;
  materialUsedQty?: number;
  materialWasteQty?: number;
  source: 'manual' | 'csv' | 'iot' | 'demo';
  notes?: string;
}

export interface AnomalyItem {
  id: string;
  resourceType: ResourceType;
  date: string;
  actualValue: number;
  baselineValue: number;
  targetValue: number;
  deviationPct: number;
  zScore: number;
  unit: string;
  severity: SeverityLevel;
  title: string;
  probableCause: string;
  potentialCostImpactIdr: number;
  suggestedAction: string;
  method: 'statistical-ma7';
}

export interface RecommendationItem {
  id: string;
  businessId: string;
  resourceType: ResourceType;
  title: string;
  problemDetected: string;
  recommendedAction: string;
  supportingData: string;
  estimatedSavingsIdrPerMonth: number;
  estimatedResourceReduction: string;
  priority: SeverityLevel;
  status: RecommendationStatus;
  source: 'rule-based' | 'gemini-ai';
  createdAt: string;
  updatedAt: string;
}

export interface AIInsight {
  id: string;
  resourceType: ResourceType | 'general';
  severity: SeverityLevel;
  message: string;
  supportingMetric: string;
  source: 'rule-based' | 'gemini-ai';
}

export interface ForecastPoint {
  date: string;
  label: string;
  historical?: number;
  predicted?: number;
  lowerBound?: number;
  upperBound?: number;
  target: number;
}

export interface ResourceForecast {
  resourceType: ResourceType;
  unit: string;
  horizon: ForecastHorizon;
  sufficientData: boolean;
  historicalCount: number;
  minRequiredPoints: number;
  confidencePct: number;
  confidenceLabel: 'Tinggi' | 'Sedang' | 'Rendah' | 'Belum Cukup Data';
  method: string;
  totalPredicted: number;
  estimatedCostIdr: number;
  vsTargetPct: number;
  points: ForecastPoint[];
}

export interface SavingsBreakdown {
  completedSavingsIdr: number;
  projectedSavingsIdr: number;
  energySavingsIdr: number;
  waterSavingsIdr: number;
  materialSavingsIdr: number;
  co2ReductionKg: number;
  waterSavedM3: number;
  wasteReducedKg: number;
  monthlyTrend: Array<{
    month: string;
    costSavingsIdr: number;
    co2ReductionKg: number;
  }>;
  assumptionsNote: string;
  completedCount: number;
  totalRecommendations: number;
}

export interface EfficiencyScore {
  overall: number;
  energyScore: number;
  waterScore: number;
  materialScore: number;
  label: 'Sangat Baik' | 'Baik' | 'Perlu Perhatian' | 'Belum Cukup Data';
}

export interface DashboardPayload {
  business: Business;
  user: UserProfile;
  period: PeriodFilter;
  hasData: boolean;
  totalEntries: number;
  kpis: {
    totalCostIdr: number;
    totalCostChangePct: number;
    energyKwh: number;
    energyCostIdr: number;
    energyChangePct: number;
    waterM3: number;
    waterCostIdr: number;
    waterChangePct: number;
    materialKg: number;
    materialWasteKg: number;
    materialEfficiencyPct: number;
    materialCostIdr: number;
    materialChangePct: number;
    estimatedSavingsIdr: number;
    efficiencyScore: EfficiencyScore;
  };
  trends: Array<{
    label: string;
    date: string;
    energy: number;
    energyTarget: number;
    water: number;
    waterTarget: number;
    material: number;
    materialWaste: number;
    materialEfficiency: number;
  }>;
  sparklines: {
    energy: number[];
    water: number[];
    material: number[];
    cost: number[];
    savings: number[];
    score: number[];
  };
  insights: AIInsight[];
  anomalies: AnomalyItem[];
  recommendations: RecommendationItem[];
  savings: SavingsBreakdown;
}

export interface GeminiAnalysisResponse {
  summary: string;
  insights: Array<{
    resourceType: ResourceType | 'general';
    severity: SeverityLevel;
    message: string;
    supportingMetric: string;
  }>;
  recommendations: Array<{
    resourceType: ResourceType;
    title: string;
    problemDetected: string;
    recommendedAction: string;
    supportingData: string;
    estimatedSavingsIdrPerMonth: number;
    estimatedResourceReduction: string;
    priority: SeverityLevel;
  }>;
  generatedAt: string;
  model: string;
}

export interface ReportRecord {
  id: string;
  businessId: string;
  title: string;
  period: PeriodFilter;
  createdAt: string;
  createdBy: string;
  summaryCostIdr: number;
  anomaliesCount: number;
  recommendationsCount: number;
  estimatedSavingsIdr: number;
}
