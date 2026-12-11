import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { sampleService, type SampleWizardDraft } from '../../services/sampleService';
import { aiAssessmentService, getMissingMandatoryFields } from '../../services/aiAssessmentService';
import { JUTE_DISTRICTS } from '../../utils/format';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Stepper } from '../../components/ui/Stepper';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormFields';
import { ImageUploader, type UploadedImageItem } from '../../components/ui/ImageUploader';
import { DataLabel } from '../../components/ui/Badge';
import { AiPreliminaryReportCard } from '../../components/quality/AiPreliminaryReportCard';
import { useToast } from '../../components/ui/Toast';
import type { AiAssessmentReport, JuteVariety, MeasurementSource } from '../../types';

export function NewSampleWizardPage() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [step, setStep] = useState(0);
  const [variety, setVariety] = useState<JuteVariety>('Tossa');
  const [district, setDistrict] = useState(user?.district || 'Faridpur');
  const [harvestDate, setHarvestDate] = useState(new Date().toISOString().slice(0, 10));
  const [harvestNotes, setHarvestNotes] = useState('');
  const [images, setImages] = useState<UploadedImageItem[]>([]);
  const [moisturePercent, setMoisturePercent] = useState('');
  const [strengthGtex, setStrengthGtex] = useState('');
  const [finenessTex, setFinenessTex] = useState('');
  const [lengthCm, setLengthCm] = useState('');
  const [measurementSource, setMeasurementSource] = useState<MeasurementSource>('manual');
  const [includeSimulatedScreening, setIncludeSimulatedScreening] = useState(false);

  const [aiReport, setAiReport] = useState<AiAssessmentReport | null>(null);
  const [runningAi, setRunningAi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void sampleService.getDraftRemote(user.id).then((saved) => {
      if (!active || !saved) return;
      const hasValidPhoto = (saved.images ?? []).some(
        (img) => Boolean(img.url) && !img.url.startsWith('data:image/svg+xml'),
      );
      setStep(saved.step >= 2 && !hasValidPhoto ? 1 : saved.step);
      setVariety(saved.variety);
      setDistrict(saved.district);
      setHarvestDate(saved.harvestDate);
      setHarvestNotes(saved.harvestNotes);
      setImages(saved.images);
      setMoisturePercent(saved.moisturePercent);
      setStrengthGtex(saved.strengthGtex);
      setFinenessTex(saved.finenessTex);
      setLengthCm(saved.lengthCm);
      setMeasurementSource(saved.measurementSource);
      setIncludeSimulatedScreening(saved.includeSimulatedScreening);
    });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const draft: SampleWizardDraft = {
      step,
      variety,
      district,
      harvestDate,
      harvestNotes,
      images,
      moisturePercent,
      strengthGtex,
      finenessTex,
      lengthCm,
      measurementSource,
      includeSimulatedScreening,
    };
    sampleService.saveDraft(user.id, draft);
  }, [
    user,
    step,
    variety,
    district,
    harvestDate,
    harvestNotes,
    images,
    moisturePercent,
    strengthGtex,
    finenessTex,
    lengthCm,
    measurementSource,
    includeSimulatedScreening,
  ]);

  if (!user) return null;

  const steps = [
    t('quality.step1'),
    t('quality.step2'),
    t('quality.step3'),
    isBn ? 'এআই প্রাথমিক প্রতিবেদন ও জমা' : 'AI Preliminary Report & Submit',
  ];

  const applySimulatedReading = () => {
    setMoisturePercent('13.1');
    setStrengthGtex('30.2');
    setFinenessTex('2.2');
    setLengthCm('235');
    setMeasurementSource('simulated');
    showToast(t('quality.simulatedAdded'));
  };

  const validateStep = (targetStep: number): string | null => {
    if (targetStep >= 0) {
      if (!variety || !district || !harvestDate) {
        return isBn
          ? 'অনুগ্রহ করে পাটের জাত, জেলা ও ফসল কাটার তারিখ নির্বাচন করুন।'
          : 'Please select variety, district, and harvest date.';
      }
      if (harvestNotes.trim().length < 5) {
        return isBn
          ? 'এগিয়ে যাওয়ার আগে ফসল ও পচানোর নোট লিখুন (কমপক্ষে ৫ অক্ষর)।'
          : 'Please enter harvest & retting notes (at least 5 characters) before continuing.';
      }
    }
    if (targetStep >= 1) {
      const hasValidPhoto = images.some(
        (img) => Boolean(img.url) && !img.url.startsWith('data:image/svg+xml'),
      );
      if (!hasValidPhoto) {
        return isBn
          ? 'এগিয়ে যাওয়ার আগে কমপক্ষে ১টি বাস্তব পাটের আঁশের ছবি (JPG, PNG বা WebP) আপলোড করুন।'
          : 'Please upload at least 1 real jute fibre photo (JPG, PNG, or WebP) before continuing.';
      }
    }
    if (targetStep >= 2) {
      const moistureNum = Number(moisturePercent);
      const lengthNum = Number(lengthCm);
      if (!moisturePercent.trim() || Number.isNaN(moistureNum) || moistureNum < 5 || moistureNum > 50) {
        return isBn
          ? 'অনুগ্রহ করে ৫% থেকে ৫০%-এর মধ্যে সঠিক আর্দ্রতা (%) লিখুন।'
          : 'Please enter a valid Moisture (%) reading between 5% and 50%.';
      }
      if (!lengthCm.trim() || Number.isNaN(lengthNum) || lengthNum < 50 || lengthNum > 400) {
        return isBn
          ? 'অনুগ্রহ করে ৫০ থেকে ৪০০ সেমি-র মধ্যে সঠিক আঁশের দৈর্ঘ্য (সেমি) লিখুন।'
          : 'Please enter a valid Fibre length (cm) between 50 and 400 cm.';
      }
    }
    return null;
  };

  const buildMeasurementPayload = () =>
    moisturePercent || strengthGtex || finenessTex || lengthCm
      ? {
          moisturePercent: moisturePercent ? Number(moisturePercent) : undefined,
          strengthGtex: strengthGtex ? Number(strengthGtex) : undefined,
          finenessTex: finenessTex ? Number(finenessTex) : undefined,
          lengthCm: lengthCm ? Number(lengthCm) : undefined,
          source: measurementSource,
        }
      : undefined;

  const runAiAssessment = async () => {
    setStepError(null);
    const meas = buildMeasurementPayload();
    const missing = getMissingMandatoryFields(
      {
        variety,
        district,
        harvestDate,
        harvestNotes,
        language: lang,
        images,
        measurements: meas ? [meas] : [],
      },
      lang,
    );
    if (missing.length > 0) {
      const errMsg = isBn
        ? `এআই প্রতিবেদন তৈরি করা যাচ্ছে না। আবশ্যিক তথ্য বাকি রয়েছে: ${missing.join(', ')}।`
        : `Cannot generate AI report. Missing required fields: ${missing.join(', ')}.`;
      setStepError(errMsg);
      showToast(errMsg, 'error');
      return;
    }

    setRunningAi(true);
    try {
      const report = await aiAssessmentService.assessJuteQuality({
        variety,
        district,
        harvestDate,
        harvestNotes,
        language: lang,
        images,
        measurements: meas ? [meas] : [],
      });
      setAiReport(report);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : isBn
            ? 'এআই মূল্যায়ন তৈরি করা যায়নি।'
            : 'Unable to generate AI assessment.';
      setStepError(msg);
      showToast(msg, 'error');
    } finally {
      setRunningAi(false);
    }
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setStepError(err);
      showToast(err, 'error');
      return;
    }
    setStepError(null);
    const nextStep = Math.min(3, step + 1);
    setStep(nextStep);
    if (nextStep === 3 && !aiReport) {
      void runAiAssessment();
    }
  };

  const handleSave = async (submitImmediately: boolean) => {
    const err = validateStep(2);
    if (err) {
      setStepError(err);
      showToast(err, 'error');
      return;
    }

    setSubmitting(true);
    try {
      const meas = buildMeasurementPayload();
      let finalAi = aiReport;
      if (submitImmediately && !finalAi) {
        finalAi = await aiAssessmentService.assessJuteQuality({
          variety,
          district,
          harvestDate,
          harvestNotes,
          language: lang,
          images,
          measurements: meas ? [meas] : [],
        });
      }

      const created = await sampleService.create(user, {
        variety,
        district,
        harvestDate,
        harvestNotes,
        images,
        measurement: meas,
        submitImmediately,
        includeSimulatedScreening,
        aiReport: finalAi ?? undefined,
      });
      sampleService.clearDraft(user.id);
      await queryClient.invalidateQueries({ queryKey: ['samples', user.id] });
      showToast(
        submitImmediately
          ? isBn
            ? `নমুনা ${created.sampleCode} এবং এআই পর্যবেক্ষণ পেশাদার গ্রেডিংয়ের জন্য পাঠানো হয়েছে`
            : `Sample ${created.sampleCode} & AI observations sent for professional grading`
          : isBn
            ? `খসড়া ${created.sampleCode} সংরক্ষিত হয়েছে`
            : `Draft ${created.sampleCode} saved`,
      );
      navigate(`/quality/${created.id}`);
    } catch (saveErr) {
      const msg =
        saveErr instanceof Error
          ? saveErr.message
          : isBn
            ? 'নমুনা সংরক্ষণ করা যায়নি।'
            : 'Unable to save sample.';
      setStepError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title={t('quality.newSample')}
      subtitle={
        isBn
          ? 'প্রথমে এআই একটি প্রাথমিক প্রতিবেদন তৈরি করে; এরপর একজন পেশাদার গ্রেডার আপনার নমুনা যাচাই করেন।'
          : 'AI generates a preliminary report first; a professional grader then verifies your sample.'
      }
    >
      <div className="mx-auto max-w-3xl">
        <Stepper
          steps={steps}
          currentStep={step}
          onStepClick={(s) => {
            if (s > step) {
              const err = validateStep(s - 1);
              if (err) {
                setStepError(err);
                showToast(err, 'error');
                return;
              }
            }
            setStepError(null);
            setStep(s);
            if (s === 3 && !aiReport) void runAiAssessment();
          }}
        />

        <div className="card-surface p-6">
          {step === 0 && (
            <div className="space-y-4">
              <Select
                label={t('quality.variety')}
                required
                value={variety}
                onChange={(e) => setVariety(e.target.value as JuteVariety)}
              >
                <option value="Tossa">Tossa (তোষা)</option>
                <option value="White/Deshi">White / Deshi (দেশি)</option>
              </Select>

              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label={t('quality.district')}
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                >
                  {JUTE_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
                <Input
                  label={t('quality.harvestDate')}
                  type="date"
                  required
                  value={harvestDate}
                  onChange={(e) => setHarvestDate(e.target.value)}
                />
              </div>

              <Textarea
                label={t('quality.harvestNotes')}
                required
                hint={
                  isBn
                    ? 'আবশ্যিক: জাগ দেওয়ার পানির উৎস, সময়কাল ও শুকানোর পদ্ধতি লিখুন (কমপক্ষে ৫ অক্ষর)।'
                    : 'Required: describe retting water source, duration, and drying method (min 5 chars).'
                }
                placeholder={
                  isBn
                    ? 'জাগ দেওয়ার পানির উৎস, সময়কাল, শুকানোর পদ্ধতি...'
                    : 'Retting water source, duration, drying method...'
                }
                value={harvestNotes}
                onChange={(e) => setHarvestNotes(e.target.value)}
              />
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <ImageUploader
                label={`${t('quality.uploadImages')} * (${isBn ? 'আবশ্যিক' : 'Required'})`}
                hint={
                  isBn
                    ? `${t('quality.imageGuidance')} কমপক্ষে ১টি ছবি আপলোড না করলে প্রতিবেদন তৈরি হবে না।`
                    : `${t('quality.imageGuidance')} Reports cannot be generated without at least 1 uploaded photo.`
                }
                images={images}
                onChange={(next) => {
                  setImages(next);
                  setAiReport(null);
                  setStepError(null);
                }}
              />
              {images.length === 0 && (
                <div className="rounded-xl border border-[#B3261E]/30 bg-[#FDECEC]/60 p-4 text-sm">
                  <p className="font-bold text-[#B3261E]">
                    {isBn
                      ? 'জেমিনি এআই ও গ্রেডিংয়ের জন্য ছবি আবশ্যিক'
                      : 'Photo required for Gemini AI & Grading'}
                  </p>
                  <p className="mt-1 text-xs text-[#434A45]">
                    {isBn
                      ? 'এগিয়ে যেতে দিনের আলোতে তোলা আপনার পাটের আঁশের কমপক্ষে একটি স্পষ্ট ছবি (JPG, PNG বা WebP) আপলোড করুন।'
                      : 'Upload or capture at least one clear daylight photo of your jute fibre (JPG, PNG, or WebP) to proceed.'}
                  </p>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F6EBD3]/55 p-3.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#8A5300]" aria-hidden="true" />
                  <span className="text-sm font-semibold text-[#12372A]">
                    {isBn
                      ? 'আর্দ্রতা (%) ও আঁশের দৈর্ঘ্য (সেমি) দেওয়া আবশ্যিক'
                      : 'Moisture (%) & Fibre Length (cm) are required'}
                  </span>
                  {measurementSource === 'simulated' && <DataLabel type="Simulated" />}
                </div>
                <Button variant="secondary" onClick={applySimulatedReading}>
                  {t('quality.useSimulated')}
                </Button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={t('quality.moisture')}
                  type="number"
                  required
                  step="0.1"
                  value={moisturePercent}
                  onChange={(e) => {
                    setMoisturePercent(e.target.value);
                    setMeasurementSource('manual');
                  }}
                />
                <Input
                  label={t('quality.strength')}
                  type="number"
                  step="0.1"
                  value={strengthGtex}
                  onChange={(e) => {
                    setStrengthGtex(e.target.value);
                    setMeasurementSource('manual');
                  }}
                />
                <Input
                  label={t('quality.fineness')}
                  type="number"
                  step="0.1"
                  value={finenessTex}
                  onChange={(e) => {
                    setFinenessTex(e.target.value);
                    setMeasurementSource('manual');
                  }}
                />
                <Input
                  label={t('quality.length')}
                  type="number"
                  required
                  step="1"
                  value={lengthCm}
                  onChange={(e) => {
                    setLengthCm(e.target.value);
                    setMeasurementSource('manual');
                  }}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5 text-sm">
              <div className="grid gap-3 rounded-xl bg-[#FBF9F4] p-4 sm:grid-cols-2">
                <div>
                  <span className="text-xs text-[#555F59]">
                    {isBn ? 'জাত ও জেলা' : 'Variety & District'}
                  </span>
                  <p className="font-bold text-[#12372A]">
                    {variety} • {district}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[#555F59]">
                    {isBn ? 'ফসল কাটার তারিখ ও ছবি' : 'Harvest Date & Photos'}
                  </span>
                  <p className="font-bold text-[#12372A]">
                    {harvestDate} • {images.length} {isBn ? 'টি ছবি' : 'photo(s)'}
                  </p>
                </div>
              </div>

              {runningAi ? (
                <div className="rounded-2xl border border-[#1F6B45]/25 bg-[#E3F1E8]/40 p-6 text-center">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[#1F6B45] border-t-transparent" />
                  <p className="mt-3 text-sm font-bold text-[#12372A]">
                    {isBn
                      ? 'গুগল জেমিনি এআই দিয়ে নমুনা বিশ্লেষণ করা হচ্ছে...'
                      : 'Analyzing sample with Google Gemini AI...'}
                  </p>
                  <p className="mt-1 text-xs text-[#4A534D]">
                    {isBn
                      ? 'রঙের সামঞ্জস্য, আঁশের সমতা, দৃশ্যমান ময়লা ও ক্ষতি পরীক্ষা করা হচ্ছে।'
                      : 'Inspecting colour consistency, fibre uniformity, visible impurities, and damage.'}
                  </p>
                </div>
              ) : (
                <AiPreliminaryReportCard
                  visualObservations={aiReport?.visualObservations}
                  explanation={aiReport?.explanation}
                  recommendedNextSteps={aiReport?.recommendedNextSteps}
                  predictedGrade={aiReport?.predictedGrade}
                  confidencePercent={aiReport?.confidencePercent}
                  aiStatus={aiReport?.mode}
                  aiModel={aiReport?.model}
                  onRunAi={() => void runAiAssessment()}
                  runningAi={runningAi}
                  showRequestVerification={Boolean(aiReport)}
                  requestingVerification={submitting}
                  onRequestVerification={() => void handleSave(true)}
                />
              )}
            </div>
          )}

          {stepError && (
            <p className="mt-4 text-sm font-medium text-[#B3261E]">{stepError}</p>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E0D5] pt-4">
            <Button
              variant="ghost"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              {t('common.back')}
            </Button>

            <div className="flex flex-wrap gap-2">
              {step < 3 ? (
                <Button onClick={handleNext}>{t('common.next')}</Button>
              ) : (
                <>
                  <Button
                    variant="secondary"
                    loading={submitting}
                    onClick={() => void handleSave(false)}
                  >
                    {t('quality.saveDraft')}
                  </Button>
                  <Button
                    loading={submitting}
                    onClick={() => void handleSave(true)}
                  >
                    {isBn ? 'পেশাদার যাচাইয়ের অনুরোধ করুন' : 'Request professional verification'}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
