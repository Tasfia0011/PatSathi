import type { JuteVariety } from './index';

export interface RettingRecord {
  id: string;
  batchLabel: string;
  variety: JuteVariety;
  waterType: 'slow_canal' | 'pond_still' | 'ribbon_tank';
  waterTempC: number;
  waterPh: number;
  waterClarity: 'clear' | 'moderate' | 'muddy';
  daysElapsed: number;
  predictedProgressPercent: number;
  predictedGradeBand: string;
  qualityRisk: string;
  dryingTempC?: number;
  dryingHumidityPercent?: number;
  dryingHours?: number;
  dryingRiskLevel?: 'Low' | 'Moderate' | 'High';
  labourCostBdt?: number;
  waterCostBdt?: number;
  otherCostBdt?: number;
  createdAt: string;
}

export interface GradeDispute {
  id: string;
  sampleId: string;
  sampleCode: string;
  requesterId: string;
  requesterName: string;
  disputedGrade: string;
  reason: string;
  status: 'open' | 'reviewed';
  resolutionNote?: string;
  createdAt: string;
}

export interface WasteRecord {
  id: string;
  wasteType: 'jute_sticks' | 'caddies_short_fibre' | 'root_cuttings' | 'retting_sludge' | 'mill_dust';
  quantityKg: number;
  moisturePercent: number;
  recommendedReuse: string;
  estimatedValueBdt: number;
  waterUsedLiters: number;
  fibreOutputKg: number;
  dieselOrPowerKwh: number;
  estimatedCo2Kg: number;
  createdAt: string;
}

export interface MillMachine {
  id: string;
  name: string;
  stage: 'Softening' | 'Carding' | 'Drawing' | 'Spinning' | 'Weaving';
  hoursSinceService: number;
  serviceIntervalHours: number;
  vibrationStatus: 'Normal' | 'Elevated' | 'Critical';
  tempC: number;
}

export interface ProductionLossLog {
  id: string;
  stage: 'Root Cutting' | 'Carding' | 'Spinning' | 'Winding' | 'Weaving';
  inputKg: number;
  outputKg: number;
  lossKg: number;
  cause: string;
}
