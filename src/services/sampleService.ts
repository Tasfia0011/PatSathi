import type {
  AiAssessmentReport,
  AiVisualObservations,
  ExpertReviewResult,
  JuteVariety,
  MeasurementSource,
  PhysicalObservations,
  QualitySample,
  SampleHistoryEntry,
  SampleImage,
  SampleMeasurement,
  SampleStatus,
  UserProfile,
  UserRole,
} from '../types';
import { generateId, loadDatabase, saveDatabase } from './mockDb';
import { getSupabaseClient } from './supabaseClient';

export interface CreateSampleInput {
  variety: JuteVariety;
  district: string;
  harvestDate: string;
  harvestNotes: string;
  images: Array<{ url: string; caption?: string }>;
  measurement?: {
    moisturePercent?: number;
    strengthGtex?: number;
    finenessTex?: number;
    lengthCm?: number;
    source: MeasurementSource;
  };
  submitImmediately?: boolean;
  includeSimulatedScreening?: boolean;
  aiReport?: AiAssessmentReport;
}

export interface SampleWizardDraft {
  step: number;
  variety: JuteVariety;
  district: string;
  harvestDate: string;
  harvestNotes: string;
  images: Array<{ url: string; caption?: string }>;
  moisturePercent: string;
  strengthGtex: string;
  finenessTex: string;
  lengthCm: string;
  measurementSource: MeasurementSource;
  includeSimulatedScreening: boolean;
}

const DRAFT_KEY_PREFIX = 'patshathi_sample_draft_';

function createSampleCode(district: string): string {
  const code = district.slice(0, 3).toUpperCase();
  const num = Math.floor(1000 + Math.random() * 9000);
  return `PS-${code}-2026-${num}`;
}

interface DbSampleRow {
  id: string;
  sample_code: string;
  owner_id: string;
  owner_name: string;
  variety: JuteVariety;
  district: string;
  harvest_date: string;
  harvest_notes: string;
  observed_characteristics: string[] | null;
  prediction_mode: QualitySample['predictionMode'];
  predicted_grade: string | null;
  confidence_percent: number | null;
  detected_defects: string[] | null;
  explanation: string | null;
  ai_status: QualitySample['aiStatus'] | null;
  ai_model: string | null;
  ai_visual_observations: AiVisualObservations | null;
  ai_recommended_steps: string[] | null;
  ai_generated_at: string | null;
  status: SampleStatus;
  created_at: string;
  updated_at: string;
  sample_images?: Array<{
    id: string;
    url: string;
    caption: string | null;
    uploaded_at: string;
  }>;
  sample_measurements?: Array<{
    id: string;
    moisture_percent: number | null;
    strength_gtex: number | null;
    fineness_tex: number | null;
    length_cm: number | null;
    source: MeasurementSource;
    recorded_at: string;
  }>;
  sample_history?: Array<{
    id: string;
    status: SampleStatus;
    actor_name: string;
    actor_role: UserRole;
    note: string;
    timestamp: string;
  }>;
  expert_reviews?:
    | Array<{
        grader_id: string | null;
        grader_name: string;
        grader_credentials: string | null;
        grading_standard: string | null;
        confirmed_grade: string;
        confirmed_measurements: ExpertReviewResult['confirmedMeasurements'] | null;
        physical_observations: PhysicalObservations | null;
        agrees_with_ai: boolean | null;
        ai_disagreement_note: string | null;
        comments: string;
        decision: 'expert_confirmed' | 'needs_better_sample';
        reviewed_at: string;
      }>
    | {
        grader_id: string | null;
        grader_name: string;
        grader_credentials: string | null;
        grading_standard: string | null;
        confirmed_grade: string;
        confirmed_measurements: ExpertReviewResult['confirmedMeasurements'] | null;
        physical_observations: PhysicalObservations | null;
        agrees_with_ai: boolean | null;
        ai_disagreement_note: string | null;
        comments: string;
        decision: 'expert_confirmed' | 'needs_better_sample';
        reviewed_at: string;
      }
    | null;
}

function mapSampleRow(row: DbSampleRow): QualitySample {
  const rawReview = Array.isArray(row.expert_reviews)
    ? row.expert_reviews[0]
    : row.expert_reviews;

  const images: SampleImage[] = (row.sample_images ?? [])
    .slice()
    .sort((a, b) => a.uploaded_at.localeCompare(b.uploaded_at))
    .map((img) => ({
      id: img.id,
      url: img.url,
      caption: img.caption ?? undefined,
      uploadedAt: img.uploaded_at,
    }));

  const measurements: SampleMeasurement[] = (row.sample_measurements ?? [])
    .slice()
    .sort((a, b) => a.recorded_at.localeCompare(b.recorded_at))
    .map((m) => ({
      id: m.id,
      moisturePercent: m.moisture_percent !== null ? Number(m.moisture_percent) : undefined,
      strengthGtex: m.strength_gtex !== null ? Number(m.strength_gtex) : undefined,
      finenessTex: m.fineness_tex !== null ? Number(m.fineness_tex) : undefined,
      lengthCm: m.length_cm !== null ? Number(m.length_cm) : undefined,
      source: m.source,
      recordedAt: m.recorded_at,
    }));

  const history: SampleHistoryEntry[] = (row.sample_history ?? [])
    .slice()
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    .map((h) => ({
      id: h.id,
      status: h.status,
      actorName: h.actor_name,
      actorRole: h.actor_role,
      note: h.note,
      timestamp: h.timestamp,
    }));

  const expertReview: ExpertReviewResult | undefined = rawReview
    ? {
        graderId: rawReview.grader_id ?? '',
        graderName: rawReview.grader_name,
        graderCredentials: rawReview.grader_credentials ?? undefined,
        gradingStandard: rawReview.grading_standard ?? undefined,
        confirmedGrade: rawReview.confirmed_grade,
        confirmedMeasurements: rawReview.confirmed_measurements ?? undefined,
        physicalObservations: rawReview.physical_observations ?? undefined,
        agreesWithAi: rawReview.agrees_with_ai ?? undefined,
        aiDisagreementNote: rawReview.ai_disagreement_note ?? undefined,
        comments: rawReview.comments,
        decision: rawReview.decision,
        reviewedAt: rawReview.reviewed_at,
      }
    : undefined;

  return {
    id: row.id,
    sampleCode: row.sample_code,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    variety: row.variety,
    district: row.district,
    harvestDate: row.harvest_date,
    harvestNotes: row.harvest_notes,
    images,
    measurements,
    observedCharacteristics: row.observed_characteristics ?? [],
    predictionMode: row.prediction_mode,
    predictedGrade: row.predicted_grade ?? undefined,
    confidencePercent: row.confidence_percent !== null ? Number(row.confidence_percent) : undefined,
    detectedDefects: row.detected_defects ?? [],
    explanation: row.explanation ?? undefined,
    aiStatus: row.ai_status ?? 'not_run',
    aiModel: row.ai_model ?? undefined,
    aiVisualObservations: row.ai_visual_observations ?? undefined,
    aiRecommendedSteps: row.ai_recommended_steps ?? [],
    aiGeneratedAt: row.ai_generated_at ?? undefined,
    status: row.status,
    expertReview,
    history,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const SAMPLE_SELECT = `
  *,
  sample_images(*),
  sample_measurements(*),
  sample_history(*),
  expert_reviews(*)
`;

export const sampleService = {
  getDraft(userId: string): SampleWizardDraft | null {
    try {
      const raw = localStorage.getItem(`${DRAFT_KEY_PREFIX}${userId}`);
      return raw ? (JSON.parse(raw) as SampleWizardDraft) : null;
    } catch {
      return null;
    }
  },

  async getDraftRemote(userId: string): Promise<SampleWizardDraft | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return sampleService.getDraft(userId);
    const { data } = await supabase
      .from('sample_drafts')
      .select('draft')
      .eq('user_id', userId)
      .maybeSingle();
    if (data?.draft) {
      return data.draft as SampleWizardDraft;
    }
    return sampleService.getDraft(userId);
  },

  saveDraft(userId: string, draft: SampleWizardDraft): void {
    try {
      localStorage.setItem(`${DRAFT_KEY_PREFIX}${userId}`, JSON.stringify(draft));
    } catch {
      // ignore storage errors
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      void supabase
        .from('sample_drafts')
        .upsert({ user_id: userId, draft }, { onConflict: 'user_id' });
    }
  },

  clearDraft(userId: string): void {
    try {
      localStorage.removeItem(`${DRAFT_KEY_PREFIX}${userId}`);
    } catch {
      // ignore
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      void supabase.from('sample_drafts').delete().eq('user_id', userId);
    }
  },

  async create(owner: UserProfile, input: CreateSampleInput): Promise<QualitySample> {
    const supabase = getSupabaseClient();
    const ai = input.aiReport;
    if (supabase) {
      const status: SampleStatus = input.submitImmediately ? 'submitted' : 'draft';
      const isSimulated = Boolean(input.includeSimulatedScreening && !ai);
      const sampleCode = createSampleCode(input.district);

      const { data: created, error } = await supabase
        .from('quality_samples')
        .insert({
          sample_code: sampleCode,
          owner_id: owner.id,
          owner_name: owner.name,
          variety: input.variety,
          district: input.district,
          harvest_date: input.harvestDate,
          harvest_notes: input.harvestNotes,
          observed_characteristics: ai
            ? [
                `Colour consistency: ${ai.visualObservations.colourConsistency}`,
                `Fibre uniformity: ${ai.visualObservations.fibreUniformity}`,
                `Visible impurities: ${ai.visualObservations.visibleImpurities}`,
                `Visible damage: ${ai.visualObservations.visibleDamage}`,
              ]
            : isSimulated
              ? ['Uniform fibre strand alignment', 'Natural golden-cream tone']
              : ['Submitted for visual & physical inspection'],
          prediction_mode: ai ? 'verified' : isSimulated ? 'simulated_demo' : 'unavailable',
          predicted_grade: ai
            ? ai.predictedGrade
            : isSimulated
              ? input.variety === 'Tossa'
                ? 'Bangla Tossa B (BTB)'
                : 'Bangla White B (BWB)'
              : null,
          confidence_percent: ai ? ai.confidencePercent : isSimulated ? 78 : null,
          detected_defects: ai
            ? ai.detectedDefects
            : isSimulated
              ? ['Simulated demo screening only — awaiting grader verification']
              : [],
          explanation: ai
            ? ai.explanation
            : isSimulated
              ? 'Simulated demo screening generated for demonstration. Always confirm with an expert grader.'
              : null,
          ai_status: ai ? ai.mode : 'not_run',
          ai_model: ai ? ai.model : null,
          ai_visual_observations: ai ? ai.visualObservations : null,
          ai_recommended_steps: ai ? ai.recommendedNextSteps : [],
          ai_generated_at: ai ? new Date().toISOString() : null,
          status,
        })
        .select('*')
        .single();

      if (error) throw new Error(error.message);
      const sampleId = created.id as string;

      if (input.images.length > 0) {
        const { error: imgErr } = await supabase.from('sample_images').insert(
          input.images.map((img) => ({
            sample_id: sampleId,
            url: img.url,
            caption: img.caption ?? null,
          })),
        );
        if (imgErr) throw new Error(imgErr.message);
      }

      if (
        input.measurement &&
        (input.measurement.moisturePercent !== undefined ||
          input.measurement.strengthGtex !== undefined ||
          input.measurement.finenessTex !== undefined ||
          input.measurement.lengthCm !== undefined)
      ) {
        const { error: measErr } = await supabase.from('sample_measurements').insert({
          sample_id: sampleId,
          moisture_percent: input.measurement.moisturePercent ?? null,
          strength_gtex: input.measurement.strengthGtex ?? null,
          fineness_tex: input.measurement.finenessTex ?? null,
          length_cm: input.measurement.lengthCm ?? null,
          source: input.measurement.source,
        });
        if (measErr) throw new Error(measErr.message);
      }

      const historyRows = [
        {
          sample_id: sampleId,
          status: 'draft',
          actor_id: owner.id,
          actor_name: owner.name,
          actor_role: owner.role,
          note: ai
            ? `Sample created with ${ai.mode === 'gemini_ai' ? 'Gemini AI' : 'preliminary AI'} screening`
            : 'Sample record created',
        },
        ...(input.submitImmediately
          ? [
              {
                sample_id: sampleId,
                status: 'submitted',
                actor_id: owner.id,
                actor_name: owner.name,
                actor_role: owner.role,
                note: 'Requested professional verification (sent sample & AI observations to grader)',
              },
            ]
          : []),
      ];

      const { error: histErr } = await supabase.from('sample_history').insert(historyRows);
      if (histErr) throw new Error(histErr.message);

      const hydrated = await sampleService.get(sampleId, owner);
      if (!hydrated) throw new Error('Unable to load newly created sample');
      return hydrated;
    }

    const db = loadDatabase();
    const now = new Date().toISOString();
    const sampleId = generateId('smp');
    const images: SampleImage[] = input.images.map((img) => ({
      id: generateId('img'),
      url: img.url,
      caption: img.caption,
      uploadedAt: now,
    }));

    const measurements: SampleMeasurement[] = [];
    if (
      input.measurement &&
      (input.measurement.moisturePercent !== undefined ||
        input.measurement.strengthGtex !== undefined ||
        input.measurement.finenessTex !== undefined ||
        input.measurement.lengthCm !== undefined)
    ) {
      measurements.push({
        id: generateId('m'),
        moisturePercent: input.measurement.moisturePercent,
        strengthGtex: input.measurement.strengthGtex,
        finenessTex: input.measurement.finenessTex,
        lengthCm: input.measurement.lengthCm,
        source: input.measurement.source,
        recordedAt: now,
      });
    }

    const status = input.submitImmediately ? 'submitted' : 'draft';
    const isSimulated = Boolean(input.includeSimulatedScreening && !ai);

    const sample: QualitySample = {
      id: sampleId,
      sampleCode: createSampleCode(input.district),
      ownerId: owner.id,
      ownerName: owner.name,
      variety: input.variety,
      district: input.district,
      harvestDate: input.harvestDate,
      harvestNotes: input.harvestNotes,
      images,
      measurements,
      observedCharacteristics: ai
        ? [
            `Colour consistency: ${ai.visualObservations.colourConsistency}`,
            `Fibre uniformity: ${ai.visualObservations.fibreUniformity}`,
          ]
        : isSimulated
          ? ['Uniform fibre strand alignment', 'Natural golden-cream tone']
          : ['Submitted for visual & physical inspection'],
      predictionMode: ai ? 'verified' : isSimulated ? 'simulated_demo' : 'unavailable',
      predictedGrade: ai
        ? ai.predictedGrade
        : isSimulated
          ? input.variety === 'Tossa'
            ? 'Bangla Tossa B (BTB)'
            : 'Bangla White B (BWB)'
          : undefined,
      confidencePercent: ai ? ai.confidencePercent : isSimulated ? 78 : undefined,
      detectedDefects: ai
        ? ai.detectedDefects
        : isSimulated
          ? ['Simulated demo screening only — awaiting grader verification']
          : [],
      explanation: ai
        ? ai.explanation
        : isSimulated
          ? 'Simulated demo screening generated for demonstration. Always confirm with an expert grader.'
          : undefined,
      aiStatus: ai ? ai.mode : 'not_run',
      aiModel: ai?.model,
      aiVisualObservations: ai?.visualObservations,
      aiRecommendedSteps: ai?.recommendedNextSteps ?? [],
      aiGeneratedAt: ai ? now : undefined,
      status,
      history: [
        {
          id: generateId('h'),
          status: 'draft',
          actorName: owner.name,
          actorRole: owner.role,
          note: 'Sample record created',
          timestamp: now,
        },
        ...(input.submitImmediately
          ? [
              {
                id: generateId('h'),
                status: 'submitted' as const,
                actorName: owner.name,
                actorRole: owner.role,
                note: 'Submitted for expert grader review',
                timestamp: now,
              },
            ]
          : []),
      ],
      createdAt: now,
      updatedAt: now,
    };

    db.samples.unshift(sample);
    saveDatabase(db);
    return sample;
  },

  async saveAiAssessment(
    sampleId: string,
    report: AiAssessmentReport,
    requester: UserProfile,
  ): Promise<QualitySample> {
    const supabase = getSupabaseClient();
    const now = new Date().toISOString();
    if (supabase) {
      const { error } = await supabase
        .from('quality_samples')
        .update({
          prediction_mode: 'verified',
          predicted_grade: report.predictedGrade,
          confidence_percent: report.confidencePercent,
          detected_defects: report.detectedDefects,
          explanation: report.explanation,
          observed_characteristics: [
            `Colour consistency: ${report.visualObservations.colourConsistency}`,
            `Fibre uniformity: ${report.visualObservations.fibreUniformity}`,
            `Visible impurities: ${report.visualObservations.visibleImpurities}`,
            `Visible damage: ${report.visualObservations.visibleDamage}`,
          ],
          ai_status: report.mode,
          ai_model: report.model,
          ai_visual_observations: report.visualObservations,
          ai_recommended_steps: report.recommendedNextSteps,
          ai_generated_at: now,
        })
        .eq('id', sampleId);
      if (error) throw new Error(error.message);

      const updated = await sampleService.get(sampleId, requester);
      if (!updated) throw new Error('Sample not found');
      return updated;
    }

    const db = loadDatabase();
    const sample = db.samples.find((s) => s.id === sampleId);
    if (!sample) throw new Error('Sample not found');
    sample.predictionMode = 'verified';
    sample.predictedGrade = report.predictedGrade;
    sample.confidencePercent = report.confidencePercent;
    sample.detectedDefects = report.detectedDefects;
    sample.explanation = report.explanation;
    sample.aiStatus = report.mode;
    sample.aiModel = report.model;
    sample.aiVisualObservations = report.visualObservations;
    sample.aiRecommendedSteps = report.recommendedNextSteps;
    sample.aiGeneratedAt = now;
    sample.updatedAt = now;
    saveDatabase(db);
    return sample;
  },

  async requestReassessment(
    sample: QualitySample,
    requester: UserProfile,
    reason: string,
  ): Promise<QualitySample> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from('grade_disputes').insert({
        sample_id: sample.id,
        sample_code: sample.sampleCode,
        requester_id: requester.id,
        requester_name: requester.name,
        disputed_grade:
          sample.expertReview?.confirmedGrade ?? sample.predictedGrade ?? 'Assessment',
        reason,
        status: 'open',
      });
      if (error) throw new Error(error.message);
      const refreshed = await sampleService.get(sample.id, requester);
      if (!refreshed) throw new Error('Sample not found');
      return refreshed;
    }

    return sampleService.submit(sample.id, requester);
  },

  async list(user: UserProfile): Promise<QualitySample[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase
        .from('quality_samples')
        .select(SAMPLE_SELECT)
        .order('harvest_date', { ascending: false })
        .order('created_at', { ascending: false });

      if (user.role !== 'admin' && user.role !== 'grader') {
        query = query.eq('owner_id', user.id);
      }

      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return ((data ?? []) as DbSampleRow[]).map(mapSampleRow);
    }

    const db = loadDatabase();
    if (user.role === 'admin' || user.role === 'grader') {
      return db.samples;
    }
    return db.samples.filter((s) => s.ownerId === user.id);
  },

  async get(id: string, requester: UserProfile | null): Promise<QualitySample | null> {
    if (!requester) {
      throw new Error('UNAUTHORIZED');
    }

    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('quality_samples')
        .select(SAMPLE_SELECT)
        .eq('id', id)
        .maybeSingle();

      if (error) throw new Error(error.message);
      if (!data) return null;
      return mapSampleRow(data as DbSampleRow);
    }

    const db = loadDatabase();
    const sample = db.samples.find((s) => s.id === id);
    if (!sample) return null;
    const isOwner = sample.ownerId === requester.id;
    const isStaff = requester.role === 'grader' || requester.role === 'admin';
    const isLinkedInBatch = db.batches.some((b) => b.passportSampleId === sample.id);
    if (!isOwner && !isStaff && !(requester.role === 'trader' && isLinkedInBatch)) {
      throw new Error('FORBIDDEN');
    }
    return sample;
  },

  async uploadImage(sampleId: string, url: string, caption?: string): Promise<QualitySample> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from('sample_images').insert({
        sample_id: sampleId,
        url,
        caption: caption ?? null,
      });
      if (error) throw new Error(error.message);
      const { data, error: fetchErr } = await supabase
        .from('quality_samples')
        .select(SAMPLE_SELECT)
        .eq('id', sampleId)
        .single();
      if (fetchErr) throw new Error(fetchErr.message);
      return mapSampleRow(data as DbSampleRow);
    }

    const db = loadDatabase();
    const sample = db.samples.find((s) => s.id === sampleId);
    if (!sample) throw new Error('Sample not found');
    sample.images.push({
      id: generateId('img'),
      url,
      caption,
      uploadedAt: new Date().toISOString(),
    });
    sample.updatedAt = new Date().toISOString();
    saveDatabase(db);
    return sample;
  },

  async addMeasurement(
    sampleId: string,
    measurement: Omit<SampleMeasurement, 'id' | 'recordedAt'>,
  ): Promise<QualitySample> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from('sample_measurements').insert({
        sample_id: sampleId,
        moisture_percent: measurement.moisturePercent ?? null,
        strength_gtex: measurement.strengthGtex ?? null,
        fineness_tex: measurement.finenessTex ?? null,
        length_cm: measurement.lengthCm ?? null,
        source: measurement.source,
      });
      if (error) throw new Error(error.message);
      const { data, error: fetchErr } = await supabase
        .from('quality_samples')
        .select(SAMPLE_SELECT)
        .eq('id', sampleId)
        .single();
      if (fetchErr) throw new Error(fetchErr.message);
      return mapSampleRow(data as DbSampleRow);
    }

    const db = loadDatabase();
    const sample = db.samples.find((s) => s.id === sampleId);
    if (!sample) throw new Error('Sample not found');
    const now = new Date().toISOString();
    sample.measurements.push({
      ...measurement,
      id: generateId('m'),
      recordedAt: now,
    });
    sample.updatedAt = now;
    saveDatabase(db);
    return sample;
  },

  async submit(sampleId: string, actor: UserProfile): Promise<QualitySample> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error: updErr } = await supabase
        .from('quality_samples')
        .update({ status: 'submitted' })
        .eq('id', sampleId);
      if (updErr) throw new Error(updErr.message);

      const { error: histErr } = await supabase.from('sample_history').insert({
        sample_id: sampleId,
        status: 'submitted',
        actor_id: actor.id,
        actor_name: actor.name,
        actor_role: actor.role,
        note: 'Requested professional verification (sample & AI observations sent to grader)',
      });
      if (histErr) throw new Error(histErr.message);

      const updated = await sampleService.get(sampleId, actor);
      if (!updated) throw new Error('Sample not found');
      return updated;
    }

    const db = loadDatabase();
    const sample = db.samples.find((s) => s.id === sampleId);
    if (!sample) throw new Error('Sample not found');
    const now = new Date().toISOString();
    sample.status = 'submitted';
    sample.updatedAt = now;
    sample.history.push({
      id: generateId('h'),
      status: 'submitted',
      actorName: actor.name,
      actorRole: actor.role,
      note: 'Submitted for expert review',
      timestamp: now,
    });
    saveDatabase(db);
    return sample;
  },
};

export interface ExpertReviewInput {
  confirmedGrade: string;
  graderCredentials?: string;
  gradingStandard?: string;
  physicalObservations?: PhysicalObservations;
  agreesWithAi?: boolean;
  aiDisagreementNote?: string;
  comments: string;
  decision: 'expert_confirmed' | 'needs_better_sample';
  moisturePercent?: number;
  strengthGtex?: number;
  finenessTex?: number;
  lengthCm?: number;
}

export const expertService = {
  async queue(statusFilter?: string): Promise<QualitySample[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase
        .from('quality_samples')
        .select(SAMPLE_SELECT)
        .neq('status', 'draft')
        .order('updated_at', { ascending: false });

      if (statusFilter && statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return ((data ?? []) as DbSampleRow[]).map(mapSampleRow);
    }

    const db = loadDatabase();
    const eligible = db.samples.filter((s) => s.status !== 'draft');
    if (!statusFilter || statusFilter === 'all') return eligible;
    return eligible.filter((s) => s.status === statusFilter);
  },

  async markUnderReview(sampleId: string, grader: UserProfile): Promise<QualitySample> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: current, error } = await supabase
        .from('quality_samples')
        .select(SAMPLE_SELECT)
        .eq('id', sampleId)
        .single();
      if (error) throw new Error(error.message);

      if (current.status === 'submitted') {
        const { error: updErr } = await supabase
          .from('quality_samples')
          .update({ status: 'under_review' })
          .eq('id', sampleId);
        if (updErr) throw new Error(updErr.message);

        await supabase.from('sample_history').insert({
          sample_id: sampleId,
          status: 'under_review',
          actor_id: grader.id,
          actor_name: grader.name,
          actor_role: grader.role,
          note: 'Opened for professional grader inspection',
        });

        const refreshed = await sampleService.get(sampleId, grader);
        if (refreshed) return refreshed;
      }
      return mapSampleRow(current as DbSampleRow);
    }

    const db = loadDatabase();
    const sample = db.samples.find((s) => s.id === sampleId);
    if (!sample) throw new Error('Sample not found');
    if (sample.status === 'submitted') {
      const now = new Date().toISOString();
      sample.status = 'under_review';
      sample.updatedAt = now;
      sample.history.push({
        id: generateId('h'),
        status: 'under_review',
        actorName: grader.name,
        actorRole: grader.role,
        note: 'Opened for expert inspection',
        timestamp: now,
      });
      saveDatabase(db);
    }
    return sample;
  },

  async review(
    sampleId: string,
    grader: UserProfile,
    input: ExpertReviewInput,
  ): Promise<QualitySample> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const now = new Date().toISOString();
      const confirmedMeasurements = {
        moisturePercent: input.moisturePercent,
        strengthGtex: input.strengthGtex,
        finenessTex: input.finenessTex,
        lengthCm: input.lengthCm,
      };

      const { error: updErr } = await supabase
        .from('quality_samples')
        .update({ status: input.decision })
        .eq('id', sampleId);
      if (updErr) throw new Error(updErr.message);

      const { error: revErr } = await supabase.from('expert_reviews').upsert(
        {
          sample_id: sampleId,
          grader_id: grader.id,
          grader_name: grader.name,
          grader_credentials: input.graderCredentials || grader.credentials || 'Certified Jute Quality Grader',
          grading_standard: input.gradingStandard || 'BJRI / BSTI Bangla Jute Standard',
          confirmed_grade: input.confirmedGrade,
          confirmed_measurements: confirmedMeasurements,
          physical_observations: input.physicalObservations ?? null,
          agrees_with_ai: input.agreesWithAi ?? true,
          ai_disagreement_note: input.agreesWithAi === false ? input.aiDisagreementNote || null : null,
          comments: input.comments,
          decision: input.decision,
          reviewed_at: now,
        },
        { onConflict: 'sample_id' },
      );
      if (revErr) throw new Error(revErr.message);

      const { error: histErr } = await supabase.from('sample_history').insert({
        sample_id: sampleId,
        status: input.decision,
        actor_id: grader.id,
        actor_name: grader.name,
        actor_role: grader.role,
        note:
          input.decision === 'expert_confirmed'
            ? `Final report submitted: ${input.confirmedGrade} (${input.agreesWithAi === false ? 'Overrode AI findings' : 'Confirmed AI observations'})`
            : `Requested better sample: ${input.comments}`,
      });
      if (histErr) throw new Error(histErr.message);

      const updated = await sampleService.get(sampleId, grader);
      if (!updated) throw new Error('Sample not found');
      return updated;
    }

    const db = loadDatabase();
    const sample = db.samples.find((s) => s.id === sampleId);
    if (!sample) throw new Error('Sample not found');

    const now = new Date().toISOString();
    const result: ExpertReviewResult = {
      graderId: grader.id,
      graderName: grader.name,
      graderCredentials: input.graderCredentials || grader.credentials,
      gradingStandard: input.gradingStandard,
      confirmedGrade: input.confirmedGrade,
      confirmedMeasurements: {
        moisturePercent: input.moisturePercent,
        strengthGtex: input.strengthGtex,
        finenessTex: input.finenessTex,
        lengthCm: input.lengthCm,
      },
      physicalObservations: input.physicalObservations,
      agreesWithAi: input.agreesWithAi,
      aiDisagreementNote: input.aiDisagreementNote,
      comments: input.comments,
      decision: input.decision,
      reviewedAt: now,
    };

    sample.expertReview = result;
    sample.status = input.decision;
    sample.updatedAt = now;
    sample.history.push({
      id: generateId('h'),
      status: input.decision,
      actorName: grader.name,
      actorRole: grader.role,
      note:
        input.decision === 'expert_confirmed'
          ? `Confirmed grade: ${input.confirmedGrade}`
          : `Requested better sample: ${input.comments}`,
      timestamp: now,
    });
    saveDatabase(db);
    return sample;
  },
};
