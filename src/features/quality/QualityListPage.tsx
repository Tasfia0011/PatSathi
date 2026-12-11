import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { History, Plus, Scale, ShieldCheck, Sparkles } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "../../app/AuthContext";
import { sampleService } from "../../services/sampleService";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { Button } from "../../components/ui/Button";
import { DataLabel, StatusBadge } from "../../components/ui/Badge";
import { ResponsiveTable } from "../../components/ui/ResponsiveTable";
import {
  EmptyState,
  ErrorState,
  Skeleton,
} from "../../components/ui/DataStates";
import { formatDate, formatDistrict, formatVariety } from "../../utils/format";
import type { QualitySample } from "../../types";

export function QualityListPage() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "bn" ? "bn" : "en";

  const {
    data: samples = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["samples", user?.id],
    queryFn: () => (user ? sampleService.list(user) : Promise.resolve([])),
    enabled: Boolean(user),
  });

  const chronological = [...samples].sort((a, b) =>
    a.harvestDate.localeCompare(b.harvestDate),
  );
  const chartData = chronological.map((s) => {
    const m = s.expertReview?.confirmedMeasurements ?? s.measurements[0];
    return {
      harvest: `${s.harvestDate} (${s.sampleCode.slice(-4)})`,
      moisture: m?.moisturePercent ?? null,
      strength: m?.strengthGtex ?? null,
    };
  });

  const verifiedCount = samples.filter(
    (s) => s.status === "expert_confirmed",
  ).length;
  const moistures = samples
    .map(
      (s) =>
        (s.expertReview?.confirmedMeasurements ?? s.measurements[0])
          ?.moisturePercent,
    )
    .filter((v): v is number => v !== undefined);
  const avgMoisture =
    moistures.length > 0
      ? (moistures.reduce((sum, v) => sum + v, 0) / moistures.length).toFixed(1)
      : "—";

  return (
    <DashboardLayout
      title={t("quality.title")}
      subtitle={t("quality.subtitle")}
    >
      <div className="mb-5 flex flex-wrap gap-3">
        <Link to="/quality/new">
          <Button>
            <Plus className="h-4 w-4" />
            {t("quality.newSample")}
          </Button>
        </Link>
        <Link to="/quality/compare">
          <Button variant="secondary">
            <Scale className="h-4 w-4" />
            {t("quality.compareLink")}
          </Button>
        </Link>
        <Link to="/quality/intelligence">
          <Button variant="ghost">{t("quality.intelligenceLink")}</Button>
        </Link>
      </div>

      {isLoading ? (
        <Skeleton rows={3} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : samples.length === 0 ? (
        <EmptyState
          title={t("quality.noAssessments")}
          description={t("quality.createFirstAssessment")}
          action={
            <Link to="/quality/new">
              <Button>{t("quality.newSample")}</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-8">
          {/* Sample Cards */}
          <div className="grid gap-4 sm:grid-cols-2">
            {samples.map((sample) => (
              <Link
                key={sample.id}
                to={`/quality/${sample.id}`}
                className="card-surface flex flex-col justify-between gap-3 p-5 transition-shadow hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#555F59]">
                      {sample.sampleCode}
                    </p>
                    <h2 className="mt-0.5 text-lg font-extrabold text-[#12372A]">
                      {formatVariety(sample.variety, lang)} — {formatDistrict(sample.district, lang)}
                    </h2>
                  </div>
                  <StatusBadge status={sample.status} />
                </div>

                {sample.images[0] && (
                  <img
                    src={sample.images[0].url}
                    alt={sample.sampleCode}
                    className="h-36 w-full rounded-xl object-cover"
                  />
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0ECE1] pt-3 text-xs">
                  <span className="text-[#555F59]">
                    {t("quality.harvestLabel")}: {formatDate(sample.harvestDate, lang)}
                  </span>
                  {sample.expertReview ? (
                    <span className="inline-flex items-center gap-1 font-bold text-[#1F6B45]">
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      {sample.expertReview.confirmedGrade}
                    </span>
                  ) : sample.aiVisualObservations ? (
                    <span className="inline-flex items-center gap-1 font-bold text-[#12372A]">
                      <Sparkles
                        className="h-3.5 w-3.5 text-[#1F6B45]"
                        aria-hidden="true"
                      />
                      {t("quality.aiScreeningReady")}
                    </span>
                  ) : sample.predictionMode === "simulated_demo" ? (
                    <DataLabel type="Simulated" />
                  ) : (
                    <span className="font-medium text-[#8A5300]">
                      {t("quality.awaitingGrader")}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>

          {/* Workflow B: Quality History Across Harvests */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History
                  className="h-5 w-5 text-[#1F6B45]"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="text-xl font-extrabold text-[#12372A]">
                    {t("quality.historyTitle")}
                  </h2>
                  <p className="text-xs text-[#555F59]">
                    {t("quality.historySubtitle")}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="card-surface p-4">
                <p className="text-xs font-semibold text-[#555F59]">
                  {t("quality.totalAssessments")}
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#12372A]">
                  {samples.length}
                </p>
              </div>
              <div className="card-surface p-4">
                <p className="text-xs font-semibold text-[#555F59]">
                  {t("quality.graderVerifiedCount")}
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#1F6B45]">
                  {verifiedCount}
                </p>
              </div>
              <div className="card-surface p-4">
                <p className="text-xs font-semibold text-[#555F59]">
                  {t("quality.avgMoisture")}
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#12372A]">
                  {avgMoisture === "—" ? "—" : `${avgMoisture}%`}
                </p>
              </div>
            </div>

            {chartData.some(
              (d) => d.moisture !== null || d.strength !== null,
            ) && (
              <div className="card-surface p-5">
                <h3 className="mb-3 text-sm font-extrabold text-[#12372A]">
                  {t("quality.trendTitle")}
                </h3>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D5" />
                      <XAxis dataKey="harvest" stroke="#12372A" fontSize={11} />
                      <YAxis stroke="#12372A" fontSize={11} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="moisture"
                        name="Moisture %"
                        stroke="#C8962E"
                        strokeWidth={2}
                        connectNulls
                      />
                      <Line
                        type="monotone"
                        dataKey="strength"
                        name="Strength (g/tex)"
                        stroke="#1F6B45"
                        strokeWidth={2}
                        connectNulls
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <ResponsiveTable<QualitySample>
              data={samples}
              rowKey={(s) => s.id}
              columns={[
                {
                  key: "harvest",
                  header: t("quality.colHarvest"),
                  render: (s) => (
                    <Link to={`/quality/${s.id}`} className="hover:underline">
                      <strong className="text-[#12372A]">
                        {formatDate(s.harvestDate, lang)}
                      </strong>
                      <p className="text-xs text-[#555F59]">
                        {s.sampleCode} • {formatVariety(s.variety, lang)} ({formatDistrict(s.district, lang)})
                      </p>
                    </Link>
                  ),
                },
                {
                  key: "metrics",
                  header: t("quality.colMetrics"),
                  render: (s) => {
                    const m =
                      s.expertReview?.confirmedMeasurements ??
                      s.measurements[0];
                    return m
                      ? `${m.moisturePercent ?? "—"}% / ${m.strengthGtex ?? "—"} g/tex`
                      : "—";
                  },
                },
                {
                  key: "ai",
                  header: t("quality.colAi"),
                  render: (s) =>
                    s.aiVisualObservations
                      ? `${s.aiVisualObservations.colourConsistency} • ${s.aiVisualObservations.fibreUniformity}`
                      : (s.predictedGrade ?? t("quality.notRun")),
                },
                {
                  key: "grader",
                  header: t("quality.colGrader"),
                  render: (s) =>
                    s.expertReview ? (
                      <strong className="text-[#1F6B45]">
                        {s.expertReview.confirmedGrade}
                      </strong>
                    ) : (
                      <span className="text-xs text-[#555F59]">
                        {t("quality.pendingReview")}
                      </span>
                    ),
                },
                {
                  key: "status",
                  header: t("quality.colStatus"),
                  render: (s) => <StatusBadge status={s.status} />,
                },
              ]}
            />
          </section>
        </div>
      )}
    </DashboardLayout>
  );
}
