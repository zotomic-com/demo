import { ImagePlus, Trash2 } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { isValidImageSrc } from '../lib/crypto';
import { toPoliteError } from '../lib/errors';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface ImageFieldProps {
  label?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  placeholder?: string;
  hideRemove?: boolean;
}

const MEDIA_BUCKET = 'site-media';

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read-failed'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('read-failed'));
        return;
      }
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('read-failed'));
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

async function compressToWebpBlob(file: File): Promise<Blob> {
  const img = await loadImageFromFile(file);
  const maxDim = 1200;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/webp', 0.85)
  );
  return blob ?? file;
}

export function ImageField({ label, value, onChange, placeholder, hideRemove }: ImageFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string>('');
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setError('');
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a PNG, JPG, or WebP image file.');
      input.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Please choose an image smaller than 10 MB.');
      input.value = '';
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      // Offline demo fallback only (no Supabase configured)
      try {
        const img = await loadImageFromFile(file);
        const maxDim = 1000;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') onChange(reader.result);
          };
          reader.readAsDataURL(file);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        onChange(canvas.toDataURL('image/webp', 0.82));
      } catch {
        setError('Could not read the selected image.');
      } finally {
        input.value = '';
      }
      return;
    }

    // Upload to Supabase Storage (admin-only write policy on `site-media`)
    setUploading(true);
    try {
      const blob = await compressToWebpBlob(file);
      const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.webp`;
      const { error: uploadError } = await supabase.storage.from(MEDIA_BUCKET).upload(path, blob, {
        contentType: blob.type || 'image/webp',
        cacheControl: '3600',
        upsert: false,
      });
      if (uploadError) {
        setError(
          toPoliteError(
            uploadError,
            'Could not upload the image. Please make sure you are signed in as an admin.'
          )
        );
        return;
      }
      const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
      if (!data.publicUrl) {
        setError('Could not resolve the uploaded image URL.');
        return;
      }
      onChange(data.publicUrl);
    } catch (err) {
      setError(toPoliteError(err, 'Could not upload the image. Please try again.'));
    } finally {
      setUploading(false);
      input.value = '';
    }
  };

  const hasPreview = Boolean(value) && isValidImageSrc(value);

  return (
    <div className="field-group">
      {label ? <label className="field-label">{label}</label> : null}
      <div className="image-field-row">
        <div className="image-field-preview">
          {hasPreview ? (
            <img src={value} alt={label ?? 'Product image'} referrerPolicy="no-referrer" />
          ) : (
            <ImagePlus size={20} strokeWidth={1.6} />
          )}
        </div>
        <div className="image-field-controls">
          <input
            type="text"
            className="field-input"
            value={value.startsWith('data:') ? '(Legacy inline image — re-upload to Storage)' : value}
            onChange={(e) => {
              setError('');
              onChange(e.target.value);
            }}
            placeholder={placeholder ?? 'https://... or upload an image'}
          />
          <div className="image-field-actions">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handleFileChange}
            />
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
            >
              <ImagePlus size={14} strokeWidth={1.8} />
              {uploading ? 'Uploading…' : 'Upload'}
            </button>
            {!hideRemove && value && (
              <button
                type="button"
                className="btn btn-ghost btn-xs btn-danger-ghost"
                onClick={() => {
                  setError('');
                  onChange('');
                }}
              >
                <Trash2 size={14} strokeWidth={1.8} />
                Remove
              </button>
            )}
          </div>
          {error && <span className="field-error">{error}</span>}
        </div>
      </div>
    </div>
  );
}
