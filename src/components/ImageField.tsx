import { ImagePlus, Trash2 } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { isValidImageSrc } from '../lib/crypto';

interface ImageFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  placeholder?: string;
}

export function ImageField({ label, value, onChange, placeholder }: ImageFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string>('');

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a PNG, JPG, or WebP image file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      const img = new Image();
      img.onload = () => {
        // Compress uploaded images cleanly so localStorage stays responsive
        const maxDim = 1000;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          onChange(result);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/webp', 0.82);
        onChange(compressed);
      };
      img.onerror = () => setError('Could not read the selected image.');
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const hasPreview = Boolean(value) && isValidImageSrc(value);

  return (
    <div className="field-group">
      <label className="field-label">{label}</label>
      <div className="image-field-row">
        <div className="image-field-preview">
          {hasPreview ? (
            <img src={value} alt={label} referrerPolicy="no-referrer" />
          ) : (
            <ImagePlus size={20} strokeWidth={1.6} />
          )}
        </div>
        <div className="image-field-controls">
          <input
            type="text"
            className="field-input"
            value={value.startsWith('data:') ? '(Uploaded local image)' : value}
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
            >
              <ImagePlus size={14} strokeWidth={1.8} />
              Upload
            </button>
            {value && (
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
