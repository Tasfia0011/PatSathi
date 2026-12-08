import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Bot, Send, Sparkles, UserCheck } from 'lucide-react';
import { assistantService, type AssistantMessage } from '../../services/assistantService';
import { Button } from '../ui/Button';
import { Input, Select } from '../ui/FormFields';
import { JUTE_DISTRICTS } from '../../utils/format';

const SUGGESTED_QUESTIONS = [
  'How long should Tossa jute be retted in warm weather?',
  'What moisture range is safe before storing jute bales?',
  'How do I avoid dark root bark during retting?',
  'How do I dry jute safely during monsoon clouds?',
];

export function GeminiHelpChat({ compact = false }: { compact?: boolean }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';

  const [district, setDistrict] = useState('');
  const [rettingStage, setRettingStage] = useState('');
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome-msg',
      sender: 'assistant',
      text:
        lang === 'bn'
          ? 'নমস্কার! আমি পাটসাথী জেমিনি সহায়ক। পাট চাষ, জাগ দেওয়া, শুকানো, সংরক্ষণ বা গ্রেডিং নিয়ে সাধারণ যেকোনো প্রশ্ন করতে পারেন।'
          : 'Hello! I am the PatShathi Gemini Help Bot. Ask me any normal farming, retting, drying, storage, or grading question.',
      trustLabel: 'General advice',
      mode: 'gemini_ai',
      model: 'gemini-2.5-flash',
      createdAt: new Date().toISOString(),
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSend = async (textOverride?: string) => {
    const prompt = (textOverride ?? question).trim();
    if (!prompt || loading) return;
    setError(null);
    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: prompt,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setQuestion('');
    setLoading(true);
    try {
      const reply = await assistantService.sendMessage({
        message: prompt,
        district: district || undefined,
        rettingStage: rettingStage || undefined,
        language: lang,
        history: nextHistory.slice(-6).map((m) => ({ sender: m.sender, text: m.text })),
      });
      setMessages((prev) => [...prev, reply]);
    } catch {
      setError(t('common.errorGeneric'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card-surface flex flex-col border border-[#1F6B45]/25 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D5] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#12372A] text-[#CDE649]">
            <Bot className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#12372A]">
              Gemini Farmer Help Bot
            </h2>
            <p className="text-xs text-[#4A534D]">
              Instant AI help for everyday jute farming questions
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F1E8] px-2.5 py-1 text-[11px] font-bold text-[#12372A]">
          <Sparkles className="h-3 w-3 text-[#1F6B45]" aria-hidden="true" />
          Gemini AI
        </span>
      </div>

      <div className="mb-3 grid gap-2.5 sm:grid-cols-2">
        <Select
          label={t('assistant.districtOptional')}
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
        >
          <option value="">Any district</option>
          {JUTE_DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </Select>
        <Select
          label={t('assistant.rettingStage')}
          value={rettingStage}
          onChange={(e) => setRettingStage(e.target.value)}
        >
          <option value="">Any stage</option>
          <option value="pre-harvest">Pre-harvest</option>
          <option value="retting">Retting</option>
          <option value="drying">Drying</option>
          <option value="storage">Storage</option>
          <option value="grading">Grading</option>
        </Select>
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        {SUGGESTED_QUESTIONS.slice(0, compact ? 3 : 4).map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => void handleSend(q)}
            className="min-h-[34px] rounded-full border border-[#CFC9BA] bg-[#FBF9F4] px-3 py-1 text-left text-xs font-semibold text-[#12372A] hover:bg-[#E3F1E8]"
          >
            {q}
          </button>
        ))}
      </div>

      <div
        className={`mb-3 space-y-3 overflow-y-auto rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] p-3.5 ${
          compact ? 'h-72' : 'max-h-96 min-h-[260px]'
        }`}
      >
        {messages.map((m) => (
          <div
            key={m.id}
            className={`rounded-xl p-3 text-sm leading-relaxed ${
              m.sender === 'user'
                ? 'ml-auto max-w-[85%] bg-[#1F6B45] text-white'
                : 'mr-auto max-w-[92%] border border-[#E5E0D5] bg-white text-[#1E2420]'
            }`}
          >
            <p className="whitespace-pre-line">{m.text}</p>
            {m.sender === 'assistant' && (
              <p className="mt-1.5 text-[11px] font-semibold text-[#1F6B45]">
                {m.mode === 'gemini_ai' ? 'Gemini 2.5 Flash' : 'PatShathi Jute Guide'} •{' '}
                {m.trustLabel ?? 'General advice'}
              </p>
            )}
          </div>
        ))}
        {loading && (
          <div className="mr-auto max-w-[75%] rounded-xl border border-[#E5E0D5] bg-white p-3 text-xs font-semibold text-[#4A534D]">
            Thinking with Gemini...
          </div>
        )}
      </div>

      {error && (
        <div className="mb-3 flex items-center justify-between rounded-xl bg-[#FDECEC] p-2.5 text-xs text-[#B3261E]">
          <span>{error}</span>
          <Button
            variant="ghost"
            onClick={() => void handleSend(messages[messages.length - 1]?.text)}
          >
            {t('common.retry')}
          </Button>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="flex gap-2"
      >
        <div className="flex-1">
          <Input
            label=""
            aria-label={t('assistant.askPlaceholder')}
            placeholder={t('assistant.askPlaceholder')}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
        </div>
        <Button type="submit" variant="dark" loading={loading}>
          <Send className="h-4 w-4" />
          {t('assistant.send')}
        </Button>
      </form>

      <div className="mt-3 flex items-center justify-between border-t border-[#F0ECE1] pt-3 text-xs text-[#555F59]">
        <span>Need sample verification?</span>
        <Link
          to="/quality/new"
          className="inline-flex items-center gap-1 font-bold text-[#1F6B45] hover:underline"
        >
          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {t('assistant.askAnExpert')}
        </Link>
      </div>
    </div>
  );
}
