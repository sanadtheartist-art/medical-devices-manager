import { useEffect, useState } from 'react';
import { CaretLeft, CaretRight, Images, X } from '@phosphor-icons/react';

interface PhotoLightboxModalProps {
  photos: string[];
  initialIndex?: number;
  title?: string;
  onClose: () => void;
}

export function PhotoLightboxModal({
  photos,
  initialIndex = 0,
  title,
  onClose,
}: PhotoLightboxModalProps) {
  const [idx, setIdx] = useState(() =>
    Math.min(Math.max(0, initialIndex), Math.max(0, photos.length - 1))
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' && idx > 0) setIdx((i) => i - 1);
      else if (e.key === 'ArrowLeft' && idx < photos.length - 1) setIdx((i) => i + 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [idx, photos.length, onClose]);

  if (!photos.length) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center p-4 bg-black/85 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl flex items-center justify-between text-white mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <Images size={20} className="text-[var(--primary)] shrink-0" />
          <span className="font-bold text-sm truncate">{title || 'صور الجهاز'}</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-white/15 font-num shrink-0">
            {idx + 1} / {photos.length}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
        >
          <X size={20} />
        </button>
      </div>

      <div className="relative w-full max-w-4xl flex items-center justify-center">
        {photos.length > 1 && (
          <button
            type="button"
            disabled={idx <= 0}
            onClick={() => setIdx((i) => Math.max(0, i - 1))}
            className="absolute right-2 z-10 w-10 h-10 rounded-full bg-black/60 text-white hover:bg-black/80 disabled:opacity-30 flex items-center justify-center cursor-pointer"
          >
            <CaretRight size={20} weight="bold" />
          </button>
        )}

        <img
          src={photos[idx]}
          alt={title || 'صورة الجهاز'}
          className="max-h-[72vh] max-w-full rounded-2xl object-contain shadow-2xl border border-white/10"
        />

        {photos.length > 1 && (
          <button
            type="button"
            disabled={idx >= photos.length - 1}
            onClick={() => setIdx((i) => Math.min(photos.length - 1, i + 1))}
            className="absolute left-2 z-10 w-10 h-10 rounded-full bg-black/60 text-white hover:bg-black/80 disabled:opacity-30 flex items-center justify-center cursor-pointer"
          >
            <CaretLeft size={20} weight="bold" />
          </button>
        )}
      </div>

      {photos.length > 1 && (
        <div className="flex items-center gap-2 mt-4 overflow-x-auto max-w-full p-1">
          {photos.map((url, i) => (
            <button
              key={`${url}-${i}`}
              type="button"
              onClick={() => setIdx(i)}
              className={`w-14 h-14 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer transition ${
                i === idx ? 'border-[var(--primary)] scale-105' : 'border-white/20 opacity-60 hover:opacity-100'
              }`}
            >
              <img src={url} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
