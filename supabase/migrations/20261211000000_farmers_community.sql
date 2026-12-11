-- PatSathi Farmers Community Migration
-- Creates tables, constraints, indexes, view, RLS policies, and storage policies
-- for Farmers Community posts, comments, likes, and moderation reports.

-- 1. Public-safe profile view for community attribution (never exposes email or phone)
CREATE OR REPLACE VIEW public.community_profiles AS
SELECT
  id,
  name,
  district,
  avatar_url,
  role
FROM public.profiles;

GRANT SELECT ON public.community_profiles TO authenticated;

-- 2. Helper function to verify admin role without recursive RLS issues
CREATE OR REPLACE FUNCTION public.is_community_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND COALESCE(suspended, false) = false
  );
$$;

REVOKE ALL ON FUNCTION public.is_community_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_community_admin() TO authenticated;

-- 3. Community Posts
CREATE TABLE IF NOT EXISTS public.community_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('cultivation', 'retting', 'quality', 'market')),
  content text NOT NULL CHECK (char_length(trim(content)) > 0 AND char_length(content) <= 2000),
  image_url text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_community_posts_created_at
  ON public.community_posts (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_community_posts_category_created_at
  ON public.community_posts (category, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_community_posts_author_id
  ON public.community_posts (author_id);

CREATE OR REPLACE FUNCTION public.set_community_post_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_community_posts_updated_at ON public.community_posts;
CREATE TRIGGER trg_community_posts_updated_at
  BEFORE UPDATE ON public.community_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_community_post_updated_at();

-- 4. Community Comments
CREATE TABLE IF NOT EXISTS public.community_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(trim(content)) > 0 AND char_length(content) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_community_comments_post_created
  ON public.community_comments (post_id, created_at ASC);

-- 5. Community Likes (unique per user + post)
CREATE TABLE IF NOT EXISTS public.community_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT community_likes_unique_post_user UNIQUE (post_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_community_likes_post_id
  ON public.community_likes (post_id);

-- 6. Community Reports (for user reporting + admin moderation)
CREATE TABLE IF NOT EXISTS public.community_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NULL REFERENCES public.community_posts(id) ON DELETE SET NULL,
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (reason IN ('inappropriate', 'spam', 'misleading', 'other')),
  details text NULL CHECK (details IS NULL OR char_length(details) <= 500),
  post_content_snapshot text NOT NULL,
  post_image_snapshot text NULL,
  post_author_id uuid NULL,
  post_author_name text NOT NULL,
  post_author_district text NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'removed', 'dismissed')),
  reviewed_by uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_community_reports_status_created
  ON public.community_reports (status, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_community_reports_unique_open_per_user
  ON public.community_reports (post_id, reporter_id)
  WHERE post_id IS NOT NULL AND status = 'open';

-- 7. Row Level Security (RLS)
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_reports ENABLE ROW LEVEL SECURITY;

-- Posts policies
DROP POLICY IF EXISTS "community_posts_select_authenticated" ON public.community_posts;
CREATE POLICY "community_posts_select_authenticated"
  ON public.community_posts
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "community_posts_insert_own" ON public.community_posts;
CREATE POLICY "community_posts_insert_own"
  ON public.community_posts
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "community_posts_update_own" ON public.community_posts;
CREATE POLICY "community_posts_update_own"
  ON public.community_posts
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "community_posts_delete_own_or_admin" ON public.community_posts;
CREATE POLICY "community_posts_delete_own_or_admin"
  ON public.community_posts
  FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id OR public.is_community_admin());

-- Comments policies
DROP POLICY IF EXISTS "community_comments_select_authenticated" ON public.community_comments;
CREATE POLICY "community_comments_select_authenticated"
  ON public.community_comments
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "community_comments_insert_own" ON public.community_comments;
CREATE POLICY "community_comments_insert_own"
  ON public.community_comments
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "community_comments_delete_own_or_admin" ON public.community_comments;
CREATE POLICY "community_comments_delete_own_or_admin"
  ON public.community_comments
  FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id OR public.is_community_admin());

-- Likes policies
DROP POLICY IF EXISTS "community_likes_select_authenticated" ON public.community_likes;
CREATE POLICY "community_likes_select_authenticated"
  ON public.community_likes
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "community_likes_insert_own" ON public.community_likes;
CREATE POLICY "community_likes_insert_own"
  ON public.community_likes
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "community_likes_delete_own" ON public.community_likes;
CREATE POLICY "community_likes_delete_own"
  ON public.community_likes
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Reports policies
DROP POLICY IF EXISTS "community_reports_select_own_or_admin" ON public.community_reports;
CREATE POLICY "community_reports_select_own_or_admin"
  ON public.community_reports
  FOR SELECT
  TO authenticated
  USING (auth.uid() = reporter_id OR public.is_community_admin());

DROP POLICY IF EXISTS "community_reports_insert_own" ON public.community_reports;
CREATE POLICY "community_reports_insert_own"
  ON public.community_reports
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "community_reports_update_admin_only" ON public.community_reports;
CREATE POLICY "community_reports_update_admin_only"
  ON public.community_reports
  FOR UPDATE
  TO authenticated
  USING (public.is_community_admin())
  WITH CHECK (public.is_community_admin());

DROP POLICY IF EXISTS "community_reports_delete_admin_only" ON public.community_reports;
CREATE POLICY "community_reports_delete_admin_only"
  ON public.community_reports
  FOR DELETE
  TO authenticated
  USING (public.is_community_admin());

-- 8. Storage Bucket & Community Scoped Policies
INSERT INTO storage.buckets (id, name, public)
VALUES ('patsathi-media', 'patsathi-media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Community media public read" ON storage.objects;
CREATE POLICY "Community media public read"
  ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'patsathi-media'
    AND (storage.foldername(name))[2] = 'community'
  );

DROP POLICY IF EXISTS "Community media owner upload" ON storage.objects;
CREATE POLICY "Community media owner upload"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'patsathi-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND (storage.foldername(name))[2] = 'community'
  );

DROP POLICY IF EXISTS "Community media owner update" ON storage.objects;
CREATE POLICY "Community media owner update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'patsathi-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND (storage.foldername(name))[2] = 'community'
  );

DROP POLICY IF EXISTS "Community media owner or admin delete" ON storage.objects;
CREATE POLICY "Community media owner or admin delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'patsathi-media'
    AND (storage.foldername(name))[2] = 'community'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_community_admin()
    )
  );
