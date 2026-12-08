import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckSquare, Handshake, Layers, ShieldCheck, TrendingUp } from 'lucide-react';
import { tradingService } from '../../services/tradingService';
import { adminService } from '../../services/adminService';
import { intelligenceService } from '../../services/intelligenceService';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { JUTE_DISTRICTS, formatCurrencyBdt } from '../../utils/format';
import { Input, Select } from '../../components/ui/FormFields';
import { DataLabel, StatusBadge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/DataStates';
import type { JuteVariety } from '../../types';

const EXPORT_CHECKS = [
  {
    en: 'Moisture verified below export ceiling (≤ 14%)',
    bn: 'রপ্তানি সীমার নিচে আর্দ্রতা যাচাইকৃত (≤ ১৪%)',
  },
  {
    en: 'Expert-confirmed Quality Passport attached to lot',
    bn: 'লটের সাথে বিশেষজ্ঞ নিশ্চিত মান পাসপোর্ট সংযুক্ত',
  },
  {
    en: 'Uniform bale pressing, weight marking & lot tags complete',
    bn: 'সুষম বেল বাঁধাই, ওজন চিহ্নিতকরণ ও লট ট্যাগ সম্পন্ন',
  },
  {
    en: 'Phytosanitary & origin documentation prepared',
    bn: 'ফাইটোস্যানিটারি ও উৎস সনদপত্র প্রস্তুত',
  },
  {
    en: 'Buyer contract / LC specification sheet signed off',
    bn: 'ক্রেতার চুক্তিপত্র / এলসি স্পেসিফিকেশন শিট স্বাক্ষরিত',
  },
];

export function TradingIntelligencePage() {
  const { i18n, t } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';

  const { data: batches = [], isLoading } = useQuery({
    queryKey: ['trading-intel-batches'],
    queryFn: () => tradingService.listBatches(),
  });

  const { data: prices = [] } = useQuery({
    queryKey: ['trading-intel-prices'],
    queryFn: () => adminService.listPrices(),
  });

  // Smart Buyer Matching
  const [matchVariety, setMatchVariety] = useState<JuteVariety | 'All'>('Tossa');
  const [matchDistrict, setMatchDistrict] = useState('All');
  const [matchMaxPrice, setMatchMaxPrice] = useState('3500');

  // Price Negotiation Assistant
  const [negBatchId, setNegBatchId] = useState('');

  // Bulk Purchase Planner
  const [bulkTargetMaund, setBulkTargetMaund] = useState('50');

  // Export Readiness Checker
  const [checkedExport, setCheckedExport] = useState<number[]>([0, 1]);

  const matchedBatches = batches
    .filter((b) => (matchVariety === 'All' ? true : b.variety === matchVariety))
    .filter((b) => (matchDistrict === 'All' ? true : b.district === matchDistrict))
    .filter((b) => b.expectedPriceBdt <= (Number(matchMaxPrice) || 99999));

  const selectedNegBatch = batches.find((b) => b.id === negBatchId) ?? batches[0];
  const negotiation = selectedNegBatch
    ? intelligenceService.getNegotiationRange(
        selectedNegBatch.expectedPriceBdt,
        selectedNegBatch.district,
        selectedNegBatch.variety,
        prices,
      )
    : null;

  // Bulk Purchase Planner allocation
  let remainingNeed = Math.max(1, Number(bulkTargetMaund) || 1);
  const bulkPlan: Array<{ batchCode: string; allocated: number; unit: string; costBdt: number }> = [];
  for (const b of batches) {
    if (remainingNeed <= 0) break;
    const take = Math.min(remainingNeed, b.quantity);
    if (take > 0) {
      bulkPlan.push({
        batchCode: b.batchCode,
        allocated: take,
        unit: b.unit,
        costBdt: take * b.expectedPriceBdt,
      });
      remainingNeed -= take;
    }
  }
  const bulkTotalCost = bulkPlan.reduce((s, p) => s + p.costBdt, 0);

  // Demand Forecasting from historical prices
  const baseDemand = Math.max(120, prices.length * 40);
  const demandData = [
    { month: isBn ? 'ডিসেম্বর' : 'Dec', tossaMaund: baseDemand, deshiMaund: Math.round(baseDemand * 0.72) },
    {
      month: isBn ? 'জানুয়ারি' : 'Jan',
      tossaMaund: Math.round(baseDemand * 1.12),
      deshiMaund: Math.round(baseDemand * 0.8),
    },
    {
      month: isBn ? 'ফেব্রুয়ারি' : 'Feb',
      tossaMaund: Math.round(baseDemand * 1.18),
      deshiMaund: Math.round(baseDemand * 0.85),
    },
    {
      month: isBn ? 'মার্চ' : 'Mar',
      tossaMaund: Math.round(baseDemand * 1.05),
      deshiMaund: Math.round(baseDemand * 0.78),
    },
  ];

  const readinessPercent = Math.round((checkedExport.length / EXPORT_CHECKS.length) * 100);

  return (
    <DashboardLayout
      title={
        isBn
          ? 'ক্রেতা ম্যাচিং, দরদাম সহায়ক, বাল্ক পরিকল্পনা ও রপ্তানি প্রস্তুতি'
          : 'Buyer Matching, Negotiation, Bulk Planning & Export Readiness'
      }
      subtitle={
        isBn
          ? 'ক্রেতার চাহিদা অনুযায়ী ব্যাচ মিলান, সূচক দরদাম সীমা দেখুন, সরবরাহকারী লট একত্রিত করুন এবং রপ্তানি প্রস্তুতি যাচাই করুন।'
          : 'Match buyer requirements, calculate indicative negotiation bands, combine supplier lots, forecast demand, and verify export readiness.'
      }
      icon={TrendingUp}
      badge={<DataLabel type="Indicative" size="lg" />}
    >
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#CDE649] px-3 py-1 text-xs font-extrabold text-[#12372A]">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            {isBn ? 'উন্নত বাজার ও বাণিজ্য সরঞ্জাম' : 'Advanced Market & Trading Tools'}
          </span>
          <DataLabel type="Indicative" size="lg" />
        </div>

        {isLoading ? (
          <Skeleton rows={3} />
        ) : (
          <>
            {/* 1. Smart Buyer Matching + 2. Price Negotiation Assistant */}
            <section className="grid gap-6 lg:grid-cols-12">
              <div className="card-surface space-y-4 p-6 lg:col-span-7">
                <h2 className="text-lg font-extrabold text-[#12372A]">
                  {isBn ? 'স্মার্ট ক্রেতা ম্যাচিং' : 'Smart Buyer Matching'}
                </h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Select
                    label={t('trading.variety')}
                    value={matchVariety}
                    onChange={(e) => setMatchVariety(e.target.value as JuteVariety | 'All')}
                  >
                    <option value="All">{t('common.all')}</option>
                    <option value="Tossa">Tossa</option>
                    <option value="White/Deshi">White/Deshi</option>
                  </Select>
                  <Select
                    label={t('quality.district')}
                    value={matchDistrict}
                    onChange={(e) => setMatchDistrict(e.target.value)}
                  >
                    <option value="All">{t('common.all')}</option>
                    {JUTE_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </Select>
                  <Input
                    label={isBn ? 'সর্বোচ্চ দর (টাকা)' : 'Max price (BDT)'}
                    type="number"
                    value={matchMaxPrice}
                    onChange={(e) => setMatchMaxPrice(e.target.value)}
                  />
                </div>

                <div className="space-y-3">
                  {matchedBatches.length === 0 ? (
                    <p className="rounded-xl bg-[#FBF9F4] p-4 text-xs text-[#555F59]">
                      {isBn
                        ? 'এই ক্রেতা শর্তের সাথে কোনো ব্যাচ মেলেনি।'
                        : 'No batches match these buyer constraints.'}
                    </p>
                  ) : (
                    matchedBatches.map((b) => (
                      <Link
                        key={b.id}
                        to={`/trading/${b.id}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] p-3.5 hover:bg-[#E3F1E8]/50"
                      >
                        <div>
                          <strong className="text-sm text-[#12372A]">
                            {b.batchCode} — {b.variety} ({b.quantity} {b.unit})
                          </strong>
                          <p className="text-xs text-[#555F59]">
                            {b.district} • {b.gradeLabel ?? (isBn ? 'অমূল্যায়িত' : 'Unassessed')}
                          </p>
                        </div>
                        <span className="text-sm font-extrabold text-[#1F6B45]">
                          {formatCurrencyBdt(b.expectedPriceBdt, lang)} / {b.unit}
                        </span>
                      </Link>
                    ))
                  )}
                </div>
              </div>

              <div
              className="card-surface space-y-4 p-6 text-white shadow-lg lg:col-span-5"
              style={{ backgroundColor: '#12372A', borderColor: '#1F6B45', color: '#FFFFFF' }}
            >
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
                    <Handshake className="h-5 w-5 text-[#CDE649]" aria-hidden="true" />
                    {isBn ? 'দরদাম সহায়ক' : 'Price Negotiation Assistant'}
                  </h2>
                  <DataLabel type="Indicative" />
                </div>

                {batches.length > 0 && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#CDE649]">
                      {isBn ? 'ব্যাচ নির্বাচন করুন' : 'Select listing'}
                    </label>
                    <select
                      value={selectedNegBatch?.id ?? ''}
                      onChange={(e) => setNegBatchId(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl bg-white px-3 text-sm font-semibold text-[#12372A]"
                    >
                      {batches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.batchCode} ({b.district} • {formatCurrencyBdt(b.expectedPriceBdt, lang)})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {negotiation && selectedNegBatch && (
                  <div className="space-y-3 rounded-xl border border-white/10 bg-white/10 p-4 text-sm text-white">
                    <div className="flex justify-between">
                      <span className="text-[#E3F1E8]">
                        {isBn ? 'বিক্রেতার প্রত্যাশিত দর' : 'Seller Expected'}
                      </span>
                      <strong>{formatCurrencyBdt(selectedNegBatch.expectedPriceBdt, lang)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#E3F1E8]">
                        {isBn ? 'আঞ্চলিক বাজার গড়' : 'Regional Market Avg'}
                      </span>
                      <strong>{formatCurrencyBdt(negotiation.regionalAvgBdt, lang)}</strong>
                    </div>
                    <div className="border-t border-white/15 pt-3">
                      <p className="text-xs font-bold uppercase text-[#CDE649]">
                        {isBn ? 'সূচক দরদাম সীমা' : 'Indicative Negotiation Range'}
                      </p>
                      <p className="mt-1 text-2xl font-extrabold text-white">
                        {formatCurrencyBdt(negotiation.suggestedMinBdt, lang)} –{' '}
                        {formatCurrencyBdt(negotiation.suggestedMaxBdt, lang)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* 3. Bulk Purchase Planner & 4. Demand Forecasting */}
            <section className="grid gap-6 lg:grid-cols-12">
              <div className="card-surface space-y-4 p-6 lg:col-span-5">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#12372A]">
                  <Layers className="h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
                  {isBn ? 'বাল্ক ক্রয় পরিকল্পনাকারী' : 'Bulk Purchase Planner'}
                </h2>
                <Input
                  label={isBn ? 'ক্রেতার লক্ষ্য অর্ডার (মণ)' : 'Target buyer order (maund)'}
                  type="number"
                  min={1}
                  value={bulkTargetMaund}
                  onChange={(e) => setBulkTargetMaund(e.target.value)}
                />
                <div className="space-y-2">
                  {bulkPlan.map((item) => (
                    <div
                      key={item.batchCode}
                      className="flex items-center justify-between rounded-xl border border-[#E5E0D5] p-3 text-xs"
                    >
                      <span>
                        <strong>{item.batchCode}</strong> — {item.allocated} {item.unit}
                      </span>
                      <strong>{formatCurrencyBdt(item.costBdt, lang)}</strong>
                    </div>
                  ))}
                </div>
                <div className="rounded-xl bg-[#E3F1E8] p-3.5 text-xs">
                  <p className="font-bold text-[#12372A]">
                    {isBn ? 'পরিকল্পিত মোট মূল্য:' : 'Planned Total:'}{' '}
                    {formatCurrencyBdt(bulkTotalCost, lang)}
                  </p>
                  {remainingNeed > 0 && (
                    <p className="mt-1 font-semibold text-[#8A5300]">
                      {isBn
                        ? `নতুন সরবরাহকারীর ব্যাচ থেকে আরও ${remainingNeed} মণ প্রয়োজন।`
                        : `Additional ${remainingNeed} maund needed from new supplier batches.`}
                    </p>
                  )}
                </div>
              </div>

              <div className="card-surface p-6 lg:col-span-7">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-[#12372A]">
                    {isBn ? 'চাহিদা পূর্বাভাস (সূচক পরিমাণ)' : 'Demand Forecasting (Indicative Volume)'}
                  </h2>
                  <DataLabel type="Indicative" />
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={demandData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D5" />
                      <XAxis dataKey="month" stroke="#12372A" fontSize={12} />
                      <YAxis stroke="#12372A" fontSize={12} />
                      <Tooltip />
                      <Bar
                        dataKey="tossaMaund"
                        name={isBn ? 'তোষা (মণ)' : 'Tossa (maund)'}
                        fill="#1F6B45"
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        dataKey="deshiMaund"
                        name={isBn ? 'সাদা/দেশি (মণ)' : 'White/Deshi (maund)'}
                        fill="#C8962E"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>

            {/* 5. Export Readiness Checker */}
            <section className="card-surface space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#12372A]">
                  <CheckSquare className="h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
                  {isBn ? 'রপ্তানি প্রস্তুতি যাচাইকারী' : 'Export Readiness Checker'}
                </h2>
                <StatusBadge
                  status={readinessPercent === 100 ? 'approved' : 'pending'}
                  label={isBn ? `${readinessPercent}% প্রস্তুত` : `${readinessPercent}% Ready`}
                />
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {EXPORT_CHECKS.map((item, idx) => {
                  const checked = checkedExport.includes(idx);
                  return (
                    <label
                      key={item.en}
                      className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm font-medium ${
                        checked
                          ? 'border-[#1F6B45] bg-[#E3F1E8]/60 text-[#12372A]'
                          : 'border-[#E5E0D5] bg-white text-[#4A534D]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setCheckedExport((prev) =>
                            prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx],
                          )
                        }
                        className="h-4 w-4 accent-[#1F6B45]"
                      />
                      <span>{item[lang]}</span>
                    </label>
                  );
                })}
              </div>

              <p className="flex items-center gap-1.5 text-xs text-[#555F59]">
                <ShieldCheck className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
                {isBn
                  ? 'সরকারি রপ্তানি পরিদর্শনের পাশাপাশি ক্রেতা ও রপ্তানিকারকদের প্রস্তুতিতে এই তালিকা সহায়তা করে।'
                  : 'Checklist aids buyer & exporter preparation alongside official export inspections.'}
              </p>
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
