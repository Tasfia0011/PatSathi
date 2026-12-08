import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Layers,
  ScanEye,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { sampleService } from '../../services/sampleService';
import { intelligenceService } from '../../services/intelligenceService';
import {
  yoloSegmentationService,
  type YoloSegmentationResult,
} from '../../services/yoloSegmentationService';
import { storageService } from '../../services/storageService';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormFields';
import { DataLabel, StatusBadge } from '../../components/ui/Badge';
import { CircularRing } from '../../components/ui/CircularRing';
import { Skeleton } from '../../components/ui/DataStates';
import { useToast } from '../../components/ui/Toast';

export function QualityIntelligencePage() {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';

  const { data: samples = [], isLoading } = useQuery({
    queryKey: ['samples-intel', user?.id],
    queryFn: () => (user ? sampleService.list(user) : Promise.resolve([])),
    enabled: Boolean(user),
  });

  const { data: disputes = [] } = useQuery({
    queryKey: ['grade-disputes', user?.id],
    queryFn: () => intelligenceService.listDisputes(),
    enabled: Boolean(user),
  });

  // Heatmap & YOLO26s-seg Computer Vision state
  const [heatmapSampleId, setHeatmapSampleId] = useState('');
  const [customHeatmapImage, setCustomHeatmapImage] = useState<string | null>(null);
  const [showHeatmapOverlay, setShowHeatmapOverlay] = useState(true);
  const [showSegMasks, setShowSegMasks] = useState(true);
  const [showBoundingBoxes, setShowBoundingBoxes] = useState(true);
  const [yoloResult, setYoloResult] = useState<YoloSegmentationResult | null>(null);
  const [runningYolo, setRunningYolo] = useState(false);
  const [selectedDefectId, setSelectedDefectId] = useState<string | null>(null);

  // Batch Consistency & Blend state
  const [batchAId, setBatchAId] = useState('');
  const [batchBId, setBatchBId] = useState('');
  const [blendRatioA, setBlendRatioA] = useState(60);

  // Yarn Predictor state
  const [yarnStrength, setYarnStrength] = useState('30.5');
  const [yarnFineness, setYarnFineness] = useState('2.1');
  const [yarnLength, setYarnLength] = useState('240');
  const [yarnMoisture, setYarnMoisture] = useState('12.8');

  // Dispute form state
  const [disputeSampleId, setDisputeSampleId] = useState('');
  const [disputeReason, setDisputeReason] = useState('');

  const activeSample = samples.find((s) => s.id === heatmapSampleId) ?? samples[0];
  const activeHeatmapImage =
    customHeatmapImage ?? activeSample?.images[0]?.url ?? '/images/jute/jute-fibre.jpg';

  const runYoloSegmentation = async (imgUrl: string) => {
    setRunningYolo(true);
    setSelectedDefectId(null);
    try {
      const res = await yoloSegmentationService.detectDefects(imgUrl, lang);
      setYoloResult(res);
    } finally {
      setRunningYolo(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    void runYoloSegmentation(activeHeatmapImage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeHeatmapImage, user, lang]);

  if (!user) return null;

  const handleUploadHeatmapPhoto = async (file: File | undefined) => {
    if (!file) return;
    try {
      const url = await storageService.uploadImage(file, 'heatmap-cv');
      setCustomHeatmapImage(url);
      showToast(
        isBn
          ? 'YOLO26s-seg ত্রুটি শনাক্তকরণের জন্য ছবি লোড হয়েছে'
          : 'Image loaded for YOLO26s-seg defect segmentation',
      );
    } catch {
      showToast(
        isBn ? 'আপলোড করা ছবিটি পড়া যায়নি' : 'Unable to read uploaded image',
        'error',
      );
    }
  };

  const sampleA = samples.find((s) => s.id === batchAId) ?? samples[0];
  const sampleB = samples.find((s) => s.id === batchBId) ?? samples[1] ?? samples[0];

  const consistency = intelligenceService.checkBatchConsistency(samples, lang);
  const blend =
    sampleA && sampleB
      ? intelligenceService.optimizeBlend(sampleA, sampleB, blendRatioA, lang)
      : null;
  const yarn = intelligenceService.predictYarnProperties(
    {
      strengthGtex: Number(yarnStrength) || 28,
      finenessTex: Number(yarnFineness) || 2.2,
      lengthCm: Number(yarnLength) || 220,
      moisturePercent: Number(yarnMoisture) || 13,
    },
    lang,
  );

  const handleDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = samples.find((s) => s.id === (disputeSampleId || activeSample?.id));
    if (!target || !disputeReason.trim()) return;
    await intelligenceService.submitDispute({
      sample: target,
      requesterId: user.id,
      requesterName: user.name,
      reason: disputeReason.trim(),
    });
    setDisputeReason('');
    await queryClient.invalidateQueries({ queryKey: ['grade-disputes', user.id] });
    await queryClient.invalidateQueries({ queryKey: ['samples', user.id] });
    showToast(
      isBn
        ? `${target.sampleCode}-এর জন্য পুনর্মূল্যায়ন আপত্তি জমা হয়েছে`
        : `Reassessment dispute submitted for ${target.sampleCode}`,
    );
  };

  return (
    <DashboardLayout
      title={
        isBn
          ? 'এআই মান হিটম্যাপ (YOLO26s-seg), ব্লেন্ড ও সুতা পূর্বাভাস'
          : 'AI Quality Heatmap (YOLO26s-seg), Blend & Yarn Predictor'
      }
      subtitle={
        isBn
          ? 'YOLO26s-seg ইনস্ট্যান্স সেগমেন্টেশনের মাধ্যমে আঁশের ত্রুটি শনাক্ত করুন, ব্যাচের সামঞ্জস্য যাচাই করুন, ব্লেন্ড অপটিমাইজ করুন এবং গ্রেড আপত্তি জানান।'
          : 'Detect fibre defects with YOLO26s-seg instance segmentation, check batch consistency, optimize blends, and dispute grades.'
      }
      icon={ScanEye}
      badge={<DataLabel type="Simulated" size="lg" />}
    >
      <div className="space-y-8">
        {isLoading ? (
          <Skeleton rows={3} />
        ) : (
          <>
            {/* 1. AI Quality Heatmap (YOLO26s-seg) + Analysis Results Ring */}
            <section className="grid gap-6 lg:grid-cols-12">
              <div className="card-surface space-y-4 p-6 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#12372A]">
                      <ScanEye className="h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
                      {isBn ? 'এআই ত্রুটি হিটম্যাপ — YOLO26s-seg' : 'AI Defect Heatmap — YOLO26s-seg'}
                    </h2>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#4A534D]">
                      <Cpu className="h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />
                      {isBn
                        ? 'পাটের আঁশের ত্রুটি শনাক্তকরণে কম্পিউটার ভিশন ইনস্ট্যান্স সেগমেন্টেশন (৬৪০×৬৪০)'
                        : 'Computer Vision Instance Segmentation (640×640) for jute fibre defect detection'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#12372A] px-2.5 py-1 text-[11px] font-bold text-[#CDE649]">
                      YOLO26s-seg
                    </span>
                    <DataLabel
                      type={yoloResult?.inferenceSource === 'remote_api' ? 'Verified' : 'Simulated'}
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {samples.length > 0 && (
                    <Select
                      label={isBn ? 'নমুনার ছবি পরীক্ষা করুন' : 'Inspect sample image'}
                      value={activeSample?.id ?? ''}
                      onChange={(e) => {
                        setCustomHeatmapImage(null);
                        setHeatmapSampleId(e.target.value);
                      }}
                    >
                      {samples.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.sampleCode} — {s.variety} ({s.district})
                        </option>
                      ))}
                    </Select>
                  )}
                  <div className="flex flex-col justify-end">
                    <label className="mb-1 block text-xs font-bold text-[#12372A]">
                      {isBn ? 'অথবা সরাসরি আঁশের ছবি পরীক্ষা করুন' : 'Or test a fibre photo directly'}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[#CFC9BA] bg-[#FBF9F4] px-3.5 text-xs font-bold text-[#12372A] hover:bg-[#E3F1E8]">
                        <Upload className="h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />
                        <span>{isBn ? 'ছবি আপলোড' : 'Upload photo'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => void handleUploadHeatmapPhoto(e.target.files?.[0])}
                        />
                      </label>
                      <Button
                        variant="dark"
                        loading={runningYolo}
                        onClick={() => void runYoloSegmentation(activeHeatmapImage)}
                      >
                        {isBn ? 'YOLO26s-seg চালান' : 'Run YOLO26s-seg'}
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Overlay layer toggles */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowHeatmapOverlay((v) => !v)}
                    className={`min-h-[34px] rounded-full border px-3 text-xs font-bold transition-colors ${
                      showHeatmapOverlay
                        ? 'border-[#1F6B45] bg-[#1F6B45] text-white'
                        : 'border-[#CFC9BA] bg-white text-[#12372A]'
                    }`}
                  >
                    {isBn
                      ? showHeatmapOverlay
                        ? 'হিটম্যাপ: চালু'
                        : 'হিটম্যাপ: বন্ধ'
                      : showHeatmapOverlay
                        ? 'Heatmap: ON'
                        : 'Heatmap: OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSegMasks((v) => !v)}
                    className={`min-h-[34px] rounded-full border px-3 text-xs font-bold transition-colors ${
                      showSegMasks
                        ? 'border-[#12372A] bg-[#12372A] text-white'
                        : 'border-[#CFC9BA] bg-white text-[#12372A]'
                    }`}
                  >
                    {isBn
                      ? showSegMasks
                        ? 'সেগ মাস্ক: চালু'
                        : 'সেগ মাস্ক: বন্ধ'
                      : showSegMasks
                        ? 'Seg Masks: ON'
                        : 'Seg Masks: OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBoundingBoxes((v) => !v)}
                    className={`min-h-[34px] rounded-full border px-3 text-xs font-bold transition-colors ${
                      showBoundingBoxes
                        ? 'border-[#8A5300] bg-[#8A5300] text-white'
                        : 'border-[#CFC9BA] bg-white text-[#12372A]'
                    }`}
                  >
                    {isBn
                      ? showBoundingBoxes
                        ? 'বাউন্ডিং বক্স: চালু'
                        : 'বাউন্ডিং বক্স: বন্ধ'
                      : showBoundingBoxes
                        ? 'BBoxes: ON'
                        : 'BBoxes: OFF'}
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-12">
                  <div className="relative overflow-hidden rounded-2xl border border-[#E5E0D5] bg-[#12372A] sm:col-span-8">
                    <img
                      src={activeHeatmapImage}
                      alt={
                        isBn
                          ? 'YOLO26s-seg দিয়ে পাটের আঁশের ত্রুটি পরীক্ষা'
                          : 'Jute fibre defect inspection with YOLO26s-seg'
                      }
                      className="h-72 w-full object-cover"
                    />

                    {/* SVG YOLO26s-seg Instance Segmentation Masks & Bounding Boxes */}
                    {yoloResult && (showSegMasks || showBoundingBoxes || showHeatmapOverlay) && (
                      <svg
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        className="pointer-events-none absolute inset-0 h-full w-full"
                        aria-label={
                          isBn
                            ? 'YOLO26s-seg ত্রুটি সেগমেন্টেশন ওভারলে'
                            : 'YOLO26s-seg defect segmentation overlay'
                        }
                      >
                        <defs>
                          <filter id="heatmap-blur" x="-25%" y="-25%" width="150%" height="150%">
                            <feGaussianBlur stdDeviation="3.2" />
                          </filter>
                        </defs>
                        {yoloResult.detections.map((det) => {
                          const isFocused = !selectedDefectId || selectedDefectId === det.id;
                          const pointsStr = det.polygon.map((p) => `${p[0]},${p[1]}`).join(' ');
                          const [x1, y1, x2, y2] = det.bbox;
                          return (
                            <g key={det.id} opacity={isFocused ? 1 : 0.28}>
                              {showHeatmapOverlay && (
                                <polygon
                                  points={pointsStr}
                                  fill={det.color}
                                  fillOpacity={0.42}
                                  filter="url(#heatmap-blur)"
                                />
                              )}
                              {showSegMasks && (
                                <polygon
                                  points={pointsStr}
                                  fill={det.color}
                                  fillOpacity={0.28}
                                  stroke={det.color}
                                  strokeWidth={selectedDefectId === det.id ? 0.9 : 0.55}
                                />
                              )}
                              {showBoundingBoxes && (
                                <rect
                                  x={x1}
                                  y={y1}
                                  width={Math.max(2, x2 - x1)}
                                  height={Math.max(2, y2 - y1)}
                                  fill="none"
                                  stroke="#FFFFFF"
                                  strokeDasharray="1.6 1"
                                  strokeWidth={0.45}
                                />
                              )}
                            </g>
                          );
                        })}
                      </svg>
                    )}

                    {/* Confidence + Class Labels */}
                    {yoloResult &&
                      showBoundingBoxes &&
                      yoloResult.detections.map((det) => (
                        <button
                          key={`lbl-${det.id}`}
                          type="button"
                          onClick={() =>
                            setSelectedDefectId((prev) => (prev === det.id ? null : det.id))
                          }
                          style={{
                            left: `${Math.min(68, det.bbox[0])}%`,
                            top: `${Math.max(3, det.bbox[1])}%`,
                            backgroundColor: det.color,
                          }}
                          className="absolute rounded px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow"
                        >
                          {det.label} {(det.confidence * 100).toFixed(0)}%
                        </button>
                      ))}

                    {yoloResult && (
                      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#12372A]/85 px-3 py-1.5 text-[11px] text-white backdrop-blur-xs">
                        <span>
                          <strong>YOLO26s-seg</strong> • {yoloResult.detections.length}{' '}
                          {isBn ? 'টি মাস্ক' : 'mask(s)'} • {yoloResult.inferenceMs} ms
                        </span>
                        <span>
                          {isBn ? 'ত্রুটিপূর্ণ অংশ:' : 'Defect Area:'}{' '}
                          <strong>{yoloResult.overallDefectAreaPercent}%</strong>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Heatmap Legend Sidebar */}
                  <div className="flex flex-col justify-between rounded-2xl border border-[#E5E0D5] bg-[#FBF9F4] p-4 text-xs sm:col-span-4">
                    <div className="space-y-2.5">
                      <h3 className="font-extrabold text-[#12372A]">
                        {isBn ? 'হিটম্যাপ নির্দেশিকা' : 'Heatmap Legend'}
                      </h3>
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 h-3 w-3 shrink-0 rounded-full bg-[#B3261E]" />
                        <div>
                          <p className="font-bold text-[#12372A]">
                            {isBn ? 'গোড়ার ছাল / বড় ত্রুটি' : 'Root Bark / Major'}
                          </p>
                          <p className="text-[11px] text-[#555F59]">
                            {isBn ? 'ছাঁটাই প্রয়োজন' : 'Needs trimming'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 h-3 w-3 shrink-0 rounded-full bg-[#8A5300]" />
                        <div>
                          <p className="font-bold text-[#12372A]">
                            {isBn ? 'পচানোর কালো দাগ' : 'Dark Retting Stain'}
                          </p>
                          <p className="text-[11px] text-[#555F59]">
                            {isBn ? 'শ্যামলা বিবর্ণতা' : 'Shyamla discolouration'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 h-3 w-3 shrink-0 rounded-full bg-[#D97706]" />
                        <div>
                          <p className="font-bold text-[#12372A]">
                            {isBn ? 'জট / গিঁট' : 'Tangled / Knot'}
                          </p>
                          <p className="text-[11px] text-[#555F59]">
                            {isBn ? 'বেল করার আগে আঁচড়ে নিন' : 'Comb before baling'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 h-3 w-3 shrink-0 rounded-full bg-[#1F6B45]" />
                        <div>
                          <p className="font-bold text-[#12372A]">
                            {isBn ? 'সুস্থ সোনালী আঁশ' : 'Healthy Golden Fibre'}
                          </p>
                          <p className="text-[11px] text-[#555F59]">
                            {isBn ? 'পরিষ্কার সমান তন্তু' : 'Clean uniform strands'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <p className="mt-3 border-t border-[#E5E0D5] pt-2 text-[11px] text-[#555F59]">
                      {isBn
                        ? 'মাস্ক আলাদাভাবে দেখতে ছবির লেবেল বা ত্রুটির কার্ডে ক্লিক করুন।'
                        : 'Click any label on the image or issue card to isolate its mask.'}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-[#555F59]">
                  {yoloResult?.inferenceSource === 'remote_api'
                    ? isBn
                      ? 'লাইভ YOLO26s-seg সার্ভার সেগমেন্টেশন ফলাফল; চূড়ান্ত বাণিজ্যিক গ্রেড মানব গ্রেডার দ্বারা নিশ্চিত করুন।'
                      : 'Live YOLO26s-seg server segmentation output; confirm final commercial grade with a human grader.'
                    : isBn
                      ? 'ব্রাউজার-ভিত্তিক YOLO26s-seg পিক্সেল-গ্রিড সেগমেন্টেশন প্রিভিউ (জিপিইউ ওয়েটের জন্য VITE_YOLO26_API_URL যুক্ত করুন); চূড়ান্ত গ্রেড মানব গ্রেডার দিয়ে নিশ্চিত করুন।'
                      : 'In-browser YOLO26s-seg pixel-grid segmentation preview (connect VITE_YOLO26_API_URL for GPU server weights); confirm final grade with a human grader.'}
                </p>
              </div>

              {/* Right Column: Analysis Results Circular Ring + Detected Issues */}
              <div className="space-y-5 lg:col-span-5">
                <div className="card-surface p-6">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-extrabold text-[#12372A]">
                      {isBn ? 'বিশ্লেষণের ফলাফল' : 'Analysis Results'}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F1E8] px-3 py-1 text-xs font-extrabold text-[#12372A]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />
                      {runningYolo
                        ? isBn
                          ? 'চলছে...'
                          : 'Running...'
                        : isBn
                          ? 'বিশ্লেষণ সম্পন্ন'
                          : 'Analysis Complete'}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center gap-5">
                    <CircularRing
                      value={yoloResult?.fibreHealthScore ?? 84}
                      size={112}
                      strokeWidth={10}
                      sublabel={isBn ? 'মান স্কোর' : 'Quality Score'}
                    />
                    <ul className="space-y-1.5 text-xs text-[#313A34]">
                      <li className="flex items-center gap-1.5 font-semibold">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1F6B45]" />
                        <span>
                          {(yoloResult?.fibreHealthScore ?? 84) >= 80
                            ? isBn
                              ? 'ভালো আঁশের পরিচ্ছন্নতা'
                              : 'Good Fibre Cleanliness'
                            : isBn
                              ? 'মাঝারি পৃষ্ঠীয় ত্রুটি রয়েছে'
                              : 'Moderate Surface Defects'}
                        </span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1F6B45]" />
                        <span>
                          {isBn
                            ? `${yoloResult?.detections.length ?? 0}টি ত্রুটি অঞ্চল চিহ্নিত (${yoloResult?.overallDefectAreaPercent ?? 0}% এলাকা)`
                            : `${yoloResult?.detections.length ?? 0} defect zone(s) segmented (${yoloResult?.overallDefectAreaPercent ?? 0}% area)`}
                        </span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1F6B45]" />
                        <span>
                          {isBn ? 'মডেল:' : 'Model:'} <strong>YOLO26s-seg</strong>
                        </span>
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="card-surface space-y-3 p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-base font-extrabold text-[#12372A]">
                      <AlertTriangle className="h-4 w-4 text-[#8A5300]" aria-hidden="true" />
                      {isBn
                        ? `শনাক্তকৃত ত্রুটি (${yoloResult?.detections.length ?? 0})`
                        : `Detected Issues (${yoloResult?.detections.length ?? 0})`}
                    </h3>
                    {selectedDefectId && (
                      <button
                        type="button"
                        onClick={() => setSelectedDefectId(null)}
                        className="text-xs font-bold text-[#1F6B45] hover:underline"
                      >
                        {isBn ? 'সব দেখান' : 'Show all'}
                      </button>
                    )}
                  </div>

                  {yoloResult && yoloResult.detections.length === 0 ? (
                    <p className="rounded-xl bg-[#E3F1E8]/60 p-3 text-xs font-semibold text-[#12372A]">
                      {isBn
                        ? 'এই ছবিতে YOLO26s-seg কোনো বড় ধরনের আঁশের ত্রুটি পায়নি।'
                        : 'No major surface fibre defects segmented by YOLO26s-seg on this image.'}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {yoloResult?.detections.map((det) => (
                        <button
                          key={det.id}
                          type="button"
                          onClick={() =>
                            setSelectedDefectId((prev) => (prev === det.id ? null : det.id))
                          }
                          className={`w-full rounded-xl border p-3 text-left text-xs transition-colors ${
                            selectedDefectId === det.id
                              ? 'border-[#12372A] bg-[#E3F1E8]/60'
                              : 'border-[#E5E0D5] bg-[#FBF9F4] hover:bg-[#E3F1E8]/35'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-extrabold text-[#12372A]">
                              <span
                                className="inline-block h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: det.color }}
                              />
                              {det.label}
                            </span>
                            <span className="font-bold text-[#1F6B45]">
                              {(det.confidence * 100).toFixed(0)}% • {det.areaPercent}%{' '}
                              {isBn ? 'অংশ' : 'area'}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#313A34]">{det.recommendation}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Detailed Insights, Recommendations & Important Note */}
            <section className="grid gap-5 md:grid-cols-3">
              <div className="card-surface p-5 text-xs">
                <h3 className="text-sm font-extrabold text-[#12372A]">
                  {isBn ? 'আঁশের বিস্তারিত তথ্য' : 'Detailed Fibre Insights'}
                </h3>
                <dl className="mt-3 space-y-2">
                  <div className="flex justify-between">
                    <dt className="text-[#555F59]">{isBn ? 'সক্রিয় জাত' : 'Active Variety'}</dt>
                    <dd className="font-bold text-[#12372A]">{activeSample?.variety ?? 'Tossa'}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#555F59]">{isBn ? 'নথিভুক্ত আর্দ্রতা' : 'Recorded Moisture'}</dt>
                    <dd className="font-bold text-[#12372A]">
                      {activeSample?.measurements[0]?.moisturePercent !== undefined
                        ? `${activeSample.measurements[0].moisturePercent}%`
                        : isBn
                          ? '১২.৫% (সাধারণ)'
                          : '12.5% (Typical)'}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#555F59]">{isBn ? 'আঁশের সূক্ষ্মতা' : 'Fibre Fineness'}</dt>
                    <dd className="font-bold text-[#12372A]">
                      {activeSample?.measurements[0]?.finenessTex !== undefined
                        ? `${activeSample.measurements[0].finenessTex} tex`
                        : isBn
                          ? '২.১ tex (আনুমানিক)'
                          : '2.1 tex (Est.)'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="card-surface p-5 text-xs">
                <h3 className="text-sm font-extrabold text-[#12372A]">
                  {isBn ? 'কার্যকর সুপারিশমালা' : 'Actionable Recommendations'}
                </h3>
                <ul className="mt-3 space-y-1.5 text-[#313A34]">
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1F6B45]" />
                    <span>
                      {isBn
                        ? 'বিজেআরআই লটের মান বাড়াতে বেল করার আগে শক্ত গোড়ার ছাল কেটে বাদ দিন।'
                        : 'Trim stiff root-bark ends before baling to upgrade BJRI lot class.'}
                    </span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1F6B45]" />
                    <span>
                      {isBn
                        ? 'সোনালী উজ্জ্বলতা ধরে রাখতে ও আর্দ্রতা ≤১৪% রাখতে উঁচু বাঁশের মাচায় শুকান।'
                        : 'Dry on raised bamboo racks to preserve golden lustre and keep ≤14% moisture.'}
                    </span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1F6B45]" />
                    <span>
                      {isBn
                        ? 'প্রত্যয়িত মানব গ্রেডারের মাধ্যমে ভিজ্যুয়াল স্ক্রিনিং নিশ্চিত করুন।'
                        : 'Confirm visual screening with a certified human grader.'}
                    </span>
                  </li>
                </ul>
              </div>

              <div className="card-surface flex flex-col justify-between border-[#C8962E]/40 bg-[#F6EBD3]/45 p-5 text-xs">
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#12372A]">
                    <AlertTriangle className="h-4 w-4 text-[#8A5300]" aria-hidden="true" />
                    {isBn ? 'গুরুত্বপূর্ণ যাচাই নোট' : 'Important Verification Note'}
                  </h3>
                  <p className="mt-2 leading-relaxed text-[#313A34]">
                    {isBn
                      ? 'কম্পিউটার ভিশন সেগমেন্টেশন দ্রুত ত্রুটি শনাক্ত করতে সাহায্য করে। আনুষ্ঠানিক গ্রেডার নিশ্চিতকরণের জন্য ছবি ও আর্দ্রতার তথ্যসহ নমুনা জমা দিন।'
                      : 'Computer vision segmentation aids rapid defect inspection. Submit a sample with photos and moisture readings for official human grader confirmation.'}
                  </p>
                </div>
                <Link to={activeSample ? `/quality/${activeSample.id}` : '/quality/new'} className="mt-3">
                  <Button variant="dark" className="w-full">
                    {isBn ? 'নমুনা ও বিশেষজ্ঞ পর্যালোচনা খুলুন' : 'Open Sample & Expert Review'}
                  </Button>
                </Link>
              </div>
            </section>

            {/* 2. Batch Consistency Checker + Anomaly Detection */}
            <section className="grid gap-6 lg:grid-cols-2">
              <div className="card-surface space-y-3 p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-[#12372A]">
                    {isBn ? 'ব্যাচ সামঞ্জস্য পরীক্ষক' : 'Batch Consistency Checker'}
                  </h2>
                  <StatusBadge
                    status={consistency.consistent ? 'approved' : 'pending'}
                    label={
                      consistency.consistent
                        ? isBn
                          ? 'সামঞ্জস্যপূর্ণ'
                          : 'Consistent'
                        : isBn
                          ? 'পার্থক্য শনাক্ত'
                          : 'Variance Detected'
                    }
                  />
                </div>
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#FBF9F4] p-3 text-xs">
                  <div>
                    <span className="text-[#555F59]">{isBn ? 'আর্দ্রতার ব্যবধান' : 'Moisture spread'}</span>
                    <p className="text-base font-extrabold text-[#12372A]">
                      {consistency.spreadMoisture}%
                    </p>
                  </div>
                  <div>
                    <span className="text-[#555F59]">{isBn ? 'দৈর্ঘ্যের ব্যবধান' : 'Length spread'}</span>
                    <p className="text-base font-extrabold text-[#12372A]">
                      {consistency.spreadLength} {isBn ? 'সেমি' : 'cm'}
                    </p>
                  </div>
                </div>
                <ul className="space-y-1 text-xs text-[#313A34]">
                  {consistency.notes.map((n, i) => (
                    <li key={i}>• {n}</li>
                  ))}
                </ul>
              </div>

              <div className="card-surface space-y-3 p-6">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#12372A]">
                  <AlertTriangle className="h-5 w-5 text-[#8A5300]" aria-hidden="true" />
                  {isBn ? 'মান অসঙ্গতি শনাক্তকরণ' : 'Quality Anomaly Detection'}
                </h2>
                {samples.slice(0, 3).map((s) => (
                  <div key={s.id} className="rounded-xl border border-[#E5E0D5] p-3 text-xs">
                    <div className="flex items-center justify-between font-bold text-[#12372A]">
                      <span>{s.sampleCode}</span>
                      <Link to={`/quality/${s.id}`} className="text-[#1F6B45] hover:underline">
                        {isBn ? 'খুলুন →' : 'Open →'}
                      </Link>
                    </div>
                    <ul className="mt-1 space-y-0.5 text-[#4A534D]">
                      {intelligenceService.detectAnomalies(s, lang).map((flag, i) => (
                        <li key={i}>• {flag}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {/* 3. FibreBlend Optimizer & 4. Yarn Property Predictor */}
            <section className="grid gap-6 lg:grid-cols-2">
              <div className="card-surface space-y-4 p-6">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#12372A]">
                    <Layers className="h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
                    {isBn ? 'ফাইবার ব্লেন্ড অপটিমাইজার' : 'FibreBlend Optimizer'}
                  </h2>
                  <DataLabel type="Indicative" />
                </div>

                {samples.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Select
                      label={isBn ? 'ব্যাচ ক (A)' : 'Batch A'}
                      value={sampleA?.id ?? ''}
                      onChange={(e) => setBatchAId(e.target.value)}
                    >
                      {samples.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.sampleCode} ({s.variety})
                        </option>
                      ))}
                    </Select>
                    <Select
                      label={isBn ? 'ব্যাচ খ (B)' : 'Batch B'}
                      value={sampleB?.id ?? ''}
                      onChange={(e) => setBatchBId(e.target.value)}
                    >
                      {samples.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.sampleCode} ({s.variety})
                        </option>
                      ))}
                    </Select>
                  </div>
                )}

                <div>
                  <label className="flex justify-between text-xs font-bold text-[#12372A]">
                    <span>
                      {isBn
                        ? `ব্লেন্ড অনুপাত: ব্যাচ ক (${blendRatioA}%) / ব্যাচ খ (${100 - blendRatioA}%)`
                        : `Blend Ratio: Batch A (${blendRatioA}%) / Batch B (${100 - blendRatioA}%)`}
                    </span>
                  </label>
                  <input
                    type="range"
                    min={10}
                    max={90}
                    step={5}
                    value={blendRatioA}
                    onChange={(e) => setBlendRatioA(Number(e.target.value))}
                    className="mt-2 w-full accent-[#1F6B45]"
                  />
                </div>

                {blend && (
                  <div className="rounded-xl bg-[#E3F1E8] p-4 text-sm">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <span>
                        {isBn ? 'মিশ্রিত শক্তি:' : 'Blended Strength:'}{' '}
                        <strong>{blend.blendedStrengthGtex} g/tex</strong>
                      </span>
                      <span>
                        {isBn ? 'সূক্ষ্মতা:' : 'Fineness:'}{' '}
                        <strong>{blend.blendedFinenessTex} tex</strong>
                      </span>
                      <span>
                        {isBn ? 'আর্দ্রতা:' : 'Moisture:'}{' '}
                        <strong>{blend.blendedMoisturePercent}%</strong>
                      </span>
                      <span>
                        {isBn ? 'দৈর্ঘ্য:' : 'Length:'}{' '}
                        <strong>
                          {blend.blendedLengthCm} {isBn ? 'সেমি' : 'cm'}
                        </strong>
                      </span>
                    </div>
                    <p className="mt-2 font-bold text-[#12372A]">{blend.recommendedUse}</p>
                  </div>
                )}
              </div>

              <div className="card-surface space-y-4 p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-[#12372A]">
                    {isBn ? 'সুতার গুণমান পূর্বাভাসক' : 'Yarn Property Predictor'}
                  </h2>
                  <DataLabel type="Simulated" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label={isBn ? 'আঁশের শক্তি (g/tex)' : 'Fibre strength (g/tex)'}
                    type="number"
                    step="0.1"
                    value={yarnStrength}
                    onChange={(e) => setYarnStrength(e.target.value)}
                  />
                  <Input
                    label={isBn ? 'সূক্ষ্মতা (tex)' : 'Fineness (tex)'}
                    type="number"
                    step="0.1"
                    value={yarnFineness}
                    onChange={(e) => setYarnFineness(e.target.value)}
                  />
                  <Input
                    label={isBn ? 'গড় দৈর্ঘ্য (সেমি)' : 'Mean length (cm)'}
                    type="number"
                    value={yarnLength}
                    onChange={(e) => setYarnLength(e.target.value)}
                  />
                  <Input
                    label={isBn ? 'আর্দ্রতা (%)' : 'Moisture (%)'}
                    type="number"
                    step="0.1"
                    value={yarnMoisture}
                    onChange={(e) => setYarnMoisture(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F6EBD3]/65 p-4 text-center">
                  <div>
                    <p className="text-[11px] text-[#555F59]">
                      {isBn ? 'আনুমানিক টেনাসিটি' : 'Est. Tenacity'}
                    </p>
                    <p className="text-base font-extrabold text-[#12372A]">
                      {yarn.yarnTenacityCnTex} cN/tex
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#555F59]">
                      {isBn ? 'সম্ভাব্য কাউন্ট' : 'Target Count'}
                    </p>
                    <p className="text-xs font-extrabold text-[#12372A]">
                      {yarn.suggestedCountLbs}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#555F59]">
                      {isBn ? 'আনুমানিক CV%' : 'Est. CV%'}
                    </p>
                    <p className="text-base font-extrabold text-[#1F6B45]">
                      {yarn.unevennessCvPercent}%
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* 5. Expert Grade Dispute */}
            <section className="card-surface grid gap-6 p-6 lg:grid-cols-12">
              <form onSubmit={handleDispute} className="space-y-4 lg:col-span-6">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#12372A]">
                  <ShieldAlert className="h-5 w-5 text-[#B3261E]" aria-hidden="true" />
                  {isBn ? 'বিশেষজ্ঞ গ্রেড আপত্তি / পুনর্মূল্যায়ন' : 'Expert Grade Dispute'}
                </h2>
                <p className="text-xs text-[#4A534D]">
                  {isBn
                    ? 'সিমুলেটেড এআই স্ক্রিনিং গ্রেডের সাথে একমত না হলে প্রত্যয়িত মানব গ্রেডারের মাধ্যমে পুনর্মূল্যায়নের অনুরোধ করুন।'
                    : 'Disagree with a simulated AI screening grade? Request a certified human grader reassessment.'}
                </p>

                <Select
                  label={isBn ? 'আপত্তির নমুনা নির্বাচন করুন' : 'Sample to dispute'}
                  value={disputeSampleId || activeSample?.id || ''}
                  onChange={(e) => setDisputeSampleId(e.target.value)}
                >
                  {samples.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.sampleCode} — {s.predictedGrade ?? s.status}
                    </option>
                  ))}
                </Select>

                <Textarea
                  label={isBn ? 'পুনর্মূল্যায়নের কারণ' : 'Reason for reassessment'}
                  required
                  placeholder={
                    isBn
                      ? 'গ্রেডারের জন্য আঁশের উজ্জ্বলতা, গোড়ার ছাল কাটা বা আর্দ্রতার বিস্তারিত লিখুন...'
                      : 'Describe lustre, root cut, or moisture details for the grader...'
                  }
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                />

                <Button type="submit">
                  {isBn ? 'গ্রেডার তালিকায় আপত্তি পাঠান' : 'Submit Dispute to Grader Queue'}
                </Button>
              </form>

              <div className="space-y-3 lg:col-span-6">
                <h3 className="text-sm font-extrabold text-[#12372A]">
                  {isBn ? `জমাকৃত আপত্তিসমূহ (${disputes.length})` : `Submitted Disputes (${disputes.length})`}
                </h3>
                {disputes.length === 0 ? (
                  <p className="rounded-xl bg-[#FBF9F4] p-4 text-xs text-[#555F59]">
                    {isBn ? 'এখনো কোনো গ্রেড আপত্তি জমা দেওয়া হয়নি।' : 'No grade disputes filed yet.'}
                  </p>
                ) : (
                  disputes.map((d) => (
                    <div key={d.id} className="rounded-xl border border-[#E5E0D5] p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <strong className="text-[#12372A]">{d.sampleCode}</strong>
                        <StatusBadge status="submitted" label={d.status} />
                      </div>
                      <p className="mt-1 text-[#313A34]">{d.reason}</p>
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
