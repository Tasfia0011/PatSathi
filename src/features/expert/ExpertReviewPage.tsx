import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { expertService, sampleService } from '../../services/sampleService';
import { JUTE_GRADES } from '../../utils/format';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormFields';
import { StatusBadge } from '../../components/ui/Badge';
import { ErrorState, Skeleton } from '../../components/ui/DataStates';
import { AiPreliminaryReportCard } from '../../components/quality/AiPreliminaryReportCard';
import { useToast } from '../../components/ui/Toast';

const GRADING_STANDARDS = [
  'BJRI / BSTI Bangla Tossa & White Standard',
  'Export Bale Quality Inspection Standard',
  'Standard criteria not met — grade withheld',
];

export function ExpertReviewPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: sample, isLoading, isError } = useQuery({
    queryKey: ['expert-sample', id, user?.id],
    queryFn: async () => {
      if (!id || !user) return null;
      await expertService.markUnderReview(id, user);
      return sampleService.get(id, user);
    },
    enabled: Boolean(id && user),
  });

  const [graderCredentials, setGraderCredentials] = useState(
    user?.credentials || 'BJRI Certified Jute Quality Grader',
  );
  const [gradingStandard, setGradingStandard] = useState(GRADING_STANDARDS[0]);
  const [confirmedGrade, setConfirmedGrade] = useState<string>(JUTE_GRADES[1]);
  const [moisturePercent, setMoisturePercent] = useState('');
  const [strengthGtex, setStrengthGtex] = useState('');
  const [finenessTex, setFinenessTex] = useState('');
  const [lengthCm, setLengthCm] = useState('');

  // Verified Physical Observations
  const [colourConsistency, setColourConsistency] = useState('Consistent golden lustre');
  const [fibreUniformity, setFibreUniformity] = useState('Uniform strand length');
  const [visibleImpurities, setVisibleImpurities] = useState('Minimal root bark (<5%)');
  const [visibleDamage, setVisibleDamage] = useState('None observed');
  const [physicalNotes, setPhysicalNotes] = useState('');

  // Agreement / Disagreement with AI
  const [agreesWithAi, setAgreesWithAi] = useState(true);
  const [aiDisagreementNote, setAiDisagreementNote] = useState('');

  const [comments, setComments] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!sample) return;
    if (sample.expertReview) {
      setConfirmedGrade(sample.expertReview.confirmedGrade);
      setComments(sample.expertReview.comments);
      if (sample.expertReview.graderCredentials) {
        setGraderCredentials(sample.expertReview.graderCredentials);
      }
      if (sample.expertReview.gradingStandard) {
        setGradingStandard(sample.expertReview.gradingStandard);
      }
      if (sample.expertReview.agreesWithAi !== undefined) {
        setAgreesWithAi(sample.expertReview.agreesWithAi);
      }
      if (sample.expertReview.aiDisagreementNote) {
        setAiDisagreementNote(sample.expertReview.aiDisagreementNote);
      }
      if (sample.expertReview.physicalObservations) {
        setColourConsistency(sample.expertReview.physicalObservations.colourConsistency);
        setFibreUniformity(sample.expertReview.physicalObservations.fibreUniformity);
        setVisibleImpurities(sample.expertReview.physicalObservations.visibleImpurities);
        setVisibleDamage(sample.expertReview.physicalObservations.visibleDamage);
        setPhysicalNotes(sample.expertReview.physicalObservations.physicalNotes ?? '');
      }
    }
    const latest = sample.measurements[sample.measurements.length - 1];
    if (latest) {
      if (latest.moisturePercent !== undefined) setMoisturePercent(String(latest.moisturePercent));
      if (latest.strengthGtex !== undefined) setStrengthGtex(String(latest.strengthGtex));
      if (latest.finenessTex !== undefined) setFinenessTex(String(latest.finenessTex));
      if (latest.lengthCm !== undefined) setLengthCm(String(latest.lengthCm));
    }
  }, [sample]);

  if (!user) return null;

  const isGradeWithheld = gradingStandard === 'Standard criteria not met — grade withheld';

  const submitDecision = async (decision: 'expert_confirmed' | 'needs_better_sample') => {
    if (!sample) return;
    if (!comments.trim()) {
      showToast('Please enter grade explanation & comments before submitting.', 'error');
      return;
    }
    if (!agreesWithAi && !aiDisagreementNote.trim()) {
      showToast('Please explain why you disagree with the AI observations.', 'error');
      return;
    }

    const finalGradeValue =
      decision === 'needs_better_sample' || isGradeWithheld
        ? 'Grade withheld — standard criteria not met'
        : confirmedGrade;

    setSaving(true);
    try {
      await expertService.review(sample.id, user, {
        confirmedGrade: finalGradeValue,
        graderCredentials: graderCredentials.trim(),
        gradingStandard,
        physicalObservations: {
          colourConsistency,
          fibreUniformity,
          visibleImpurities,
          visibleDamage,
          physicalNotes: physicalNotes.trim() || undefined,
        },
        agreesWithAi,
        aiDisagreementNote: agreesWithAi ? undefined : aiDisagreementNote.trim(),
        comments: comments.trim(),
        decision,
        moisturePercent: moisturePercent ? Number(moisturePercent) : undefined,
        strengthGtex: strengthGtex ? Number(strengthGtex) : undefined,
        finenessTex: finenessTex ? Number(finenessTex) : undefined,
        lengthCm: lengthCm ? Number(lengthCm) : undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ['expert-queue'] });
      await queryClient.invalidateQueries({ queryKey: ['sample', sample.id] });
      showToast(
        decision === 'expert_confirmed'
          ? `Final report submitted for ${sample.sampleCode}`
          : `Requested better sample for ${sample.sampleCode}`,
      );
      navigate('/expert');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title={t('expert.reviewSample')} subtitle={sample?.sampleCode}>
      {isLoading ? (
        <Skeleton rows={3} />
      ) : isError || !sample ? (
        <ErrorState title="Could not load sample" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Evidence + AI Preliminary Report */}
          <div className="space-y-5 lg:col-span-6">
            <div className="card-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-[#12372A]">
                  {sample.variety} — {sample.district}
                </h2>
                <StatusBadge status={sample.status} />
              </div>
              <p className="mt-1 text-sm text-[#4A534D]">
                Farmer: {sample.ownerName} • Harvest: {sample.harvestDate}
              </p>
              {sample.harvestNotes && (
                <p className="mt-3 rounded-xl bg-[#FBF9F4] p-3 text-sm">{sample.harvestNotes}</p>
              )}
            </div>

            {/* Farmer measurements */}
            <div className="card-surface p-5">
              <h3 className="mb-2 text-base font-bold text-[#12372A]">Submitted Measurements</h3>
              {sample.measurements.length === 0 ? (
                <p className="text-sm text-[#555F59]">No measurements attached by farmer.</p>
              ) : (
                sample.measurements.map((m) => (
                  <div key={m.id} className="grid grid-cols-2 gap-2 rounded-xl bg-[#FBF9F4] p-3 text-xs sm:grid-cols-4">
                    <span>Moisture: <strong>{m.moisturePercent ?? '—'}%</strong></span>
                    <span>Strength: <strong>{m.strengthGtex ?? '—'} g/tex</strong></span>
                    <span>Fineness: <strong>{m.finenessTex ?? '—'} tex</strong></span>
                    <span>Length: <strong>{m.lengthCm ?? '—'} cm</strong></span>
                  </div>
                ))
              )}
            </div>

            {/* AI Preliminary Findings */}
            <AiPreliminaryReportCard
              visualObservations={sample.aiVisualObservations}
              explanation={sample.explanation}
              recommendedNextSteps={sample.aiRecommendedSteps}
              predictedGrade={sample.predictedGrade}
              confidencePercent={sample.confidencePercent}
              aiStatus={sample.aiStatus}
              aiModel={sample.aiModel}
            />

            {/* Images */}
            <div className="card-surface p-5">
              <h3 className="mb-3 text-base font-bold text-[#12372A]">Submitted Sample Images</h3>
              {sample.images.length === 0 ? (
                <p className="text-sm text-[#555F59]">No images uploaded by farmer.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {sample.images.map((img) => (
                    <img
                      key={img.id}
                      src={img.url}
                      alt={img.caption ?? sample.sampleCode}
                      className="h-44 w-full rounded-xl border border-[#E5E0D5] object-cover"
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Grader Verification & Final Report Form */}
          <div className="lg:col-span-6">
            <div className="card-surface space-y-4 p-5 sm:p-6">
              <h2 className="text-lg font-extrabold text-[#12372A]">
                Professional Grader Assessment
              </h2>

              <Input
                label="Grader Name & Professional Credentials"
                value={graderCredentials}
                onChange={(e) => setGraderCredentials(e.target.value)}
                placeholder="e.g. BJRI Certified Senior Grader • Reg #JG-204"
              />

              <div className="rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] p-4 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wide text-[#12372A]">
                  Verified Physical Observations
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Colour consistency"
                    value={colourConsistency}
                    onChange={(e) => setColourConsistency(e.target.value)}
                  />
                  <Input
                    label="Fibre uniformity"
                    value={fibreUniformity}
                    onChange={(e) => setFibreUniformity(e.target.value)}
                  />
                  <Input
                    label="Visible impurities"
                    value={visibleImpurities}
                    onChange={(e) => setVisibleImpurities(e.target.value)}
                  />
                  <Input
                    label="Visible damage"
                    value={visibleDamage}
                    onChange={(e) => setVisibleDamage(e.target.value)}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] p-4 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wide text-[#12372A]">
                  Review of AI Findings
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setAgreesWithAi(true)}
                    className={`min-h-[40px] rounded-xl border px-3.5 text-xs font-bold ${
                      agreesWithAi
                        ? 'border-[#1F6B45] bg-[#1F6B45] text-white'
                        : 'border-[#CFC9BA] bg-white text-[#12372A]'
                    }`}
                  >
                    Agree with AI observations
                  </button>
                  <button
                    type="button"
                    onClick={() => setAgreesWithAi(false)}
                    className={`min-h-[40px] rounded-xl border px-3.5 text-xs font-bold ${
                      !agreesWithAi
                        ? 'border-[#B3261E] bg-[#B3261E] text-white'
                        : 'border-[#CFC9BA] bg-white text-[#12372A]'
                    }`}
                  >
                    Disagree with AI observations
                  </button>
                </div>
                {!agreesWithAi && (
                  <Textarea
                    label="Disagreement with AI findings"
                    required
                    rows={2}
                    placeholder="Specify where physical inspection differs from AI visual screening..."
                    value={aiDisagreementNote}
                    onChange={(e) => setAiDisagreementNote(e.target.value)}
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label={t('quality.moisture')}
                  type="number"
                  step="0.1"
                  value={moisturePercent}
                  onChange={(e) => setMoisturePercent(e.target.value)}
                />
                <Input
                  label={t('quality.strength')}
                  type="number"
                  step="0.1"
                  value={strengthGtex}
                  onChange={(e) => setStrengthGtex(e.target.value)}
                />
                <Input
                  label={t('quality.fineness')}
                  type="number"
                  step="0.1"
                  value={finenessTex}
                  onChange={(e) => setFinenessTex(e.target.value)}
                />
                <Input
                  label={t('quality.length')}
                  type="number"
                  step="1"
                  value={lengthCm}
                  onChange={(e) => setLengthCm(e.target.value)}
                />
              </div>

              <Select
                label="Grading Standard"
                value={gradingStandard}
                onChange={(e) => setGradingStandard(e.target.value)}
              >
                {GRADING_STANDARDS.map((std) => (
                  <option key={std} value={std}>
                    {std}
                  </option>
                ))}
              </Select>

              {!isGradeWithheld && (
                <Select
                  label="Final Grade (supported by selected standard)"
                  value={confirmedGrade}
                  onChange={(e) => setConfirmedGrade(e.target.value)}
                >
                  {JUTE_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </Select>
              )}

              <Textarea
                label="Explanation of the Grade & Physical Findings"
                required
                rows={4}
                placeholder="Explain the final grade based on lustre, root bark %, tensile strength, and moisture..."
                value={comments}
                onChange={(e) => setComments(e.target.value)}
              />

              <div className="flex flex-col gap-2.5 pt-2">
                <Button
                  loading={saving}
                  onClick={() => void submitDecision('expert_confirmed')}
                >
                  Submit Final Professional Report
                </Button>
                <Button
                  variant="danger"
                  loading={saving}
                  onClick={() => void submitDecision('needs_better_sample')}
                >
                  {t('expert.requestBetterSample')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
