import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { CheckCircle2, Lightbulb, Plus, ShieldCheck, TrendingUp, Truck } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { tradingService } from '../../services/tradingService';
import { adminService } from '../../services/adminService';
import { JUTE_DISTRICTS, JUTE_GRADES, formatCurrencyBdt, formatDistrict, formatVariety } from '../../utils/format';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { BatchCard } from '../../components/ui/Cards';
import { Select } from '../../components/ui/FormFields';
import { Button } from '../../components/ui/Button';
import { DataLabel } from '../../components/ui/Badge';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/DataStates';
import type { JuteVariety } from '../../types';

export function TradingListPage() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';

  const [district, setDistrict] = useState('All');
  const [variety, setVariety] = useState<JuteVariety | 'All'>('All');
  const [grade, setGrade] = useState('All');
  const [gradeSource, setGradeSource] = useState('All');

  const { data: batches = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['batches', district, variety, grade, gradeSource],
    queryFn: () =>
      tradingService.listBatches({ district, variety, grade, gradeSource }),
  });

  const { data: marketPrices = [] } = useQuery({
    queryKey: ['trading-overview-prices'],
    queryFn: () => adminService.listPrices(),
  });

  const avgPrice =
    marketPrices.length > 0
      ? Math.round(
          marketPrices.reduce((sum, p) => sum + p.pricePerMaundBdt, 0) / marketPrices.length,
        )
      : 3150;
  const minPrice =
    marketPrices.length > 0
      ? Math.min(...marketPrices.map((p) => p.pricePerMaundBdt))
      : 2950;
  const maxPrice =
    marketPrices.length > 0
      ? Math.max(...marketPrices.map((p) => p.pricePerMaundBdt))
      : 3420;
  const totalVolume = batches.reduce((sum, b) => sum + b.quantity, 0);

  const trendData =
    marketPrices.length > 0
      ? marketPrices
          .slice(0, 6)
          .reverse()
          .map((p) => ({
            label: p.district.slice(0, 3),
            price: p.pricePerMaundBdt,
          }))
      : [
          { label: 'Far', price: 3080 },
          { label: 'Jam', price: 3120 },
          { label: 'Tan', price: 3190 },
          { label: 'Raj', price: 3150 },
        ];

  return (
    <DashboardLayout showHeroBanner={false} hidePageHeader>
      <div className="space-y-6">
      {/* Top Soft-Sage Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#1F6B45]/20 bg-gradient-to-r from-[#E3F1E8] via-[#EDF6EF] to-[#F6EBD3]/75 p-6 shadow-xs">
        <img
          src="/images/jute/jute-fibre.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-64 object-cover opacity-30 [mask-image:linear-gradient(to_left,black,transparent)] md:block"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#12372A] text-[#CDE649]">
              <Truck className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-[#12372A] sm:text-3xl">
                {t('trading.title')}
              </h1>
              <p className="mt-1 text-sm text-[#313A34]">{t('trading.subtitle')}</p>
              <div className="mt-2.5 flex flex-wrap gap-3 text-xs font-bold text-[#12372A]">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#1F6B45]" />
                  {isBn ? 'পাসপোর্টযুক্ত ব্যাচ' : 'Passport-Linked Batches'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#1F6B45]" />
                  {isBn ? 'সরাসরি চাষি-থেকে-মিল প্রস্তাব' : 'Direct Farmer-to-Mill Offers'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#1F6B45]" />
                  {isBn ? 'সুরক্ষিত ফোন নম্বর উন্মুক্তকরণ' : 'Protected Phone Reveal'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link to="/trading/intelligence">
              <Button variant="secondary">
                {isBn ? 'স্মার্ট ক্রেতা ও রপ্তানি টুলস' : 'Smart Buyer & Export Tools'}
              </Button>
            </Link>
            {user?.role === 'farmer' && (
              <Link to="/trading/new">
                <Button variant="dark">
                  <Plus className="h-4 w-4" />
                  {t('trading.publishBatch')}
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Market Overview + Price Trend Sparkline */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="card-surface grid items-center gap-4 p-5 sm:grid-cols-3 lg:col-span-8">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
              <span className="text-xs font-bold text-[#555F59]">
                {isBn ? 'গড় আঞ্চলিক দর' : 'Avg Regional Price'}
              </span>
            </div>
            <p className="mt-1 text-2xl font-extrabold text-[#12372A]">
              {formatCurrencyBdt(avgPrice, lang)}{' '}
              <span className="text-xs font-semibold text-[#555F59]">
                {isBn ? '/ মণ' : '/ maund'}
              </span>
            </p>
            <DataLabel type="Indicative" />
          </div>
          <div>
            <span className="text-xs font-bold text-[#555F59]">
              {isBn ? 'বাজার সীমা (টাকা / মণ)' : 'Market Range (BDT / Maund)'}
            </span>
            <p className="mt-1 text-lg font-extrabold text-[#1F6B45]">
              {formatCurrencyBdt(minPrice, lang)} – {formatCurrencyBdt(maxPrice, lang)}
            </p>
            <p className="text-xs text-[#555F59]">
              {isBn
                ? `${marketPrices.length || 4}টি জেলার তথ্যের ভিত্তিতে`
                : `Across ${marketPrices.length || 4} district logs`}
            </p>
          </div>
          <div>
            <span className="text-xs font-bold text-[#555F59]">
              {isBn ? 'সক্রিয় তালিকাভুক্ত পরিমাণ' : 'Active Listed Volume'}
            </span>
            <p className="mt-1 text-lg font-extrabold text-[#12372A]">
              {isBn
                ? `${batches.length}টি ব্যাচ (${totalVolume} একক)`
                : `${batches.length} batches (${totalVolume} units)`}
            </p>
            <p className="text-xs text-[#555F59]">
              {isBn ? 'সরাসরি দরদামের জন্য প্রস্তুত' : 'Ready for direct negotiation'}
            </p>
          </div>
        </div>

        <div className="card-surface flex items-center justify-between gap-3 p-4 lg:col-span-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-[#12372A]">
              {isBn ? 'জেলাভিত্তিক দরের ধারা' : 'District Price Pulse'}
            </p>
            <p className="text-[11px] text-[#555F59]">
              {isBn ? 'প্রতি মণ (৪০ কেজি) টাকা' : 'BDT per Maund (40 kg)'}
            </p>
            <div className="mt-1 h-16 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <XAxis dataKey="label" hide />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="price"
                    stroke="#1F6B45"
                    fill="#E3F1E8"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="hidden rounded-xl bg-[#E3F1E8] p-3 text-center sm:block">
            <ShieldCheck className="mx-auto h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
            <p className="mt-1 text-[10px] font-bold text-[#12372A]">
              {isBn ? 'যাচাইকৃত প্রবাহ' : 'Verified Flow'}
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card-surface grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          label={t('quality.district')}
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
        >
          <option value="All">{t('common.all')}</option>
          {JUTE_DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {formatDistrict(d, lang)}
            </option>
          ))}
        </Select>

        <Select
          label={t('trading.variety')}
          value={variety}
          onChange={(e) => setVariety(e.target.value as JuteVariety | 'All')}
        >
          <option value="All">{t('common.all')}</option>
          <option value="Tossa">{formatVariety('Tossa', lang)}</option>
          <option value="White/Deshi">{formatVariety('White/Deshi', lang)}</option>
        </Select>

        <Select
          label={isBn ? 'গ্রেড' : 'Grade'}
          value={grade}
          onChange={(e) => setGrade(e.target.value)}
        >
          <option value="All">{t('common.all')}</option>
          {JUTE_GRADES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </Select>

        <Select
          label={isBn ? 'গ্রেডের উৎস' : 'Grade source'}
          value={gradeSource}
          onChange={(e) => setGradeSource(e.target.value)}
        >
          <option value="All">{t('common.all')}</option>
          <option value="Expert confirmed">{t('common.expertConfirmed')}</option>
          <option value="Simulated">{t('common.simulated')}</option>
          <option value="Unavailable">{isBn ? 'উপলব্ধ নয়' : 'Unavailable'}</option>
        </Select>
      </div>

      {/* Listings */}
      {isLoading ? (
        <Skeleton rows={3} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : batches.length === 0 ? (
        <EmptyState
          title={
            isBn
              ? 'আপনার ফিল্টার অনুযায়ী কোনো কাঁচা পাটের ব্যাচ পাওয়া যায়নি'
              : 'No raw-jute batches match your filters'
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {batches.map((b) => (
            <BatchCard key={b.id} batch={b} />
          ))}
        </div>
      )}

      {/* Trading Tips & Trust Strip */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card-surface flex items-start gap-3 bg-[#FBF9F4] p-4 text-xs">
          <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-[#8A5300]" aria-hidden="true" />
          <div>
            <p className="font-extrabold text-[#12372A]">
              {isBn ? 'ক্রেতা ও মিলের জন্য বাণিজ্য পরামর্শ' : 'Trading Tips for Buyers & Mills'}
            </p>
            <p className="mt-1 text-[#4A534D]">
              {isBn
                ? 'সংযুক্ত মান পাসপোর্ট পরীক্ষা করুন, বাজার তথ্যে জেলাভিত্তিক মণপ্রতি দর তুলনা করুন এবং বাল্ক পরিবহনের আগে আর্দ্রতা (≤১৪%) নিশ্চিত করুন।'
                : 'Check linked Quality Passports, compare district maund rates in Market Insights, and verify moisture (≤14%) before confirming bulk transport.'}
            </p>
          </div>
        </div>
        <div className="card-surface flex items-center justify-between gap-3 bg-[#0B2B20] p-4 text-xs text-white">
          <div>
            <p className="font-extrabold text-[#E6FF66]">
              {isBn ? 'বুদ্ধিমত্তার সাথে বাণিজ্য করুন, ভালো ফলন গড়ুন।' : 'Trade Smart. Grow Better.'}
            </p>
            <p className="mt-0.5 text-white">
              {isBn
                ? 'গ্রেড তুলনা বা জাগ দেওয়ার মানদণ্ড বুঝতে সাহায্য দরকার? পাটসাথী নির্দেশিকা ও জেমিনি সহায়কের সাহায্য নিন।'
                : 'Need help comparing grades or retting standards? Ask PatShathi Guides & Gemini Helper.'}
            </p>
          </div>
          <Link to="/guides" className="shrink-0">
            <Button variant="lime">{isBn ? 'নির্দেশিকা খুলুন' : 'Open Guides'}</Button>
          </Link>
        </div>
      </div>
      </div>
    </DashboardLayout>
  );
}
