import { useEffect, useRef, useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Award,
  Camera,
  CheckCircle2,
  Droplets,
  Eye,
  ImagePlus,
  MapPin,
  Sprout,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type { CommunityCategory, CommunityPost, UserProfile } from '../../types';
import { validateCommunityImageFile } from '../../services/communityService';
import { formatDate, formatDistrict, localizeSystemIdentity } from '../../utils/format';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/FormFields';
import { Modal } from '../../components/ui/Modal';

export const COMMUNITY_CATEGORIES: Array<{
  value: CommunityCategory;
  icon: ComponentType<{ className?: string }>;
}> = [
  { value: 'cultivation', icon: Sprout },
  { value: 'retting', icon: Droplets },
  { value: 'quality', icon: Award },
  { value: 'market', icon: TrendingUp },
];

interface PostComposerModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile;
  editingPost?: CommunityPost | null;
  onSubmit: (payload: {
    category: CommunityCategory;
    content: string;
    imageFile: File | null;
    removeImage: boolean;
  }) => Promise<void>;
}

export function PostComposerModal({
  open,
  onClose,
  user,
  editingPost,
  onSubmit,
}: PostComposerModalProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [category, setCategory] = useState<CommunityCategory>('cultivation');
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCategory(editingPost?.category ?? 'cultivation');
    setContent(editingPost?.content ?? '');
    setImageFile(null);
    setPreviewUrl(editingPost?.imageUrl ?? null);
    setRemoveExistingImage(false);
    setIsPreviewMode(false);
    setFormError(null);
    setImageError(null);
    setSubmitting(false);
  }, [open, editingPost]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setImageError(null);

    const validation = validateCommunityImageFile(file);
    if (validation === 'INVALID_TYPE') {
      setImageError(t('community.validation.invalidImageType'));
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (validation === 'FILE_TOO_LARGE') {
      setImageError(t('community.validation.imageTooLarge'));
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setRemoveExistingImage(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemovePhoto = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setImageFile(null);
    setPreviewUrl(null);
    setImageError(null);
    if (editingPost?.imageUrl) {
      setRemoveExistingImage(true);
    }
  };

  const validateText = (): boolean => {
    const trimmed = content.trim();
    if (!trimmed) {
      setFormError(t('community.validation.emptyPost'));
      return false;
    }
    if (trimmed.length > 2000) {
      setFormError(t('community.validation.postTooLong'));
      return false;
    }
    setFormError(null);
    return true;
  };

  const handleGoToPreview = () => {
    if (!validateText()) return;
    setIsPreviewMode(true);
  };

  const handlePublish = async () => {
    if (!validateText()) {
      setIsPreviewMode(false);
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await onSubmit({
        category,
        content: content.trim(),
        imageFile,
        removeImage: removeExistingImage,
      });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  const displayAuthorName = localizeSystemIdentity(user.name, lang);
  const displayDistrict = formatDistrict(user.district, lang);

  const initials = displayAuthorName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingPost ? t('community.editPost') : t('community.createPost')}
      maxWidth="max-w-xl"
    >
      {isPreviewMode ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl border border-[#1F6B45]/25 bg-[#E3F1E8]/60 px-3.5 py-2.5 text-xs font-semibold text-[#12372A]">
            <Eye className="h-4 w-4 shrink-0 text-[#1F6B45]" aria-hidden="true" />
            <span>{t('community.form.previewNotice')}</span>
          </div>

          <div className="card-surface space-y-3 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={displayAuthorName}
                    className="h-11 w-11 rounded-full border border-[#E5E0D5] object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#12372A] text-sm font-extrabold text-[#CDE649]">
                    {initials || 'PS'}
                  </div>
                )}
                <div>
                  <p data-no-autolocalize="true" className="text-sm font-extrabold text-[#12372A]">
                    {displayAuthorName}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#555F59]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-[#1F6B45]" aria-hidden="true" />
                      {displayDistrict || t('community.districtUnknown')}
                    </span>
                    <span>•</span>
                    <span>{formatDate(new Date().toISOString(), lang)}</span>
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#1F6B45]/25 bg-[#E3F1E8] px-3 py-1 text-xs font-bold text-[#12372A]">
                {t(`community.categories.${category}`)}
              </span>
            </div>

            <p
              data-no-autolocalize="true"
              className="whitespace-pre-wrap text-[15px] leading-relaxed text-[#1E2420]"
            >
              {content.trim()}
            </p>

            {previewUrl && (
              <img
                src={previewUrl}
                alt={t('community.form.photoOptional')}
                className="max-h-72 w-full rounded-xl border border-[#E5E0D5] object-cover"
              />
            )}
          </div>

          {formError && (
            <p className="rounded-xl border border-[#B3261E]/30 bg-[#FDECEC] px-3.5 py-2.5 text-xs font-semibold text-[#B3261E]">
              {formError}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="ghost"
              onClick={() => setIsPreviewMode(false)}
              disabled={submitting}
              className="w-full sm:w-auto"
            >
              {t('community.form.backToEdit')}
            </Button>
            <Button
              variant="primary"
              loading={submitting}
              onClick={() => void handlePublish()}
              className="w-full sm:w-auto"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {editingPost ? t('community.form.saveChangesBtn') : t('community.form.publishBtn')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-[#12372A]">
              {t('community.form.categoryLabel')}
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {COMMUNITY_CATEGORIES.map((item) => {
                const Icon = item.icon;
                const active = category === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setCategory(item.value)}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                      active
                        ? 'border-[#1F6B45] bg-[#1F6B45] text-white'
                        : 'border-[#CFC9BA] bg-white text-[#12372A] hover:bg-[#E3F1E8]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t(`community.categories.${item.value}`)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <Textarea
              label={t('community.form.contentLabel')}
              required
              rows={5}
              maxLength={2000}
              placeholder={t('community.form.contentPlaceholder')}
              value={content}
              error={formError ?? undefined}
              onChange={(e) => {
                setContent(e.target.value);
                if (formError) setFormError(null);
              }}
            />
            <p className="mt-1 text-right text-xs text-[#555F59]">
              {content.length} / 2000
            </p>
          </div>

          <div className="space-y-2.5">
            <div>
              <span className="block text-sm font-semibold text-[#12372A]">
                {t('community.form.photoOptional')}
              </span>
              <p className="mt-0.5 text-xs text-[#555F59]">{t('community.form.photoHint')}</p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (fileInputRef.current) {
                    fileInputRef.current.removeAttribute('capture');
                    fileInputRef.current.click();
                  }
                }}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[10px] border-2 border-dashed border-[#1F6B45]/50 bg-[#E3F1E8]/50 px-4 py-2.5 text-sm font-semibold text-[#12372A] hover:bg-[#E3F1E8] sm:flex-initial"
              >
                <ImagePlus className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
                <span>{t('community.form.choosePhoto')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (fileInputRef.current) {
                    fileInputRef.current.setAttribute('capture', 'environment');
                    fileInputRef.current.click();
                  }
                }}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[10px] border border-[#CFC9BA] bg-white px-4 py-2.5 text-sm font-semibold text-[#12372A] hover:bg-[#F6EBD3]/50 sm:flex-initial"
              >
                <Camera className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
                <span>{t('community.form.takePhoto')}</span>
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files)}
            />

            {imageError && <p className="text-xs font-medium text-[#B3261E]">{imageError}</p>}

            {previewUrl && (
              <div className="relative overflow-hidden rounded-xl border border-[#E5E0D5] bg-white">
                <img
                  src={previewUrl}
                  alt={t('community.form.photoOptional')}
                  className="max-h-56 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  aria-label={t('community.form.removePhoto')}
                  className="absolute right-2 top-2 flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-[#B3261E] shadow hover:bg-white"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('community.form.removePhoto')}</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-[#E5E0D5] pt-4 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={onClose} className="w-full sm:w-auto">
              {t('common.cancel')}
            </Button>
            <Button variant="secondary" onClick={handleGoToPreview} className="w-full sm:w-auto">
              <Eye className="h-4 w-4" aria-hidden="true" />
              {t('community.form.previewBtn')}
            </Button>
            <Button
              variant="primary"
              loading={submitting}
              onClick={() => void handlePublish()}
              className="w-full sm:w-auto"
            >
              {editingPost ? t('community.form.saveChangesBtn') : t('community.form.publishBtn')}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
