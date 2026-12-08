import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import {
  AlertTriangle,
  Calculator,
  Calendar,
  CheckCircle2,
  Droplets,
  Eye,
  FlaskConical,
  History,
  Lightbulb,
  Sparkles,
  Sun,
  Thermometer,
  Waves,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { intelligenceService } from '../../services/intelligenceService';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { formatCurrencyBdt, formatDate } from '../../utils/format';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormFields';
import { DataLabel, StatusBadge } from '../../components/ui/Badge';
import { CircularRing } from '../../components/ui/CircularRing';
import { ResponsiveTable } from '../../components/ui/ResponsiveTable';
import { useToast } from '../../components/ui/Toast';
import type { JuteVariety, RettingRecord } from '../../types';

const WATER_METHOD_LABELS: Record<RettingRecord['waterType'], { en: string; bn: string }> = {
  slow_canal: { en: 'Slow-moving canal', bn: 'ধীর প্রবাহের খাল / নদী' },
  pond_still: { en: 'Still pond / beel', bn: 'বদ্ধ পুকুর / বিল' },
  ribbon_tank: { en: 'Ribbon retting tank', bn: 'রিবন রেটিং ট্যাংক' },
};

const CLARITY_LABELS: Record<RettingRecord['waterClarity'], { en: string; bn: string }> = {
  clear: { en: 'Clear', bn: 'পরিষ্কার' },
  moderate: { en: 'Moderate', bn: 'মাঝারি' },
  muddy: { en: 'Muddy', bn: 'ঘোলা / কাদাযুক্ত' },
};

const RISK_LABELS: Record<'Low' | 'Moderate' | 'High', { en: string; bn: string }> = {
  Low: { en: 'Low', bn: 'কম' },
  Moderate: { en: 'Moderate', bn: 'মাঝারি' },
  High: { en: 'High', bn: 'উচ্চ' },
};

const COST_COLORS = ['#1F6B45', '#84CC16', '#C8962E', '#12372A'];

export function ProcessingIntelligencePage() {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';

  const { data: records = [] } = useQuery({
    queryKey: ['retting-records', user?.id],
    queryFn: () => intelligenceService.listRettingRecords(),
  });

  // RettingSense AI + Quality Predictor state
  const [batchLabel, setBatchLabel] = useState('Faridpur Plot-3 Tossa');
  const [variety, setVariety] = useState<JuteVariety>('Tossa');
  const [waterType, setWaterType] = useState<RettingRecord['waterType']>('slow_canal');
  const [waterTempC, setWaterTempC] = useState('29');
  const [waterPh, setWaterPh] = useState('7.0');
  const [waterClarity, setWaterClarity] = useState<RettingRecord['waterClarity']>('clear');
  const [daysElapsed, setDaysElapsed] = useState('12');

  // Drying Monitor state
  const [dryingTempC, setDryingTempC] = useState('32');
  const [dryingHumidity, setDryingHumidity] = useState('62');
  const [dryingHours, setDryingHours] = useState('20');
  const [dryingSurface, setDryingSurface] = useState<'bamboo_rack' | 'bare_ground'>('bamboo_rack');

  // Processing Cost Calculator state
  const [batchWeightMaund, setBatchWeightMaund] = useState('20');
  const [labourCost, setLabourCost] = useState('3600');
  const [waterCost, setWaterCost] = useState('450');
  const [otherCost, setOtherCost] = useState('600');

  const tempVal = Number(waterTempC) || 28;
  const phVal = Number(waterPh) || 7.0;
  const daysVal = Number(daysElapsed) || 1;

  const rettingResult = intelligenceService.predictRetting(
    {
      variety,
      waterType,
      waterTempC: tempVal,
      waterPh: phVal,
      waterClarity,
      daysElapsed: daysVal,
    },
    lang,
  );

  const dryingResult = intelligenceService.assessDrying(
    {
      tempC: Number(dryingTempC) || 30,
      humidityPercent: Number(dryingHumidity) || 65,
      hoursDried: Number(dryingHours) || 12,
      surface: dryingSurface,
    },
    lang,
  );

  const labourNum = Math.max(0, Number(labourCost) || 0);
  const waterNum = Math.max(0, Number(waterCost) || 0);
  const otherNum = Math.max(0, Number(otherCost) || 0);
  const totalCost = labourNum + waterNum + otherNum;
  const maunds = Math.max(1, Number(batchWeightMaund) || 1);
  const costPerMaund = Math.round(totalCost / maunds);
  const indicativeSellingMaund = variety === 'Tossa' ? 3200 : 2850;
  const estMarginPerMaund = indicativeSellingMaund - costPerMaund;

  const costBreakdown = [
    {
      name: isBn ? 'শ্রমিক খরচ (কাটা ও আঁশ ছাড়ানো)' : 'Labour (Harvest & Stripping)',
      value: labourNum || 1,
    },
    { name: isBn ? 'পানি ও ট্যাংক প্রস্তুতি' : 'Water & Tank Prep', value: waterNum || 0 },
    { name: isBn ? 'পরিবহন ও শুকানো' : 'Transport & Drying', value: otherNum || 0 },
  ].filter((c) => c.value > 0);

  const handleSaveRecord = async () => {
    const saved = await intelligenceService.saveRettingRecord(
      {
        batchLabel: batchLabel.trim() || (isBn ? 'নামহীন পচানো ব্যাচ' : 'Untitled Retting Batch'),
        variety,
        waterType,
        waterTempC: tempVal,
        waterPh: phVal,
        waterClarity,
        daysElapsed: daysVal,
        predictedProgressPercent: rettingResult.predictedProgressPercent,
        predictedGradeBand: rettingResult.predictedGradeBand,
        qualityRisk: rettingResult.qualityRisk,
        dryingTempC: Number(dryingTempC) || 30,
        dryingHumidityPercent: Number(dryingHumidity) || 65,
        dryingHours: Number(dryingHours) || 16,
        dryingRiskLevel: dryingResult.riskLevel,
        labourCostBdt: labourNum,
        waterCostBdt: waterNum,
        otherCostBdt: otherNum,
      },
      user?.id,
    );
    await queryClient.invalidateQueries({ queryKey: ['retting-records'] });
    showToast(
      user
        ? isBn
          ? `"${saved.batchLabel}" সুপাবেস পচন ইতিহাসে সংরক্ষিত হয়েছে`
          : `Saved "${saved.batchLabel}" to Supabase Retting History`
        : isBn
          ? `"${saved.batchLabel}" স্থানীয়ভাবে সংরক্ষিত হয়েছে (ক্লাউডে সংরক্ষণে লগইন করুন)`
          : `Saved "${saved.batchLabel}" locally (sign in to save to cloud)`,
    );
  };

  const tempStatus =
    tempVal >= 28 && tempVal <= 33
      ? isBn
        ? 'আদর্শ (উষ্ণ)'
        : 'Optimal (Warm)'
      : tempVal < 26
        ? isBn
          ? 'ঠান্ডা (ধীর)'
          : 'Cool (Slower)'
        : isBn
          ? 'অতিরিক্ত উষ্ণ'
          : 'Very Warm';
  const phStatus =
    phVal >= 6.5 && phVal <= 7.5
      ? isBn
        ? 'নিরপেক্ষ (আদর্শ)'
        : 'Neutral (Ideal)'
      : phVal < 6.5
        ? isBn
          ? 'সামান্য অম্লীয়'
          : 'Slightly Acidic'
        : isBn
          ? 'ক্ষারীয়'
          : 'Alkaline';
  const clarityStatus =
    waterClarity === 'clear'
      ? isBn
        ? 'ভালো'
        : 'Good'
      : waterClarity === 'moderate'
        ? isBn
          ? 'মোটামুটি'
          : 'Fair'
        : isBn
          ? 'দাগের ঝুঁকি'
          : 'Staining Risk';

  return (
    <DashboardLayout
      title={
        isBn
          ? 'রেটিংসেন্স, শুকানো পর্যবেক্ষণ ও খরচ হিসাব'
          : 'RettingSense, Drying Monitor & Costing'
      }
      subtitle={
        isBn
          ? 'পাট জাগ দেওয়া পর্যবেক্ষণ, পানির মান মূল্যায়ন, শুকানোর ঝুঁকি এবং মণপ্রতি প্রক্রিয়াজাতকরণ খরচ হিসাব।'
          : 'Jute retting monitoring system, water quality assessment, drying risk, and cost-per-maund calculator.'
      }
      icon={Waves}
      badge={<DataLabel type="Indicative" size="lg" />}
    >
      <div className="space-y-8">
        {/* Top Input Information Summary Strip */}
        <section className="card-surface overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D5] bg-[#E3F1E8]/60 px-5 py-3">
            <span className="flex items-center gap-2 text-sm font-extrabold text-[#12372A]">
              <Waves className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
              {isBn ? 'আপনার প্রদত্ত তথ্য' : 'Your Input Information'}
            </span>
            <DataLabel type="Simulated" />
          </div>
          <div className="grid grid-cols-2 gap-4 px-5 py-4 text-xs sm:grid-cols-4 lg:grid-cols-7">
            <div>
              <span className="text-[#555F59]">{isBn ? 'ব্যাচ আইডি' : 'Batch ID'}</span>
              <p className="mt-0.5 truncate font-extrabold text-[#12372A]">{batchLabel || '—'}</p>
            </div>
            <div>
              <span className="text-[#555F59]">{isBn ? 'পাটের জাত' : 'Jute Variety'}</span>
              <p className="mt-0.5 font-extrabold text-[#12372A]">{variety}</p>
            </div>
            <div>
              <span className="text-[#555F59]">{isBn ? 'জাগ পদ্ধতি' : 'Retting Method'}</span>
              <p className="mt-0.5 font-extrabold text-[#12372A]">
                {WATER_METHOD_LABELS[waterType][lang]}
              </p>
            </div>
            <div className="flex items-start gap-1.5">
              <Thermometer className="mt-0.5 h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />
              <div>
                <span className="text-[#555F59]">{isBn ? 'পানির তাপমাত্রা' : 'Water Temp'}</span>
                <p className="mt-0.5 font-extrabold text-[#12372A]">{tempVal}°C</p>
              </div>
            </div>
            <div className="flex items-start gap-1.5">
              <FlaskConical className="mt-0.5 h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />
              <div>
                <span className="text-[#555F59]">{isBn ? 'পানির pH' : 'Water pH'}</span>
                <p className="mt-0.5 font-extrabold text-[#12372A]">{phVal.toFixed(1)}</p>
              </div>
            </div>
            <div className="flex items-start gap-1.5">
              <Eye className="mt-0.5 h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />
              <div>
                <span className="text-[#555F59]">{isBn ? 'পানির স্বচ্ছতা' : 'Water Clarity'}</span>
                <p className="mt-0.5 font-extrabold text-[#12372A]">
                  {CLARITY_LABELS[waterClarity][lang]}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-1.5">
              <Calendar className="mt-0.5 h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />
              <div>
                <span className="text-[#555F59]">{isBn ? 'অতিবাহিত দিন' : 'Days Elapsed'}</span>
                <p className="mt-0.5 font-extrabold text-[#12372A]">
                  {daysVal} {isBn ? 'দিন' : 'days'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 1. Retting Inputs + Progress Ring + Water Assessment + Recommendations */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="card-surface space-y-4 p-6 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#12372A]">
                <Droplets className="h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
                {isBn ? 'রেটিংসেন্স তথ্য' : 'RettingSense Inputs'}
              </h2>
              <DataLabel type="Indicative" />
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  label={isBn ? 'ব্যাচ / জমির নাম' : 'Batch / plot label'}
                  value={batchLabel}
                  onChange={(e) => setBatchLabel(e.target.value)}
                />
              </div>
              <Select
                label={isBn ? 'পাটের জাত' : 'Jute variety'}
                value={variety}
                onChange={(e) => setVariety(e.target.value as JuteVariety)}
              >
                <option value="Tossa">{isBn ? 'তোষা (Tossa)' : 'Tossa (Corchorus olitorius)'}</option>
                <option value="White/Deshi">
                  {isBn ? 'সাদা / দেশি (White/Deshi)' : 'White/Deshi (Corchorus capsularis)'}
                </option>
              </Select>
              <Select
                label={isBn ? 'জাগ দেওয়ার পদ্ধতি / পানি' : 'Retting method / water'}
                value={waterType}
                onChange={(e) => setWaterType(e.target.value as RettingRecord['waterType'])}
              >
                <option value="slow_canal">{WATER_METHOD_LABELS.slow_canal[lang]}</option>
                <option value="pond_still">{WATER_METHOD_LABELS.pond_still[lang]}</option>
                <option value="ribbon_tank">{WATER_METHOD_LABELS.ribbon_tank[lang]}</option>
              </Select>
              <Select
                label={isBn ? 'পানির স্বচ্ছতা' : 'Water clarity'}
                value={waterClarity}
                onChange={(e) => setWaterClarity(e.target.value as RettingRecord['waterClarity'])}
              >
                <option value="clear">{CLARITY_LABELS.clear[lang]}</option>
                <option value="moderate">{CLARITY_LABELS.moderate[lang]}</option>
                <option value="muddy">{CLARITY_LABELS.muddy[lang]}</option>
              </Select>
              <Input
                label={isBn ? 'জাগ দেওয়ার দিন সংখ্যা' : 'Days elapsed in retting'}
                type="number"
                min={1}
                value={daysElapsed}
                onChange={(e) => setDaysElapsed(e.target.value)}
              />
              <Input
                label={isBn ? 'পানির তাপমাত্রা (°C)' : 'Water temp (°C)'}
                type="number"
                value={waterTempC}
                onChange={(e) => setWaterTempC(e.target.value)}
              />
              <Input
                label={isBn ? 'পানির pH' : 'Water pH'}
                type="number"
                step="0.1"
                value={waterPh}
                onChange={(e) => setWaterPh(e.target.value)}
              />
            </div>

            <Button variant="dark" onClick={() => void handleSaveRecord()} className="w-full">
              {isBn ? 'ব্যাচটি পচন ইতিহাসে সংরক্ষণ করুন' : 'Save Batch to Retting History'}
            </Button>
          </div>

          <div className="space-y-5 lg:col-span-7">
            <div className="card-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-[#12372A]">
                  {isBn ? 'জাগ / পচনের অগ্রগতি' : 'Retting Progress'}
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E3F1E8] px-3 py-1 text-xs font-extrabold text-[#12372A]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />
                  {rettingResult.predictedProgressPercent >= 85
                    ? isBn
                      ? 'প্রায় সম্পূর্ণ পর্যায়ে'
                      : 'Near estimated completion'
                    : rettingResult.predictedProgressPercent >= 50
                      ? isBn
                        ? 'সক্রিয় পচন চলছে'
                        : 'Active pectin breakdown'
                      : isBn
                        ? 'প্রাথমিক পচন ধাপ'
                        : 'Early retting phase'}
                </span>
              </div>

              <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row">
                <CircularRing
                  value={rettingResult.predictedProgressPercent}
                  size={128}
                  strokeWidth={11}
                  sublabel={isBn ? 'আনুমানিক' : 'Estimated'}
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-sm font-bold text-[#12372A]">
                    {isBn
                      ? `সম্ভাব্য মোট সময়: ${rettingResult.estimatedTotalDays} দিন • অতিবাহিত: ${daysVal} দিন`
                      : `Estimated Total Duration: ${rettingResult.estimatedTotalDays} days • Days Elapsed: ${daysVal} days`}
                  </p>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-[#E3F1E8]">
                    <div
                      className="h-full rounded-full bg-[#1F6B45] transition-all duration-500"
                      style={{ width: `${rettingResult.predictedProgressPercent}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-semibold text-[#555F59]">
                    <span>{isBn ? 'দিন ০' : 'Day 0'}</span>
                    <span>
                      {isBn
                        ? `আনুমানিক ${rettingResult.estimatedTotalDays} দিন`
                        : `Estimated ${rettingResult.estimatedTotalDays} days`}
                    </span>
                  </div>
                  <p className="text-xs text-[#4A534D]">
                    {isBn
                      ? 'অতিবাহিত দিন, জাগ পদ্ধতি ও তাপমাত্রা থেকে হিসাব করা হয়েছে। আঁশ ছাড়ানোর আগে হাত দিয়ে ছাল আলাদা হয় কি না যাচাই করুন।'
                      : 'Calculated from elapsed days, water method, and temperature. Always verify physical bark separation by hand before stripping.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="card-surface p-5">
                <h3 className="text-base font-extrabold text-[#12372A]">
                  {isBn ? 'জাগের পানির মান মূল্যায়ন' : 'Retting Water Assessment'}
                </h3>
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#FBF9F4] p-3 text-center">
                  <div>
                    <p className="text-lg font-extrabold text-[#12372A]">{tempVal}°C</p>
                    <p className="text-[11px] font-semibold text-[#1F6B45]">{tempStatus}</p>
                  </div>
                  <div className="border-x border-[#E5E0D5]">
                    <p className="text-lg font-extrabold text-[#12372A]">{phVal.toFixed(1)}</p>
                    <p className="text-[11px] font-semibold text-[#1F6B45]">{phStatus}</p>
                  </div>
                  <div>
                    <p className="text-base font-extrabold text-[#12372A]">
                      {CLARITY_LABELS[waterClarity][lang]}
                    </p>
                    <p className="text-[11px] font-semibold text-[#1F6B45]">{clarityStatus}</p>
                  </div>
                </div>
              </div>

              <div className="card-surface bg-[#E3F1E8]/55 p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-base font-extrabold text-[#12372A]">
                    <Sparkles className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
                    {isBn ? 'সম্ভাব্য ফলাফল' : 'Predicted Outcome'}
                  </h3>
                  <DataLabel type="Indicative" />
                </div>
                <p className="mt-2 text-xl font-extrabold text-[#12372A]">
                  {rettingResult.predictedGradeBand}
                </p>
                <p className="mt-1 text-xs text-[#313A34]">{rettingResult.qualityRisk}</p>
              </div>
            </div>

            <div className="card-surface border-[#C8962E]/40 bg-[#F6EBD3]/45 p-5">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#12372A]">
                <AlertTriangle className="h-4 w-4 text-[#8A5300]" aria-hidden="true" />
                {isBn
                  ? 'গুরুত্বপূর্ণ জাগ পরামর্শ (বিজেআরআই মানদণ্ড)'
                  : 'Important Retting Recommendations (BJRI Standard Practice)'}
              </h3>
              <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
                <div className="rounded-xl bg-white p-3">
                  <p className="font-bold text-[#12372A]">
                    {isBn ? 'আঁশ ছাড়া পরীক্ষা করুন' : 'Check Fibre Separation'}
                  </p>
                  <p className="mt-1 text-[#4A534D]">
                    {isBn
                      ? '১০ দিনের পর প্রতিদিন ৩–৪টি পাটগাছ পরীক্ষা করুন; পাটখড়ি থেকে আঁশ সহজে খুলে আসা উচিত।'
                      : 'Test 3–4 stalks daily after Day 10; fibre should slip cleanly from the woody stick.'}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3">
                  <p className="font-bold text-[#12372A]">
                    {isBn ? 'সোনালী উজ্জ্বলতা বাঁচান' : 'Preserve Golden Lustre'}
                  </p>
                  <p className="mt-1 text-[#4A534D]">
                    {isBn
                      ? 'কাদা বা কলাগাছের বদলে কচুরিপানা ও বাঁশ দিয়ে জাগ চাপা দিন।'
                      : 'Use water hyacinth and bamboo weights rather than mud clods or banana trunks.'}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3">
                  <p className="font-bold text-[#12372A]">
                    {isBn ? 'অতিরিক্ত পচন এড়ান' : 'Avoid Over-Retting'}
                  </p>
                  <p className="mt-1 text-[#4A534D]">
                    {isBn
                      ? '১০০% হওয়ার পর দেরি করলে আঁশের টান শক্তি কমে যায় ও গোড়া কালো হয়।'
                      : 'Delaying extraction past 100% weakens fibre tensile strength and darkens root bark.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Drying Monitor & 3. Processing Cost Calculator with Donut Breakdown */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="card-surface space-y-4 p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#12372A]">
                <Sun className="h-5 w-5 text-[#C8962E]" aria-hidden="true" />
                {isBn ? 'শুকানো পর্যবেক্ষণ' : 'Drying Monitor'}
              </h2>
              <StatusBadge
                status={
                  dryingResult.riskLevel === 'Low'
                    ? 'approved'
                    : dryingResult.riskLevel === 'Moderate'
                      ? 'pending'
                      : 'rejected'
                }
                label={
                  isBn
                    ? `ঝুঁকি: ${RISK_LABELS[dryingResult.riskLevel].bn}`
                    : `Risk: ${dryingResult.riskLevel}`
                }
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label={isBn ? 'পরিবেশের তাপমাত্রা (°C)' : 'Ambient temp (°C)'}
                type="number"
                value={dryingTempC}
                onChange={(e) => setDryingTempC(e.target.value)}
              />
              <Input
                label={isBn ? 'আপেক্ষিক আর্দ্রতা (%)' : 'Relative humidity (%)'}
                type="number"
                value={dryingHumidity}
                onChange={(e) => setDryingHumidity(e.target.value)}
              />
              <Input
                label={isBn ? 'রোদে শুকানোর ঘণ্টা' : 'Sun-drying hours'}
                type="number"
                value={dryingHours}
                onChange={(e) => setDryingHours(e.target.value)}
              />
              <Select
                label={isBn ? 'শুকানোর স্থান' : 'Drying surface'}
                value={dryingSurface}
                onChange={(e) => setDryingSurface(e.target.value as typeof dryingSurface)}
              >
                <option value="bamboo_rack">{isBn ? 'উঁচু বাঁশের মাচা' : 'Raised bamboo rack'}</option>
                <option value="bare_ground">{isBn ? 'খোলা মাটি / উঠান' : 'Bare ground / yard'}</option>
              </Select>
            </div>

            <ul className="space-y-1.5 rounded-xl bg-[#FBF9F4] p-3.5 text-sm text-[#313A34]">
              {dryingResult.warnings.map((w, idx) => (
                <li key={idx}>• {w}</li>
              ))}
            </ul>
          </div>

          <div className="card-surface space-y-5 p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#12372A]">
                <Calculator className="h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
                {isBn
                  ? 'প্রক্রিয়াজাতকরণ খরচ ক্যালকুলেটর ও বিভাজন'
                  : 'Processing Cost Calculator & Breakdown'}
              </h2>
              <DataLabel type="Indicative" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                label={isBn ? 'ব্যাচ উৎপাদন (মণ)' : 'Batch output (maund)'}
                type="number"
                min={1}
                value={batchWeightMaund}
                onChange={(e) => setBatchWeightMaund(e.target.value)}
              />
              <Input
                label={isBn ? 'শ্রমিক খরচ (টাকা)' : 'Labour (BDT)'}
                type="number"
                value={labourCost}
                onChange={(e) => setLabourCost(e.target.value)}
              />
              <Input
                label={isBn ? 'পানি ও ট্যাংক (টাকা)' : 'Water & tank (BDT)'}
                type="number"
                value={waterCost}
                onChange={(e) => setWaterCost(e.target.value)}
              />
              <Input
                label={isBn ? 'পরিবহন ও শুকানো (টাকা)' : 'Transport & drying (BDT)'}
                type="number"
                value={otherCost}
                onChange={(e) => setOtherCost(e.target.value)}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] p-3.5 text-center">
                <p className="text-xs font-semibold text-[#555F59]">
                  {isBn ? 'মোট প্রক্রিয়াজাত খরচ' : 'Total Processing Cost'}
                </p>
                <p className="mt-1 text-xl font-extrabold text-[#12372A]">
                  {formatCurrencyBdt(totalCost, lang)}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] p-3.5 text-center">
                <p className="text-xs font-semibold text-[#555F59]">
                  {isBn ? 'প্রতি মণ খরচ (৪০ কেজি)' : 'Cost per Maund (40 kg)'}
                </p>
                <p className="mt-1 text-xl font-extrabold text-[#1F6B45]">
                  {formatCurrencyBdt(costPerMaund, lang)}
                </p>
              </div>
              <div className="rounded-xl border border-[#1F6B45]/25 bg-[#E3F1E8]/60 p-3.5 text-center">
                <p className="text-xs font-semibold text-[#12372A]">
                  {isBn
                    ? `সম্ভাব্য লাভ (৳${indicativeSellingMaund}/মণ দরে)`
                    : `Est. Margin vs BDT ${indicativeSellingMaund}/mnd`}
                </p>
                <p className="mt-1 text-xl font-extrabold text-[#1F6B45]">
                  {formatCurrencyBdt(estMarginPerMaund, lang)}
                </p>
              </div>
            </div>

            <div className="grid items-center gap-4 rounded-2xl border border-[#E5E0D5] bg-[#FBF9F4] p-4 sm:grid-cols-12">
              <div className="h-44 sm:col-span-5">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={costBreakdown}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={44}
                      outerRadius={68}
                      paddingAngle={3}
                    >
                      {costBreakdown.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={COST_COLORS[index % COST_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 text-xs sm:col-span-7">
                {costBreakdown.map((item, idx) => {
                  const pct = totalCost > 0 ? Math.round((item.value / totalCost) * 100) : 0;
                  return (
                    <div key={item.name} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 font-semibold text-[#12372A]">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: COST_COLORS[idx % COST_COLORS.length] }}
                        />
                        {item.name}
                      </span>
                      <span className="font-bold text-[#313A34]">
                        {pct}% • {formatCurrencyBdt(item.value, lang)}
                      </span>
                    </div>
                  );
                })}
                <div className="mt-2 flex items-start gap-2 rounded-xl bg-[#F6EBD3]/75 p-2.5 text-[#12372A]">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#8A5300]" aria-hidden="true" />
                  <span>
                    {isBn ? (
                      <>
                        মূল তথ্য: আপনার প্রক্রিয়াজাত খরচ{' '}
                        <strong>{formatCurrencyBdt(costPerMaund, lang)}/মণ</strong>। একসাথে রিবন
                        রেটিং করলে মণপ্রতি পানি ও শ্রম খরচ কমে।
                      </>
                    ) : (
                      <>
                        Key insight: Your processing cost is{' '}
                        <strong>{formatCurrencyBdt(costPerMaund, lang)}/maund</strong>. Group ribbon
                        retting batches to reduce water & stripping labour per maund.
                      </>
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Retting Record History & Comparison */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-[#12372A]" aria-hidden="true" />
            <h2 className="text-xl font-extrabold text-[#12372A]">
              {isBn ? 'জাগ দেওয়ার ইতিহাস ও ব্যাচ তুলনা' : 'Retting Record History & Batch Comparison'}
            </h2>
          </div>

          <ResponsiveTable<RettingRecord>
            data={records}
            rowKey={(r) => r.id}
            columns={[
              {
                key: 'label',
                header: isBn ? 'ব্যাচ' : 'Batch',
                render: (r) => (
                  <div>
                    <strong className="text-[#12372A]">{r.batchLabel}</strong>
                    <p className="text-xs text-[#555F59]">
                      {r.variety} • {formatDate(r.createdAt, lang)}
                    </p>
                  </div>
                ),
              },
              {
                key: 'water',
                header: isBn ? 'পানি ও দিন' : 'Water & Days',
                render: (r) =>
                  `${r.waterTempC}°C • pH ${r.waterPh} • ${r.daysElapsed}${isBn ? ' দিন' : 'd'}`,
              },
              {
                key: 'progress',
                header: isBn ? 'অগ্রগতি' : 'Progress',
                render: (r) => <strong>{r.predictedProgressPercent}%</strong>,
              },
              {
                key: 'outcome',
                header: isBn ? 'সম্ভাব্য মান' : 'Indicative Outcome',
                render: (r) => r.predictedGradeBand,
              },
              {
                key: 'drying',
                header: isBn ? 'শুকানোর ঝুঁকি' : 'Drying Risk',
                render: (r) => {
                  const lvl = r.dryingRiskLevel ?? 'Low';
                  return (
                    <StatusBadge
                      status={
                        lvl === 'Low' ? 'approved' : lvl === 'Moderate' ? 'pending' : 'rejected'
                      }
                      label={RISK_LABELS[lvl][lang]}
                    />
                  );
                },
              },
              {
                key: 'cost',
                header: isBn ? 'খরচ' : 'Processing Cost',
                render: (r) =>
                  formatCurrencyBdt(
                    (r.labourCostBdt ?? 0) + (r.waterCostBdt ?? 0) + (r.otherCostBdt ?? 0),
                    lang,
                  ),
              },
            ]}
          />
        </section>
      </div>
    </DashboardLayout>
  );
}
