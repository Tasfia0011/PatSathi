import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { adminService } from "../../services/adminService";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import {
  formatCurrencyBdt,
  formatDate,
  formatDistrict,
  formatVariety,
} from "../../utils/format";
import { DataLabel } from "../../components/ui/Badge";
import { ResponsiveTable } from "../../components/ui/ResponsiveTable";
import {
  EmptyState,
  ErrorState,
  Skeleton,
} from "../../components/ui/DataStates";
import type { MarketPriceRecord } from "../../types";

export function MarketInsightsPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "bn" ? "bn" : "en";

  const {
    data: prices = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["market-prices"],
    queryFn: () => adminService.listPrices(),
  });

  const chartData = Object.values(
    prices.reduce<
      Record<string, { district: string; price: number; count: number }>
    >((acc, rec) => {
      const entry = acc[rec.district] ?? {
        district: rec.district,
        price: 0,
        count: 0,
      };
      entry.price += rec.pricePerMaundBdt;
      entry.count += 1;
      acc[rec.district] = entry;
      return acc;
    }, {}),
  ).map((d) => ({
    district: formatDistrict(d.district, lang),
    avgPrice: Math.round(d.price / d.count),
  }));

  return (
    <DashboardLayout showHeroBanner={false} hidePageHeader>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#12372A] sm:text-3xl">
            {t("insights.title")}
          </h1>
          <p className="mt-1 text-sm text-[#4A534D]">{t("insights.subtitle")}</p>
        </div>

        {isLoading ? (
          <Skeleton rows={3} />
        ) : isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : prices.length === 0 ? (
          <EmptyState
            title={t("insights.noRecordsTitle")}
            description={t("insights.noRecordsDesc")}
          />
        ) : (
        <div className="space-y-6">
          <div className="card-surface p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-[#12372A]">
                {t("insights.chartTitle")}
              </h2>
              <DataLabel type="Indicative" />
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D5" />
                  <XAxis dataKey="district" stroke="#12372A" fontSize={12} />
                  <YAxis stroke="#12372A" fontSize={12} />
                  <Tooltip />
                  <Bar
                    dataKey="avgPrice"
                    fill="#1F6B45"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div>
            <h2 className="mb-3 text-lg font-extrabold text-[#12372A]">
              {t("insights.tableTitle")}
            </h2>
            <ResponsiveTable<MarketPriceRecord>
              data={prices}
              rowKey={(p) => p.id}
              columns={[
                {
                  key: "district",
                  header: t("insights.district"),
                  render: (p) => <strong>{formatDistrict(p.district, lang)}</strong>,
                },
                {
                  key: "variety",
                  header: t("insights.variety"),
                  render: (p) => `${formatVariety(p.variety, lang)} (${p.grade})`,
                },
                {
                  key: "price",
                  header: t("insights.price"),
                  render: (p) => (
                    <span className="font-bold text-[#1F6B45]">
                      {formatCurrencyBdt(p.pricePerMaundBdt, lang)}
                    </span>
                  ),
                },
                {
                  key: "unit",
                  header: t("insights.unit"),
                  render: (p) => p.unit,
                },
                {
                  key: "source",
                  header: t("insights.source"),
                  render: (p) => p.source,
                },
                {
                  key: "date",
                  header: t("insights.date"),
                  render: (p) => formatDate(p.date, lang),
                },
                {
                  key: "label",
                  header: t("insights.status"),
                  render: (p) => <DataLabel type={p.label} />,
                },
              ]}
            />
          </div>
        </div>
      )}
      </div>
    </DashboardLayout>
  );
}
