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

const WATER_METHOD_LABELS: Record<RettingRecord['waterType'], string> = {
  slow_canal: 'Slow-moving canal',
  pond_still: 'Still pond / beel',
  ribbon_tank: 'Ribbon retting tank',
};

const COST_COLORS = ['#1F6B45', '#84CC16', '#C8962E', '#12372A'];

export function ProcessingIntelligencePage() {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';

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

  const rettingResult = intelligenceService.predictRetting({
    variety,
    waterType,
    waterTempC: tempVal,
    waterPh: phVal,
    waterClarity,
    daysElapsed: daysVal,
  });

  const dryingResult = intelligenceService.assessDrying({
    tempC: Number(dryingTempC) || 30,
    humidityPercent: Number(dryingHumidity) || 65,
    hoursDried: Number(dryingHours) || 12,
    surface: dryingSurface,
  });

  const labourNum = Math.max(0, Number(labourCost) || 0);
  const waterNum = Math.max(0, Number(waterCost) || 0);
  const otherNum = Math.max(0, Number(otherCost) || 0);
  const totalCost = labourNum + waterNum + otherNum;
  const maunds = Math.max(1, Number(batchWeightMaund) || 1);
  const costPerMaund = Math.round(totalCost / maunds);
  const indicativeSellingMaund = variety === 'Tossa' ? 3200 : 2850;
  const estMarginPerMaund = indicativeSellingMaund - costPerMaund;

  const costBreakdown = [
    { name: 'Labour (Harvest & Stripping)', value: labourNum || 1 },
    { name: 'Water & Tank Prep', value: waterNum || 0 },
    { name: 'Transport & Drying', value: otherNum || 0 },
  ].filter((c) => c.value > 0);

  const handleSaveRecord = async () => {
    const saved = await intelligenceService.saveRettingRecord(
      {
        batchLabel: batchLabel.trim() || 'Untitled Retting Batch',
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
        ? `Saved "${saved.batchLabel}" to Supabase Retting History`
        : `Saved "${saved.batchLabel}" locally (sign in to save to cloud)`,
    );
  };

  const tempStatus =
    tempVal >= 28 && tempVal <= 33 ? 'Optimal (Warm)' : tempVal < 26 ? 'Cool (Slower)' : 'Very Warm';
  const phStatus =
    phVal >= 6.5 && phVal <= 7.5 ? 'Neutral (Ideal)' : phVal < 6.5 ? 'Slightly Acidic' : 'Alkaline';
  const clarityStatus =
    waterClarity === 'clear' ? 'Good' : waterClarity === 'moderate' ? 'Fair' : 'Staining Risk';

  return (
    <DashboardLayout
      title="RettingSense, Drying Monitor & Costing"
      subtitle="Jute retting monitoring system, water quality assessment, drying risk, and cost-per-maund calculator."
      icon={Waves}
      badge={<DataLabel type="Indicative" size="lg" />}
    >
      <div className="space-y-8">
        {/* Top Input Information Summary Strip (inspired by Image 1) */}
        <section className="card-surface overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D5] bg-[#E3F1E8]/60 px-5 py-3">
            <span className="flex items-center gap-2 text-sm font-extrabold text-[#12372A]">
              <Waves className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
              Your Input Information
            </span>
            <DataLabel type="Simulated" />
          </div>
          <div className="grid grid-cols-2 gap-4 px-5 py-4 text-xs sm:grid-cols-4 lg:grid-cols-7">
            <div>
              <span className="text-[#555F59]">Batch ID</span>
              <p className="mt-0.5 truncate font-extrabold text-[#12372A]">{batchLabel || '—'}</p>
            </div>
            <div>
              <span className="text-[#555F59]">Jute Variety</span>
              <p className="mt-0.5 font-extrabold text-[#12372A]">{variety}</p>
            </div>
            <div>
              <span className="text-[#555F59]">Retting Method</span>
              <p className="mt-0.5 font-extrabold text-[#12372A]">{WATER_METHOD_LABELS[waterType]}</p>
            </div>
            <div className="flex items-start gap-1.5">
              <Thermometer className="mt-0.5 h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />
              <div>
                <span className="text-[#555F59]">Water Temp</span>
                <p className="mt-0.5 font-extrabold text-[#12372A]">{tempVal}°C</p>
              </div>
            </div>
            <div className="flex items-start gap-1.5">
              <FlaskConical className="mt-0.5 h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />
              <div>
                <span className="text-[#555F59]">Water pH</span>
                <p className="mt-0.5 font-extrabold text-[#12372A]">{phVal.toFixed(1)}</p>
              </div>
            </div>
            <div className="flex items-start gap-1.5">
              <Eye className="mt-0.5 h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />
              <div>
                <span className="text-[#555F59]">Water Clarity</span>
                <p className="mt-0.5 font-extrabold capitalize text-[#12372A]">{waterClarity}</p>
              </div>
            </div>
            <div className="flex items-start gap-1.5">
              <Calendar className="mt-0.5 h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />
              <div>
                <span className="text-[#555F59]">Days Elapsed</span>
                <p className="mt-0.5 font-extrabold text-[#12372A]">{daysVal} days</p>
              </div>
            </div>
          </div>
        </section>

        {/* 1. Retting Inputs + Progress Ring + Water Assessment + Recommendations */}
        <section className="grid gap-6 lg:grid-cols-12">
          {/* Left: Editable Batch & Water Conditions */}
          <div className="card-surface space-y-4 p-6 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#12372A]">
                <Droplets className="h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
                RettingSense Inputs
              </h2>
              <DataLabel type="Indicative" />
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  label="Batch / plot label"
                  value={batchLabel}
                  onChange={(e) => setBatchLabel(e.target.value)}
                />
              </div>
              <Select
                label="Jute variety"
                value={variety}
                onChange={(e) => setVariety(e.target.value as JuteVariety)}
              >
                <option value="Tossa">Tossa (Corchorus olitorius)</option>
                <option value="White/Deshi">White/Deshi (Corchorus capsularis)</option>
              </Select>
              <Select
                label="Retting method / water"
                value={waterType}
                onChange={(e) => setWaterType(e.target.value as RettingRecord['waterType'])}
              >
                <option value="slow_canal">Slow-moving canal</option>
                <option value="pond_still">Still pond / beel</option>
                <option value="ribbon_tank">Ribbon retting tank</option>
              </Select>
              <Select
                label="Water clarity"
                value={waterClarity}
                onChange={(e) => setWaterClarity(e.target.value as RettingRecord['waterClarity'])}
              >
                <option value="clear">Clear</option>
                <option value="moderate">Moderate</option>
                <option value="muddy">Muddy / silty</option>
              </Select>
              <Input
                label="Days elapsed in retting"
                type="number"
                min={1}
                value={daysElapsed}
                onChange={(e) => setDaysElapsed(e.target.value)}
              />
              <Input
                label="Water temp (°C)"
                type="number"
                value={waterTempC}
                onChange={(e) => setWaterTempC(e.target.value)}
              />
              <Input
                label="Water pH"
                type="number"
                step="0.1"
                value={waterPh}
                onChange={(e) => setWaterPh(e.target.value)}
              />
            </div>

            <Button variant="dark" onClick={() => void handleSaveRecord()} className="w-full">
              Save Batch to Retting History
            </Button>
          </div>

          {/* Right: Retting Progress Ring, Water Assessment, Predicted Outcome & Recommendations */}
          <div className="space-y-5 lg:col-span-7">
            {/* Retting Progress Card */}
            <div className="card-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-[#12372A]">Retting Progress</h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E3F1E8] px-3 py-1 text-xs font-extrabold text-[#12372A]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />
                  {rettingResult.predictedProgressPercent >= 85
                    ? 'Near estimated completion'
                    : rettingResult.predictedProgressPercent >= 50
                      ? 'Active pectin breakdown'
                      : 'Early retting phase'}
                </span>
              </div>

              <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row">
                <CircularRing
                  value={rettingResult.predictedProgressPercent}
                  size={128}
                  strokeWidth={11}
                  sublabel="Estimated"
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-sm font-bold text-[#12372A]">
                    Estimated Total Duration: {rettingResult.estimatedTotalDays} days • Days Elapsed:{' '}
                    {daysVal} days
                  </p>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-[#E3F1E8]">
                    <div
                      className="h-full rounded-full bg-[#1F6B45] transition-all duration-500"
                      style={{ width: `${rettingResult.predictedProgressPercent}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-semibold text-[#555F59]">
                    <span>Day 0</span>
                    <span>Estimated {rettingResult.estimatedTotalDays} days</span>
                  </div>
                  <p className="text-xs text-[#4A534D]">
                    Calculated from elapsed days, water method, and temperature. Always verify physical bark separation by hand before stripping.
                  </p>
                </div>
              </div>
            </div>

            {/* Water Assessment + Predicted Outcome */}
            <div className="grid gap-5 md:grid-cols-2">
              <div className="card-surface p-5">
                <h3 className="text-base font-extrabold text-[#12372A]">
                  Retting Water Assessment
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
                    <p className="text-lg font-extrabold capitalize text-[#12372A]">
                      {waterClarity}
                    </p>
                    <p className="text-[11px] font-semibold text-[#1F6B45]">{clarityStatus}</p>
                  </div>
                </div>
              </div>

              <div className="card-surface bg-[#E3F1E8]/55 p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-base font-extrabold text-[#12372A]">
                    <Sparkles className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
                    Predicted Outcome
                  </h3>
                  <DataLabel type="Indicative" />
                </div>
                <p className="mt-2 text-xl font-extrabold text-[#12372A]">
                  {rettingResult.predictedGradeBand}
                </p>
                <p className="mt-1 text-xs text-[#313A34]">{rettingResult.qualityRisk}</p>
              </div>
            </div>

            {/* Important Recommendations (authentic BJRI retting practices) */}
            <div className="card-surface border-[#C8962E]/40 bg-[#F6EBD3]/45 p-5">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#12372A]">
                <AlertTriangle className="h-4 w-4 text-[#8A5300]" aria-hidden="true" />
                Important Retting Recommendations (BJRI Standard Practice)
              </h3>
              <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
                <div className="rounded-xl bg-white p-3">
                  <p className="font-bold text-[#12372A]">Check Fibre Separation</p>
                  <p className="mt-1 text-[#4A534D]">
                    Test 3–4 stalks daily after Day 10; fibre should slip cleanly from the woody stick.
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3">
                  <p className="font-bold text-[#12372A]">Preserve Golden Lustre</p>
                  <p className="mt-1 text-[#4A534D]">
                    Use water hyacinth and bamboo weights rather than mud clods or banana trunks.
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3">
                  <p className="font-bold text-[#12372A]">Avoid Over-Retting</p>
                  <p className="mt-1 text-[#4A534D]">
                    Delaying extraction past 100% weakens fibre tensile strength and darkens root bark.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Drying Monitor & 3. Processing Cost Calculator with Donut Breakdown (Image 2) */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="card-surface space-y-4 p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#12372A]">
                <Sun className="h-5 w-5 text-[#C8962E]" aria-hidden="true" />
                Drying Monitor
              </h2>
              <StatusBadge
                status={
                  dryingResult.riskLevel === 'Low'
                    ? 'approved'
                    : dryingResult.riskLevel === 'Moderate'
                      ? 'pending'
                      : 'rejected'
                }
                label={`Risk: ${dryingResult.riskLevel}`}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Ambient temp (°C)"
                type="number"
                value={dryingTempC}
                onChange={(e) => setDryingTempC(e.target.value)}
              />
              <Input
                label="Relative humidity (%)"
                type="number"
                value={dryingHumidity}
                onChange={(e) => setDryingHumidity(e.target.value)}
              />
              <Input
                label="Sun-drying hours"
                type="number"
                value={dryingHours}
                onChange={(e) => setDryingHours(e.target.value)}
              />
              <Select
                label="Drying surface"
                value={dryingSurface}
                onChange={(e) => setDryingSurface(e.target.value as typeof dryingSurface)}
              >
                <option value="bamboo_rack">Raised bamboo rack</option>
                <option value="bare_ground">Bare ground / yard</option>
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
                Processing Cost Calculator & Breakdown
              </h2>
              <DataLabel type="Indicative" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                label="Batch output (maund)"
                type="number"
                min={1}
                value={batchWeightMaund}
                onChange={(e) => setBatchWeightMaund(e.target.value)}
              />
              <Input
                label="Labour (BDT)"
                type="number"
                value={labourCost}
                onChange={(e) => setLabourCost(e.target.value)}
              />
              <Input
                label="Water & tank (BDT)"
                type="number"
                value={waterCost}
                onChange={(e) => setWaterCost(e.target.value)}
              />
              <Input
                label="Transport & drying (BDT)"
                type="number"
                value={otherCost}
                onChange={(e) => setOtherCost(e.target.value)}
              />
            </div>

            {/* 3 KPI Stat Boxes */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] p-3.5 text-center">
                <p className="text-xs font-semibold text-[#555F59]">Total Processing Cost</p>
                <p className="mt-1 text-xl font-extrabold text-[#12372A]">
                  {formatCurrencyBdt(totalCost, lang)}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] p-3.5 text-center">
                <p className="text-xs font-semibold text-[#555F59]">Cost per Maund (40 kg)</p>
                <p className="mt-1 text-xl font-extrabold text-[#1F6B45]">
                  {formatCurrencyBdt(costPerMaund, lang)}
                </p>
              </div>
              <div className="rounded-xl border border-[#1F6B45]/25 bg-[#E3F1E8]/60 p-3.5 text-center">
                <p className="text-xs font-semibold text-[#12372A]">
                  Est. Margin vs BDT {indicativeSellingMaund}/mnd
                </p>
                <p className="mt-1 text-xl font-extrabold text-[#1F6B45]">
                  {formatCurrencyBdt(estMarginPerMaund, lang)}
                </p>
              </div>
            </div>

            {/* Donut Breakdown + Legend */}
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
                    Key insight: Your processing cost is{' '}
                    <strong>{formatCurrencyBdt(costPerMaund, lang)}/maund</strong>. Group ribbon
                    retting batches to reduce water & stripping labour per maund.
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
              Retting Record History & Batch Comparison
            </h2>
          </div>

          <ResponsiveTable<RettingRecord>
            data={records}
            rowKey={(r) => r.id}
            columns={[
              {
                key: 'label',
                header: 'Batch',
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
                header: 'Water & Days',
                render: (r) => `${r.waterTempC}°C • pH ${r.waterPh} • ${r.daysElapsed}d`,
              },
              {
                key: 'progress',
                header: 'Progress',
                render: (r) => <strong>{r.predictedProgressPercent}%</strong>,
              },
              {
                key: 'outcome',
                header: 'Indicative Outcome',
                render: (r) => r.predictedGradeBand,
              },
              {
                key: 'drying',
                header: 'Drying Risk',
                render: (r) => (
                  <StatusBadge
                    status={
                      r.dryingRiskLevel === 'Low'
                        ? 'approved'
                        : r.dryingRiskLevel === 'Moderate'
                          ? 'pending'
                          : 'rejected'
                    }
                    label={r.dryingRiskLevel ?? 'Low'}
                  />
                ),
              },
              {
                key: 'cost',
                header: 'Processing Cost',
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
