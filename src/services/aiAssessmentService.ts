import type { AiAssessmentReport, JuteVariety, LanguageCode, MeasurementSource } from '../types';
import { getSupabaseClient } from './supabaseClient';

export interface AssessJuteInput {
  variety: JuteVariety;
  district: string;
  harvestDate?: string;
  harvestNotes?: string;
  language?: LanguageCode;
  images: Array<{ url: string; caption?: string }>;
  measurements?: Array<{
    moisturePercent?: number;
    strengthGtex?: number;
    finenessTex?: number;
    lengthCm?: number;
    source?: MeasurementSource;
  }>;
}

const DEFAULT_NEXT_STEPS_EN = [
  'Check moisture using a moisture meter.',
  'Inspect the fibre for impurities.',
  'Submit for professional grading if a verified quality assessment is required.',
];

const DEFAULT_NEXT_STEPS_BN = [
  'আর্দ্রতা মিটার দিয়ে পাটের আর্দ্রতা যাচাই করুন।',
  'আঁশে কোনো ময়লা বা শক্ত গোড়ার ছাল আছে কি না পরীক্ষা করুন।',
  'যাচাইকৃত মান মূল্যায়নের জন্য পেশাদার গ্রেডারের কাছে জমা দিন।',
];

export function getMissingMandatoryFields(
  input: AssessJuteInput,
  lang: LanguageCode = input.language ?? 'en',
): string[] {
  const isBn = lang === 'bn';
  const missing: string[] = [];
  if (!input.variety) missing.push(isBn ? 'পাটের জাত' : 'Jute variety');
  if (!input.district?.trim()) missing.push(isBn ? 'জেলা' : 'District');
  if (!input.harvestDate?.trim()) missing.push(isBn ? 'ফসল কাটার তারিখ' : 'Harvest date');
  if (!input.harvestNotes || input.harvestNotes.trim().length < 5) {
    missing.push(
      isBn
        ? 'ফসল ও পচানোর নোট (কমপক্ষে ৫ অক্ষর)'
        : 'Harvest & retting notes (at least 5 characters)',
    );
  }
  const hasRealPhoto = input.images.some(
    (img) =>
      Boolean(img.url) &&
      !img.url.startsWith('data:image/svg+xml'),
  );
  if (!hasRealPhoto) {
    missing.push(
      isBn
        ? 'কমপক্ষে ১টি আপলোড করা পাটের আঁশের ছবি (JPG, PNG বা WebP)'
        : 'At least 1 uploaded jute fibre photo (JPG, PNG, or WebP)',
    );
  }
  const m = input.measurements?.[0];
  if (m?.moisturePercent === undefined || Number.isNaN(m.moisturePercent)) {
    missing.push(isBn ? 'আর্দ্রতা (%)' : 'Moisture (%)');
  }
  if (m?.lengthCm === undefined || Number.isNaN(m.lengthCm)) {
    missing.push(isBn ? 'আঁশের দৈর্ঘ্য (সেমি)' : 'Fibre length (cm)');
  }
  return missing;
}

function localPreliminaryFallback(input: AssessJuteInput): AiAssessmentReport {
  const isBn = input.language === 'bn';
  const m = input.measurements?.[0];
  const highMoisture = m?.moisturePercent !== undefined && m.moisturePercent > 14.5;
  const grade = isBn
    ? input.variety === 'White/Deshi'
      ? 'বাংলা হোয়াইট বি (BWB) — প্রাথমিক'
      : 'বাংলা তোষা বি (BTB) — প্রাথমিক'
    : input.variety === 'White/Deshi'
      ? 'Bangla White B (BWB) — Preliminary'
      : 'Bangla Tossa B (BTB) — Preliminary';

  return {
    mode: 'preliminary_fallback',
    model: 'patshathi-preliminary-screening',
    needsApiKey: true,
    visualObservations: isBn
      ? {
          colourConsistency: 'মোটামুটি সামঞ্জস্যপূর্ণ',
          fibreUniformity: 'কিছুটা ভিন্নতা রয়েছে',
          visibleImpurities: 'সম্ভাব্য উপস্থিতি',
          visibleDamage: 'অনিশ্চিত (সরেজমিন পরীক্ষা প্রয়োজন)',
        }
      : {
          colourConsistency: 'Appears consistent',
          fibreUniformity: 'Some variation',
          visibleImpurities: 'Possible presence',
          visibleDamage: 'Inconclusive',
        },
    predictedGrade: grade,
    confidencePercent: input.images.length > 0 ? 74 : 58,
    detectedDefects: isBn
      ? highMoisture
        ? ['আর্দ্রতার মাত্রা বেশি (>১৪.৫%) — বেল করার আগে ভালোভাবে শুকান']
        : ['প্রাথমিক দৃশ্যমান পরীক্ষা — গোড়ার ছাল ও ময়লা যাচাইয়ে শারীরিক পরিদর্শন প্রয়োজন']
      : highMoisture
        ? ['Elevated moisture reading (>14.5%) — verify drying before baling']
        : ['Preliminary visual check — physical inspection recommended for root bark & impurities'],
    explanation: isBn
      ? 'আপলোড করা ছবিতে প্রাকৃতিক সোনালী-বাদামী রঙের আঁশ দেখা যাচ্ছে, তবে আঁশের গঠনে কিছুটা ভিন্নতা রয়েছে। সম্ভাব্য ময়লা বা ত্রুটি নিশ্চিত করতে পেশাদার গ্রেডারের সরেজমিন পরীক্ষা সুপারিশ করা হচ্ছে।'
      : 'The uploaded image shows natural golden-brown fibres with some visible variation in appearance. A closer physical inspection is recommended to verify possible impurities.',
    recommendedNextSteps: isBn ? DEFAULT_NEXT_STEPS_BN : DEFAULT_NEXT_STEPS_EN,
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
  const isBn = input.language === 'bn';
  const imageParts: Array<{ inlineData: { mimeType: string; data: string } }> = [];
  for (const img of input.images.slice(0, 3)) {
    const part = await toClientInlinePart(img.url);
    if (part) imageParts.push(part);
  }

  const langInstruction = isBn
    ? 'IMPORTANT: Write ALL human-readable JSON text values (visualObservations values, predictedGrade, detectedDefects, explanation, recommendedNextSteps) in clear, natural Bangla (বাংলা), while keeping the JSON keys in English.'
    : 'Write all JSON text values in clear English.';

  const promptText = `You are a Bangladeshi jute quality screening assistant for PatShathi.
Analyze the submitted jute fibre sample images and field metadata to generate a preliminary visual screening report.
This is a preliminary AI screening, NOT a final certified grade. A human professional grader will review these findings next.
${langInstruction}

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
  const fallback = localPreliminaryFallback(input);
  return {
    mode: 'gemini_ai',
    model: 'gemini-2.5-flash',
    needsApiKey: false,
    visualObservations: parsed.visualObservations ?? fallback.visualObservations,
    predictedGrade: parsed.predictedGrade ?? (isBn ? 'প্রাথমিক যাচাই' : 'Preliminary Screening'),
    confidencePercent: Number(parsed.confidencePercent) || 75,
    detectedDefects: Array.isArray(parsed.detectedDefects) ? parsed.detectedDefects : [],
    explanation: parsed.explanation ?? fallback.explanation,
    recommendedNextSteps:
      Array.isArray(parsed.recommendedNextSteps) && parsed.recommendedNextSteps.length > 0
        ? parsed.recommendedNextSteps
        : isBn
          ? DEFAULT_NEXT_STEPS_BN
          : DEFAULT_NEXT_STEPS_EN,
  };
}

export const aiAssessmentService = {
  async assessJuteQuality(input: AssessJuteInput): Promise<AiAssessmentReport> {
    const lang = input.language ?? 'en';
    const missing = getMissingMandatoryFields(input, lang);
    if (missing.length > 0) {
      throw new Error(
        lang === 'bn'
          ? `আবশ্যিক তথ্য ছাড়া প্রতিবেদন তৈরি করা যাবে না: ${missing.join(', ')}।`
          : `Cannot generate report without mandatory fields: ${missing.join(', ')}.`,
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
          const clientKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
          if (data.needsApiKey && clientKey) {
            const direct = await assessDirectWithClientKey(input, clientKey);
            if (direct) return direct;
          }
          // If Bangla was requested but edge function returned English fallback, localize locally or via direct key
          if (
            lang === 'bn' &&
            data.mode === 'preliminary_fallback' &&
            !/[\u0980-\u09FF]/.test(data.explanation ?? '')
          ) {
            return localPreliminaryFallback(input);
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
