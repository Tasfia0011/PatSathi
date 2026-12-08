import { getSupabaseClient } from './supabaseClient';

const MEDIA_BUCKET = 'patsathi-media';

export const storageService = {
  async uploadImage(file: File, folder = 'uploads'): Promise<string> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `${user.id}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${cleanName}`;
        const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
          cacheControl: '3600',
          upsert: false,
        });
        if (!error) {
          const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
          return data.publicUrl;
        }
      }
    }

    // Fallback for unauthenticated/offline preview
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read image'));
      reader.readAsDataURL(file);
    });
  },
};
