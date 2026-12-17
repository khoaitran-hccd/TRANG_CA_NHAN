import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Loader2, Upload, X } from 'lucide-react';
import { uploadAsset } from '../../lib/storage';

interface ImageUploaderProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  aspectClass?: string;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  label,
  value,
  onChange,
  folder = 'images',
  aspectClass = 'aspect-video',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const url = await uploadAsset(file, folder);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi upload ảnh');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-stone-700">{label}</label>
      <div className="flex flex-col gap-2">
        <div
          className={`relative overflow-hidden rounded-xl border border-dashed border-stone-300 bg-stone-50 ${aspectClass} flex items-center justify-center`}
        >
          {value ? (
            <>
              <img src={value} alt={label} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => onChange('')}
                className="absolute top-2 right-2 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80"
                title="Xóa ảnh"
              >
                <X className="h-4 w-4" />
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center gap-1 text-stone-400 p-4 text-center">
              <ImageIcon className="h-8 w-8" />
              <span className="text-xs">Chưa có ảnh</span>
            </div>
          )}
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/80">
              <Loader2 className="h-6 w-6 animate-spin text-rose-600" />
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Dán link ảnh hoặc bấm Tải lên..."
            className="flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-sm focus:border-rose-500 focus:outline-none"
          />
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-800 px-3 py-1.5 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            <span>Tải lên</span>
          </button>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    </div>
  );
};
