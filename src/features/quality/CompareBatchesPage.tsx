import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { sampleService } from '../../services/sampleService';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { ResponsiveTable } from '../../components/ui/ResponsiveTable';
import { StatusBadge } from '../../components/ui/Badge';
import { EmptyState, Skeleton } from '../../components/ui/DataStates';
import type { QualitySample } from '../../types';

export function CompareBatchesPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const { data: samples = [], isLoading } = useQuery({
    queryKey: ['compare-samples', user?.id],
    queryFn: () => (user ? sampleService.list(user) : Promise.resolve([])),
    enabled: Boolean(user),
  });

  const toggleSample = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : prev.length < 3
          ? [...prev, id]
          : prev,
    );
  };

  const selected = samples.filter((s) => selectedIds.includes(s.id));

  return (
    <DashboardLayout title={t('quality.compareTitle')} subtitle={t('quality.compareSubtitle')}>
      {isLoading ? (
        <Skeleton rows={2} />
      ) : samples.length === 0 ? (
        <EmptyState title="No samples available to compare" />
      ) : (
        <div className="space-y-6">
          <div className="card-surface p-5">
            <p className="mb-3 text-sm font-bold text-[#12372A]">
              Choose up to 3 samples ({selectedIds.length}/3 selected)
            </p>
            <div className="flex flex-wrap gap-2">
              {samples.map((s) => {
                const active = selectedIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleSample(s.id)}
                    className={`min-h-[44px] rounded-xl border px-3.5 text-sm font-semibold transition-colors ${
                      active
                        ? 'border-[#1F6B45] bg-[#1F6B45] text-white'
                        : 'border-[#CFC9BA] bg-white text-[#12372A] hover:bg-[#E3F1E8]'
                    }`}
                  >
                    {s.sampleCode} ({s.variety})
                  </button>
                );
              })}
            </div>
          </div>

          {selected.length > 0 && (
            <ResponsiveTable<QualitySample>
              data={selected}
              rowKey={(s) => s.id}
              columns={[
                { key: 'code', header: 'Sample ID', render: (s) => <strong>{s.sampleCode}</strong> },
                { key: 'variety', header: 'Variety', render: (s) => `${s.variety} (${s.district})` },
                {
                  key: 'moisture',
                  header: 'Moisture',
                  render: (s) =>
                    s.measurements[0]?.moisturePercent !== undefined
                      ? `${s.measurements[0].moisturePercent}%`
                      : '—',
                },
                {
                  key: 'length',
                  header: 'Length',
                  render: (s) =>
                    s.measurements[0]?.lengthCm !== undefined
                      ? `${s.measurements[0].lengthCm} cm`
                      : '—',
                },
                {
                  key: 'grade',
                  header: 'Grade',
                  render: (s) =>
                    s.expertReview?.confirmedGrade ??
                    (s.predictionMode === 'simulated_demo'
                      ? `${s.predictedGrade} (Simulated)`
                      : 'Pending'),
                },
                { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
              ]}
            />
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
