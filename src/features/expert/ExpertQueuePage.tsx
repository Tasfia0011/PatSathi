import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { expertService } from '../../services/sampleService';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/DataStates';
import { formatDate } from '../../utils/format';

export function ExpertQueuePage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const [filter, setFilter] = useState<string>('all');

  const { data: samples = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['expert-queue', filter],
    queryFn: () => expertService.queue(filter),
  });

  return (
    <DashboardLayout title={t('expert.title')} subtitle={t('expert.subtitle')}>
      <div className="mb-5 flex flex-wrap gap-2">
        {[
          { key: 'all', label: t('common.all') },
          { key: 'submitted', label: t('quality.status.submitted') },
          { key: 'under_review', label: t('quality.status.under_review') },
          { key: 'expert_confirmed', label: t('quality.status.expert_confirmed') },
          { key: 'needs_better_sample', label: t('quality.status.needs_better_sample') },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`min-h-[44px] rounded-full border px-4 text-sm font-semibold ${
              filter === tab.key
                ? 'border-[#1F6B45] bg-[#1F6B45] text-white'
                : 'border-[#CFC9BA] bg-white text-[#12372A] hover:bg-[#E3F1E8]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <Skeleton rows={3} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : samples.length === 0 ? (
        <EmptyState title="No samples in this queue" />
      ) : (
        <div className="space-y-3">
          {samples.map((s) => (
            <div
              key={s.id}
              className="card-surface flex flex-wrap items-center justify-between gap-4 p-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#12372A]">{s.sampleCode}</span>
                  <StatusBadge status={s.status} />
                </div>
                <p className="mt-1 text-sm text-[#313A34]">
                  {s.variety} • {s.district} • Farmer: {s.ownerName}
                </p>
                <p className="text-xs text-[#555F59]">
                  Submitted {formatDate(s.createdAt, lang)}
                </p>
              </div>
              <Link to={`/expert/${s.id}`}>
                <Button>{t('expert.reviewSample')}</Button>
              </Link>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
