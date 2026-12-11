import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Send, Sparkles, Square, Volume2 } from 'lucide-react';
import { Button } from '../ui/Button';
import type { AiVisualObservations } from '../../types';
import { isTtsSupported, speakText, stopSpeaking } from '../../utils/voiceAssistant';

export interface AiReportCardProps {
  visualObservations?: AiVisualObservations;
  explanation?: string;
  recommendedNextSteps?: string[];
  predictedGrade?: string;
  confidencePercent?: number;
  aiStatus?: 'not_run' | 'gemini_ai' | 'preliminary_fallback';
  aiModel?: string;
  showRequestVerification?: boolean;
  requestingVerification?: boolean;
  onRequestVerification?: () => void;
  onRunAi?: () => void;
  runningAi?: boolean;
}

export function AiPreliminaryReportCard({
  visualObservations,
  explanation,
  recommendedNextSteps,
  predictedGrade,
  confidencePercent,
  aiStatus,
  aiModel,
  showRequestVerification,
  requestingVerification,
  onRequestVerification,
  onRunAi,
  runningAi,
}: AiReportCardProps) {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';
  const hasObservations = Boolean(visualObservations);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const handleToggleSpeak = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const parts = [
      predictedGrade
        ? isBn
          ? `প্রাথমিক গ্রেড ইঙ্গিত: ${predictedGrade}।`
          : `Preliminary grade indication: ${predictedGrade}.`
        : '',
      explanation ?? '',
      recommendedNextSteps && recommendedNextSteps.length > 0
        ? (isBn ? 'পরবর্তী সুপারিশকৃত ধাপ: ' : 'Recommended next steps: ') +
          recommendedNextSteps.join(' ')
        : '',
    ]
      .filter(Boolean)
      .join(' ');

    speakText(parts, lang, {
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  return (
    <div className="card-surface space-y-5 border border-[#1F6B45]/25 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D5] pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#CDE649] text-[#12372A]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-base font-extrabold text-[#12372A]">
              {isBn ? 'এআই প্রাথমিক মূল্যায়ন প্রতিবেদন' : 'AI Preliminary Assessment Report'}
            </h3>
            <p className="text-xs text-[#555F59]">
              {aiStatus === 'gemini_ai'
                ? isBn
                  ? `গুগল জেমিনি দ্বারা চালিত (${aiModel ?? 'gemini-2.5-flash'})`
                  : `Powered by Google Gemini (${aiModel ?? 'gemini-2.5-flash'})`
                : aiStatus === 'preliminary_fallback'
                  ? isBn
                    ? 'প্রাথমিক এআই স্ক্রিনিং (লাইভ জেমিনি ভিশনের জন্য GEMINI_API_KEY যুক্ত করুন)'
                    : 'Preliminary AI Screening (configure GEMINI_API_KEY for live Gemini Vision)'
                  : isBn
                    ? 'পেশাদার গ্রেডিংয়ের আগে প্রাথমিক স্ক্রিনিং'
                    : 'Preliminary screening before professional grading'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasObservations && isTtsSupported() && (
            <Button variant="ghost" onClick={handleToggleSpeak}>
              {speaking ? (
                <>
                  <Square className="h-4 w-4 text-[#B3261E]" />
                  {isBn ? 'ভয়েস থামান' : 'Stop Voice'}
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4 text-[#1F6B45]" />
                  {isBn ? 'প্রতিবেদন শুনুন' : 'Listen to Report'}
                </>
              )}
            </Button>
          )}
          {onRunAi && (
            <Button variant="secondary" loading={runningAi} onClick={onRunAi}>
              <Sparkles className="h-4 w-4" />
              {hasObservations
                ? isBn
                  ? 'জেমিনি এআই পুনরায় চালান'
                  : 'Re-run Gemini AI'
                : isBn
                  ? 'জেমিনি এআই মূল্যায়ন চালান'
                  : 'Run Gemini AI Assessment'}
            </Button>
          )}
        </div>
      </div>

      {!hasObservations ? (
        <div className="rounded-xl bg-[#FBF9F4] p-4 text-sm text-[#4A534D]">
          {isBn
            ? 'এখনো কোনো এআই প্রাথমিক প্রতিবেদন তৈরি হয়নি। আঁশের রঙের সামঞ্জস্য, সমতা, ময়লা ও পরবর্তী করণীয় দেখতে জেমিনি এআই মূল্যায়ন চালান।'
            : 'No AI preliminary report generated yet. Run Gemini AI Assessment to inspect visual colour consistency, fibre uniformity, impurities, and recommended next steps.'}
        </div>
      ) : (
        <>
          {/* Visual observations */}
          <div>
            <h4 className="text-sm font-extrabold uppercase tracking-wide text-[#12372A]">
              {isBn ? 'দৃশ্যমান পর্যবেক্ষণ' : 'Visual observations'}
            </h4>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] p-3.5">
                <p className="text-xs font-semibold text-[#555F59]">
                  {isBn ? 'রঙের সামঞ্জস্য' : 'Colour consistency'}
                </p>
                <p className="mt-1 text-sm font-extrabold text-[#12372A]">
                  {visualObservations?.colourConsistency}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] p-3.5">
                <p className="text-xs font-semibold text-[#555F59]">
                  {isBn ? 'আঁশের সমতা' : 'Fibre uniformity'}
                </p>
                <p className="mt-1 text-sm font-extrabold text-[#12372A]">
                  {visualObservations?.fibreUniformity}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] p-3.5">
                <p className="text-xs font-semibold text-[#555F59]">
                  {isBn ? 'দৃশ্যমান ময়লা / ছাল' : 'Visible impurities'}
                </p>
                <p className="mt-1 text-sm font-extrabold text-[#12372A]">
                  {visualObservations?.visibleImpurities}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] p-3.5">
                <p className="text-xs font-semibold text-[#555F59]">
                  {isBn ? 'দৃশ্যমান ক্ষতি' : 'Visible damage'}
                </p>
                <p className="mt-1 text-sm font-extrabold text-[#12372A]">
                  {visualObservations?.visibleDamage}
                </p>
              </div>
            </div>
          </div>

          {/* Preliminary Grade Indication */}
          {predictedGrade && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#E3F1E8]/60 px-4 py-2.5 text-xs">
              <span className="font-semibold text-[#12372A]">
                {isBn ? 'প্রাথমিক গ্রেড ইঙ্গিত:' : 'Preliminary Grade Indication:'}{' '}
                <strong>{predictedGrade}</strong>
              </span>
              {confidencePercent !== undefined && (
                <span className="font-bold text-[#1F6B45]">
                  {isBn ? `নিশ্চয়তা: ${confidencePercent}%` : `Confidence: ${confidencePercent}%`}
                </span>
              )}
            </div>
          )}

          {/* AI explanation */}
          {explanation && (
            <div>
              <h4 className="text-sm font-extrabold uppercase tracking-wide text-[#12372A]">
                {isBn ? 'এআই ব্যাখ্যা' : 'AI explanation'}
              </h4>
              <blockquote className="mt-2 rounded-xl border-l-4 border-[#1F6B45] bg-[#FBF9F4] p-4 text-sm italic leading-relaxed text-[#313A34]">
                &ldquo;{explanation}&rdquo;
              </blockquote>
            </div>
          )}

          {/* Recommended next steps */}
          {recommendedNextSteps && recommendedNextSteps.length > 0 && (
            <div>
              <h4 className="text-sm font-extrabold uppercase tracking-wide text-[#12372A]">
                {isBn ? 'পরবর্তী সুপারিশকৃত ধাপসমূহ' : 'Recommended next steps'}
              </h4>
              <ul className="mt-2 space-y-1.5 text-sm text-[#313A34]">
                {recommendedNextSteps.map((step, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1F6B45]" aria-hidden="true" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Request professional verification */}
          {showRequestVerification && onRequestVerification && (
            <div className="rounded-2xl border border-[#1F6B45]/30 bg-[#E3F1E8]/55 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-extrabold text-[#12372A]">
                    {isBn ? 'পেশাদার যাচাইয়ের অনুরোধ করুন' : 'Request professional verification'}
                  </h4>
                  <p className="mt-0.5 text-xs text-[#434A45]">
                    {isBn
                      ? 'এই নমুনা ও এআই পর্যবেক্ষণগুলো একজন প্রত্যয়িত গ্রেডারের কাছে পাঠান।'
                      : 'Send this sample and its AI observations to a professional grader.'}
                  </p>
                </div>
                <Button loading={requestingVerification} onClick={onRequestVerification}>
                  <Send className="h-4 w-4" />
                  {isBn ? 'পেশাদার যাচাইয়ের অনুরোধ করুন' : 'Request professional verification'}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
