import React from 'react';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="h-24 animate-pulse rounded-2xl border border-[#E5E0D5] bg-[#EFECE3]"
        />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="card-surface flex flex-col items-center justify-center p-8 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#E3F1E8] text-[#1F6B45]">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-bold text-[#12372A]">{title ?? t('common.emptyTitle')}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-[#4A534D]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title,
  message,
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-[#B3261E]/30 bg-[#FDECEC] p-8 text-center"
    >
      <AlertCircle className="mb-3 h-8 w-8 text-[#B3261E]" aria-hidden="true" />
      <h3 className="text-lg font-bold text-[#B3261E]">{title ?? t('common.errorTitle')}</h3>
      <p className="mt-1 max-w-md text-sm text-[#5C1A16]">
        {message ?? t('common.errorGeneric')}
      </p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry} className="mt-4">
          <RefreshCw className="h-4 w-4" />
          {t('common.retry')}
        </Button>
      )}
    </div>
  );
}
