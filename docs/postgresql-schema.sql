-- ECOSYNK Production PostgreSQL / Supabase Schema
-- Tenant isolation enforced via business_id foreign keys and Row Level Security (RLS)

CREATE TABLE IF NOT EXISTS businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  business_type TEXT NOT NULL,
  industry TEXT NOT NULL,
  scale TEXT NOT NULL,
  location TEXT NOT NULL,
  unit_energy TEXT NOT NULL DEFAULT 'kWh',
  unit_water TEXT NOT NULL DEFAULT 'm³',
  unit_material TEXT NOT NULL DEFAULT 'kg',
  currency TEXT NOT NULL DEFAULT 'IDR',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  iot_api_key_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('Owner', 'Manager', 'Operator')),
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resource_targets (
  business_id UUID PRIMARY KEY REFERENCES businesses(id) ON DELETE CASCADE,
  daily_energy_kwh NUMERIC(12,2) NOT NULL DEFAULT 200,
  daily_water_m3 NUMERIC(12,2) NOT NULL DEFAULT 10,
  material_efficiency_pct NUMERIC(5,2) NOT NULL DEFAULT 92,
  energy_tariff_idr NUMERIC(12,2) NOT NULL DEFAULT 1445,
  water_tariff_idr NUMERIC(12,2) NOT NULL DEFAULT 8500,
  material_cost_per_kg_idr NUMERIC(12,2) NOT NULL DEFAULT 18500,
  energy_kg_co2_per_kwh NUMERIC(8,4) NOT NULL DEFAULT 0.85,
  water_kg_co2_per_m3 NUMERIC(8,4) NOT NULL DEFAULT 0.344,
  material_kg_co2_per_kg NUMERIC(8,4) NOT NULL DEFAULT 1.9,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resource_consumption (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resource_type TEXT NOT NULL CHECK (resource_type IN ('energy', 'water', 'material')),
  quantity NUMERIC(14,3) NOT NULL CHECK (quantity > 0),
  unit TEXT NOT NULL CHECK (unit IN ('kWh', 'm³', 'L', 'kg')),
  cost_idr NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (cost_idr >= 0),
  production_volume NUMERIC(14,2) DEFAULT 0,
  production_unit TEXT DEFAULT 'unit',
  target_quantity NUMERIC(14,3),
  material_name TEXT,
  material_input_qty NUMERIC(14,3),
  material_used_qty NUMERIC(14,3),
  material_waste_qty NUMERIC(14,3),
  source TEXT NOT NULL CHECK (source IN ('manual', 'csv', 'iot', 'demo')),
  notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_resource_consumption_biz_date
  ON resource_consumption (business_id, entry_date DESC);

CREATE TABLE IF NOT EXISTS ai_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('energy', 'water', 'material', 'general')),
  severity TEXT NOT NULL CHECK (severity IN ('Rendah', 'Sedang', 'Tinggi')),
  message TEXT NOT NULL,
  supporting_metric TEXT,
  source TEXT NOT NULL CHECK (source IN ('rule-based', 'gemini-ai')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('energy', 'water', 'material')),
  horizon_days INT NOT NULL CHECK (horizon_days IN (7, 14, 30)),
  target_date DATE NOT NULL,
  predicted_value NUMERIC(14,3) NOT NULL,
  lower_bound NUMERIC(14,3) NOT NULL,
  upper_bound NUMERIC(14,3) NOT NULL,
  confidence_pct NUMERIC(5,2),
  method TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('energy', 'water', 'material')),
  title TEXT NOT NULL,
  problem_detected TEXT NOT NULL,
  recommended_action TEXT NOT NULL,
  supporting_data TEXT NOT NULL,
  estimated_savings_idr_month NUMERIC(14,2) NOT NULL DEFAULT 0,
  estimated_resource_reduction TEXT,
  priority TEXT NOT NULL CHECK (priority IN ('Rendah', 'Sedang', 'Tinggi')),
  status TEXT NOT NULL CHECK (status IN ('Pending', 'In Progress', 'Completed')) DEFAULT 'Pending',
  source TEXT NOT NULL CHECK (source IN ('rule-based', 'gemini-ai')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS savings_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  recommendation_id UUID REFERENCES recommendations(id) ON DELETE SET NULL,
  period_month DATE NOT NULL,
  cost_savings_idr NUMERIC(14,2) NOT NULL DEFAULT 0,
  energy_saved_kwh NUMERIC(14,2) NOT NULL DEFAULT 0,
  water_saved_m3 NUMERIC(14,2) NOT NULL DEFAULT 0,
  waste_reduced_kg NUMERIC(14,2) NOT NULL DEFAULT 0,
  co2_reduction_kg_est NUMERIC(14,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  period TEXT NOT NULL CHECK (period IN ('today', '7d', '30d', '12m')),
  created_by TEXT NOT NULL,
  summary_cost_idr NUMERIC(14,2) NOT NULL DEFAULT 0,
  anomalies_count INT NOT NULL DEFAULT 0,
  recommendations_count INT NOT NULL DEFAULT 0,
  estimated_savings_idr NUMERIC(14,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
