import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Flag } from 'lucide-react';
import type { CommunityPost, CommunityReportReason } from '../../types';
import { localizeSystemIdentity } from '../../utils/format';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/FormFields';
import { Modal } from '../../components/ui/Modal';

const REPORT_REASONS: CommunityReportReason[] = [
  'inappropriate',
  'spam',
  'misleading',
  'other',
];

interface ReportPostModalProps {
  open: boolean;
  onClose: () => void;
  post: CommunityPost | null;
  onSubmit: (payload: {
    post: CommunityPost;
    reason: CommunityReportReason;
    details: string;
  }) => Promise<void>;
}

export function ReportPostModal({ open, onClose, post, onSubmit }: ReportPostModalProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const [reason, setReason] = useState<CommunityReportReason>('inappropriate');
  const [details, setDetails] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setReason('inappropriate');
    setDetails('');
    setErrorMsg(null);
    setSubmitting(false);
  }, [open, post?.id]);

  if (!post) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onSubmit({ post, reason, details });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={t('community.report.title')} maxWidth="max-w-md">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div
          data-no-autolocalize="true"
          className="rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] p-3 text-xs text-[#313A34]"
        >
          <p className="font-bold text-[#12372A]">{localizeSystemIdentity(post.authorName, lang)}</p>
          <p className="mt-1 line-clamp-2">{post.content}</p>
        </div>

        <div className="space-y-2">
          <span className="block text-sm font-semibold text-[#12372A]">
            {t('community.report.reasonLabel')}
          </span>
          <div className="space-y-2">
            {REPORT_REASONS.map((item) => (
              <label
                key={item}
                className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  reason === item
                    ? 'border-[#1F6B45] bg-[#E3F1E8]/60 text-[#12372A]'
                    : 'border-[#CFC9BA] bg-white text-[#313A34] hover:bg-[#FBF9F4]'
                }`}
              >
                <input
                  type="radio"
                  name="report-reason"
                  value={item}
                  checked={reason === item}
                  onChange={() => setReason(item)}
                  className="h-4 w-4 accent-[#1F6B45]"
                />
                <span>{t(`community.report.reasons.${item}`)}</span>
              </label>
            ))}
          </div>
        </div>

        <Textarea
          label={t('community.report.detailsLabel')}
          rows={3}
          maxLength={500}
          placeholder={t('community.report.detailsPlaceholder')}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
        />

        {errorMsg && (
          <p className="rounded-xl border border-[#B3261E]/30 bg-[#FDECEC] px-3 py-2 text-xs font-medium text-[#B3261E]">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={submitting} className="w-full sm:w-auto">
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="danger" loading={submitting} className="w-full sm:w-auto">
            <Flag className="h-4 w-4" aria-hidden="true" />
            {t('community.report.submit')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
