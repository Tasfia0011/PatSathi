import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  Info,
  Package,
  ShieldCheck,
  Sparkles,
  Truck,
  XCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DataLabelType } from '../../types';

export function StatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const { t } = useTranslation();

  const configs: Record<
    string,
    { bg: string; text: string; icon: React.ReactNode; defaultLabel: string }
  > = {
    draft: {
      bg: 'bg-[#F0ECE1] border-[#CFC9BA]',
      text: 'text-[#434A45]',
      icon: <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />,
      defaultLabel: t('quality.status.draft'),
    },
    submitted: {
      bg: 'bg-[#F6EBD3] border-[#C8962E]/50',
      text: 'text-[#8A5300]',
      icon: <Clock className="h-3.5 w-3.5" aria-hidden="true" />,
      defaultLabel: t('quality.status.submitted'),
    },
    under_review: {
      bg: 'bg-[#E3F1E8] border-[#1F6B45]/40',
      text: 'text-[#12372A]',
      icon: <Eye className="h-3.5 w-3.5" aria-hidden="true" />,
      defaultLabel: t('quality.status.under_review'),
    },
    expert_confirmed: {
      bg: 'bg-[#E3F1E8] border-[#1F6B45]',
      text: 'text-[#12372A]',
      icon: <ShieldCheck className="h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />,
      defaultLabel: t('quality.status.expert_confirmed'),
    },
    needs_better_sample: {
      bg: 'bg-[#FDECEC] border-[#B3261E]/50',
      text: 'text-[#B3261E]',
      icon: <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />,
      defaultLabel: t('quality.status.needs_better_sample'),
    },
    pending: {
      bg: 'bg-[#F6EBD3] border-[#C8962E]/50',
      text: 'text-[#8A5300]',
      icon: <Clock className="h-3.5 w-3.5" aria-hidden="true" />,
      defaultLabel: 'Pending',
    },
    confirmed: {
      bg: 'bg-[#E3F1E8] border-[#1F6B45]/40',
      text: 'text-[#12372A]',
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />,
      defaultLabel: 'Confirmed',
    },
    processing: {
      bg: 'bg-[#F6EBD3] border-[#C8962E]/60',
      text: 'text-[#8A5300]',
      icon: <Package className="h-3.5 w-3.5" aria-hidden="true" />,
      defaultLabel: 'Processing',
    },
    shipped: {
      bg: 'bg-[#E3F1E8] border-[#1F6B45]/50',
      text: 'text-[#12372A]',
      icon: <Truck className="h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />,
      defaultLabel: 'Shipped',
    },
    delivered: {
      bg: 'bg-[#E3F1E8] border-[#1F6B45]',
      text: 'text-[#12372A]',
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />,
      defaultLabel: 'Delivered',
    },
    accepted: {
      bg: 'bg-[#E3F1E8] border-[#1F6B45]',
      text: 'text-[#12372A]',
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />,
      defaultLabel: 'Accepted',
    },
    approved: {
      bg: 'bg-[#E3F1E8] border-[#1F6B45]',
      text: 'text-[#12372A]',
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />,
      defaultLabel: 'Approved',
    },
    active: {
      bg: 'bg-[#E3F1E8] border-[#1F6B45]',
      text: 'text-[#12372A]',
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />,
      defaultLabel: 'Active',
    },
    reserved: {
      bg: 'bg-[#F6EBD3] border-[#C8962E]',
      text: 'text-[#8A5300]',
      icon: <Clock className="h-3.5 w-3.5" aria-hidden="true" />,
      defaultLabel: 'Reserved',
    },
    countered: {
      bg: 'bg-[#F6EBD3] border-[#C8962E]',
      text: 'text-[#8A5300]',
      icon: <Info className="h-3.5 w-3.5" aria-hidden="true" />,
      defaultLabel: 'Countered',
    },
    rejected: {
      bg: 'bg-[#FDECEC] border-[#B3261E]/50',
      text: 'text-[#B3261E]',
      icon: <XCircle className="h-3.5 w-3.5" aria-hidden="true" />,
      defaultLabel: 'Rejected',
    },
    cancelled: {
      bg: 'bg-[#FDECEC] border-[#B3261E]/50',
      text: 'text-[#B3261E]',
      icon: <XCircle className="h-3.5 w-3.5" aria-hidden="true" />,
      defaultLabel: 'Cancelled',
    },
    cancel_requested: {
      bg: 'bg-[#FDECEC] border-[#B3261E]/50',
      text: 'text-[#B3261E]',
      icon: <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />,
      defaultLabel: 'Cancellation requested',
    },
  };

  const cfg = configs[status] ?? {
    bg: 'bg-[#F0ECE1] border-[#CFC9BA]',
    text: 'text-[#1E2420]',
    icon: <Info className="h-3.5 w-3.5" aria-hidden="true" />,
    defaultLabel: status,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${cfg.bg} ${cfg.text}`}
    >
      {cfg.icon}
      <span>{label ?? cfg.defaultLabel}</span>
    </span>
  );
}

export function DataLabel({
  type,
  size = 'sm',
}: {
  type: DataLabelType;
  size?: 'sm' | 'lg';
}) {
  const { t } = useTranslation();

  const map: Record<
    DataLabelType,
    { label: string; style: string; icon: React.ReactNode }
  > = {
    Simulated: {
      label: t('common.simulated'),
      style: 'bg-[#F6EBD3] text-[#8A5300] border-[#C8962E]',
      icon: <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    'Sample data': {
      label: t('common.sampleData'),
      style: 'bg-[#F6EBD3] text-[#8A5300] border-[#C8962E]',
      icon: <Info className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    Indicative: {
      label: t('common.indicative'),
      style: 'bg-[#F6EBD3] text-[#8A5300] border-[#C8962E]',
      icon: <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    Verified: {
      label: t('common.verified'),
      style: 'bg-[#E3F1E8] text-[#12372A] border-[#1F6B45]',
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />,
    },
    'Expert confirmed': {
      label: t('common.expertConfirmed'),
      style: 'bg-[#E3F1E8] text-[#12372A] border-[#1F6B45]',
      icon: <ShieldCheck className="h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />,
    },
  };

  const item = map[type];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${
        size === 'lg' ? 'px-3.5 py-1.5 text-sm' : 'px-2.5 py-0.5 text-xs'
      } ${item.style}`}
    >
      {item.icon}
      <span>{item.label}</span>
    </span>
  );
}
