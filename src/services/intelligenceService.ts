import type {
  GradeDispute,
  JuteVariety,
  LanguageCode,
  MarketPriceRecord,
  MillMachine,
  ProductionLossLog,
  QualitySample,
  RawJuteBatch,
  RettingRecord,
  WasteRecord,
} from '../types';
import { generateId, loadDatabase, saveDatabase } from './mockDb';
import { getSupabaseClient } from './supabaseClient';

const INTEL_KEY = 'patshathi_intel_v1';

interface IntelligenceStore {
  rettingRecords: RettingRecord[];
  disputes: GradeDispute[];
  wasteRecords: WasteRecord[];
  machines: MillMachine[];
  lossLogs: ProductionLossLog[];
}

function createInitialIntelStore(): IntelligenceStore {
  return {
    rettingRecords: [
      {
        id: 'ret-1',
        batchLabel: 'Faridpur Tossa Lot-A',
        variety: 'Tossa',
        waterType: 'slow_canal',
        waterTempC: 29,
        waterPh: 7.1,
        waterClarity: 'clear',
        daysElapsed: 14,
        predictedProgressPercent: 92,
        predictedGradeBand: 'Bangla Tossa A / B (Indicative)',
        qualityRisk: 'Low risk — close to optimal separation window.',
        dryingTempC: 33,
        dryingHumidityPercent: 58,
        dryingHours: 24,
        dryingRiskLevel: 'Low',
        labourCostBdt: 3800,
        waterCostBdt: 400,
        otherCostBdt: 650,
        createdAt: '2026-11-26T10:00:00Z',
      },
      {
        id: 'ret-2',
        batchLabel: 'Jamalpur Deshi Lot-B',
        variety: 'White/Deshi',
        waterType: 'pond_still',
        waterTempC: 25,
        waterPh: 6.4,
        waterClarity: 'moderate',
        daysElapsed: 11,
        predictedProgressPercent: 68,
        predictedGradeBand: 'Bangla White B / C (Indicative)',
        qualityRisk: 'Monitor pond water freshness to prevent dark staining.',
        dryingTempC: 28,
        dryingHumidityPercent: 78,
        dryingHours: 14,
        dryingRiskLevel: 'Moderate',
        labourCostBdt: 3200,
        waterCostBdt: 250,
        otherCostBdt: 500,
        createdAt: '2026-12-01T09:00:00Z',
      },
    ],
    disputes: [],
    wasteRecords: [
      {
        id: 'wst-1',
        wasteType: 'jute_sticks',
        quantityKg: 420,
        moisturePercent: 11.5,
        recommendedReuse: 'Particle board feedstock, biochar, or rural fencing & clean cooking fuel.',
        estimatedValueBdt: 5460,
        waterUsedLiters: 1800,
        fibreOutputKg: 260,
        dieselOrPowerKwh: 32,
        estimatedCo2Kg: 24.5,
        createdAt: '2026-11-29T12:00:00Z',
      },
      {
        id: 'wst-2',
        wasteType: 'caddies_short_fibre',
        quantityKg: 85,
        moisturePercent: 12.2,
        recommendedReuse: 'Non-woven geotextiles, nursery sapling pots, or handmade paper pulp.',
        estimatedValueBdt: 2975,
        waterUsedLiters: 900,
        fibreOutputKg: 190,
        dieselOrPowerKwh: 26,
        estimatedCo2Kg: 19.2,
        createdAt: '2026-12-02T14:00:00Z',
      },
    ],
    machines: [
      {
        id: 'mac-1',
        name: 'Jute Softener #1 (64-Roller)',
        stage: 'Softening',
        hoursSinceService: 310,
        serviceIntervalHours: 350,
        vibrationStatus: 'Normal',
        tempC: 48,
      },
      {
        id: 'mac-2',
        name: 'Breaker Card #2',
        stage: 'Carding',
        hoursSinceService: 415,
        serviceIntervalHours: 400,
        vibrationStatus: 'Elevated',
        tempC: 63,
      },
      {
        id: 'mac-3',
        name: 'Apron Draft Spinning Frame #4',
        stage: 'Spinning',
        hoursSinceService: 220,
        serviceIntervalHours: 300,
        vibrationStatus: 'Normal',
        tempC: 45,
      },
    ],
    lossLogs: [
      {
        id: 'los-1',
        stage: 'Root Cutting',
        inputKg: 1000,
        outputKg: 920,
        lossKg: 80,
        cause: 'Hard barky root ends separated for batching.',
      },
      {
        id: 'los-2',
        stage: 'Carding',
        inputKg: 920,
        outputKg: 878,
        lossKg: 42,
        cause: 'Short caddies and dust extraction.',
      },
      {
        id: 'los-3',
        stage: 'Spinning',
        inputKg: 878,
        outputKg: 852,
        lossKg: 26,
        cause: 'Yarn breaks during high-speed drafting.',
      },
    ],
  };
}

function loadIntel(): IntelligenceStore {
  try {
    const raw = localStorage.getItem(INTEL_KEY);
    if (raw) return JSON.parse(raw) as IntelligenceStore;
  } catch {
    // ignore
  }
  const initial = createInitialIntelStore();
  saveIntel(initial);
  return initial;
}

function saveIntel(store: IntelligenceStore): void {
  try {
    localStorage.setItem(INTEL_KEY, JSON.stringify(store));
  } catch {
    // ignore
  }
}

export const intelligenceService = {
  // 1. Jute Processing Intelligence
  predictRetting(
    input: {
      variety: JuteVariety;
      waterType: RettingRecord['waterType'];
      waterTempC: number;
      waterPh: number;
      waterClarity: RettingRecord['waterClarity'];
      daysElapsed: number;
    },
    lang: LanguageCode = 'en',
  ) {
    const isBn = lang === 'bn';
    const baseTargetDays =
      input.waterType === 'ribbon_tank'
        ? 9
        : input.waterType === 'slow_canal'
          ? 14
          : 17;
    const tempAdjust = input.waterTempC >= 30 ? -1.5 : input.waterTempC <= 24 ? 2.5 : 0;
    const targetDays = Math.max(7, baseTargetDays + tempAdjust);
    const progress = Math.min(100, Math.max(5, Math.round((input.daysElapsed / targetDays) * 100)));

    const qualityOutcome =
      input.waterClarity === 'clear' && input.waterPh >= 6.5 && input.waterPh <= 7.6
        ? input.variety === 'Tossa'
          ? isBn
            ? 'বাংলা তোষা এ / বি (সূচক)'
            : 'Bangla Tossa A / B (Indicative)'
          : isBn
            ? 'বাংলা হোয়াইট এ / বি (সূচক)'
            : 'Bangla White A / B (Indicative)'
        : input.variety === 'Tossa'
          ? isBn
            ? 'বাংলা তোষা বি / সি (সূচক)'
            : 'Bangla Tossa B / C (Indicative)'
          : isBn
            ? 'বাংলা হোয়াইট বি / সি (সূচক)'
            : 'Bangla White B / C (Indicative)';

    let risk = isBn
      ? 'সঠিক পথে আছে — প্রতিদিন আঁশ ছাড়ে কি না পরীক্ষা করুন।'
      : 'On track — monitor fibre slip daily.';
    if (progress > 96) {
      risk = isBn
        ? 'অতিরিক্ত পচে যাওয়ার ঝুঁকি: আঁশের শক্তি বাঁচাতে দ্রুত পানি থেকে তুলে ধুয়ে নিন।'
        : 'Over-retting risk: extract and wash immediately to preserve tensile strength.';
    } else if (input.waterClarity === 'muddy') {
      risk = isBn
        ? 'কালো দাগের ঝুঁকি: কাদার চাপা এড়িয়ে পরিষ্কার পানিতে ভালোভাবে ধুয়ে নিন।'
        : 'Dark staining risk: avoid mud weights and rinse thoroughly in clean water.';
    } else if (input.waterPh < 6.0 || input.waterPh > 8.0) {
      risk = isBn
        ? 'পিএইচ ভারসাম্যহীনতায় পচন ধীর হতে পারে বা আঁশের উজ্জ্বলতা কমতে পারে।'
        : 'pH imbalance may slow pectin breakdown or dull natural lustre.';
    }

    return {
      estimatedTotalDays: Math.round(targetDays),
      predictedProgressPercent: progress,
      predictedGradeBand: qualityOutcome,
      qualityRisk: risk,
    };
  },

  assessDrying(
    input: {
      tempC: number;
      humidityPercent: number;
      hoursDried: number;
      surface: 'bamboo_rack' | 'bare_ground';
    },
    lang: LanguageCode = 'en',
  ) {
    const isBn = lang === 'bn';
    const warnings: string[] = [];
    let riskLevel: 'Low' | 'Moderate' | 'High' = 'Low';
    if (input.surface === 'bare_ground') {
      warnings.push(
        isBn
          ? 'খোলা মাটিতে শুকালে ধুলাবালি লাগে ও আর্দ্রতা অসম থাকে।'
          : 'Ground drying introduces dust and uneven moisture absorption.',
      );
      riskLevel = 'Moderate';
    }
    if (input.humidityPercent >= 75) {
      warnings.push(
        isBn
          ? 'বাতাসে বেশি আর্দ্রতার কারণে পানি কমতে সময় লাগবে — মাঝে মাঝে উল্টেপাল্টে দিন।'
          : 'High ambient humidity slows moisture drop — extend airflow turning.',
      );
      riskLevel = input.humidityPercent >= 85 ? 'High' : 'Moderate';
    }
    if (input.hoursDried < 16 && input.tempC < 30) {
      warnings.push(
        isBn
          ? 'আঁশে নিরাপদ মাত্রার চেয়ে বেশি আর্দ্রতা থাকতে পারে; এখনই শক্ত করে বেল করবেন না।'
          : 'Fibre may remain above safe storage moisture; avoid tight baling yet.',
      );
      if (riskLevel === 'Low') riskLevel = 'Moderate';
    }
    if (warnings.length === 0) {
      warnings.push(
        isBn
          ? 'সোনালী উজ্জ্বলতা ধরে রাখার জন্য শুকানোর পরিবেশ অনুকূল রয়েছে।'
          : 'Drying conditions look balanced for golden lustre preservation.',
      );
    }
    return { riskLevel, warnings };
  },

  async listRettingRecords(): Promise<RettingRecord[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('retting_records')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({
        id: row.id as string,
        batchLabel: row.batch_label as string,
        variety: row.variety as JuteVariety,
        waterType: row.water_type as RettingRecord['waterType'],
        waterTempC: Number(row.water_temp_c),
        waterPh: Number(row.water_ph),
        waterClarity: row.water_clarity as RettingRecord['waterClarity'],
        daysElapsed: row.days_elapsed as number,
        predictedProgressPercent: row.predicted_progress_percent as number,
        predictedGradeBand: row.predicted_grade_band as string,
        qualityRisk: row.quality_risk as string,
        dryingTempC: row.drying_temp_c !== null ? Number(row.drying_temp_c) : undefined,
        dryingHumidityPercent: row.drying_humidity_percent !== null ? Number(row.drying_humidity_percent) : undefined,
        dryingHours: row.drying_hours !== null ? Number(row.drying_hours) : undefined,
        dryingRiskLevel: (row.drying_risk_level as RettingRecord['dryingRiskLevel']) ?? undefined,
        labourCostBdt: row.labour_cost_bdt !== null ? Number(row.labour_cost_bdt) : undefined,
        waterCostBdt: row.water_cost_bdt !== null ? Number(row.water_cost_bdt) : undefined,
        otherCostBdt: row.other_cost_bdt !== null ? Number(row.other_cost_bdt) : undefined,
        createdAt: row.created_at as string,
      }));
    }
    return loadIntel().rettingRecords;
  },

  async saveRettingRecord(
    record: Omit<RettingRecord, 'id' | 'createdAt'>,
    userId?: string,
  ): Promise<RettingRecord> {
    const supabase = getSupabaseClient();
    if (supabase && userId) {
      const { data, error } = await supabase
        .from('retting_records')
        .insert({
          user_id: userId,
          batch_label: record.batchLabel,
          variety: record.variety,
          water_type: record.waterType,
          water_temp_c: record.waterTempC,
          water_ph: record.waterPh,
          water_clarity: record.waterClarity,
          days_elapsed: record.daysElapsed,
          predicted_progress_percent: record.predictedProgressPercent,
          predicted_grade_band: record.predictedGradeBand,
          quality_risk: record.qualityRisk,
          drying_temp_c: record.dryingTempC ?? null,
          drying_humidity_percent: record.dryingHumidityPercent ?? null,
          drying_hours: record.dryingHours ?? null,
          drying_risk_level: record.dryingRiskLevel ?? null,
          labour_cost_bdt: record.labourCostBdt ?? null,
          water_cost_bdt: record.waterCostBdt ?? null,
          other_cost_bdt: record.otherCostBdt ?? null,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return {
        id: data.id as string,
        batchLabel: data.batch_label as string,
        variety: data.variety as JuteVariety,
        waterType: data.water_type as RettingRecord['waterType'],
        waterTempC: Number(data.water_temp_c),
        waterPh: Number(data.water_ph),
        waterClarity: data.water_clarity as RettingRecord['waterClarity'],
        daysElapsed: data.days_elapsed as number,
        predictedProgressPercent: data.predicted_progress_percent as number,
        predictedGradeBand: data.predicted_grade_band as string,
        qualityRisk: data.quality_risk as string,
        dryingTempC: data.drying_temp_c !== null ? Number(data.drying_temp_c) : undefined,
        dryingHumidityPercent: data.drying_humidity_percent !== null ? Number(data.drying_humidity_percent) : undefined,
        dryingHours: data.drying_hours !== null ? Number(data.drying_hours) : undefined,
        dryingRiskLevel: (data.drying_risk_level as RettingRecord['dryingRiskLevel']) ?? undefined,
        labourCostBdt: data.labour_cost_bdt !== null ? Number(data.labour_cost_bdt) : undefined,
        waterCostBdt: data.water_cost_bdt !== null ? Number(data.water_cost_bdt) : undefined,
        otherCostBdt: data.other_cost_bdt !== null ? Number(data.other_cost_bdt) : undefined,
        createdAt: data.created_at as string,
      };
    }

    const store = loadIntel();
    const item: RettingRecord = {
      ...record,
      id: generateId('ret'),
      createdAt: new Date().toISOString(),
    };
    store.rettingRecords.unshift(item);
    saveIntel(store);
    return item;
  },

  // 2. Advanced Quality Intelligence
  checkBatchConsistency(samples: QualitySample[], lang: LanguageCode = 'en') {
    const isBn = lang === 'bn';
    if (samples.length === 0) return { consistent: true, spreadMoisture: 0, spreadLength: 0, notes: [] as string[] };
    const moistures = samples
      .map((s) => s.measurements[0]?.moisturePercent)
      .filter((v): v is number => v !== undefined);
    const lengths = samples
      .map((s) => s.measurements[0]?.lengthCm)
      .filter((v): v is number => v !== undefined);
    const spreadMoisture = moistures.length > 1 ? Number((Math.max(...moistures) - Math.min(...moistures)).toFixed(1)) : 0;
    const spreadLength = lengths.length > 1 ? Math.round(Math.max(...lengths) - Math.min(...lengths)) : 0;
    const notes: string[] = [];
    if (spreadMoisture > 2.5) {
      notes.push(
        isBn
          ? `তুলনাকৃত নমুনাগুলোতে আর্দ্রতার পার্থক্য ${spreadMoisture}% পাওয়া গেছে।`
          : `Moisture varies by ${spreadMoisture}% across compared samples.`,
      );
    }
    if (spreadLength > 30) {
      notes.push(
        isBn
          ? `আঁশের দৈর্ঘ্যে ${spreadLength} সেমি ব্যবধান রয়েছে — বেল করার আগে বাছাই করুন।`
          : `Fibre length spreads by ${spreadLength} cm — sort before baling.`,
      );
    }
    if (notes.length === 0) {
      notes.push(
        isBn
          ? 'নির্বাচিত নমুনাগুলোতে ব্যাচের মান সামঞ্জস্যপূর্ণ রয়েছে।'
          : 'Measurements show uniform batch consistency across selected samples.',
      );
    }
    return { consistent: spreadMoisture <= 2.5 && spreadLength <= 30, spreadMoisture, spreadLength, notes };
  },

  detectAnomalies(sample: QualitySample, lang: LanguageCode = 'en'): string[] {
    const isBn = lang === 'bn';
    const flags: string[] = [];
    const m = sample.measurements[0];
    if (!m) {
      return [
        isBn
          ? 'অসঙ্গতি যাচাইয়ের জন্য এখনো কোনো সাংখ্যিক পরিমাপ যুক্ত হয়নি।'
          : 'No numerical measurements recorded yet to check anomalies.',
      ];
    }
    if (m.moisturePercent !== undefined && (m.moisturePercent < 7 || m.moisturePercent > 18)) {
      flags.push(
        isBn
          ? `অস্বাভাবিক আর্দ্রতা (${m.moisturePercent}%): মিটার পরীক্ষা করুন বা পাট আরও শুকান।`
          : `Unusual moisture reading (${m.moisturePercent}%): verify probe calibration or dry fibre.`,
      );
    }
    if (m.strengthGtex !== undefined && (m.strengthGtex < 18 || m.strengthGtex > 45)) {
      flags.push(
        isBn
          ? `শক্তির মান (${m.strengthGtex} g/tex) সাধারণ মাঠ পর্যায়ের সীমার বাইরে।`
          : `Strength reading (${m.strengthGtex} g/tex) falls outside typical field range.`,
      );
    }
    if (m.lengthCm !== undefined && (m.lengthCm < 120 || m.lengthCm > 340)) {
      flags.push(
        isBn
          ? `আঁশের দৈর্ঘ্য (${m.lengthCm} সেমি) অস্বাভাবিক মনে হচ্ছে — পুনরায় মাপুন।`
          : `Length (${m.lengthCm} cm) looks unusual — re-check tape alignment.`,
      );
    }
    if (flags.length === 0) {
      flags.push(isBn ? 'পরিমাপে কোনো অসঙ্গতি পাওয়া যায়নি।' : 'No measurement anomalies flagged.');
    }
    return flags;
  },

  optimizeBlend(
    batchA: QualitySample,
    batchB: QualitySample,
    ratioAPercent: number,
    lang: LanguageCode = 'en',
  ) {
    const isBn = lang === 'bn';
    const wA = ratioAPercent / 100;
    const wB = 1 - wA;
    const mA = batchA.measurements[0];
    const mB = batchB.measurements[0];
    const strength = Number((((mA?.strengthGtex ?? 28) * wA) + ((mB?.strengthGtex ?? 28) * wB)).toFixed(1));
    const fineness = Number((((mA?.finenessTex ?? 2.2) * wA) + ((mB?.finenessTex ?? 2.2) * wB)).toFixed(2));
    const moisture = Number((((mA?.moisturePercent ?? 13) * wA) + ((mB?.moisturePercent ?? 13) * wB)).toFixed(1));
    const length = Math.round(((mA?.lengthCm ?? 220) * wA) + ((mB?.lengthCm ?? 220) * wB));
    return {
      blendedStrengthGtex: strength,
      blendedFinenessTex: fineness,
      blendedMoisturePercent: moisture,
      blendedLengthCm: length,
      recommendedUse:
        strength >= 30 && fineness <= 2.1
          ? isBn
            ? 'সূক্ষ্ম হেসিয়ান / রপ্তানিযোগ্য সুতা কাটার উপযোগী (সূচক)'
            : 'Fine hessian / export yarn spinning (Indicative)'
          : isBn
            ? 'সাধারণ বস্তা ও প্যাকেজিং টোয়াইন তৈরির উপযোগী (সূচক)'
            : 'Standard sacking weft & packaging twine (Indicative)',
    };
  },

  predictYarnProperties(
    input: {
      strengthGtex: number;
      finenessTex: number;
      lengthCm: number;
      moisturePercent: number;
    },
    lang: LanguageCode = 'en',
  ) {
    const isBn = lang === 'bn';
    const yarnTenacityCnTex = Number((input.strengthGtex * 0.56).toFixed(1));
    const suggestedCountLbs =
      input.finenessTex <= 2.0
        ? isBn
          ? '৮–১০ পাউন্ড সূক্ষ্ম সুতা'
          : '8–10 lb fine yarn'
        : input.finenessTex <= 2.3
          ? isBn
            ? '১২–১৬ পাউন্ড হেসিয়ান সুতা'
            : '12–16 lb hessian yarn'
          : isBn
            ? '১৮–২৪ পাউন্ড স্যাকিং সুতা'
            : '18–24 lb sacking yarn';
    const cvPercent = Number(Math.max(12, 24 - input.lengthCm / 30 + (input.moisturePercent > 15 ? 2.5 : 0)).toFixed(1));
    return {
      yarnTenacityCnTex,
      suggestedCountLbs,
      unevennessCvPercent: cvPercent,
    };
  },

  async listDisputes(): Promise<GradeDispute[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('grade_disputes')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({
        id: row.id as string,
        sampleId: row.sample_id as string,
        sampleCode: row.sample_code as string,
        requesterId: row.requester_id as string,
        requesterName: row.requester_name as string,
        disputedGrade: row.disputed_grade as string,
        reason: row.reason as string,
        status: row.status as GradeDispute['status'],
        resolutionNote: (row.resolution_note as string | null) ?? undefined,
        createdAt: row.created_at as string,
      }));
    }
    return loadIntel().disputes;
  },

  async submitDispute(input: {
    sample: QualitySample;
    requesterId: string;
    requesterName: string;
    reason: string;
  }): Promise<GradeDispute> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('grade_disputes')
        .insert({
          sample_id: input.sample.id,
          sample_code: input.sample.sampleCode,
          requester_id: input.requesterId,
          requester_name: input.requesterName,
          disputed_grade: input.sample.predictedGrade ?? 'Screening Result',
          reason: input.reason,
          status: 'open',
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return {
        id: data.id as string,
        sampleId: data.sample_id as string,
        sampleCode: data.sample_code as string,
        requesterId: data.requester_id as string,
        requesterName: data.requester_name as string,
        disputedGrade: data.disputed_grade as string,
        reason: data.reason as string,
        status: data.status as GradeDispute['status'],
        resolutionNote: (data.resolution_note as string | null) ?? undefined,
        createdAt: data.created_at as string,
      };
    }

    const store = loadIntel();
    const dispute: GradeDispute = {
      id: generateId('dsp'),
      sampleId: input.sample.id,
      sampleCode: input.sample.sampleCode,
      requesterId: input.requesterId,
      requesterName: input.requesterName,
      disputedGrade: input.sample.predictedGrade ?? 'Screening Result',
      reason: input.reason,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    store.disputes.unshift(dispute);
    saveIntel(store);

    const db = loadDatabase();
    const target = db.samples.find((s) => s.id === input.sample.id);
    if (target) {
      target.status = 'submitted';
      target.history.push({
        id: generateId('h'),
        status: 'submitted',
        actorName: input.requesterName,
        actorRole: 'farmer',
        note: `AI Grade Dispute submitted: ${input.reason}`,
        timestamp: new Date().toISOString(),
      });
    }
    db.users
      .filter((u) => u.role === 'grader')
      .forEach((grader) => {
        db.notifications.unshift({
          id: generateId('not'),
          userId: grader.id,
          title: 'Grade Dispute Reassessment Requested',
          message: `${input.requesterName} disputed screening grade on ${input.sample.sampleCode}.`,
          link: `/expert/${input.sample.id}`,
          read: false,
          createdAt: new Date().toISOString(),
        });
      });
    saveDatabase(db);
    return dispute;
  },

  // 3. Waste & Sustainability
  classifyAndEstimateWaste(
    input: {
      wasteType: WasteRecord['wasteType'];
      quantityKg: number;
      moisturePercent: number;
      waterUsedLiters: number;
      fibreOutputKg: number;
      dieselOrPowerKwh: number;
    },
    lang: LanguageCode = 'en',
  ) {
    const isBn = lang === 'bn';
    const reuseMap: Record<
      WasteRecord['wasteType'],
      { reuse: string; reuseBn: string; rateBdtPerKg: number }
    > = {
      jute_sticks: {
        reuse: 'Particle board core, activated biochar, eco-briquettes, or rural structural fencing.',
        reuseBn: 'পার্টিক্যাল বোর্ড, বায়োচার, পরিবেশবান্ধব জ্বালানি ব্রিকেট অথবা গ্রামীণ বেড়া তৈরিতে ব্যবহারযোগ্য।',
        rateBdtPerKg: 13,
      },
      caddies_short_fibre: {
        reuse: 'Non-woven felt sheets, biodegradable sapling pots, and artisan handmade paper.',
        reuseBn: 'নন-ওভেন ফেল্ট শিট, পচনশীল চারা রোপণের টব এবং হস্তনির্মিত কাগজ তৈরিতে ব্যবহারযোগ্য।',
        rateBdtPerKg: 35,
      },
      root_cuttings: {
        reuse: 'Coarse sacking weft blend, cushion stuffing, or compost mulch after shredding.',
        reuseBn: 'মোটা বস্তার সুতা মিশ্রণ, কুশন স্টাফিং বা কুচি করে জৈব মাল্চ তৈরিতে ব্যবহারযোগ্য।',
        rateBdtPerKg: 24,
      },
      retting_sludge: {
        reuse: 'Organic soil conditioner and pond-bank compost enrichment after aerobic curing.',
        reuseBn: 'পচন প্রক্রিয়া শেষে জমির জৈব সার ও মাটির উর্বরতা বৃদ্ধিতে ব্যবহারযোগ্য।',
        rateBdtPerKg: 4,
      },
      mill_dust: {
        reuse: 'Compressed biomass fuel pellets or mushroom substrate mix.',
        reuseBn: 'কম্প্রেসড বায়োমাস ফুয়েল পেলেট বা মাশরুম চাষের সাবস্ট্রেট তৈরিতে ব্যবহারযোগ্য।',
        rateBdtPerKg: 7,
      },
    };
    const meta = reuseMap[input.wasteType];
    const moistureFactor = input.moisturePercent > 18 ? 0.85 : 1;
    const estimatedValueBdt = Math.round(input.quantityKg * meta.rateBdtPerKg * moistureFactor);
    const estimatedCo2Kg = Number(
      (input.dieselOrPowerKwh * 0.65 + (input.waterUsedLiters / 1000) * 0.4).toFixed(1),
    );
    return {
      recommendedReuse: isBn ? meta.reuseBn : meta.reuse,
      estimatedValueBdt,
      estimatedCo2Kg,
    };
  },

  async listWasteRecords(): Promise<WasteRecord[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('waste_records')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({
        id: row.id as string,
        wasteType: row.waste_type as WasteRecord['wasteType'],
        quantityKg: Number(row.quantity_kg),
        moisturePercent: Number(row.moisture_percent),
        recommendedReuse: row.recommended_reuse as string,
        estimatedValueBdt: Number(row.estimated_value_bdt),
        waterUsedLiters: Number(row.water_used_liters),
        fibreOutputKg: Number(row.fibre_output_kg),
        dieselOrPowerKwh: Number(row.diesel_or_power_kwh),
        estimatedCo2Kg: Number(row.estimated_co2_kg),
        createdAt: row.created_at as string,
      }));
    }
    return loadIntel().wasteRecords;
  },

  async saveWasteRecord(
    record: Omit<WasteRecord, 'id' | 'createdAt'>,
    userId?: string,
    photos: string[] = [],
  ): Promise<WasteRecord> {
    const supabase = getSupabaseClient();
    if (supabase && userId) {
      const { data, error } = await supabase
        .from('waste_records')
        .insert({
          user_id: userId,
          waste_type: record.wasteType,
          quantity_kg: record.quantityKg,
          moisture_percent: record.moisturePercent,
          recommended_reuse: record.recommendedReuse,
          estimated_value_bdt: record.estimatedValueBdt,
          water_used_liters: record.waterUsedLiters,
          fibre_output_kg: record.fibreOutputKg,
          diesel_or_power_kwh: record.dieselOrPowerKwh,
          estimated_co2_kg: record.estimatedCo2Kg,
          photos,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return {
        id: data.id as string,
        wasteType: data.waste_type as WasteRecord['wasteType'],
        quantityKg: Number(data.quantity_kg),
        moisturePercent: Number(data.moisture_percent),
        recommendedReuse: data.recommended_reuse as string,
        estimatedValueBdt: Number(data.estimated_value_bdt),
        waterUsedLiters: Number(data.water_used_liters),
        fibreOutputKg: Number(data.fibre_output_kg),
        dieselOrPowerKwh: Number(data.diesel_or_power_kwh),
        estimatedCo2Kg: Number(data.estimated_co2_kg),
        createdAt: data.created_at as string,
      };
    }

    const store = loadIntel();
    const item: WasteRecord = {
      ...record,
      id: generateId('wst'),
      createdAt: new Date().toISOString(),
    };
    store.wasteRecords.unshift(item);
    saveIntel(store);
    return item;
  },

  // 4. Smart Mill & Manufacturing Tools
  async listMachines(): Promise<MillMachine[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('mill_machines')
        .select('*')
        .order('name', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({
        id: row.id as string,
        name: row.name as string,
        stage: row.stage as MillMachine['stage'],
        hoursSinceService: Number(row.hours_since_service),
        serviceIntervalHours: Number(row.service_interval_hours),
        vibrationStatus: row.vibration_status as MillMachine['vibrationStatus'],
        tempC: Number(row.temp_c),
      }));
    }
    return loadIntel().machines;
  },

  async logMachineHours(
    machineId: string,
    addHours: number,
    vibrationStatus: MillMachine['vibrationStatus'],
    tempC: number,
  ): Promise<MillMachine[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: current } = await supabase
        .from('mill_machines')
        .select('hours_since_service')
        .eq('id', machineId)
        .single();
      const nextHours = Number(current?.hours_since_service ?? 0) + addHours;
      const { error } = await supabase
        .from('mill_machines')
        .update({
          hours_since_service: nextHours,
          vibration_status: vibrationStatus,
          temp_c: tempC,
        })
        .eq('id', machineId);
      if (error) throw new Error(error.message);
      return intelligenceService.listMachines();
    }

    const store = loadIntel();
    store.machines = store.machines.map((m) =>
      m.id === machineId
        ? { ...m, hoursSinceService: m.hoursSinceService + addHours, vibrationStatus, tempC }
        : m,
    );
    saveIntel(store);
    return store.machines;
  },

  async resetMachineService(machineId: string): Promise<MillMachine[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase
        .from('mill_machines')
        .update({
          hours_since_service: 0,
          vibration_status: 'Normal',
          temp_c: 45,
        })
        .eq('id', machineId);
      if (error) throw new Error(error.message);
      return intelligenceService.listMachines();
    }

    const store = loadIntel();
    store.machines = store.machines.map((m) =>
      m.id === machineId ? { ...m, hoursSinceService: 0, vibrationStatus: 'Normal', tempC: 45 } : m,
    );
    saveIntel(store);
    return store.machines;
  },

  async listLossLogs(): Promise<ProductionLossLog[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('production_loss_logs')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({
        id: row.id as string,
        stage: row.stage as ProductionLossLog['stage'],
        inputKg: Number(row.input_kg),
        outputKg: Number(row.output_kg),
        lossKg: Number(row.loss_kg),
        cause: row.cause as string,
      }));
    }
    return loadIntel().lossLogs;
  },

  async addLossLog(log: Omit<ProductionLossLog, 'id'>, userId?: string): Promise<ProductionLossLog[]> {
    const supabase = getSupabaseClient();
    if (supabase && userId) {
      const { error } = await supabase.from('production_loss_logs').insert({
        user_id: userId,
        stage: log.stage,
        input_kg: log.inputKg,
        output_kg: log.outputKg,
        loss_kg: log.lossKg,
        cause: log.cause,
      });
      if (error) throw new Error(error.message);
      return intelligenceService.listLossLogs();
    }

    const store = loadIntel();
    store.lossLogs.unshift({ ...log, id: generateId('los') });
    saveIntel(store);
    return store.lossLogs;
  },

  analyzeMillFit(
    batches: RawJuteBatch[],
    spec: { variety: JuteVariety | 'All'; minQuantity: number; maxPriceBdt: number; requireConfirmed: boolean },
    lang: LanguageCode = 'en',
  ) {
    const isBn = lang === 'bn';
    return batches.map((b) => {
      const reasons: string[] = [];
      let score = 100;
      if (spec.variety !== 'All' && b.variety !== spec.variety) {
        score -= 40;
        reasons.push(
          isBn
            ? `ব্যাচের জাত ${b.variety}, চাহিদা অনুযায়ী প্রয়োজন ${spec.variety}।`
            : `Variety is ${b.variety}, spec requested ${spec.variety}.`,
        );
      }
      if (b.quantity < spec.minQuantity) {
        score -= 25;
        reasons.push(
          isBn
            ? `ব্যাচের পরিমাণ (${b.quantity} ${b.unit}) ন্যূনতম চাহিদা ${spec.minQuantity} এর চেয়ে কম।`
            : `Batch size (${b.quantity} ${b.unit}) is below target ${spec.minQuantity}.`,
        );
      }
      if (b.expectedPriceBdt > spec.maxPriceBdt) {
        score -= 20;
        reasons.push(
          isBn
            ? `প্রত্যাশিত দর (${b.expectedPriceBdt}) নির্ধারিত বাজেট (${spec.maxPriceBdt}) এর চেয়ে বেশি।`
            : `Expected price (${b.expectedPriceBdt}) exceeds budget (${spec.maxPriceBdt}).`,
        );
      }
      if (spec.requireConfirmed && b.gradeSource !== 'Expert confirmed') {
        score -= 25;
        reasons.push(
          isBn
            ? 'মান পাসপোর্ট এখনো বিশেষজ্ঞ দ্বারা নিশ্চিত করা হয়নি।'
            : 'Passport is not yet Expert confirmed.',
        );
      }
      return { batch: b, fitScore: Math.max(0, score), reasons };
    });
  },

  // 5. Advanced Market & Trading Tools
  getNegotiationRange(
    expectedPriceBdt: number,
    district: string,
    variety: JuteVariety,
    marketPrices?: MarketPriceRecord[],
  ) {
    const prices = marketPrices ?? loadDatabase().marketPrices;
    const regional = prices.filter(
      (p) => p.variety === variety && (p.district === district || prices.length > 0),
    );
    const avgRegional =
      regional.length > 0
        ? Math.round(regional.reduce((s, r) => s + r.pricePerMaundBdt, 0) / regional.length)
        : expectedPriceBdt;
    const anchor = Math.round((expectedPriceBdt + avgRegional) / 2);
    return {
      regionalAvgBdt: avgRegional,
      suggestedMinBdt: Math.round(anchor * 0.94),
      suggestedMaxBdt: Math.round(anchor * 1.03),
    };
  },
};
