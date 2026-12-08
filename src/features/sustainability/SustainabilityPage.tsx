import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  BookOpen,
  CheckCircle2,
  Droplets,
  Flame,
  Leaf,
  Lightbulb,
  Recycle,
  Trees,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { intelligenceService } from '../../services/intelligenceService';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { formatCurrencyBdt, formatDate } from '../../utils/format';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormFields';
import { DataLabel } from '../../components/ui/Badge';
import { CircularRing } from '../../components/ui/CircularRing';
import { ImageUploader, type UploadedImageItem } from '../../components/ui/ImageUploader';
import { ResponsiveTable } from '../../components/ui/ResponsiveTable';
import { useToast } from '../../components/ui/Toast';
import type { WasteRecord } from '../../types';

const WASTE_LABELS: Record<WasteRecord['wasteType'], string> = {
  jute_sticks: 'Jute Sticks (পাটখড়ি)',
  caddies_short_fibre: 'Caddies / Short Fibre',
  root_cuttings: 'Hard Root Cuttings',
  retting_sludge: 'Retting Tank Biomass',
  mill_dust: 'Carding / Mill Dust',
};

export function SustainabilityPage() {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';

  const { data: records = [] } = useQuery({
    queryKey: ['waste-records', user?.id],
    queryFn: () => intelligenceService.listWasteRecords(),
  });

  const [wasteType, setWasteType] = useState<WasteRecord['wasteType']>('jute_sticks');
  const [quantityKg, setQuantityKg] = useState('250');
  const [moisturePercent, setMoisturePercent] = useState('12');
  const [waterUsedLiters, setWaterUsedLiters] = useState('1200');
  const [fibreOutputKg, setFibreOutputKg] = useState('210');
  const [powerKwh, setPowerKwh] = useState('28');
  const [photos, setPhotos] = useState<UploadedImageItem[]>([]);

  const qtyNum = Number(quantityKg) || 0;
  const waterNum = Number(waterUsedLiters) || 0;
  const fibreNum = Number(fibreOutputKg) || 0;

  const result = intelligenceService.classifyAndEstimateWaste({
    wasteType,
    quantityKg: qtyNum,
    moisturePercent: Number(moisturePercent) || 12,
    waterUsedLiters: waterNum,
    fibreOutputKg: fibreNum,
    dieselOrPowerKwh: Number(powerKwh) || 0,
  });

  const handleSave = async () => {
    await intelligenceService.saveWasteRecord(
      {
        wasteType,
        quantityKg: qtyNum,
        moisturePercent: Number(moisturePercent) || 12,
        recommendedReuse: result.recommendedReuse,
        estimatedValueBdt: result.estimatedValueBdt,
        waterUsedLiters: waterNum,
        fibreOutputKg: fibreNum,
        dieselOrPowerKwh: Number(powerKwh) || 0,
        estimatedCo2Kg: result.estimatedCo2Kg,
      },
      user?.id,
      photos.map((p) => p.url),
    );
    await queryClient.invalidateQueries({ queryKey: ['waste-records'] });
    showToast(
      user
        ? 'Waste & sustainability log saved to Supabase'
        : 'Waste log saved locally (sign in to save to cloud)',
    );
  };

  const chartData = records.slice(0, 6).map((r) => ({
    name: WASTE_LABELS[r.wasteType].split(' ')[0],
    valueBdt: r.estimatedValueBdt,
    co2Kg: r.estimatedCo2Kg,
  }));

  const totalRecoveredBdt = records.reduce((s, r) => s + r.estimatedValueBdt, 0);
  const totalCo2 = records.reduce((s, r) => s + r.estimatedCo2Kg, 0).toFixed(1);
  const waterIntensity = fibreNum > 0 ? Number((waterNum / fibreNum).toFixed(1)) : 0;
  const utilizationRate =
    qtyNum + fibreNum > 0 ? Math.min(95, Math.max(55, Math.round((qtyNum / (qtyNum + 45)) * 100))) : 80;
  const approxTreesSaved = Number(((qtyNum * 0.0045)).toFixed(1));
  const waterSavedVsConventional = Math.max(0, Math.round(fibreNum * 18 - waterNum));

  return (
    <DashboardLayout
      title="Waste & Sustainability"
      subtitle="Classify jute by-products, estimate circular reuse value, track water efficiency, and monitor CO₂e footprint."
      icon={Recycle}
      badge={<DataLabel type="Indicative" size="lg" />}
    >
      <div className="space-y-8">
        {/* KPI Summary */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="card-surface p-5">
            <p className="text-xs font-semibold text-[#555F59]">Logged Recoverable Value</p>
            <p className="mt-1 text-2xl font-extrabold text-[#1F6B45]">
              {formatCurrencyBdt(totalRecoveredBdt, lang)}
            </p>
          </div>
          <div className="card-surface p-5">
            <p className="text-xs font-semibold text-[#555F59]">Recorded Waste Lots</p>
            <p className="mt-1 text-2xl font-extrabold text-[#12372A]">{records.length}</p>
          </div>
          <div className="card-surface p-5">
            <p className="text-xs font-semibold text-[#555F59]">Cumulative Est. Emissions</p>
            <p className="mt-1 text-2xl font-extrabold text-[#8A5300]">{totalCo2} kg CO₂e</p>
          </div>
        </div>

        {/* Inputs + Analysis Results (Image 3 layout) */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="card-surface space-y-4 p-6 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#12372A]">
                <Leaf className="h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
                Enter Waste Information
              </h2>
              <DataLabel type="Simulated" />
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <Select
                label="Waste classification"
                value={wasteType}
                onChange={(e) => setWasteType(e.target.value as WasteRecord['wasteType'])}
              >
                {Object.entries(WASTE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
              <Input
                label="Waste quantity (kg)"
                type="number"
                min={1}
                value={quantityKg}
                onChange={(e) => setQuantityKg(e.target.value)}
              />
              <Input
                label="Waste moisture (%)"
                type="number"
                step="0.5"
                value={moisturePercent}
                onChange={(e) => setMoisturePercent(e.target.value)}
              />
              <Input
                label="Water used in batch (L)"
                type="number"
                value={waterUsedLiters}
                onChange={(e) => setWaterUsedLiters(e.target.value)}
              />
              <Input
                label="Clean fibre output (kg)"
                type="number"
                value={fibreOutputKg}
                onChange={(e) => setFibreOutputKg(e.target.value)}
              />
              <Input
                label="Energy / pump & mill (kWh eq.)"
                type="number"
                value={powerKwh}
                onChange={(e) => setPowerKwh(e.target.value)}
              />
            </div>

            <ImageUploader
              label="Optional waste photo for classification record"
              images={photos}
              onChange={setPhotos}
              maxImages={2}
            />

            <Button variant="dark" onClick={() => void handleSave()} className="w-full">
              Log Waste & Sustainability Entry
            </Button>
          </div>

          <div className="card-surface space-y-4 p-6 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#12372A]">
                <Recycle className="h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
                Analysis Results
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F1E8] px-3 py-1 text-xs font-extrabold text-[#12372A]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />
                Analysis Complete
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#E5E0D5] bg-[#E3F1E8]/45 p-4">
                <p className="text-xs font-bold text-[#1F6B45]">Waste Reuse Recommendation</p>
                <p className="mt-1.5 text-sm font-extrabold text-[#12372A]">
                  {WASTE_LABELS[wasteType]}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#313A34]">
                  {result.recommendedReuse}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E5E0D5] bg-[#FBF9F4] p-4">
                <p className="text-xs font-bold text-[#555F59]">Estimated Waste Value</p>
                <p className="mt-2 text-2xl font-extrabold text-[#1F6B45]">
                  {formatCurrencyBdt(result.estimatedValueBdt, lang)}
                </p>
                <p className="mt-1 text-xs text-[#555F59]">
                  Approx. market recovery value for {qtyNum} kg
                </p>
              </div>

              <div className="rounded-2xl border border-[#E5E0D5] bg-[#FBF9F4] p-4">
                <p className="text-xs font-bold text-[#555F59]">Carbon Footprint</p>
                <p className="mt-2 flex items-center gap-1.5 text-2xl font-extrabold text-[#12372A]">
                  <Flame className="h-5 w-5 text-[#8A5300]" aria-hidden="true" />
                  {result.estimatedCo2Kg} kg CO₂e
                </p>
                <p className="mt-1 text-xs text-[#555F59]">From pump & processing energy</p>
              </div>

              <div className="rounded-2xl border border-[#E5E0D5] bg-[#FBF9F4] p-4">
                <p className="text-xs font-bold text-[#555F59]">Water Efficiency</p>
                <p className="mt-2 flex items-center gap-1.5 text-2xl font-extrabold text-[#12372A]">
                  <Droplets className="h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
                  {fibreNum > 0 ? `${waterIntensity} L/kg` : '—'}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#1F6B45]">
                  {waterIntensity > 0 && waterIntensity <= 12
                    ? 'Good water conservation'
                    : 'Target ≤ 12 L/kg via ribbon retting'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Middle 3-Card Insights Row (Image 3) */}
        <section className="grid gap-6 md:grid-cols-3">
          <div className="card-surface flex flex-col items-center justify-between p-5 text-center">
            <h3 className="self-start text-base font-extrabold text-[#12372A]">
              Waste Utilization Rate
            </h3>
            <div className="my-3">
              <CircularRing
                value={utilizationRate}
                size={120}
                strokeWidth={11}
                sublabel="Reused"
              />
            </div>
            <div className="flex w-full items-center gap-2 rounded-xl bg-[#F6EBD3]/65 px-3 py-2 text-left text-xs text-[#12372A]">
              <Lightbulb className="h-4 w-4 shrink-0 text-[#8A5300]" aria-hidden="true" />
              <span>By-product recovery turns jute sticks & caddies into extra farm income.</span>
            </div>
          </div>

          <div className="card-surface flex flex-col justify-between p-5">
            <h3 className="text-base font-extrabold text-[#12372A]">Sustainability Impact</h3>
            <div className="my-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#FBF9F4] p-3">
                <Trees className="mx-auto h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
                <p className="mt-1.5 text-lg font-extrabold text-[#12372A]">≈ {approxTreesSaved}</p>
                <p className="text-[11px] text-[#555F59]">Timber Eq. Saved</p>
              </div>
              <div className="rounded-xl bg-[#FBF9F4] p-3">
                <Droplets className="mx-auto h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
                <p className="mt-1.5 text-lg font-extrabold text-[#12372A]">
                  {waterSavedVsConventional} L
                </p>
                <p className="text-[11px] text-[#555F59]">Water Saved</p>
              </div>
              <div className="rounded-xl bg-[#FBF9F4] p-3">
                <Flame className="mx-auto h-5 w-5 text-[#8A5300]" aria-hidden="true" />
                <p className="mt-1.5 text-lg font-extrabold text-[#12372A]">
                  {result.estimatedCo2Kg} kg
                </p>
                <p className="text-[11px] text-[#555F59]">Lot CO₂e</p>
              </div>
            </div>
            <div className="rounded-xl bg-[#E3F1E8] px-3 py-2 text-center text-xs font-bold text-[#12372A]">
              Small steps on every jute lot build cleaner rivers & higher returns.
            </div>
          </div>

          <div className="card-surface flex flex-col justify-between p-5">
            <h3 className="text-base font-extrabold text-[#12372A]">Recommendations & Tips</h3>
            <ul className="my-3 space-y-2 text-xs text-[#313A34]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1F6B45]" />
                <span>Dry jute sticks below 12% moisture for particle board or biochar sales.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1F6B45]" />
                <span>Compost retting sludge as organic fertilizer after aerobic curing.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1F6B45]" />
                <span>Bundle short caddies separately for geotextile and handmade paper buyers.</span>
              </li>
            </ul>
            <Link to="/guides">
              <Button variant="secondary" className="w-full">
                <BookOpen className="h-4 w-4" />
                View Sustainability Guides
              </Button>
            </Link>
          </div>
        </section>

        {/* Resource Efficiency Chart & History */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="card-surface p-5 lg:col-span-5">
            <h2 className="mb-3 text-lg font-extrabold text-[#12372A]">
              Recoverable Value by Waste Lot (BDT)
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D5" />
                  <XAxis dataKey="name" stroke="#12372A" fontSize={12} />
                  <YAxis stroke="#12372A" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="valueBdt" fill="#1F6B45" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-7">
            <ResponsiveTable<WasteRecord>
              data={records}
              rowKey={(r) => r.id}
              columns={[
                {
                  key: 'type',
                  header: 'Waste Type',
                  render: (r) => (
                    <div>
                      <strong className="text-[#12372A]">{WASTE_LABELS[r.wasteType]}</strong>
                      <p className="text-xs text-[#555F59]">{formatDate(r.createdAt, lang)}</p>
                    </div>
                  ),
                },
                { key: 'qty', header: 'Qty', render: (r) => `${r.quantityKg} kg` },
                {
                  key: 'val',
                  header: 'Est. Value',
                  render: (r) => (
                    <strong className="text-[#1F6B45]">
                      {formatCurrencyBdt(r.estimatedValueBdt, lang)}
                    </strong>
                  ),
                },
                { key: 'co2', header: 'CO₂e', render: (r) => `${r.estimatedCo2Kg} kg` },
                { key: 'reuse', header: 'Reuse', render: (r) => r.recommendedReuse },
              ]}
            />
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
