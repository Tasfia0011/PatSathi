import { useState, type ComponentType, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Award,
  Droplets,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  Pencil,
  Send,
  Sprout,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type { CommunityCategory, CommunityComment, CommunityPost, UserProfile } from '../../types';
import { formatDate, formatDistrict, localizeSystemIdentity } from '../../utils/format';
import { Button } from '../../components/ui/Button';

const CATEGORY_META: Record<
  CommunityCategory,
  { badgeClass: string; icon: ComponentType<{ className?: string }> }
> = {
  cultivation: {
    badgeClass: 'border-[#1F6B45]/30 bg-[#E3F1E8] text-[#12372A]',
    icon: Sprout,
  },
  retting: {
    badgeClass: 'border-[#1F6B45]/30 bg-[#E8F3F5] text-[#12372A]',
    icon: Droplets,
  },
  quality: {
    badgeClass: 'border-[#C8962E]/50 bg-[#F6EBD3] text-[#8A5300]',
    icon: Award,
  },
  market: {
    badgeClass: 'border-[#C8962E]/40 bg-[#F4F0E2] text-[#12372A]',
    icon: TrendingUp,
  },
};

function Avatar({ name, avatarUrl }: { name: string; avatarUrl?: string }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className="h-11 w-11 shrink-0 rounded-full border border-[#E5E0D5] object-cover"
      />
    );
  }
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#12372A] text-sm font-extrabold text-[#CDE649]">
      {initials || 'PS'}
    </div>
  );
}

interface PostCardProps {
  post: CommunityPost;
  currentUser: UserProfile;
  likePending: boolean;
  onToggleLike: (post: CommunityPost) => void;
  onAddComment: (postId: string, content: string) => Promise<void>;
  onDeleteComment: (comment: CommunityComment) => void;
  onEdit: (post: CommunityPost) => void;
  onDelete: (post: CommunityPost) => void;
  onReport: (post: CommunityPost) => void;
}

export function PostCard({
  post,
  currentUser,
  likePending,
  onToggleLike,
  onAddComment,
  onDeleteComment,
  onEdit,
  onDelete,
  onReport,
}: PostCardProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [submittingComment, setSubmittingComment] = useState(false);

  const isOwner = post.authorId === currentUser.id;
  const authorDisplayName = localizeSystemIdentity(post.authorName, lang);
  const authorDisplayDistrict = formatDistrict(post.authorDistrict, lang);
  const catMeta = CATEGORY_META[post.category] ?? CATEGORY_META.cultivation;
  const CategoryIcon = catMeta.icon;
  const wasEdited =
    post.updatedAt &&
    post.createdAt &&
    new Date(post.updatedAt).getTime() - new Date(post.createdAt).getTime() > 5000;

  const handleCommentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) {
      setCommentError(t('community.validation.emptyComment'));
      return;
    }
    setSubmittingComment(true);
    setCommentError(null);
    try {
      await onAddComment(post.id, trimmed);
      setCommentText('');
      setCommentsOpen(true);
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setSubmittingComment(false);
    }
  };

  return (
    <article className="card-surface space-y-4 p-4 sm:p-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={authorDisplayName} avatarUrl={post.authorAvatarUrl} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 data-no-autolocalize="true" className="truncate text-base font-extrabold text-[#12372A]">
                {authorDisplayName}
              </h2>
              {post.authorRole && (
                <span className="rounded-full bg-[#FBF9F4] px-2 py-0.5 text-[11px] font-semibold text-[#4A534D] border border-[#E5E0D5]">
                  {t(`roles.${post.authorRole}`)}
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#555F59]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#1F6B45]">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {authorDisplayDistrict || t('community.districtUnknown')}
              </span>
              <span aria-hidden="true">•</span>
              <time dateTime={post.createdAt}>{formatDate(post.createdAt, lang)}</time>
              {wasEdited && (
                <>
                  <span aria-hidden="true">•</span>
                  <span>{t('community.edited')}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${catMeta.badgeClass}`}
        >
          <CategoryIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t(`community.categories.${post.category}`)}</span>
        </span>
      </div>

      {/* Content */}
      <p
        data-no-autolocalize="true"
        className="whitespace-pre-wrap text-[15px] leading-relaxed text-[#1E2420]"
      >
        {post.content}
      </p>

      {post.imageUrl && (
        <div className="overflow-hidden rounded-xl border border-[#E5E0D5] bg-[#FBF9F4]">
          <img
            src={post.imageUrl}
            alt={`${authorDisplayName} — ${t(`community.categories.${post.category}`)}`}
            loading="lazy"
            className="max-h-96 w-full object-cover"
          />
        </div>
      )}

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0ECE1] pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={likePending}
            onClick={() => onToggleLike(post)}
            aria-pressed={post.likedByMe}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-bold transition-colors cursor-pointer disabled:opacity-60 ${
              post.likedByMe
                ? 'border-[#1F6B45] bg-[#E3F1E8] text-[#12372A]'
                : 'border-[#CFC9BA] bg-white text-[#313A34] hover:bg-[#FBF9F4]'
            }`}
          >
            <Heart
              className={`h-4 w-4 ${
                post.likedByMe ? 'fill-[#1F6B45] text-[#1F6B45]' : 'text-[#555F59]'
              }`}
              aria-hidden="true"
            />
            <span>{post.likedByMe ? t('community.actions.liked') : t('community.actions.like')}</span>
            <span className="rounded-full bg-white/90 px-2 py-0.5 text-xs font-extrabold text-[#12372A]">
              {post.likesCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCommentsOpen((prev) => !prev)}
            aria-expanded={commentsOpen}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-bold transition-colors cursor-pointer ${
              commentsOpen
                ? 'border-[#12372A] bg-[#12372A] text-white'
                : 'border-[#CFC9BA] bg-white text-[#313A34] hover:bg-[#FBF9F4]'
            }`}
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>{t('community.actions.comments')}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${
                commentsOpen ? 'bg-white/20 text-white' : 'bg-[#F6EBD3] text-[#12372A]'
              }`}
            >
              {post.commentsCount}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isOwner ? (
            <>
              <button
                type="button"
                onClick={() => onEdit(post)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#CFC9BA] bg-white px-3 py-2 text-xs font-bold text-[#12372A] hover:bg-[#E3F1E8] cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('community.actions.edit')}</span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(post)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#B3261E]/30 bg-white px-3 py-2 text-xs font-bold text-[#B3261E] hover:bg-[#FDECEC] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('community.actions.delete')}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onReport(post)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#CFC9BA] bg-white px-3 py-2 text-xs font-bold text-[#555F59] hover:border-[#B3261E]/40 hover:bg-[#FDECEC]/60 hover:text-[#B3261E] cursor-pointer"
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('community.actions.reportPost')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Comments Drawer / Inline Section */}
      {commentsOpen && (
        <div className="space-y-3 rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] p-3.5 sm:p-4">
          {post.comments.length > 0 && (
            <div className="space-y-2.5">
              {post.comments.map((comment) => {
                const canDeleteComment = comment.authorId === currentUser.id;
                const commentAuthorDisplayName = localizeSystemIdentity(comment.authorName, lang);
                const commentAuthorDisplayDistrict = formatDistrict(comment.authorDistrict, lang);
                return (
                  <div
                    key={comment.id}
                    className="flex items-start justify-between gap-2.5 rounded-xl border border-[#E5E0D5] bg-white p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span data-no-autolocalize="true" className="font-extrabold text-[#12372A]">
                          {commentAuthorDisplayName}
                        </span>
                        {commentAuthorDisplayDistrict && (
                          <>
                            <span className="text-[#555F59]">•</span>
                            <span data-no-autolocalize="true" className="font-semibold text-[#1F6B45]">
                              {commentAuthorDisplayDistrict}
                            </span>
                          </>
                        )}
                        <span className="text-[#555F59]">•</span>
                        <span className="text-[#555F59]">
                          {formatDate(comment.createdAt, lang)}
                        </span>
                      </div>
                      <p
                        data-no-autolocalize="true"
                        className="mt-1 whitespace-pre-wrap text-sm text-[#1E2420]"
                      >
                        {comment.content}
                      </p>
                    </div>

                    {canDeleteComment && (
                      <button
                        type="button"
                        onClick={() => onDeleteComment(comment)}
                        aria-label={t('community.actions.deleteComment')}
                        title={t('community.actions.deleteComment')}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#B3261E] hover:bg-[#FDECEC] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <form onSubmit={(e) => void handleCommentSubmit(e)} className="space-y-2">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                maxLength={1000}
                value={commentText}
                onChange={(e) => {
                  setCommentText(e.target.value);
                  if (commentError) setCommentError(null);
                }}
                placeholder={t('community.actions.commentPlaceholder')}
                aria-label={t('community.actions.commentPlaceholder')}
                className="min-h-[44px] flex-1 rounded-[10px] border border-[#CFC9BA] bg-white px-3.5 py-2 text-sm text-[#1E2420] placeholder:text-[#6B726D] focus:border-[#1F6B45] focus:outline-none"
              />
              <Button
                type="submit"
                variant="primary"
                loading={submittingComment}
                className="w-full sm:w-auto"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {t('community.actions.addComment')}
              </Button>
            </div>
            {commentError && (
              <p className="text-xs font-medium text-[#B3261E]">{commentError}</p>
            )}
          </form>
        </div>
      )}
    </article>
  );
}
