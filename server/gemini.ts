import { GoogleGenAI } from '@google/genai';
import type { AnomalyItem, Business, GeminiAnalysisResponse, ResourceForecast } from '../src/shared/types';
import type { DailySeriesPoint } from '../src/shared/analytics';

let sharedClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY belum dikonfigurasi di server. Silakan atur API key melalui Settings > Secrets.'
    );
  }
  if (!sharedClient) {
    sharedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedClient;
}

export async function runGeminiResourceAnalysis(params: {
  business: Business;
  recentDaily: DailySeriesPoint[];
  anomalies: AnomalyItem[];
  energyForecast: ResourceForecast;
  waterForecast: ResourceForecast;
}): Promise<GeminiAnalysisResponse> {
  const ai = getGeminiClient();
  const { business, recentDaily, anomalies, energyForecast, waterForecast } = params;

  const compactData = {
    business: {
      name: business.name,
      type: business.businessType,
      industry: business.industry,
      scale: business.scale,
      location: business.location,
      targets: business.targets,
    },
    recentDaysCount: recentDaily.length,
    recentSample: recentDaily.slice(-10).map((d) => ({
      date: d.date,
      energyKwh: d.energy,
      waterM3: d.water,
      materialInputKg: d.materialInput,
      materialWasteKg: d.materialWaste,
      productionVolume: d.productionVolume,
    })),
    anomaliesDetected: anomalies.slice(0, 6).map((a) => ({
      resource: a.resourceType,
      date: a.date,
      actual: a.actualValue,
      baseline: a.baselineValue,
      deviationPct: a.deviationPct,
      severity: a.severity,
      costImpactIdr: a.potentialCostImpactIdr,
    })),
    forecasts: {
      energy7dTotalKwh: energyForecast.sufficientData ? energyForecast.totalPredicted : null,
      energyEstimatedCostIdr: energyForecast.sufficientData ? energyForecast.estimatedCostIdr : null,
      water7dTotalM3: waterForecast.sufficientData ? waterForecast.totalPredicted : null,
      waterEstimatedCostIdr: waterForecast.sufficientData ? waterForecast.estimatedCostIdr : null,
    },
  };

  const prompt = `Analisis data operasional sumber daya berikut secara objektif, kuantitatif, dan praktis dalam Bahasa Indonesia. Jangan mengarang angka di luar data yang diberikan.

Data operasional:
${JSON.stringify(compactData, null, 2)}

Berikan:
1. Ringkasan eksekutif (maksimal 2-3 kalimat).
2. 3 insight utama berbasis data yang benar-benar ada.
3. 2-3 rekomendasi penghematan spesifik yang dapat ditindaklanjuti sesuai bidang industri ${business.industry}, lengkap dengan estimasi penghematan bulanan realistis dalam IDR dan pengurangan sumber daya.`;

  const model = 'gemini-helium';

  const interaction = await ai.interactions.create({
    model,
    input: prompt,
    system_instruction:
      'Anda adalah konsultan keberlanjutan dan analis efisiensi sumber daya operasional untuk UMKM serta perusahaan di Indonesia. Jawab selalu dalam format JSON sesuai skema. Hindari klaim palsu; tandai estimasi secara jujur.',
    generation_config: {
      thinking_level: 'low',
    },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          insights: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                resourceType: { type: 'string', enum: ['energy', 'water', 'material', 'general'] },
                severity: { type: 'string', enum: ['Rendah', 'Sedang', 'Tinggi'] },
                message: { type: 'string' },
                supportingMetric: { type: 'string' },
              },
              required: ['resourceType', 'severity', 'message', 'supportingMetric'],
            },
          },
          recommendations: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                resourceType: { type: 'string', enum: ['energy', 'water', 'material'] },
                title: { type: 'string' },
                problemDetected: { type: 'string' },
                recommendedAction: { type: 'string' },
                supportingData: { type: 'string' },
                estimatedSavingsIdrPerMonth: { type: 'number' },
                estimatedResourceReduction: { type: 'string' },
                priority: { type: 'string', enum: ['Rendah', 'Sedang', 'Tinggi'] },
              },
              required: [
                'resourceType',
                'title',
                'problemDetected',
                'recommendedAction',
                'supportingData',
                'estimatedSavingsIdrPerMonth',
                'estimatedResourceReduction',
                'priority',
              ],
            },
          },
        },
        required: ['summary', 'insights', 'recommendations'],
      },
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Model AI tidak mengembalikan hasil analisis.');
  }

  const parsed = JSON.parse(text) as Omit<GeminiAnalysisResponse, 'generatedAt' | 'model'>;
  return {
    ...parsed,
    generatedAt: new Date().toISOString(),
    model,
  };
}
