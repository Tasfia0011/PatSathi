import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Bot,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Square,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { assistantService, type AssistantMessage } from '../../services/assistantService';
import { Button } from '../ui/Button';
import { Input, Select } from '../ui/FormFields';
import { JUTE_DISTRICTS } from '../../utils/format';
import {
  isSttSupported,
  isTtsSupported,
  speakText,
  startVoiceRecognition,
  stopSpeaking,
} from '../../utils/voiceAssistant';

const SUGGESTED_QUESTIONS_EN = [
  'How long should Tossa jute be retted in warm weather?',
  'What moisture range is safe before storing jute bales?',
  'How do I avoid dark root bark during retting?',
  'How do I dry jute safely during monsoon clouds?',
];

const SUGGESTED_QUESTIONS_BN = [
  'গরম আবহাওয়ায় তোষা পাট কত দিন জাগ দিতে হয়?',
  'গুদামে বেল রাখার আগে পাটের নিরাপদ আর্দ্রতা কত?',
  'জাগ দেওয়ার সময় গোড়ার কালো দাগ (শ্যামলা) এড়াব কীভাবে?',
  'বর্ষা বা মেঘলা দিনে পাট নিরাপদে শুকাব কীভাবে?',
];

export function GeminiHelpChat({ compact = false }: { compact?: boolean }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';

  const [district, setDistrict] = useState('');
  const [rettingStage, setRettingStage] = useState('');
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<AssistantMessage[]>(() => [
    {
      id: 'welcome-msg',
      sender: 'assistant',
      text: isBn
        ? 'নমস্কার! আমি পাটসাথী জেমিনি সহায়ক। পাট চাষ, জাগ দেওয়া, শুকানো, সংরক্ষণ বা গ্রেডিং নিয়ে সাধারণ যেকোনো প্রশ্ন করতে পারেন — লিখে বা মাইক্রোফোনে কথা বলে।'
        : 'Hello! I am the PatShathi Gemini Help Bot. Ask me any normal farming, retting, drying, storage, or grading question by typing or speaking.',
      trustLabel: 'General advice',
      mode: 'gemini_ai',
      model: 'gemini-2.5-flash',
      createdAt: new Date().toISOString(),
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Voice TTS & STT state
  const ttsSupported = isTtsSupported();
  const sttSupported = isSttSupported();
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const stopSttRef = useRef<(() => void) | null>(null);

  // Keep welcome message synced with language when user hasn't started chatting yet
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome-msg') {
        return [
          {
            ...prev[0],
            text: isBn
              ? 'নমস্কার! আমি পাটসাথী জেমিনি সহায়ক। পাট চাষ, জাগ দেওয়া, শুকানো, সংরক্ষণ বা গ্রেডিং নিয়ে সাধারণ যেকোনো প্রশ্ন করতে পারেন — লিখে বা মাইক্রোফোনে কথা বলে।'
              : 'Hello! I am the PatShathi Gemini Help Bot. Ask me any normal farming, retting, drying, storage, or grading question by typing or speaking.',
          },
        ];
      }
      return prev;
    });
    stopSpeaking();
    setSpeakingMsgId(null);
  }, [isBn]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      stopSttRef.current?.();
    };
  }, []);

  const handleSpeakMessage = (msgId: string, text: string) => {
    if (speakingMsgId === msgId) {
      stopSpeaking();
      setSpeakingMsgId(null);
      return;
    }
    setVoiceError(null);
    const ok = speakText(text, lang, {
      onStart: () => setSpeakingMsgId(msgId),
      onEnd: () => setSpeakingMsgId((prev) => (prev === msgId ? null : prev)),
      onError: () => {
        setSpeakingMsgId(null);
        setVoiceError(
          isBn
            ? 'এই ব্রাউজারে বাংলা ভয়েস প্লেব্যাক পাওয়া যায়নি।'
            : 'Voice playback is unavailable in this browser.',
        );
      },
    });
    if (ok) {
      setSpeakingMsgId(msgId);
    }
  };

  const handleSend = async (textOverride?: string) => {
    const prompt = (textOverride ?? question).trim();
    if (!prompt || loading) return;
    setError(null);
    setVoiceError(null);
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
      if (autoSpeak && ttsSupported) {
        handleSpeakMessage(reply.id, reply.text);
      }
    } catch {
      setError(t('common.errorGeneric'));
    } finally {
      setLoading(false);
    }
  };

  const handleToggleMic = () => {
    if (listening) {
      stopSttRef.current?.();
      stopSttRef.current = null;
      setListening(false);
      return;
    }
    setVoiceError(null);
    stopSpeaking();
    setSpeakingMsgId(null);

    let latestTranscript = '';
    setListening(true);
    const stopFn = startVoiceRecognition(lang, {
      onResult: (transcript, isFinal) => {
        latestTranscript = transcript;
        setQuestion(transcript);
        if (isFinal && transcript) {
          stopSttRef.current?.();
          stopSttRef.current = null;
          setListening(false);
          void handleSend(transcript);
        }
      },
      onError: (err) => {
        setListening(false);
        stopSttRef.current = null;
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          setVoiceError(
            isBn
              ? 'মাইক্রোফোনের অনুমতি পাওয়া যায়নি। ব্রাউজার সেটিংস থেকে মাইক্রোফোন চালু করুন।'
              : 'Microphone permission denied. Please allow microphone access in your browser.',
          );
        } else if (err === 'no-speech') {
          setVoiceError(
            isBn ? 'কোনো কথা শোনা যায়নি, আবার চেষ্টা করুন।' : 'No speech detected. Please try again.',
          );
        } else if (err !== 'aborted') {
          setVoiceError(
            isBn
              ? 'ভয়েস ইনপুট নেওয়া যায়নি। অনুগ্রহ করে লিখে প্রশ্ন করুন।'
              : 'Voice input could not be captured. Please type your question.',
          );
        }
      },
      onEnd: () => {
        setListening(false);
        stopSttRef.current = null;
        if (latestTranscript && !question) {
          setQuestion(latestTranscript);
        }
      },
    });

    if (stopFn) {
      stopSttRef.current = stopFn;
    } else {
      setListening(false);
    }
  };

  const suggestedQuestions = isBn ? SUGGESTED_QUESTIONS_BN : SUGGESTED_QUESTIONS_EN;

  const formatTrustLabel = (label?: 'General advice' | 'Expert verified') => {
    if (label === 'Expert verified') return t('assistant.expertVerified');
    return t('assistant.generalAdvice');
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
              {isBn ? 'জেমিনি কৃষক সহায়তা বট' : 'Gemini Farmer Help Bot'}
            </h2>
            <p className="text-xs text-[#4A534D]">
              {isBn
                ? 'বাংলা ও ইংরেজিতে পাট চাষ বিষয়ক তাৎক্ষণিক এআই ও ভয়েস সহায়তা'
                : 'Instant AI & voice help for everyday jute farming questions'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {ttsSupported && (
            <button
              type="button"
              onClick={() => {
                if (autoSpeak) {
                  stopSpeaking();
                  setSpeakingMsgId(null);
                }
                setAutoSpeak((v) => !v);
              }}
              aria-pressed={autoSpeak}
              className={`inline-flex min-h-[32px] items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                autoSpeak
                  ? 'border-[#1F6B45] bg-[#1F6B45] text-white'
                  : 'border-[#CFC9BA] bg-[#FBF9F4] text-[#12372A] hover:bg-[#E3F1E8]'
              }`}
              title={
                isBn
                  ? 'উত্তর স্বয়ংক্রিয়ভাবে পড়ে শোনান'
                  : 'Auto-read assistant replies aloud'
              }
            >
              {autoSpeak ? (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{isBn ? (autoSpeak ? 'ভয়েস চালু' : 'স্বয়ংক্রিয় ভয়েস') : autoSpeak ? 'Voice On' : 'Auto Voice'}</span>
            </button>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F1E8] px-2.5 py-1 text-[11px] font-bold text-[#12372A]">
            <Sparkles className="h-3 w-3 text-[#1F6B45]" aria-hidden="true" />
            {isBn ? 'জেমিনি এআই' : 'Gemini AI'}
          </span>
        </div>
      </div>

      <div className="mb-3 grid gap-2.5 sm:grid-cols-2">
        <Select
          label={t('assistant.districtOptional')}
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
        >
          <option value="">{isBn ? 'যেকোনো জেলা' : 'Any district'}</option>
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
          <option value="">{isBn ? 'যেকোনো ধাপ' : 'Any stage'}</option>
          <option value="pre-harvest">{isBn ? 'ফসল কাটার আগে' : 'Pre-harvest'}</option>
          <option value="retting">{isBn ? 'জাগ দেওয়া / পচানো' : 'Retting'}</option>
          <option value="drying">{isBn ? 'শুকানো' : 'Drying'}</option>
          <option value="storage">{isBn ? 'সংরক্ষণ ও গুদাম' : 'Storage'}</option>
          <option value="grading">{isBn ? 'গ্রেডিং ও মান যাচাই' : 'Grading'}</option>
        </Select>
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        {suggestedQuestions.slice(0, compact ? 3 : 4).map((q) => (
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
        {messages.map((m) => {
          const isSpeakingThis = speakingMsgId === m.id;
          return (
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
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0ECE1] pt-1.5">
                  <p className="text-[11px] font-semibold text-[#1F6B45]">
                    {m.mode === 'gemini_ai'
                      ? isBn
                        ? 'জেমিনি ২.৫ ফ্ল্যাশ'
                        : 'Gemini 2.5 Flash'
                      : isBn
                        ? 'পাটসাথী পাট নির্দেশিকা'
                        : 'PatShathi Jute Guide'}{' '}
                    • {formatTrustLabel(m.trustLabel)}
                  </p>
                  {ttsSupported && (
                    <button
                      type="button"
                      onClick={() => handleSpeakMessage(m.id, m.text)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition-colors ${
                        isSpeakingThis
                          ? 'bg-[#B3261E] text-white'
                          : 'bg-[#E3F1E8] text-[#12372A] hover:bg-[#CDE649]'
                      }`}
                      aria-label={
                        isSpeakingThis
                          ? isBn
                            ? 'ভয়েস থামান'
                            : 'Stop speaking'
                          : isBn
                            ? 'উত্তরটি শুনুন'
                            : 'Listen to reply'
                      }
                    >
                      {isSpeakingThis ? (
                        <>
                          <Square className="h-3 w-3" aria-hidden="true" />
                          <span>{isBn ? 'থামান' : 'Stop'}</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3 w-3" aria-hidden="true" />
                          <span>{isBn ? 'শুনুন' : 'Listen'}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {loading && (
          <div className="mr-auto max-w-[75%] rounded-xl border border-[#E5E0D5] bg-white p-3 text-xs font-semibold text-[#4A534D]">
            {isBn ? 'জেমিনি এআই উত্তর তৈরি করছে...' : 'Thinking with Gemini...'}
          </div>
        )}
      </div>

      {listening && (
        <div className="mb-2.5 flex items-center justify-between rounded-xl border border-[#1F6B45]/40 bg-[#E3F1E8] px-3 py-2 text-xs font-bold text-[#12372A]">
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#B3261E]" />
            {isBn ? 'বাংলায় কথা শুনছি... বলুন' : 'Listening in English... speak now'}
          </span>
          <button
            type="button"
            onClick={handleToggleMic}
            className="text-[#B3261E] underline"
          >
            {isBn ? 'বন্ধ করুন' : 'Stop'}
          </button>
        </div>
      )}

      {voiceError && (
        <p className="mb-2.5 rounded-xl bg-[#F6EBD3] px-3 py-2 text-xs font-semibold text-[#8A5300]">
          {voiceError}
        </p>
      )}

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
        className="flex items-center gap-2"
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
        {sttSupported && (
          <button
            type="button"
            onClick={handleToggleMic}
            aria-label={
              listening
                ? isBn
                  ? 'মাইক্রোফোন বন্ধ করুন'
                  : 'Stop voice input'
                : isBn
                  ? 'বাংলা বা ইংরেজিতে ভয়েসে প্রশ্ন করুন'
                  : 'Speak your question'
            }
            title={
              isBn
                ? 'কথা বলে প্রশ্ন করুন (বাংলা)'
                : 'Speak your question (English)'
            }
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
              listening
                ? 'border-[#B3261E] bg-[#B3261E] text-white'
                : 'border-[#CFC9BA] bg-[#FBF9F4] text-[#12372A] hover:bg-[#E3F1E8]'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
        )}
        <Button type="submit" variant="dark" loading={loading}>
          <Send className="h-4 w-4" />
          {t('assistant.send')}
        </Button>
      </form>

      <div className="mt-3 flex items-center justify-between border-t border-[#F0ECE1] pt-3 text-xs text-[#555F59]">
        <span>{isBn ? 'নমুনা যাচাই প্রয়োজন?' : 'Need sample verification?'}</span>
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
