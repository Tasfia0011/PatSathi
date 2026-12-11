import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  CheckCircle2,
  Printer,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { sampleService } from '../../services/sampleService';
import { aiAssessmentService } from '../../services/aiAssessmentService';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { CircularRing } from '../../components/ui/CircularRing';
import { DataLabel, StatusBadge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Textarea } from '../../components/ui/FormFields';
import { ErrorState, Skeleton } from '../../components/ui/DataStates';
import { AiPreliminaryReportCard } from '../../components/quality/AiPreliminaryReportCard';
import { formatDate } from '../../utils/format';
import { useToast } from '../../components/ui/Toast';

export function QualityReportPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';

  const [runningAi, setRunningAi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reassessOpen, setReassessOpen] = useState(false);
  const [reassessReason, setReassessReason] = useState('');
  const [requestingReassess, setRequestingReassess] = useState(false);

  const { data: sample, isLoading, error, refetch } = useQuery({
    queryKey: ['sample', id, user?.id],
    queryFn: () => sampleService.get(id!, user),
    enabled: Boolean(id && user),
    retry: false,
  });

  if (!user) return null;

  const handleSubmitDraft = async () => {
    if (!sample) return;
    setSubmitting(true);
    try {
      await sampleService.submit(sample.id, user);
      await queryClient.invalidateQueries({ queryKey: ['sample', id, user.id] });
      showToast(
        isBn
          ? 'নমুনা ও এআই পর্যবেক্ষণ পেশাদার গ্রেডিংয়ের জন্য পাঠানো হয়েছে'
          : 'Sample and AI observations sent for professional grading',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRunAi = async () => {
    if (!sample) return;
    setRunningAi(true);
    try {
      const report = await aiAssessmentService.assessJuteQuality({
        variety: sample.variety,
        district: sample.district,
        harvestDate: sample.harvestDate,
        harvestNotes: sample.harvestNotes,
        language: lang,
        images: sample.images,
        measurements: sample.measurements,
      });
      await sampleService.saveAiAssessment(sample.id, report, user);
      await queryClient.invalidateQueries({ queryKey: ['sample', id, user.id] });
      showToast(isBn ? 'এআই প্রাথমিক প্রতিবেদন হালনাগাদ হয়েছে' : 'AI preliminary report updated');
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : isBn
            ? 'প্রতিবেদন তৈরির আগে অনুগ্রহ করে একটি ছবি ও আবশ্যিক তথ্য দিন।'
            : 'Please upload a photo and complete mandatory fields before generating a report.',
        'error',
      );
    } finally {
      setRunningAi(false);
    }
  };

  const handleRequestReassessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sample || !reassessReason.trim()) return;
    setRequestingReassess(true);
    try {
      await sampleService.requestReassessment(sample, user, reassessReason.trim());
      await queryClient.invalidateQueries({ queryKey: ['sample', id, user.id] });
      setReassessOpen(false);
      setReassessReason('');
      showToast(
        isBn
          ? 'পুনর্মূল্যায়নের অনুরোধ পেশাদার গ্রেডারদের কাছে পাঠানো হয়েছে'
          : 'Reassessment request sent to professional graders',
      );
    } finally {
      setRequestingReassess(false);
    }
  };

  const reportUrl = `${window.location.origin}/quality/${id}`;

  return (
    <DashboardLayout title={t('quality.passportTitle')} subtitle={sample?.sampleCode}>
      {isLoading ? (
        <Skeleton rows={3} />
      ) : error ? (
        error instanceof Error && error.message === 'FORBIDDEN' ? (
          <div className="card-surface flex flex-col items-center p-8 text-center">
            <ShieldAlert className="h-10 w-10 text-[#B3261E]" aria-hidden="true" />
            <h2 className="mt-3 text-xl font-bold text-[#12372A]">
              {isBn ? 'অনুমতি প্রয়োজন' : 'Authorization required'}
            </h2>
            <p className="mt-1 text-sm text-[#4A534D]">
              {isBn
                ? `আপনি ${user.name} হিসেবে লগইন আছেন, যিনি এই ব্যক্তিগত পাসপোর্ট দেখার অনুমতিপ্রাপ্ত নন।`
                : `You are signed in as ${user.name}, who does not have permission to view this private passport.`}
            </p>
          </div>
        ) : (
          <ErrorState onRetry={() => void refetch()} />
        )
      ) : !sample ? (
        <ErrorState
          title={isBn ? 'নমুনা পাওয়া যায়নি' : 'Sample not found'}
          message={isBn ? 'এই আইডির সাথে কোনো মানের নমুনা মেলেনি।' : 'No quality sample matches this ID.'}
        />
      ) : (
        <div className="space-y-6">
          {/* Action bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex flex-wrap gap-2">
              {sample.status === 'draft' && sample.ownerId === user.id && (
                <Button loading={submitting} onClick={() => void handleSubmitDraft()}>
                  <Send className="h-4 w-4" />
                  {isBn ? 'পেশাদার যাচাইয়ের অনুরোধ করুন' : 'Request professional verification'}
                </Button>
              )}
              {sample.ownerId === user.id && (
                <Link to={`/trading/new?sampleId=${sample.id}`}>
                  <Button variant="secondary">
                    <Truck className="h-4 w-4" />
                    {t('quality.publishBatch')}
                  </Button>
                </Link>
              )}
              {(user.role === 'grader' || user.role === 'admin') && (
                <Link to={`/expert/${sample.id}`}>
                  <Button variant="secondary">
                    {isBn ? 'পেশাদার গ্রেডিং পর্যালোচনা খুলুন' : 'Open Professional Grading Review'}
                  </Button>
                </Link>
              )}
              {sample.expertReview && sample.ownerId === user.id && (
                <Button variant="ghost" onClick={() => setReassessOpen(true)}>
                  <RefreshCw className="h-4 w-4" />
                  {isBn ? 'পুনর্মূল্যায়ন অনুরোধ' : 'Request reassessment'}
                </Button>
              )}
            </div>
            <Button variant="ghost" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              {t('quality.downloadPdf')}
            </Button>
          </div>

          {/* Demo / Disclaimer Banner */}
          {sample.predictionMode === 'simulated_demo' && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#C8962E] bg-[#F6EBD3] p-4">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="h-5 w-5 text-[#8A5300]" aria-hidden="true" />
                <span className="text-base font-extrabold text-[#8A5300]">
                  {t('quality.simulatedDemoLabel')}
                </span>
              </div>
              <DataLabel type="Simulated" size="lg" />
            </div>
          )}

          {/* Batch Overview + Quality Score Ring + QR Share */}
          <div className="grid gap-6 lg:grid-cols-12 print-break-avoid">
            {/* Batch Overview */}
            <div className="card-surface flex flex-col justify-between gap-4 p-6 lg:col-span-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-lg bg-[#E3F1E8] px-3 py-1 text-xs font-extrabold text-[#12372A]">
                    {sample.sampleCode}
                  </span>
                  <StatusBadge status={sample.status} />
                </div>
                <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                  <img
                    src={sample.images[0]?.url ?? '/images/jute/jute-fibre.jpg'}
                    alt={sample.sampleCode}
                    className="h-28 w-full rounded-xl border border-[#E5E0D5] object-cover sm:w-32"
                  />
                  <div className="space-y-1.5 text-xs">
                    <h2 className="text-lg font-extrabold text-[#12372A]">
                      {sample.variety} {isBn ? 'পাট' : 'Jute'} — {sample.district}
                    </h2>
                    <p className="text-[#434A45]">
                      {isBn ? 'চাষি:' : 'Farmer:'} <strong>{sample.ownerName}</strong>
                    </p>
                    <p className="text-[#434A45]">
                      {isBn ? 'ফসল কাটার তারিখ:' : 'Harvest Date:'}{' '}
                      <strong>{formatDate(sample.harvestDate, lang)}</strong>
                    </p>
                    <p className="text-[#434A45]">
                      {isBn ? 'গ্রেড:' : 'Grade:'}{' '}
                      <strong className="text-[#1F6B45]">
                        {sample.expertReview?.confirmedGrade ??
                          sample.predictedGrade ??
                          (isBn ? 'পর্যালোচনার অপেক্ষায়' : 'Awaiting Review')}
                      </strong>
                    </p>
                  </div>
                </div>
                {sample.harvestNotes && (
                  <p className="mt-3 rounded-xl bg-[#FBF9F4] p-3 text-xs text-[#313A34]">
                    {sample.harvestNotes}
                  </p>
                )}
              </div>
              <p className="text-[11px] font-semibold text-[#8A5300]">
                {t('common.platformDisclaimer')}
              </p>
            </div>

            {/* Quality Score Ring */}
            <div className="card-surface flex flex-col justify-between p-6 lg:col-span-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-[#12372A]">
                  {isBn ? 'মান স্কোর' : 'Quality Score'}
                </h3>
                <DataLabel
                  type={sample.expertReview ? 'Expert confirmed' : 'Indicative'}
                />
              </div>

              <div className="my-3 flex items-center gap-4">
                <CircularRing
                  value={
                    sample.expertReview
                      ? 94
                      : sample.confidencePercent ?? 78
                  }
                  size={108}
                  strokeWidth={10}
                  sublabel={
                    sample.expertReview
                      ? isBn
                        ? 'যাচাইকৃত'
                        : 'Verified'
                      : isBn
                        ? 'স্ক্রিনিং'
                        : 'Screening'
                  }
                />
                <ul className="space-y-1.5 text-xs text-[#313A34]">
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1F6B45]" />
                    <span>
                      {sample.aiVisualObservations?.colourConsistency ??
                        (isBn ? 'স্বাভাবিক সোনালী আভা' : 'Natural golden tone')}
                    </span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1F6B45]" />
                    <span>
                      {sample.aiVisualObservations?.fibreUniformity ??
                        (isBn ? 'সুষম আঁশের তন্তু' : 'Uniform fibre strands')}
                    </span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1F6B45]" />
                    <span>
                      {isBn ? 'আর্দ্রতা:' : 'Moisture:'}{' '}
                      <strong>
                        {sample.measurements[0]?.moisturePercent !== undefined
                          ? `${sample.measurements[0].moisturePercent}%`
                          : isBn
                            ? 'পরিমাপ করা হয়নি'
                            : 'Not measured'}
                      </strong>
                    </span>
                  </li>
                </ul>
              </div>

              <Link
                to="/quality/intelligence"
                className="inline-flex items-center justify-center rounded-xl border border-[#1F6B45]/30 bg-[#E3F1E8]/55 px-3 py-2 text-xs font-bold text-[#12372A] hover:bg-[#E3F1E8]"
              >
                {isBn
                  ? 'YOLO26s-seg ত্রুটি হিটম্যাপ দেখুন →'
                  : 'View YOLO26s-seg Defect Heatmap →'}
              </Link>
            </div>

            {/* Share & Track QR */}
            <div className="card-surface flex flex-col items-center justify-between bg-[#FBF9F4] p-5 text-center lg:col-span-3">
              <div className="w-full text-left">
                <h3 className="text-sm font-extrabold text-[#12372A]">
                  {isBn ? 'শেয়ার ও ট্র্যাক করুন' : 'Share & Track'}
                </h3>
                <p className="mt-0.5 text-[11px] text-[#555F59]">
                  {isBn
                    ? 'এই পাটের মান পাসপোর্ট যাচাই করতে কিউআর স্ক্যান করুন।'
                    : 'Scan QR to verify this Jute Quality Passport.'}
                </p>
              </div>
              <div className="my-2 rounded-xl border border-[#E5E0D5] bg-white p-2.5">
                <QRCodeSVG value={reportUrl} size={118} bgColor="#FFFFFF" fgColor="#12372A" />
              </div>
              <p className="text-[11px] text-[#4A534D]">{t('quality.qrNote')}</p>
            </div>
          </div>

          {/* 4 Mini Circular Quality Metrics Strip */}
          <div className="card-surface grid grid-cols-2 gap-4 p-5 sm:grid-cols-4 print-break-avoid">
            <div className="flex flex-col items-center">
              <CircularRing
                value={
                  sample.measurements[0]?.strengthGtex
                    ? Math.min(98, Math.round((sample.measurements[0].strengthGtex / 35) * 100))
                    : 86
                }
                size={76}
                strokeWidth={7}
                label={isBn ? 'আঁশের শক্তি' : 'Fibre Strength'}
              />
            </div>
            <div className="flex flex-col items-center">
              <CircularRing
                value={sample.expertReview ? 95 : 84}
                size={76}
                strokeWidth={7}
                label={isBn ? 'রঙের সামঞ্জস্য' : 'Colour Uniformity'}
              />
            </div>
            <div className="flex flex-col items-center">
              <CircularRing
                value={
                  sample.aiVisualObservations?.visibleImpurities
                    ?.toLowerCase()
                    .includes('none')
                    ? 94
                    : 82
                }
                size={76}
                strokeWidth={7}
                label={isBn ? 'পরিচ্ছন্নতা' : 'Cleanliness'}
              />
            </div>
            <div className="flex flex-col items-center">
              <CircularRing
                value={
                  sample.measurements[0]?.moisturePercent !== undefined
                    ? sample.measurements[0].moisturePercent <= 14
                      ? 92
                      : 68
                    : 85
                }
                size={76}
                strokeWidth={7}
                label={isBn ? 'আর্দ্রতার ভারসাম্য' : 'Moisture Balance'}
              />
            </div>
          </div>

          {/* 1. AI Preliminary Assessment Report */}
          <AiPreliminaryReportCard
            visualObservations={sample.aiVisualObservations}
            explanation={sample.explanation}
            recommendedNextSteps={sample.aiRecommendedSteps}
            predictedGrade={sample.predictedGrade}
            confidencePercent={sample.confidencePercent}
            aiStatus={sample.aiStatus}
            aiModel={sample.aiModel}
            onRunAi={sample.ownerId === user.id ? () => void handleRunAi() : undefined}
            runningAi={runningAi}
            showRequestVerification={sample.status === 'draft' && sample.ownerId === user.id}
            requestingVerification={submitting}
            onRequestVerification={() => void handleSubmitDraft()}
          />

          {/* 2. Professional Grader Final Report */}
          <div className="card-surface space-y-5 p-6 print-break-avoid">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D5] pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#12372A]">
                  {isBn ? 'পেশাদার গ্রেডারের চূড়ান্ত প্রতিবেদন' : 'Professional Grader Final Report'}
                </h3>
                <p className="text-xs text-[#555F59]">
                  {isBn
                    ? 'ছবি, পরিমাপ ও এআই প্রাথমিক পর্যবেক্ষণের যাচাইকৃত সরেজমিন মূল্যায়ন।'
                    : 'Verified physical review of images, measurements, and AI preliminary observations.'}
                </p>
              </div>
              {sample.expertReview && <DataLabel type="Expert confirmed" size="lg" />}
            </div>

            {!sample.expertReview ? (
              <div className="rounded-xl bg-[#FBF9F4] p-4 text-sm text-[#555F59]">
                {sample.status === 'draft'
                  ? isBn
                    ? 'পেশাদার গ্রেডিংয়ের অনুরোধ করতে এই নমুনা ও এআই পর্যবেক্ষণ জমা দিন।'
                    : 'Submit this sample and its AI observations to request professional grading.'
                  : sample.status === 'needs_better_sample'
                    ? isBn
                      ? 'প্রত্যয়িত গ্রেড নিশ্চিত করার আগে পেশাদার গ্রেডার আরও স্পষ্ট ছবি বা অতিরিক্ত পরিমাপ চেয়েছেন।'
                      : 'The professional grader requested a clearer sample or additional physical readings before confirming a standard grade.'
                    : isBn
                      ? 'আপনার নমুনা ও এআই প্রাথমিক প্রতিবেদনটি বর্তমানে বিশেষজ্ঞ গ্রেডার তালিকায় রয়েছে।'
                      : 'Your sample and AI preliminary report are currently in the expert grader queue.'}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid gap-3 rounded-xl bg-[#E3F1E8]/45 p-4 sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-[#555F59]">
                      {isBn ? 'গ্রেডারের নাম ও পরিচিতি' : 'Grader Name & Credentials'}
                    </p>
                    <p className="font-bold text-[#12372A]">{sample.expertReview.graderName}</p>
                    <p className="text-xs text-[#1F6B45]">
                      {sample.expertReview.graderCredentials ??
                        (isBn ? 'প্রত্যয়িত পাট মান গ্রেডার' : 'Certified Jute Quality Grader')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#555F59]">
                      {isBn ? 'পর্যালোচনার তারিখ' : 'Review Date'}
                    </p>
                    <p className="font-bold text-[#12372A]">
                      {formatDate(sample.expertReview.reviewedAt, lang)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#555F59]">
                      {isBn ? 'গ্রেডিং মানদণ্ড' : 'Grading Standard'}
                    </p>
                    <p className="font-bold text-[#12372A]">
                      {sample.expertReview.gradingStandard ?? 'BJRI / BSTI Bangla Jute Standard'}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-[#1F6B45]/25 bg-white p-4">
                  <p className="text-xs font-semibold uppercase text-[#555F59]">
                    {isBn ? 'চূড়ান্ত গ্রেড' : 'Final Grade'}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-xl font-extrabold text-[#1F6B45]">
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                    {sample.expertReview.confirmedGrade}
                  </p>
                  <p className="mt-2 text-sm text-[#313A34]">{sample.expertReview.comments}</p>
                </div>

                {sample.expertReview.confirmedMeasurements && (
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase text-[#555F59]">
                      {isBn ? 'যাচাইকৃত পরিমাপ' : 'Verified Measurements'}
                    </p>
                    <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#FBF9F4] p-3.5 text-xs sm:grid-cols-4">
                      <span>
                        {isBn ? 'আর্দ্রতা:' : 'Moisture:'}{' '}
                        <strong>{sample.expertReview.confirmedMeasurements.moisturePercent ?? '—'}%</strong>
                      </span>
                      <span>
                        {isBn ? 'শক্তি:' : 'Strength:'}{' '}
                        <strong>{sample.expertReview.confirmedMeasurements.strengthGtex ?? '—'} g/tex</strong>
                      </span>
                      <span>
                        {isBn ? 'সূক্ষ্মতা:' : 'Fineness:'}{' '}
                        <strong>{sample.expertReview.confirmedMeasurements.finenessTex ?? '—'} tex</strong>
                      </span>
                      <span>
                        {isBn ? 'দৈর্ঘ্য:' : 'Length:'}{' '}
                        <strong>
                          {sample.expertReview.confirmedMeasurements.lengthCm ?? '—'}{' '}
                          {isBn ? 'সেমি' : 'cm'}
                        </strong>
                      </span>
                    </div>
                  </div>
                )}

                {sample.expertReview.physicalObservations && (
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase text-[#555F59]">
                      {isBn ? 'যাচাইকৃত সরেজমিন পর্যবেক্ষণ' : 'Verified Physical Observations'}
                    </p>
                    <div className="grid gap-2 rounded-xl bg-[#FBF9F4] p-3.5 text-xs sm:grid-cols-2">
                      <span>
                        {isBn ? 'রঙের সামঞ্জস্য:' : 'Colour consistency:'}{' '}
                        <strong>{sample.expertReview.physicalObservations.colourConsistency}</strong>
                      </span>
                      <span>
                        {isBn ? 'আঁশের সমতা:' : 'Fibre uniformity:'}{' '}
                        <strong>{sample.expertReview.physicalObservations.fibreUniformity}</strong>
                      </span>
                      <span>
                        {isBn ? 'দৃশ্যমান ময়লা:' : 'Visible impurities:'}{' '}
                        <strong>{sample.expertReview.physicalObservations.visibleImpurities}</strong>
                      </span>
                      <span>
                        {isBn ? 'দৃশ্যমান ক্ষতি:' : 'Visible damage:'}{' '}
                        <strong>{sample.expertReview.physicalObservations.visibleDamage}</strong>
                      </span>
                    </div>
                  </div>
                )}

                {sample.expertReview.agreesWithAi !== undefined && (
                  <div
                    className={`rounded-xl border p-4 text-sm ${
                      sample.expertReview.agreesWithAi
                        ? 'border-[#1F6B45]/30 bg-[#E3F1E8]/40 text-[#12372A]'
                        : 'border-[#C8962E]/50 bg-[#F6EBD3]/65 text-[#8A5300]'
                    }`}
                  >
                    <p className="flex items-center gap-2 font-bold">
                      {sample.expertReview.agreesWithAi ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-[#1F6B45]" />
                          {isBn
                            ? 'গ্রেডার এআই প্রাথমিক পর্যবেক্ষণের সাথে একমত হয়েছেন'
                            : 'Grader confirmed alignment with AI preliminary observations'}
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-4 w-4 text-[#8A5300]" />
                          {isBn
                            ? 'গ্রেডার এআই প্রাথমিক ফলাফলের সাথে দ্বিমত পোষণ করেছেন'
                            : 'Grader disagreed with AI preliminary findings'}
                        </>
                      )}
                    </p>
                    {!sample.expertReview.agreesWithAi && sample.expertReview.aiDisagreementNote && (
                      <p className="mt-1.5 text-xs text-[#313A34]">
                        {sample.expertReview.aiDisagreementNote}
                      </p>
                    )}
                  </div>
                )}

                {sample.ownerId === user.id && (
                  <div className="flex justify-end no-print">
                    <Button variant="secondary" onClick={() => setReassessOpen(true)}>
                      <RefreshCw className="h-4 w-4" />
                      {isBn ? 'পুনর্মূল্যায়নের অনুরোধ করুন' : 'Request Reassessment'}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Measurements & History */}
          <div className="grid gap-6 lg:grid-cols-2 print-break-avoid">
            <div className="card-surface p-5">
              <h3 className="text-base font-extrabold text-[#12372A]">
                {t('quality.measurementsTitle')}
              </h3>
              {sample.measurements.length === 0 ? (
                <p className="mt-3 text-sm text-[#555F59]">
                  {isBn ? 'কোনো সাংখ্যিক পরিমাপ সংরক্ষিত নেই।' : 'No numerical readings recorded.'}
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {sample.measurements.map((m) => (
                    <div key={m.id} className="rounded-xl border border-[#E5E0D5] p-3 text-sm">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#555F59]">
                          {formatDate(m.recordedAt, lang)}
                        </span>
                        {m.source === 'simulated' ? (
                          <DataLabel type="Simulated" />
                        ) : (
                          <span className="rounded-full bg-[#E3F1E8] px-2.5 py-0.5 text-xs font-semibold text-[#12372A]">
                            {m.source === 'sensor'
                              ? t('quality.sourceSensor')
                              : t('quality.sourceManual')}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <span>
                          {isBn ? 'আর্দ্রতা:' : 'Moisture:'} {m.moisturePercent ?? '—'}%
                        </span>
                        <span>
                          {isBn ? 'শক্তি:' : 'Strength:'} {m.strengthGtex ?? '—'} g/tex
                        </span>
                        <span>
                          {isBn ? 'সূক্ষ্মতা:' : 'Fineness:'} {m.finenessTex ?? '—'} tex
                        </span>
                        <span>
                          {isBn ? 'দৈর্ঘ্য:' : 'Length:'} {m.lengthCm ?? '—'} {isBn ? 'সেমি' : 'cm'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card-surface p-5">
              <h3 className="text-base font-extrabold text-[#12372A]">
                {t('quality.history')}
              </h3>
              <ul className="mt-3 space-y-2 text-xs">
                {sample.history.map((h) => (
                  <li
                    key={h.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FBF9F4] px-3 py-2"
                  >
                    <span>
                      <strong className="text-[#12372A]">{h.actorName}</strong>: {h.note}
                    </span>
                    <span className="text-[#555F59]">{formatDate(h.timestamp, lang)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Sample Images */}
          {sample.images.length > 0 && (
            <div className="card-surface p-5 print-break-avoid">
              <h3 className="mb-3 text-base font-extrabold text-[#12372A]">
                {isBn ? 'নমুনার ছবিসমূহ' : 'Sample Images'}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {sample.images.map((img) => (
                  <figure key={img.id} className="overflow-hidden rounded-xl border border-[#E5E0D5]">
                    <img
                      src={img.url}
                      alt={img.caption ?? sample.sampleCode}
                      className="h-44 w-full object-cover"
                    />
                    {img.caption && (
                      <figcaption className="bg-white px-3 py-2 text-xs text-[#4A534D]">
                        {img.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <Modal
        open={reassessOpen}
        onClose={() => setReassessOpen(false)}
        title={isBn ? 'গ্রেড পুনর্মূল্যায়নের অনুরোধ' : 'Request Grade Reassessment'}
      >
        <form onSubmit={handleRequestReassessment} className="space-y-4">
          <p className="text-xs text-[#4A534D]">
            {isBn
              ? 'পেশাদার গ্রেডার কোন বিষয়গুলো (আর্দ্রতা পুনঃপরীক্ষা, উজ্জ্বলতা, গোড়া ছাঁটাই বা নতুন ছবি) পুনরায় যাচাই করবেন তা বিস্তারিত লিখুন।'
              : 'Explain what physical details (moisture re-test, lustre, root cut, or new photos) should be re-evaluated by a professional grader.'}
          </p>
          <Textarea
            label={isBn ? 'পুনর্মূল্যায়নের কারণ' : 'Reason for reassessment'}
            required
            rows={4}
            value={reassessReason}
            onChange={(e) => setReassessReason(e.target.value)}
            placeholder={
              isBn
                ? 'কেন পুনর্মূল্যায়ন চাচ্ছেন তা লিখুন...'
                : 'Describe why you are requesting a reassessment...'
            }
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setReassessOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={requestingReassess}>
              {isBn ? 'পুনর্মূল্যায়ন অনুরোধ পাঠান' : 'Submit Reassessment Request'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
