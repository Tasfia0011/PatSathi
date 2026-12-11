import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Plus, Search, ShieldAlert, Users, X } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { communityService } from '../../services/communityService';
import type {
  CommunityCategory,
  CommunityComment,
  CommunityPost,
  CommunityReportReason,
} from '../../types';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/DataStates';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { PostCard } from './PostCard';
import { COMMUNITY_CATEGORIES, PostComposerModal } from './PostComposerModal';
import { ReportPostModal } from './ReportPostModal';

export function CommunityPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [scope, setScope] = useState<'all' | 'mine'>('all');
  const [categoryFilter, setCategoryFilter] = useState<CommunityCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [composerOpen, setComposerOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<CommunityPost | null>(null);
  const [deletingPost, setDeletingPost] = useState<CommunityPost | null>(null);
  const [deletingComment, setDeletingComment] = useState<CommunityComment | null>(null);
  const [reportingPost, setReportingPost] = useState<CommunityPost | null>(null);
  const [pendingLikes, setPendingLikes] = useState<Record<string, boolean>>({});
  const [confirmDeleting, setConfirmDeleting] = useState(false);

  const {
    data: posts = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['community-posts', user?.id, scope, categoryFilter, searchQuery.trim()],
    queryFn: () =>
      communityService.listPosts({
        currentUserId: user!.id,
        category: categoryFilter,
        authorId: scope === 'mine' ? user!.id : undefined,
        search: searchQuery,
      }),
    enabled: Boolean(user),
  });

  if (!user) return null;

  const invalidateCommunity = async () => {
    await queryClient.invalidateQueries({ queryKey: ['community-posts'] });
  };

  const handleSavePost = async (payload: {
    category: CommunityCategory;
    content: string;
    imageFile: File | null;
    removeImage: boolean;
  }) => {
    try {
      if (editingPost) {
        await communityService.updatePost({
          postId: editingPost.id,
          authorId: user.id,
          category: payload.category,
          content: payload.content,
          existingImageUrl: editingPost.imageUrl,
          imageFile: payload.imageFile,
          removeImage: payload.removeImage,
        });
        showToast(t('community.toasts.updated'));
      } else {
        await communityService.createPost({
          authorId: user.id,
          category: payload.category,
          content: payload.content,
          imageFile: payload.imageFile,
        });
        showToast(t('community.toasts.created'));
      }
      setEditingPost(null);
      await invalidateCommunity();
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('common.errorGeneric');
      if (msg === 'EMPTY_POST') {
        throw new Error(t('community.validation.emptyPost'));
      }
      if (msg === 'POST_TOO_LONG') {
        throw new Error(t('community.validation.postTooLong'));
      }
      if (msg === 'INVALID_TYPE') {
        throw new Error(t('community.validation.invalidImageType'));
      }
      if (msg === 'FILE_TOO_LARGE') {
        throw new Error(t('community.validation.imageTooLarge'));
      }
      throw new Error(msg);
    }
  };

  const handleToggleLike = async (post: CommunityPost) => {
    if (pendingLikes[post.id]) return;
    setPendingLikes((prev) => ({ ...prev, [post.id]: true }));
    try {
      await communityService.toggleLike(post.id, user.id, post.likedByMe);
      await invalidateCommunity();
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('common.errorGeneric'), 'error');
    } finally {
      setPendingLikes((prev) => ({ ...prev, [post.id]: false }));
    }
  };

  const handleAddComment = async (postId: string, content: string) => {
    await communityService.addComment({
      postId,
      authorId: user.id,
      content,
    });
    await invalidateCommunity();
    showToast(t('community.toasts.commentAdded'));
  };

  const handleConfirmDeletePost = async () => {
    if (!deletingPost) return;
    setConfirmDeleting(true);
    try {
      await communityService.deletePost(deletingPost.id, user.id);
      setDeletingPost(null);
      await invalidateCommunity();
      showToast(t('community.toasts.deleted'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('common.errorGeneric'), 'error');
    } finally {
      setConfirmDeleting(false);
    }
  };

  const handleConfirmDeleteComment = async () => {
    if (!deletingComment) return;
    setConfirmDeleting(true);
    try {
      await communityService.deleteComment(deletingComment.id, user.id);
      setDeletingComment(null);
      await invalidateCommunity();
      showToast(t('community.toasts.commentDeleted'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('common.errorGeneric'), 'error');
    } finally {
      setConfirmDeleting(false);
    }
  };

  const handleReportSubmit = async (payload: {
    post: CommunityPost;
    reason: CommunityReportReason;
    details: string;
  }) => {
    try {
      await communityService.reportPost({
        post: payload.post,
        reporterId: user.id,
        reason: payload.reason,
        details: payload.details,
      });
      showToast(t('community.report.success'));
    } catch (err) {
      if (err instanceof Error && err.message === 'ALREADY_REPORTED') {
        showToast(t('community.report.alreadyReported'), 'error');
        return;
      }
      showToast(err instanceof Error ? err.message : t('common.errorGeneric'), 'error');
      throw err;
    }
  };

  const hasActiveFilters = categoryFilter !== 'all' || searchQuery.trim().length > 0;

  return (
    <DashboardLayout
      title={t('community.title')}
      subtitle={t('community.subtitle')}
      icon={Users}
      badge={
        user.role === 'admin' ? (
          <Link
            to="/admin/community"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#12372A]/20 bg-white px-3.5 py-1 text-xs font-bold text-[#12372A] hover:bg-[#F6EBD3]"
          >
            <ShieldAlert className="h-3.5 w-3.5 text-[#8A5300]" aria-hidden="true" />
            <span>{t('community.adminQueueLink')}</span>
          </Link>
        ) : undefined
      }
    >
      <div className="space-y-5">
        {/* Top Action & Filter Card */}
        <div className="card-surface space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Scope Toggle: All Posts / My Posts */}
            <div className="grid grid-cols-2 gap-2 sm:inline-flex">
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-bold transition-colors cursor-pointer ${
                  scope === 'all'
                    ? 'border-[#12372A] bg-[#12372A] text-white'
                    : 'border-[#CFC9BA] bg-[#FBF9F4] text-[#12372A] hover:bg-[#E3F1E8]'
                }`}
              >
                {t('community.allPosts')}
              </button>
              <button
                type="button"
                onClick={() => setScope('mine')}
                className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-bold transition-colors cursor-pointer ${
                  scope === 'mine'
                    ? 'border-[#12372A] bg-[#12372A] text-white'
                    : 'border-[#CFC9BA] bg-[#FBF9F4] text-[#12372A] hover:bg-[#E3F1E8]'
                }`}
              >
                {t('community.myPosts')}
              </button>
            </div>

            <Button
              variant="lime"
              size="lg"
              onClick={() => {
                setEditingPost(null);
                setComposerOpen(true);
              }}
              className="w-full sm:w-auto"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
              {t('community.createPost')}
            </Button>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#555F59]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('community.searchPlaceholder')}
              aria-label={t('community.searchPlaceholder')}
              className="min-h-[44px] w-full rounded-[10px] border border-[#CFC9BA] bg-[#FBF9F4] pl-10 pr-10 py-2.5 text-sm text-[#1E2420] placeholder:text-[#6B726D] focus:border-[#1F6B45] focus:bg-white focus:outline-none sm:text-base"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={t('community.clearFilters')}
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[#555F59] hover:bg-[#E3F1E8]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Category Filter Chips */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`min-h-[44px] rounded-full border px-4 py-2 text-xs font-bold transition-colors cursor-pointer sm:text-sm ${
                categoryFilter === 'all'
                  ? 'border-[#1F6B45] bg-[#1F6B45] text-white'
                  : 'border-[#CFC9BA] bg-white text-[#12372A] hover:bg-[#E3F1E8]'
              }`}
            >
              {t('community.categories.all')}
            </button>

            {COMMUNITY_CATEGORIES.map((item) => {
              const Icon = item.icon;
              const active = categoryFilter === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setCategoryFilter(item.value)}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition-colors cursor-pointer sm:text-sm ${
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

        {/* Feed Content */}
        {isLoading ? (
          <Skeleton rows={3} />
        ) : isError ? (
          <ErrorState
            message={
              error instanceof Error ? error.message : t('community.toasts.loadError')
            }
            onRetry={() => void refetch()}
          />
        ) : posts.length === 0 ? (
          hasActiveFilters ? (
            <EmptyState
              title={t('community.empty.noSearchResultsTitle')}
              description={t('community.empty.noSearchResultsDesc')}
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setCategoryFilter('all');
                    setSearchQuery('');
                  }}
                >
                  {t('community.clearFilters')}
                </Button>
              }
            />
          ) : scope === 'mine' ? (
            <EmptyState
              title={t('community.empty.noMyPostsTitle')}
              description={t('community.empty.noMyPostsDesc')}
              action={
                <Button
                  variant="primary"
                  onClick={() => {
                    setEditingPost(null);
                    setComposerOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {t('community.createPost')}
                </Button>
              }
            />
          ) : (
            <EmptyState
              title={t('community.empty.noPostsTitle')}
              description={t('community.empty.noPostsDesc')}
              action={
                <Button
                  variant="primary"
                  onClick={() => {
                    setEditingPost(null);
                    setComposerOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {t('community.createPost')}
                </Button>
              }
            />
          )
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUser={user}
                likePending={Boolean(pendingLikes[post.id])}
                onToggleLike={(target) => void handleToggleLike(target)}
                onAddComment={handleAddComment}
                onDeleteComment={(comment) => setDeletingComment(comment)}
                onEdit={(target) => {
                  setEditingPost(target);
                  setComposerOpen(true);
                }}
                onDelete={(target) => setDeletingPost(target)}
                onReport={(target) => setReportingPost(target)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <PostComposerModal
        open={composerOpen}
        onClose={() => {
          setComposerOpen(false);
          setEditingPost(null);
        }}
        user={user}
        editingPost={editingPost}
        onSubmit={handleSavePost}
      />

      {/* Report Post Modal */}
      <ReportPostModal
        open={Boolean(reportingPost)}
        onClose={() => setReportingPost(null)}
        post={reportingPost}
        onSubmit={handleReportSubmit}
      />

      {/* Confirm Delete Post */}
      <Modal
        open={Boolean(deletingPost)}
        onClose={() => setDeletingPost(null)}
        title={t('community.confirmDelete.title')}
        maxWidth="max-w-md"
      >
        <p className="text-sm text-[#313A34]">{t('community.confirmDelete.message')}</p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="ghost"
            onClick={() => setDeletingPost(null)}
            disabled={confirmDeleting}
            className="w-full sm:w-auto"
          >
            {t('common.cancel')}
          </Button>
          <Button
            variant="danger"
            loading={confirmDeleting}
            onClick={() => void handleConfirmDeletePost()}
            className="w-full sm:w-auto"
          >
            {t('common.delete')}
          </Button>
        </div>
      </Modal>

      {/* Confirm Delete Comment */}
      <Modal
        open={Boolean(deletingComment)}
        onClose={() => setDeletingComment(null)}
        title={t('community.confirmDeleteComment.title')}
        maxWidth="max-w-md"
      >
        <p className="text-sm text-[#313A34]">{t('community.confirmDeleteComment.message')}</p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="ghost"
            onClick={() => setDeletingComment(null)}
            disabled={confirmDeleting}
            className="w-full sm:w-auto"
          >
            {t('common.cancel')}
          </Button>
          <Button
            variant="danger"
            loading={confirmDeleting}
            onClick={() => void handleConfirmDeleteComment()}
            className="w-full sm:w-auto"
          >
            {t('common.delete')}
          </Button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
