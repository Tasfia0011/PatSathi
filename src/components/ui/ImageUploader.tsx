import { useRef, useState } from 'react';
import { Camera, Trash2, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { storageService } from '../../services/storageService';

export interface UploadedImageItem {
  url: string;
  caption?: string;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

export function ImageUploader({
  images,
  onChange,
  label,
  hint,
  maxImages = 4,
}: {
  images: UploadedImageItem[];
  onChange: (next: UploadedImageItem[]) => void;
  label: string;
  hint?: string;
  maxImages?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);

    const remaining = maxImages - images.length;
    if (remaining <= 0) {
      setError(t('upload.maxLimit', { max: maxImages }));
      return;
    }

    const picked = Array.from(files).slice(0, remaining);
    const results: UploadedImageItem[] = [];

    for (let i = 0; i < picked.length; i++) {
      const file = picked[i];
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError(t('upload.invalidType'));
        continue;
      }
      if (file.size > MAX_BYTES) {
        setError(t('upload.tooLarge'));
        continue;
      }
      setProgress(Math.round(((i + 0.5) / picked.length) * 100));
      const url = await storageService.uploadImage(file, 'samples');
      results.push({ url, caption: file.name });
      setProgress(Math.round(((i + 1) / picked.length) * 100));
    }

    if (results.length > 0) {
      onChange([...images, ...results]);
    }
    window.setTimeout(() => setProgress(null), 400);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-3">
      <div>
        <span className="block text-sm font-semibold text-[#12372A]">{label}</span>
        {hint && <p className="mt-0.5 text-xs text-[#555F59]">{hint}</p>}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex min-h-[44px] items-center gap-2 rounded-[10px] border-2 border-dashed border-[#1F6B45]/50 bg-[#E3F1E8]/50 px-4 py-2.5 text-sm font-semibold text-[#12372A] hover:bg-[#E3F1E8]"
        >
          <Upload className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
          <span>{t('upload.chooseButton')}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (inputRef.current) {
              inputRef.current.setAttribute('capture', 'environment');
              inputRef.current.click();
            }
          }}
          className="flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#CFC9BA] bg-white px-4 py-2.5 text-sm font-semibold text-[#12372A] hover:bg-[#F6EBD3]/50"
        >
          <Camera className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
          <span>{t('upload.camera')}</span>
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => void handleFiles(e.target.files)}
      />

      {progress !== null && (
        <div className="w-full overflow-hidden rounded-full bg-[#E5E0D5]">
          <div
            className="h-2 bg-[#1F6B45] transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {error && <p className="text-xs font-medium text-[#B3261E]">{error}</p>}

      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((img, idx) => (
            <div
              key={`${img.url.slice(0, 24)}-${idx}`}
              className="group relative overflow-hidden rounded-xl border border-[#E5E0D5] bg-white"
            >
              <img
                src={img.url}
                alt={img.caption ?? `Uploaded image ${idx + 1}`}
                className="h-32 w-full object-cover"
              />
              <button
                type="button"
                onClick={() => onChange(images.filter((_, i) => i !== idx))}
                aria-label="Remove image"
                className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#B3261E] shadow hover:bg-white"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
