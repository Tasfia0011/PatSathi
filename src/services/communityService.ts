import type {
  CommunityCategory,
  CommunityComment,
  CommunityPost,
  CommunityReport,
  CommunityReportReason,
  UserRole,
} from '../types';
import { requireSupabaseClient } from './supabaseClient';

const MEDIA_BUCKET = 'patsathi-media';
export const COMMUNITY_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const COMMUNITY_IMAGE_MAX_BYTES = 5 * 1024 * 1024; // 5 MB

interface DbCommunityPostRow {
  id: string;
  author_id: string;
  category: CommunityCategory;
  content: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

interface DbCommunityCommentRow {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
}

interface DbCommunityLikeRow {
  post_id: string;
  user_id: string;
}

interface DbCommunityProfileRow {
  id: string;
  name: string;
  district: string | null;
  avatar_url: string | null;
  role: UserRole;
}

interface DbCommunityReportRow {
  id: string;
  post_id: string | null;
  reporter_id: string;
  reason: CommunityReportReason;
  details: string | null;
  post_content_snapshot: string;
  post_image_snapshot: string | null;
  post_author_id: string | null;
  post_author_name: string;
  post_author_district: string | null;
  status: CommunityReport['status'];
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export function validateCommunityImageFile(file: File): 'INVALID_TYPE' | 'FILE_TOO_LARGE' | null {
  if (!COMMUNITY_IMAGE_TYPES.includes(file.type as (typeof COMMUNITY_IMAGE_TYPES)[number])) {
    return 'INVALID_TYPE';
  }
  if (file.size > COMMUNITY_IMAGE_MAX_BYTES) {
    return 'FILE_TOO_LARGE';
  }
  return null;
}

async function getAuthenticatedUserId(expectedUserId?: string): Promise<string> {
  const supabase = requireSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error('AUTH_REQUIRED');
  }
  if (expectedUserId && user.id !== expectedUserId) {
    throw new Error('PERMISSION_DENIED');
  }
  return user.id;
}

async function uploadCommunityImage(userId: string, file: File): Promise<string> {
  const validationError = validateCommunityImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const supabase = requireSupabaseClient();
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${userId}/community/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${cleanName}`;

  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });

  if (error) {
    throw new Error(`IMAGE_UPLOAD_FAILED: ${error.message}`);
  }

  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

async function fetchProfilesMap(userIds: string[]): Promise<Map<string, DbCommunityProfileRow>> {
  const map = new Map<string, DbCommunityProfileRow>();
  const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
  if (uniqueIds.length === 0) return map;

  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('community_profiles')
    .select('id, name, district, avatar_url, role')
    .in('id', uniqueIds);

  if (error) {
    throw new Error(error.message);
  }

  for (const row of (data ?? []) as DbCommunityProfileRow[]) {
    map.set(row.id, row);
  }
  return map;
}

export interface ListPostsOptions {
  currentUserId: string;
  category?: CommunityCategory | 'all';
  authorId?: string;
  search?: string;
}

export const communityService = {
  async listPosts(options: ListPostsOptions): Promise<CommunityPost[]> {
    const supabase = requireSupabaseClient();

    let query = supabase
      .from('community_posts')
      .select('id, author_id, category, content, image_url, created_at, updated_at')
      .order('created_at', { ascending: false });

    if (options.category && options.category !== 'all') {
      query = query.eq('category', options.category);
    }
    if (options.authorId) {
      query = query.eq('author_id', options.authorId);
    }

    const { data: postRows, error: postsError } = await query;
    if (postsError) {
      throw new Error(postsError.message);
    }

    const posts = (postRows ?? []) as DbCommunityPostRow[];
    if (posts.length === 0) {
      return [];
    }

    const postIds = posts.map((p) => p.id);

    const [commentsRes, likesRes] = await Promise.all([
      supabase
        .from('community_comments')
        .select('id, post_id, author_id, content, created_at')
        .in('post_id', postIds)
        .order('created_at', { ascending: true }),
      supabase
        .from('community_likes')
        .select('post_id, user_id')
        .in('post_id', postIds),
    ]);

    if (commentsRes.error) {
      throw new Error(commentsRes.error.message);
    }
    if (likesRes.error) {
      throw new Error(likesRes.error.message);
    }

    const commentRows = (commentsRes.data ?? []) as DbCommunityCommentRow[];
    const likeRows = (likesRes.data ?? []) as DbCommunityLikeRow[];

    const profileIds = [
      ...posts.map((p) => p.author_id),
      ...commentRows.map((c) => c.author_id),
    ];
    const profilesMap = await fetchProfilesMap(profileIds);

    const commentsByPost = new Map<string, CommunityComment[]>();
    for (const c of commentRows) {
      const profile = profilesMap.get(c.author_id);
      const list = commentsByPost.get(c.post_id) ?? [];
      list.push({
        id: c.id,
        postId: c.post_id,
        authorId: c.author_id,
        authorName: profile?.name ?? 'PatShathi User',
        authorAvatarUrl: profile?.avatar_url ?? undefined,
        authorDistrict: profile?.district ?? undefined,
        content: c.content,
        createdAt: c.created_at,
      });
      commentsByPost.set(c.post_id, list);
    }

    const likesByPost = new Map<string, Set<string>>();
    for (const l of likeRows) {
      const set = likesByPost.get(l.post_id) ?? new Set<string>();
      set.add(l.user_id);
      likesByPost.set(l.post_id, set);
    }

    let mapped: CommunityPost[] = posts.map((row) => {
      const profile = profilesMap.get(row.author_id);
      const postComments = commentsByPost.get(row.id) ?? [];
      const postLikes = likesByPost.get(row.id) ?? new Set<string>();
      return {
        id: row.id,
        authorId: row.author_id,
        authorName: profile?.name ?? 'PatShathi Farmer',
        authorAvatarUrl: profile?.avatar_url ?? undefined,
        authorDistrict: profile?.district ?? undefined,
        authorRole: profile?.role,
        category: row.category,
        content: row.content,
        imageUrl: row.image_url ?? undefined,
        likesCount: postLikes.size,
        likedByMe: postLikes.has(options.currentUserId),
        commentsCount: postComments.length,
        comments: postComments,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    });

    const keyword = options.search?.trim().toLowerCase();
    if (keyword) {
      mapped = mapped.filter(
        (post) =>
          post.content.toLowerCase().includes(keyword) ||
          post.authorName.toLowerCase().includes(keyword) ||
          (post.authorDistrict ?? '').toLowerCase().includes(keyword),
      );
    }

    return mapped;
  },

  async createPost(input: {
    authorId: string;
    category: CommunityCategory;
    content: string;
    imageFile?: File | null;
  }): Promise<void> {
    const trimmed = input.content.trim();
    if (!trimmed) {
      throw new Error('EMPTY_POST');
    }
    if (trimmed.length > 2000) {
      throw new Error('POST_TOO_LONG');
    }

    const userId = await getAuthenticatedUserId(input.authorId);
    const supabase = requireSupabaseClient();

    let imageUrl: string | null = null;
    if (input.imageFile) {
      imageUrl = await uploadCommunityImage(userId, input.imageFile);
    }

    const { error } = await supabase.from('community_posts').insert({
      author_id: userId,
      category: input.category,
      content: trimmed,
      image_url: imageUrl,
    });

    if (error) {
      throw new Error(error.message);
    }
  },

  async updatePost(input: {
    postId: string;
    authorId: string;
    category: CommunityCategory;
    content: string;
    existingImageUrl?: string;
    imageFile?: File | null;
    removeImage?: boolean;
  }): Promise<void> {
    const trimmed = input.content.trim();
    if (!trimmed) {
      throw new Error('EMPTY_POST');
    }
    if (trimmed.length > 2000) {
      throw new Error('POST_TOO_LONG');
    }

    const userId = await getAuthenticatedUserId(input.authorId);
    const supabase = requireSupabaseClient();

    let nextImageUrl: string | null = input.removeImage ? null : (input.existingImageUrl ?? null);
    if (input.imageFile) {
      nextImageUrl = await uploadCommunityImage(userId, input.imageFile);
    }

    const { data, error } = await supabase
      .from('community_posts')
      .update({
        category: input.category,
        content: trimmed,
        image_url: nextImageUrl,
      })
      .eq('id', input.postId)
      .eq('author_id', userId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }
    if (!data) {
      throw new Error('PERMISSION_DENIED');
    }
  },

  async deletePost(postId: string, authorId: string): Promise<void> {
    const userId = await getAuthenticatedUserId(authorId);
    const supabase = requireSupabaseClient();

    const { data, error } = await supabase
      .from('community_posts')
      .delete()
      .eq('id', postId)
      .eq('author_id', userId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }
    if (!data) {
      throw new Error('PERMISSION_DENIED');
    }
  },

  async toggleLike(postId: string, userId: string, currentlyLiked: boolean): Promise<void> {
    const authUserId = await getAuthenticatedUserId(userId);
    const supabase = requireSupabaseClient();

    if (currentlyLiked) {
      const { error } = await supabase
        .from('community_likes')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', authUserId);
      if (error) {
        throw new Error(error.message);
      }
      return;
    }

    const { error } = await supabase.from('community_likes').insert({
      post_id: postId,
      user_id: authUserId,
    });

    // Ignore duplicate key conflict if user double-clicked
    if (error && error.code !== '23505') {
      throw new Error(error.message);
    }
  },

  async addComment(input: {
    postId: string;
    authorId: string;
    content: string;
  }): Promise<void> {
    const trimmed = input.content.trim();
    if (!trimmed) {
      throw new Error('EMPTY_COMMENT');
    }
    if (trimmed.length > 1000) {
      throw new Error('COMMENT_TOO_LONG');
    }

    const userId = await getAuthenticatedUserId(input.authorId);
    const supabase = requireSupabaseClient();

    const { error } = await supabase.from('community_comments').insert({
      post_id: input.postId,
      author_id: userId,
      content: trimmed,
    });

    if (error) {
      throw new Error(error.message);
    }
  },

  async deleteComment(commentId: string, authorId: string): Promise<void> {
    const userId = await getAuthenticatedUserId(authorId);
    const supabase = requireSupabaseClient();

    const { data, error } = await supabase
      .from('community_comments')
      .delete()
      .eq('id', commentId)
      .eq('author_id', userId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }
    if (!data) {
      throw new Error('PERMISSION_DENIED');
    }
  },

  async reportPost(input: {
    post: CommunityPost;
    reporterId: string;
    reason: CommunityReportReason;
    details?: string;
  }): Promise<void> {
    const userId = await getAuthenticatedUserId(input.reporterId);
    const supabase = requireSupabaseClient();

    const { error } = await supabase.from('community_reports').insert({
      post_id: input.post.id,
      reporter_id: userId,
      reason: input.reason,
      details: input.details?.trim() || null,
      post_content_snapshot: input.post.content,
      post_image_snapshot: input.post.imageUrl ?? null,
      post_author_id: input.post.authorId,
      post_author_name: input.post.authorName,
      post_author_district: input.post.authorDistrict ?? null,
      status: 'open',
    });

    if (error) {
      if (error.code === '23505') {
        throw new Error('ALREADY_REPORTED');
      }
      throw new Error(error.message);
    }
  },

  async listReports(): Promise<CommunityReport[]> {
    await getAuthenticatedUserId();
    const supabase = requireSupabaseClient();

    const { data, error } = await supabase
      .from('community_reports')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    const rows = (data ?? []) as DbCommunityReportRow[];
    const profilesMap = await fetchProfilesMap(rows.map((r) => r.reporter_id));

    return rows.map((row) => ({
      id: row.id,
      postId: row.post_id ?? undefined,
      reporterId: row.reporter_id,
      reporterName: profilesMap.get(row.reporter_id)?.name ?? 'PatShathi User',
      reason: row.reason,
      details: row.details ?? undefined,
      postContentSnapshot: row.post_content_snapshot,
      postImageSnapshot: row.post_image_snapshot ?? undefined,
      postAuthorId: row.post_author_id ?? undefined,
      postAuthorName: row.post_author_name,
      postAuthorDistrict: row.post_author_district ?? undefined,
      status: row.status,
      reviewedBy: row.reviewed_by ?? undefined,
      reviewedAt: row.reviewed_at ?? undefined,
      createdAt: row.created_at,
    }));
  },

  async removeReportedPost(input: {
    reportId: string;
    postId?: string;
    adminId: string;
  }): Promise<void> {
    const authAdminId = await getAuthenticatedUserId(input.adminId);
    const supabase = requireSupabaseClient();

    if (input.postId) {
      const { error: deleteErr } = await supabase
        .from('community_posts')
        .delete()
        .eq('id', input.postId);

      if (deleteErr) {
        throw new Error(deleteErr.message);
      }
    }

    const { error: updateErr } = await supabase
      .from('community_reports')
      .update({
        status: 'removed',
        reviewed_by: authAdminId,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', input.reportId);

    if (updateErr) {
      throw new Error(updateErr.message);
    }
  },

  async dismissReport(input: { reportId: string; adminId: string }): Promise<void> {
    const authAdminId = await getAuthenticatedUserId(input.adminId);
    const supabase = requireSupabaseClient();

    const { error } = await supabase
      .from('community_reports')
      .update({
        status: 'dismissed',
        reviewed_by: authAdminId,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', input.reportId);

    if (error) {
      throw new Error(error.message);
    }
  },
};
