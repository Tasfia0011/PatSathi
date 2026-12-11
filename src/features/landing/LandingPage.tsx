import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Factory,
  Leaf,
  Recycle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Waves,
} from "lucide-react";
import { productsService } from "../../services/marketService";
import { ProductCard } from "../../components/ui/Cards";
import { Skeleton } from "../../components/ui/DataStates";
import { DataLabel } from "../../components/ui/Badge";

const ECOSYSTEM_MEMBERS = [
  {
    id: "m1",
    name: "Rahim Uddin",
    nameBn: "রহিম উদ্দিন",
    roleKey: "landing.teamFarmerRole",
    image: "/images/jute/farmer-portrait.jpg",
    to: "/quality/new",
    ctaKey: "landing.teamFarmerCta",
  },
  {
    id: "m2",
    name: "Tangail Golden Craft",
    nameBn: "টাঙ্গাইল গোল্ডেন ক্রাফট",
    roleKey: "landing.teamSellerRole",
    image: "/images/jute/jute-products.jpg",
    to: "/marketplace",
    ctaKey: "landing.teamSellerCta",
  },
  {
    id: "m3",
    name: "Dr. Selina Akter",
    nameBn: "ড. সেলিনা আক্তার",
    roleKey: "landing.teamGraderRole",
    image: "/images/jute/jute-fibre.jpg",
    to: "/quality",
    ctaKey: "landing.teamGraderCta",
  },
  {
    id: "m4",
    name: "Kamal Hossain",
    nameBn: "কামাল হোসেন",
    roleKey: "landing.teamTraderRole",
    image: "/images/jute/jute-drying.jpg",
    to: "/trading",
    ctaKey: "landing.teamTraderCta",
  },
];

const FAQ_ITEMS = [
  { num: "01", qKey: "landing.faq1Question", aKey: "landing.faq1Answer" },
  { num: "02", qKey: "landing.faq2Question", aKey: "landing.faq2Answer" },
  { num: "03", qKey: "landing.faq3Question", aKey: "landing.faq3Answer" },
  { num: "04", qKey: "landing.faq4Question", aKey: "landing.faq4Answer" },
];

export function LandingPage() {
  const { t, i18n } = useTranslation();
  const [activeTeamIdx, setActiveTeamIdx] = useState(1);
  const [openFaqIdx, setOpenFaqIdx] = useState(3);

  const { data: featuredProducts = [], isLoading } = useQuery({
    queryKey: ["landing-products"],
    queryFn: async () => {
      const all = await productsService.list({ featuredOnly: true });
      return all.slice(0, 3);
    },
  });

  const visibleMembers = [
    ECOSYSTEM_MEMBERS[
      (activeTeamIdx - 1 + ECOSYSTEM_MEMBERS.length) % ECOSYSTEM_MEMBERS.length
    ],
    ECOSYSTEM_MEMBERS[activeTeamIdx % ECOSYSTEM_MEMBERS.length],
    ECOSYSTEM_MEMBERS[(activeTeamIdx + 1) % ECOSYSTEM_MEMBERS.length],
  ];

  return (
    <div className="bg-[#FBF9F4]">
      {/* 1. Reference Full-Bleed Atmospheric Jute Hero */}
      <section className="relative overflow-hidden bg-[#12372A] text-white">
        <img
          src="/images/jute/hero-field.jpg"
          alt="Bangladeshi golden and green jute field ready for harvest"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        {/* Left-to-right dark forest green gradient scrim matching reference */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#12372A]/95 via-[#12372A]/75 to-[#12372A]/25"
          aria-hidden="true"
        />

        {/* Flowing lime-green organic ribbon curve across hero */}
        <svg
          viewBox="0 0 1440 520"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
          aria-hidden="true"
        >
          <path
            d="M-40 510 C 260 440, 310 210, 490 270 C 660 325, 760 120, 1080 180 C 1280 215, 1380 80, 1480 20"
            fill="none"
            stroke="#CDE649"
            strokeWidth="12"
            strokeLinecap="round"
          />
        </svg>

        {/* Bottom subtle oversized display watermark matching reference */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 select-none overflow-hidden text-center text-[54px] font-black uppercase leading-none tracking-[0.12em] text-white/15 sm:text-[96px] lg:text-[136px]"
        >
          GOLDEN JUTE
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 sm:pb-28 sm:pt-20 lg:pb-32 lg:pt-24">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-xs">
              <Leaf className="h-3.5 w-3.5 text-[#CDE649]" aria-hidden="true" />
              {t("landing.heroBadge")}
            </span>

            <h1 className="mt-5 text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-4xl lg:text-[44px]">
              {t("landing.heroTitle")}
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#E3F1E8]/90 sm:text-base">
              {t("landing.heroSubtitle")}
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/quality/new"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#CDE649] px-6 py-2.5 text-sm font-extrabold text-[#12372A] shadow transition-colors hover:bg-[#bdd838]"
              >
                {t("landing.ctaQuality")}
              </Link>
              <Link
                to="/marketplace"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-white/45 bg-white/10 px-6 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition-colors hover:bg-white/20"
              >
                {t("landing.ctaMarket")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Reference Overlapping Dual-Photo "About Our Jute Platform" */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* Left: Overlapping Dual Jute Photos */}
          <div className="relative mx-auto w-full max-w-lg pb-12 sm:pb-16 lg:col-span-5 lg:max-w-none">
            <div className="w-[76%] overflow-hidden rounded-2xl border border-[#E5E0D5] bg-white shadow-md">
              <img
                src="/images/jute/jute-drying.jpg"
                alt="Golden jute fibre drying on bamboo racks in Bangladesh"
                className="aspect-[4/4.4] w-full object-cover"
              />
            </div>

            <div className="relative z-10 -mt-28 ml-auto w-[66%] overflow-hidden rounded-2xl border-4 border-[#FBF9F4] bg-white shadow-xl sm:-mt-36">
              <img
                src="/images/jute/jute-fibre.jpg"
                alt="Lustrous golden raw jute fibre bundles on woven burlap"
                className="aspect-[4/4.2] w-full object-cover"
              />
            </div>
          </div>

          {/* Right: Title + Stat/Features Row + Narrative + Checkmarks */}
          <div className="space-y-5 lg:col-span-7">
            <span className="inline-block rounded-full border border-[#CFC9BA] bg-white px-3.5 py-1 text-xs font-bold text-[#1F6B45]">
              {t("landing.aboutEyebrow")}
            </span>

            <h2 className="text-2xl font-extrabold leading-tight text-[#12372A] sm:text-3xl lg:text-[34px]">
              {t("landing.aboutTitle")}
            </h2>

            <div className="grid gap-4 sm:grid-cols-12">
              <div className="flex flex-col justify-center rounded-2xl border border-[#E5E0D5] bg-white p-5 text-center shadow-xs sm:col-span-5">
                <span className="text-3xl font-extrabold text-[#12372A]">
                  {t("landing.aboutCard2Big")}
                </span>
                <span className="mt-1 text-xs font-semibold text-[#555F59]">
                  {t("landing.aboutCard2Desc")}
                </span>
              </div>

              <div className="space-y-3 sm:col-span-7">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#CDE649] text-[#12372A]">
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#12372A]">
                      {t("landing.aboutCard1Title")}
                    </h3>
                    <p className="text-xs text-[#4A534D]">
                      {t("landing.aboutCard1Desc")}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#CDE649] text-[#12372A]">
                    <TrendingUp className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#12372A]">
                      {t("landing.aboutCard3Title")}
                    </h3>
                    <p className="text-xs text-[#4A534D]">
                      {t("landing.aboutCard3Desc")}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#434A45]">
              {t("landing.aboutRightNote")}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <ul className="space-y-1.5 text-xs font-semibold text-[#12372A]">
                <li className="flex items-center gap-2">
                  <Check
                    className="h-4 w-4 text-[#1F6B45]"
                    aria-hidden="true"
                  />
                  <span>{t("landing.feature1Title")}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check
                    className="h-4 w-4 text-[#1F6B45]"
                    aria-hidden="true"
                  />
                  <span>{t("common.platformDisclaimer")}</span>
                </li>
              </ul>

              <Link
                to="/guides"
                className="inline-flex min-h-[44px] items-center rounded-full border border-[#12372A] bg-[#CDE649] px-6 py-2 text-xs font-extrabold text-[#12372A] hover:bg-[#bdd838]"
              >
                {t("landing.assistantPreviewCta")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Featured Jute Marketplace Products & Innovation Spotlight */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="inline-block rounded-full border border-[#CFC9BA] bg-white px-3.5 py-1 text-xs font-bold text-[#1F6B45]">
              {t("nav.marketplace")}
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-[#12372A] sm:text-3xl">
              {t("landing.marketPreviewTitle")}
            </h2>
          </div>
          <Link
            to="/marketplace"
            className="text-sm font-bold text-[#1F6B45] hover:underline"
          >
            {t("landing.marketPreviewCta")} →
          </Link>
        </div>

        {isLoading ? (
          <Skeleton rows={1} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* Innovation Spotlight Strip */}
        <div className="mt-8 grid items-center gap-6 overflow-hidden rounded-2xl bg-[#12372A] p-6 text-white sm:p-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#CDE649] px-3 py-1 text-xs font-extrabold text-[#12372A]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {t("landing.spotlightBadge")}
            </span>
            <h3 className="text-xl font-extrabold text-white sm:text-2xl">
              {t("landing.spotlightTitle")}
            </h3>
            <p className="text-sm text-[#E3F1E8]/85">
              {t("landing.spotlightDesc")}
            </p>
            <div className="pt-1">
              <Link
                to="/marketplace?innovative=1"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#CDE649] px-5 py-2 text-xs font-extrabold text-[#12372A] hover:bg-[#bdd838]"
              >
                <span>{t("landing.ctaMarket")}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="overflow-hidden rounded-xl lg:col-span-4">
            <img
              src="/images/jute/jute-products.jpg"
              alt="Biodegradable Sonali jute bags and woven jute products"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 4. Reference Soft Sage "Our Ecosystem / Meet The People Behind PatShathi" Strip */}
      <section className="bg-[#E3EDE6] px-4 py-14 sm:px-6 lg:py-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 grid items-end gap-4 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="inline-block rounded-full border border-[#CFC9BA] bg-white px-3.5 py-1 text-xs font-bold text-[#1F6B45]">
                {t("landing.teamEyebrow")}
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-[#12372A] sm:text-3xl">
                {t("landing.teamTitle")}
              </h2>
            </div>
            <div className="flex flex-col items-start gap-3 lg:col-span-6 lg:items-end">
              <p className="max-w-md text-sm text-[#313A34] lg:text-right">
                {t("landing.teamSubtitle")}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setActiveTeamIdx(
                      (i) =>
                        (i - 1 + ECOSYSTEM_MEMBERS.length) %
                        ECOSYSTEM_MEMBERS.length,
                    )
                  }
                  aria-label={t("landing.previousEcosystemRole")}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[#12372A]/20 bg-white text-[#12372A] hover:bg-[#CDE649]"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveTeamIdx((i) => (i + 1) % ECOSYSTEM_MEMBERS.length)
                  }
                  aria-label={t("landing.nextEcosystemRole")}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[#12372A] bg-[#CDE649] text-[#12372A] hover:bg-[#bdd838]"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {visibleMembers.map((member, idx) => {
              const isCenter = idx === 1;
              return (
                <div
                  key={member.id}
                  className={`relative overflow-hidden rounded-2xl border border-[#CFC9BA] bg-white shadow-xs transition-all ${
                    isCenter ? "ring-2 ring-[#1F6B45]" : "opacity-95"
                  }`}
                >
                  <img
                    src={member.image}
                    alt={member.name}
                    className="aspect-[4/4.3] w-full object-cover"
                  />
                  <div className="absolute inset-x-4 bottom-4 rounded-xl bg-white/95 p-3.5 shadow-md backdrop-blur-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-[#12372A]">
                          {i18n.language === "bn" ? member.nameBn : member.name}
                        </p>
                        <p className="text-xs text-[#4A534D]">
                          {t(member.roleKey)}
                        </p>
                      </div>
                      <Link
                        to={member.to}
                        className="inline-flex min-h-[36px] shrink-0 items-center rounded-full bg-[#CDE649] px-3 text-xs font-bold text-[#12372A] hover:bg-[#bdd838]"
                      >
                        {t(member.ctaKey)}
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Reference FAQ Accordion + Jute Photo */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="mb-8 grid items-end gap-4 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <span className="inline-block rounded-full border border-[#CFC9BA] bg-white px-3.5 py-1 text-xs font-bold text-[#1F6B45]">
              {t("landing.faqEyebrow")}
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-[#12372A] sm:text-3xl">
              {t("landing.faqTitle")}
            </h2>
          </div>
          <div className="lg:col-span-6">
            <p className="text-sm text-[#434A45] lg:text-right">
              {t("landing.faqSubtitle")}
            </p>
          </div>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-12">
          {/* Left Accordion List with Lime Active State */}
          <div className="space-y-3 lg:col-span-7">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={item.num}
                  className={`rounded-2xl border transition-colors ${
                    isOpen
                      ? "border-[#12372A]/25 bg-[#CDE649]"
                      : "border-[#E5E0D5] bg-white"
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    className="flex min-h-[56px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-extrabold text-[#12372A]/70">
                        {item.num}
                      </span>
                      <span className="text-sm font-bold text-[#12372A] sm:text-base">
                        {t(item.qKey)}
                      </span>
                    </div>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        isOpen
                          ? "bg-white text-[#12372A]"
                          : "bg-[#CDE649] text-[#12372A]"
                      }`}
                    >
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pl-12 text-xs leading-relaxed text-[#12372A]/90 sm:text-sm">
                      {t(item.aKey)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right Jute Field/Plant Photo + Quick Sample Card */}
          <div className="space-y-4 lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#E5E0D5] bg-white">
              <img
                src="/images/jute/jute-plants.jpg"
                alt="Fresh green jute plants growing in Bangladesh"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>

            <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <div className="flex items-center gap-2">
                  <Award
                    className="h-4 w-4 text-[#1F6B45]"
                    aria-hidden="true"
                  />
                  <span className="text-sm font-extrabold text-[#12372A]">
                    {t("landing.demoTitle")}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#555F59]">
                  {t("common.platformDisclaimer")}
                </p>
              </div>
              <DataLabel type="Sample data" />
            </div>
          </div>
        </div>
      </section>

      {/* 6. Integrated 5-Suite Intelligence Hub & How It Works Strip */}
      <section className="mx-auto max-w-7xl space-y-10 px-4 pb-14 sm:px-6">
        <div>
          <span className="inline-block rounded-full border border-[#CFC9BA] bg-white px-3.5 py-1 text-xs font-bold text-[#1F6B45]">
            Intelligence Suites
            {t("landing.intelligenceSuites")}
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-[#12372A] sm:text-3xl">
            {t("landing.smartToolsTitle")}
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              {
                title: t("landing.processingIntelligence"),
                desc: t("landing.processingIntelligenceDesc"),
                to: "/processing",
                icon: Waves,
              },
              {
                title: t("landing.qualityIntelligence"),
                desc: t("landing.qualityIntelligenceDesc"),
                to: "/quality/intelligence",
                icon: Sparkles,
              },
              {
                title: t("landing.wasteSustainability"),
                desc: t("landing.wasteSustainabilityDesc"),
                to: "/sustainability",
                icon: Recycle,
              },
              {
                title: t("landing.smartMillTools"),
                desc: t("landing.smartMillToolsDesc"),
                to: "/mill",
                icon: Factory,
              },
              {
                title: t("landing.tradingExportTools"),
                desc: t("landing.tradingExportToolsDesc"),
                to: "/trading/intelligence",
                icon: TrendingUp,
              },
            ].map((suite) => {
              const Icon = suite.icon;
              return (
                <Link
                  key={suite.to}
                  to={suite.to}
                  className="card-surface flex flex-col justify-between p-4 transition-shadow hover:shadow-md"
                >
                  <div>
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#CDE649] text-[#12372A]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-sm font-extrabold text-[#12372A]">
                      {suite.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#4A534D]">
                      {suite.desc}
                    </p>
                  </div>
                  <span className="mt-3 text-xs font-bold text-[#1F6B45]">
                    {t("landing.openTools")}→
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: t("landing.howStep1"),
              desc: t("landing.howStep1Desc"),
              icon: Award,
            },
            {
              title: t("landing.howStep2"),
              desc: t("landing.howStep2Desc"),
              icon: ShieldCheck,
            },
            {
              title: t("landing.howStep3"),
              desc: t("landing.howStep3Desc"),
              icon: TrendingUp,
            },
            {
              title: t("landing.howStep4"),
              desc: t("landing.howStep4Desc"),
              icon: ShoppingBag,
            },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="card-surface p-5">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#CDE649] text-[#12372A]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-[#12372A]">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-xs text-[#434A45]">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
