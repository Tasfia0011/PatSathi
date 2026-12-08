import { getSupabaseClient } from './supabaseClient';

export interface AssistantMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  trustLabel?: 'General advice' | 'Expert verified';
  model?: string;
  mode?: 'gemini_ai' | 'local_knowledge';
  sources?: string[];
  createdAt: string;
}

const ASSISTANT_API_URL = import.meta.env.VITE_ASSISTANT_API_URL as string | undefined;

function resolveLanguage(input: { message: string; language?: 'en' | 'bn' }): 'en' | 'bn' {
  if (input.language === 'bn') return 'bn';
  if (/[\u0980-\u09FF]/.test(input.message)) return 'bn';
  return 'en';
}

function buildFallbackAnswer(input: {
  message: string;
  district?: string;
  rettingStage?: string;
  language?: 'en' | 'bn';
}): { reply: string; mode: 'local_knowledge'; model: string } {
  const q = input.message.toLowerCase();
  const isBn = resolveLanguage(input) === 'bn';
  const dist = input.district ? ` (${input.district})` : '';

  if (
    q.includes('ret') ||
    q.includes('water') ||
    q.includes('পচ') ||
    q.includes('জাগ') ||
    q.includes('পানি')
  ) {
    return {
      mode: 'local_knowledge',
      model: 'patshathi-jute-helper',
      reply: isBn
        ? `জাগ দেওয়ার পরামর্শ${dist}: পরিষ্কার ও ধীর প্রবাহের পানিতে পাট পচান। গরম আবহাওয়ায় (২৮–৩২°সে.) তোষা পাট সাধারণত ১২–১৬ দিনে পচে যায়। ১০ দিনের পর প্রতিদিন আঁশ ছাড়ে কি না পরীক্ষা করুন। কাদা বা কলার কাণ্ড দিয়ে চাপা দেবেন না — বাঁশের খুঁটি ও কচুরিপানা ব্যবহার করুন যাতে গোড়ায় কালো দাগ না পড়ে।`
        : `Retting guidance${dist}: Use slow-moving, clear water and check fibre slip daily after day 10. Tossa jute normally completes retting in 12–16 days in warm weather (28–32°C); avoid mud weights to prevent dark root bark.`,
    };
  }

  if (
    q.includes('dry') ||
    q.includes('moist') ||
    q.includes('monsoon') ||
    q.includes('rain') ||
    q.includes('শুক') ||
    q.includes('আর্দ্র') ||
    q.includes('বর্ষা') ||
    q.includes('মেঘ')
  ) {
    return {
      mode: 'local_knowledge',
      model: 'patshathi-jute-helper',
      reply: isBn
        ? `শুকানো ও আর্দ্রতার পরামর্শ${dist}: পরিষ্কার ধোয়া পাট সরাসরি মাটিতে না শুকিয়ে বাঁশের মাচায় বা আড়ায় শুকান এতে সোনালী উজ্জ্বলতা বজায় থাকে এবং ধুলাবালি লাগে না। বর্ষা বা মেঘলা দিনে ছাউনিযুক্ত বাতাস চলাচলকারী স্থানে পাতলা করে ঝুলিয়ে শুকান। গুদামজাত বা বেল করার আগে আর্দ্রতা ১২% থেকে ১৪% বা তার নিচে রাখুন।`
        : `Drying & moisture${dist}: Dry washed jute on raised bamboo racks rather than bare soil to preserve golden lustre and keep dust out. During cloudy monsoon days, hang thin bundles under airy shade. Target ≤14% moisture before baling and storing on wooden pallets.`,
    };
  }

  if (
    q.includes('grade') ||
    q.includes('bjri') ||
    q.includes('lustre') ||
    q.includes('root') ||
    q.includes('bark') ||
    q.includes('গ্রেড') ||
    q.includes('মান') ||
    q.includes('গোড়া') ||
    q.includes('শ্যামলা')
  ) {
    return {
      mode: 'local_knowledge',
      model: 'patshathi-jute-helper',
      reply: isBn
        ? `আঁশের মান ও গ্রেডিং পরামর্শ${dist}: ভালো গ্রেড (যেমন বাংলা তোষা স্পেশাল বা এ) পেতে গোড়ার শক্ত ছাল কেটে বাদ দিন, পরিষ্কার পানিতে ধুয়ে বাঁশের মাচায় শুকান এবং আর্দ্রতা ≤১৪% রাখুন। পাটসাথীর মান পাসপোর্ট পাতায় ছবি ও পরিমাপ জমা দিয়ে প্রত্যয়িত গ্রেডারের মাধ্যমে নিশ্চিত গ্রেড নিতে পারেন।`
        : `Fibre grading guidance${dist}: To reach higher BJRI grades (such as BTS or BTA), trim hard root bark, wash in clean slow-moving water, dry on raised bamboo racks, and keep moisture ≤14%. Submit photos and measurements in PatShathi to get an expert-confirmed Quality Passport.`,
    };
  }

  if (
    q.includes('stor') ||
    q.includes('bale') ||
    q.includes('godown') ||
    q.includes('সংরক্ষণ') ||
    q.includes('গুদাম') ||
    q.includes('বেল')
  ) {
    return {
      mode: 'local_knowledge',
      model: 'patshathi-jute-helper',
      reply: isBn
        ? `গুদাম ও সংরক্ষণ পরামর্শ${dist}: শুকনো পাটের বেল সরাসরি স্যাঁতসেঁতে মেঝেতে রাখবেন না — কাঠের পাটাতনের (প্যালেট) ওপর রাখুন এবং দেয়াল থেকে ফাঁক রাখুন। আর্দ্রতা ১৪% এর বেশি হলে ছত্রাক ও রঙ নষ্ট হওয়ার ঝুঁকি বাড়ে।`
        : `Storage & baling guidance${dist}: Store dried jute bales on raised wooden pallets away from damp floors and walls. Keeping moisture at or below 14% prevents fungal staining and strength loss.`,
    };
  }

  if (
    q.includes('pest') ||
    q.includes('insect') ||
    q.includes('disease') ||
    q.includes('পোকা') ||
    q.includes('রোগ') ||
    q.includes('বিছা')
  ) {
    return {
      mode: 'local_knowledge',
      model: 'patshathi-jute-helper',
      reply: isBn
        ? `রোগ ও পোকামাকড় পরিচর্যা${dist}: বিছা পোকা বা হলুদ মাকড় দেখা দিলে আক্রান্ত পাতা তুলে ধ্বংস করুন এবং জমিতে পানি জমতে দেবেন না। প্রয়োজনে স্থানীয় কৃষি অফিসারের পরামর্শ নিন অথবা 'নির্দেশিকা অনুরোধ' ফর্মের মাধ্যমে জেলাভিত্তিক নির্দেশিকা চান।`
        : `Pest & disease care${dist}: Scout early for jute hairy caterpillar and yellow mite, remove heavily affected leaves, and avoid waterlogging. Use "Ask for a Guide" to request a district-specific agronomy guide.`,
    };
  }

  if (
    q.includes('price') ||
    q.includes('market') ||
    q.includes('sell') ||
    q.includes('দাম') ||
    q.includes('দর') ||
    q.includes('বাজার') ||
    q.includes('বিক্রি')
  ) {
    return {
      mode: 'local_knowledge',
      model: 'patshathi-jute-helper',
      reply: isBn
        ? `বাজারদর ও বিক্রয় পরামর্শ${dist}: পাটসাথীর 'বাজার তথ্য' ও 'কাঁচা পাট কেনাবেচা' পাতায় জেলাভিত্তিক মণপ্রতি সূচক দর দেখতে পারবেন। মান পাসপোর্ট যুক্ত করে ব্যাচ প্রকাশ করলে মিল ও ক্রেতারা সরাসরি ভালো দর প্রস্তাব পাঠাতে পারেন।`
        : `Market & selling guidance${dist}: Check regional maund rates in Market Insights and publish batches linked to your Quality Passport in Raw Jute Trading so mills and buyers can send transparent offers.`,
    };
  }

  return {
    mode: 'local_knowledge',
    model: 'patshathi-jute-helper',
    reply: isBn
      ? `পাটসাথী সহায়ক${dist}: পাট বপন, জাগ দেওয়া, বাঁশের মাচায় শুকানো, নিরাপদ সংরক্ষণ (≤১৪% আর্দ্রতা), গ্রেডিং বা বাজারদর নিয়ে যেকোনো প্রশ্ন করুন। বিস্তারিত ধাপে ধাপে পরামর্শের জন্য "নির্দেশিকা অনুরোধ" অংশেও অনুরোধ পাঠাতে পারেন।`
      : `PatShathi Helper${dist}: Ask me about jute sowing, retting water, bamboo-rack drying, safe storage moisture (≤14%), or BJRI fibre grading. For detailed step-by-step farmer guides, you can also submit a request under "Ask for a Guide".`,
  };
}

export const assistantService = {
  isAiConnected: true,

  async sendMessage(input: {
    message: string;
    district?: string;
    rettingStage?: string;
    language?: 'en' | 'bn';
    history?: Array<{ sender: 'user' | 'assistant'; text: string }>;
  }): Promise<AssistantMessage> {
    const effectiveLanguage = resolveLanguage(input);
    const payload = { ...input, language: effectiveLanguage };

    if (ASSISTANT_API_URL) {
      try {
        const response = await fetch(ASSISTANT_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (response.ok) {
          const data = (await response.json()) as {
            reply: string;
            trustLabel?: 'General advice' | 'Expert verified';
            sources?: string[];
          };
          return {
            id: `msg-${Date.now()}`,
            sender: 'assistant',
            text: data.reply,
            trustLabel: data.trustLabel ?? 'General advice',
            mode: 'gemini_ai',
            sources: data.sources,
            createdAt: new Date().toISOString(),
          };
        }
      } catch {
        // Fall through to Supabase / direct key / local knowledge
      }
    }

    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data, error } = await supabase.functions.invoke<{
          reply?: string;
          mode?: 'gemini_ai' | 'local_knowledge';
          model?: string;
          trustLabel?: 'General advice' | 'Expert verified';
          needsApiKey?: boolean;
        }>('farmer-assistant-chat', {
          body: payload,
        });

        if (!error && data?.reply) {
          if (data.needsApiKey) {
            const clientKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
            if (clientKey) {
              const direct = await assistantService.askGeminiDirect(payload, clientKey);
              if (direct) return direct;
            }
          }
          const wantsBanglaButGotEnglishOnly =
            effectiveLanguage === 'bn' &&
            !/[\u0980-\u09FF]/.test(data.reply) &&
            data.mode === 'local_knowledge';

          if (!wantsBanglaButGotEnglishOnly) {
            return {
              id: `msg-${Date.now()}`,
              sender: 'assistant',
              text: data.reply,
              trustLabel: data.trustLabel ?? 'General advice',
              mode: data.mode ?? 'gemini_ai',
              model: data.model ?? 'gemini-2.5-flash',
              createdAt: new Date().toISOString(),
            };
          }
        }
      } catch {
        // Fall through to optional client key or local fallback
      }
    }

    const clientKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
    if (clientKey) {
      const direct = await assistantService.askGeminiDirect(payload, clientKey);
      if (direct) return direct;
    }

    const fallback = buildFallbackAnswer(payload);
    return {
      id: `msg-${Date.now()}`,
      sender: 'assistant',
      text: fallback.reply,
      trustLabel: 'General advice',
      mode: fallback.mode,
      model: fallback.model,
      createdAt: new Date().toISOString(),
    };
  },

  async askGeminiDirect(
    input: {
      message: string;
      district?: string;
      rettingStage?: string;
      language?: 'en' | 'bn';
      history?: Array<{ sender: 'user' | 'assistant'; text: string }>;
    },
    apiKey: string,
  ): Promise<AssistantMessage | null> {
    try {
      const effectiveLanguage = resolveLanguage(input);
      const historyLines = (input.history ?? [])
        .slice(-6)
        .map((m) => `${m.sender}: ${m.text}`)
        .join('\n');
      const languageRule =
        effectiveLanguage === 'bn'
          ? 'IMPORTANT: Reply ONLY in clear, natural Bangla (বাংলা) suitable for Bangladeshi jute farmers. Do not reply in English.'
          : 'Respond clearly in English.';
      const prompt = `You are PatShathi Gemini Farmer Assistant, helping Bangladeshi jute farmers with practical cultivation, retting, drying, storage, grading, and pest advice.
${languageRule}
District: ${input.district || 'General Bangladesh'}
Stage: ${input.rettingStage || 'General'}
${historyLines ? `Conversation:\n${historyLines}\n` : ''}Farmer question: ${input.message}`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.4, maxOutputTokens: 700 },
          }),
        },
      );
      if (!res.ok) return null;
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text as string | undefined;
      if (!text) return null;
      return {
        id: `msg-${Date.now()}`,
        sender: 'assistant',
        text,
        trustLabel: 'General advice',
        mode: 'gemini_ai',
        model: 'gemini-2.5-flash',
        createdAt: new Date().toISOString(),
      };
    } catch {
      return null;
    }
  },

  async listConversations(): Promise<AssistantMessage[]> {
    return [];
  },
};
