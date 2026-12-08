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

function buildFallbackAnswer(input: {
  message: string;
  district?: string;
  rettingStage?: string;
  language?: 'en' | 'bn';
}): { reply: string; mode: 'local_knowledge'; model: string } {
  const q = input.message.toLowerCase();
  const isBn = input.language === 'bn';
  const dist = input.district ? ` (${input.district})` : '';

  if (q.includes('ret') || q.includes('water') || q.includes('পচ') || q.includes('জাগ')) {
    return {
      mode: 'local_knowledge',
      model: 'patshathi-jute-helper',
      reply: isBn
        ? `জাগ দেওয়ার পরামর্শ${dist}: পরিষ্কার ও ধীর প্রবাহের পানিতে পাট পচান। গরম আবহাওয়ায় তোষা পাট সাধারণত ১২–১৬ দিনে পচে যায়। কাদা বা কলার কাণ্ড দিয়ে চাপা দেবেন না — বাঁশের খুঁটি ও কচুরিপানা ব্যবহার করুন।`
        : `Retting guidance${dist}: Use slow-moving, clear water and check fibre slip daily after day 10. Tossa jute normally completes retting in 12–16 days in warm weather (28–32°C); avoid mud weights to prevent dark root bark.`,
    };
  }
  if (q.includes('dry') || q.includes('moist') || q.includes('শুক') || q.includes('আর্দ্র')) {
    return {
      mode: 'local_knowledge',
      model: 'patshathi-jute-helper',
      reply: isBn
        ? `শুকানো ও আর্দ্রতা${dist}: পরিষ্কার ধোয়া পাট সরাসরি মাটিতে না শুকিয়ে বাঁশের মাচায় শুকান। গুদামজাত বা বেল করার আগে আর্দ্রতা ১২% থেকে ১৪% এর নিচে নামান।`
        : `Drying & moisture${dist}: Dry washed jute on raised bamboo racks rather than bare soil to preserve golden lustre and keep dust out. Target ≤14% moisture before baling and storing on wooden pallets.`,
    };
  }
  if (q.includes('pest') || q.includes('insect') || q.includes('disease') || q.includes('পোকা') || q.includes('রোগ')) {
    return {
      mode: 'local_knowledge',
      model: 'patshathi-jute-helper',
      reply: isBn
        ? `রোগ ও পোকামাকড়${dist}: বিছা পোকা বা মাকড়সা দেখা দিলে আক্রান্ত পাতা তুলে ফেলুন এবং জমি পরিষ্কার রাখুন। প্রয়োজনে স্থানীয় কৃষি অফিসারের পরামর্শ নিন বা 'Ask for a Guide' ফর্মে অনুরোধ করুন।`
        : `Pest & disease care${dist}: Scout early for jute hairy caterpillar and yellow mite, remove heavily affected leaves, and avoid waterlogging. Use "Ask for a Guide" to request a district-specific agronomy guide.`,
    };
  }
  return {
    mode: 'local_knowledge',
    model: 'patshathi-jute-helper',
    reply: isBn
      ? `পাটসাথী সহায়ক${dist}: পাট চাষ, পচানো, শুকানো, সংরক্ষণ বা গ্রেডিং সম্পর্কে যেকোনো প্রশ্ন করুন। বিশেষ কোনো নির্দেশিকা প্রয়োজন হলে পাশের "Ask for a Guide" অংশে অনুরোধ পাঠান।`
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
    if (ASSISTANT_API_URL) {
      const response = await fetch(ASSISTANT_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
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
          body: input,
        });

        if (!error && data?.reply) {
          if (data.needsApiKey) {
            const clientKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
            if (clientKey) {
              const direct = await assistantService.askGeminiDirect(input, clientKey);
              if (direct) return direct;
            }
          }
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
      } catch {
        // Fall through to optional client key or local fallback
      }
    }

    const clientKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
    if (clientKey) {
      const direct = await assistantService.askGeminiDirect(input, clientKey);
      if (direct) return direct;
    }

    const fallback = buildFallbackAnswer(input);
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
      const historyLines = (input.history ?? [])
        .slice(-6)
        .map((m) => `${m.sender}: ${m.text}`)
        .join('\n');
      const prompt = `You are PatShathi Gemini Farmer Assistant, helping Bangladeshi jute farmers with practical cultivation, retting, drying, storage, grading, and pest advice.
Respond in ${input.language === 'bn' ? 'Bangla (বাংলা)' : 'English'}.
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
            generationConfig: { temperature: 0.4, maxOutputTokens: 600 },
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
