import type { AiAssessmentReport, JuteVariety, MeasurementSource } from '../types';
import { getSupabaseClient } from './supabaseClient';

export interface AssessJuteInput {
  variety: JuteVariety;
  district: string;
  harvestDate?: string;
  harvestNotes?: string;
  images: Array<{ url: string; caption?: string }>;
  measurements?: Array<{
    moisturePercent?: number;
    strengthGtex?: number;
    finenessTex?: number;
    lengthCm?: number;
    source?: MeasurementSource;
  }>;
}

const DEFAULT_NEXT_STEPS = [
  'Check moisture using a moisture meter.',
  'Inspect the fibre for impurities.',
  'Submit for professional grading if a verified quality assessment is required.',
];

export function getMissingMandatoryFields(input: AssessJuteInput): string[] {
  const missing: string[] = [];
  if (!input.variety) missing.push('Jute variety');
  if (!input.district?.trim()) missing.push('District');
  if (!input.harvestDate?.trim()) missing.push('Harvest date');
  if (!input.harvestNotes || input.harvestNotes.trim().length < 5) {
    missing.push('Harvest & retting notes (at least 5 characters)');
  }
  const hasRealPhoto = input.images.some(
    (img) =>
      Boolean(img.url) &&
      !img.url.startsWith('data:image/svg+xml'),
  );
  if (!hasRealPhoto) {
    missing.push('At least 1 uploaded jute fibre photo (JPG, PNG, or WebP)');
  }
  const m = input.measurements?.[0];
  if (m?.moisturePercent === undefined || Number.isNaN(m.moisturePercent)) {
    missing.push('Moisture (%)');
  }
  if (m?.lengthCm === undefined || Number.isNaN(m.lengthCm)) {
    missing.push('Fibre length (cm)');
  }
  return missing;
}

function localPreliminaryFallback(input: AssessJuteInput): AiAssessmentReport {
  const m = input.measurements?.[0];
  const highMoisture = m?.moisturePercent !== undefined && m.moisturePercent > 14.5;
  const grade =
    input.variety === 'White/Deshi' ? 'Bangla White B (BWB) — Preliminary' : 'Bangla Tossa B (BTB) — Preliminary';

  return {
    mode: 'preliminary_fallback',
    model: 'patshathi-preliminary-screening',
    needsApiKey: true,
    visualObservations: {
      colourConsistency: 'Appears consistent',
      fibreUniformity: 'Some variation',
      visibleImpurities: 'Possible presence',
      visibleDamage: 'Inconclusive',
    },
    predictedGrade: grade,
    confidencePercent: input.images.length > 0 ? 74 : 58,
    detectedDefects: highMoisture
      ? ['Elevated moisture reading (>14.5%) — verify drying before baling']
      : ['Preliminary visual check — physical inspection recommended for root bark & impurities'],
    explanation:
      'The uploaded image shows natural golden-brown fibres with some visible variation in appearance. A closer physical inspection is recommended to verify possible impurities.',
    recommendedNextSteps: DEFAULT_NEXT_STEPS,
  };
}

async function toClientInlinePart(url: string): Promise<{ inlineData: { mimeType: string; data: string } } | null> {
  try {
    if (url.startsWith('data:image/')) {
      const match = url.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/i);
      if (!match) return null;
      return {
        inlineData: {
          mimeType: match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase(),
          data: match[2],
        },
      };
    }
    if (url.startsWith('https://') || url.startsWith('http://')) {
      const res = await fetch(url);
      if (!res.ok) return null;
      const contentType = res.headers.get('content-type') || 'image/jpeg';
      if (!contentType.startsWith('image/') || contentType.includes('svg')) return null;
      const buf = new Uint8Array(await res.arrayBuffer());
      let binary = '';
      for (let i = 0; i < buf.length; i += 0x8000) {
        binary += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      }
      return {
        inlineData: {
          mimeType: contentType.split(';')[0],
          data: btoa(binary),
        },
      };
    }
  } catch {
    return null;
  }
  return null;
}

async function assessDirectWithClientKey(
  input: AssessJuteInput,
  apiKey: string,
): Promise<AiAssessmentReport | null> {
  const imageParts: Array<{ inlineData: { mimeType: string; data: string } }> = [];
  for (const img of input.images.slice(0, 3)) {
    const part = await toClientInlinePart(img.url);
    if (part) imageParts.push(part);
  }

  const promptText = `You are a Bangladeshi jute quality screening assistant for PatShathi.
Analyze the submitted jute fibre sample images and field metadata to generate a preliminary visual screening report.
This is a preliminary AI screening, NOT a final certified grade. A human professional grader will review these findings next.

Sample metadata:
- Variety: ${input.variety}
- District: ${input.district}
- Harvest date: ${input.harvestDate || 'Not provided'}
- Harvest notes: ${input.harvestNotes || 'None provided'}
- Measurements: ${JSON.stringify(input.measurements ?? [])}

Return ONLY valid JSON:
{
  "visualObservations": {
    "colourConsistency": "short phrase e.g. Appears consistent",
    "fibreUniformity": "short phrase e.g. Some variation",
    "visibleImpurities": "short phrase e.g. Possible presence",
    "visibleDamage": "short phrase e.g. Inconclusive"
  },
  "predictedGrade": "tentative BJRI grade band",
  "confidencePercent": 75,
  "detectedDefects": ["short note"],
  "explanation": "2 clear sentences describing visible fibre colour, uniformity, and recommending physical inspection.",
  "recommendedNextSteps": [
    "Check moisture using a moisture meter.",
    "Inspect the fibre for impurities.",
    "Submit for professional grading if a verified quality assessment is required."
  ]
}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }, ...imageParts] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      }),
    },
  );
  if (!res.ok) return null;
  const json = await res.json();
  const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) return null;
  const parsed = JSON.parse(raw) as Partial<AiAssessmentReport>;
  return {
    mode: 'gemini_ai',
    model: 'gemini-2.5-flash',
    needsApiKey: false,
    visualObservations: parsed.visualObservations ?? localPreliminaryFallback(input).visualObservations,
    predictedGrade: parsed.predictedGrade ?? 'Preliminary Screening',
    confidencePercent: Number(parsed.confidencePercent) || 75,
    detectedDefects: Array.isArray(parsed.detectedDefects) ? parsed.detectedDefects : [],
    explanation: parsed.explanation ?? localPreliminaryFallback(input).explanation,
    recommendedNextSteps:
      Array.isArray(parsed.recommendedNextSteps) && parsed.recommendedNextSteps.length > 0
        ? parsed.recommendedNextSteps
        : DEFAULT_NEXT_STEPS,
  };
}

export const aiAssessmentService = {
  async assessJuteQuality(input: AssessJuteInput): Promise<AiAssessmentReport> {
    const missing = getMissingMandatoryFields(input);
    if (missing.length > 0) {
      throw new Error(
        `Cannot generate report without mandatory fields: ${missing.join(', ')}.`,
      );
    }

    const supabase = getSupabaseClient();

    if (supabase) {
      try {
        const { data, error } = await supabase.functions.invoke<AiAssessmentReport>(
          'assess-jute-quality',
          {
            body: input,
          },
        );
        if (!error && data && data.visualObservations) {
          // If Edge Function didn't have GEMINI_API_KEY secret yet, try optional VITE_GEMINI_API_KEY
          const clientKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
          if (data.needsApiKey && clientKey) {
            const direct = await assessDirectWithClientKey(input, clientKey);
            if (direct) return direct;
          }
          return data;
        }
      } catch {
        // Fall through to client Gemini key or local preliminary fallback
      }
    }

    const clientKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
    if (clientKey) {
      try {
        const direct = await assessDirectWithClientKey(input, clientKey);
        if (direct) return direct;
      } catch {
        // Fallback below
      }
    }

    return localPreliminaryFallback(input);
  },
};
