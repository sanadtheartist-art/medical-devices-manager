import { useRef, useState, type ChangeEvent } from 'react';
import { Camera, Gear, MagnifyingGlassPlus, Trash, UploadSimple } from '@phosphor-icons/react';
import { toast } from 'sonner';
import {
  getCloudinaryThumbUrl,
  isCloudinaryConfigured,
  uploadImageToCloudinary,
} from '../services/cloudinary';
import { useAppStore } from '../store/useAppStore';
import { DEFAULT_CLOUDINARY_SETTINGS } from '../utils/devices';
import { PhotoLightboxModal } from './PhotoLightboxModal';

interface DevicePhotosFieldProps {
  photos: string[];
  onChange: (nextPhotos: string[]) => void;
  title?: string;
}

export function DevicePhotosField({ photos, onChange, title }: DevicePhotosFieldProps) {
  const cloudinarySettings = useAppStore((s) => s.cloudinarySettings) ?? DEFAULT_CLOUDINARY_SETTINGS;
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const setEditingDeviceIndex = useAppStore((s) => s.setEditingDeviceIndex);
  const setDuplicateSourceIndex = useAppStore((s) => s.setDuplicateSourceIndex);

  const [uploadingCount, setUploadingCount] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const configured = isCloudinaryConfigured(cloudinarySettings);

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;

    if (!configured) {
      toast.error('يرجى إدخال إعدادات Cloudinary (Cloud Name و Upload Preset) في الإعدادات أولاً');
      return;
    }

    setUploadingCount(files.length);
    const uploadedUrls: string[] = [];
    let failed = 0;

    for (const file of files) {
      try {
        const url = await uploadImageToCloudinary(file, cloudinarySettings);
        uploadedUrls.push(url);
      } catch (err: unknown) {
        failed++;
        const msg = err instanceof Error ? err.message : 'فشل رفع الصورة';
        toast.error(msg);
      }
    }

    setUploadingCount(0);
    if (uploadedUrls.length > 0) {
      onChange([...photos, ...uploadedUrls]);
      toast.success(`تم رفع ${uploadedUrls.length} صورة إلى Cloudinary`);
    } else if (failed > 0 && uploadedUrls.length === 0) {
      // errors already toasted
    }
  };

  const removePhoto = (idx: number) => {
    onChange(photos.filter((_, i) => i !== idx));
  };

  const goToCloudinarySettings = () => {
    setEditingDeviceIndex(null);
    setDuplicateSourceIndex(null);
    setActiveTab('settings');
  };

  return (
    <div
      className="rounded-xl p-3.5 border space-y-3"
      style={{
        borderColor: 'var(--border)',
        background: 'rgba(var(--primary-rgb), 0.04)',
      }}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <div className="text-xs font-extrabold flex items-center gap-1.5">
            <Camera size={16} className="text-[var(--primary)]" weight="duotone" />
            <span>صور الجهاز (Cloudinary)</span>
            {photos.length > 0 && (
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-bold font-num"
                style={{ background: 'rgba(var(--primary-rgb), 0.16)', color: 'var(--primary)' }}
              >
                {photos.length}
              </span>
            )}
          </div>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-light)' }}>
            تُعرض الصور داخل الموقع فقط ولا يتم تصديرها في ملفات Excel أو PDF أو CSV.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!configured && (
            <button
              type="button"
              onClick={goToCloudinarySettings}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 cursor-pointer"
            >
              <Gear size={14} />
              <span>إعداد Cloudinary</span>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFilesSelected}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploadingCount > 0}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
            style={{
              borderColor: 'var(--primary)',
              color: 'var(--primary)',
              background: 'var(--card)',
            }}
          >
            <UploadSimple size={15} weight="bold" />
            <span>{uploadingCount > 0 ? `جاري الرفع (${uploadingCount})...` : 'إضافة صور'}</span>
          </button>
        </div>
      </div>

      {!configured && (
        <div className="text-[11px] font-semibold text-amber-400">
          ⚠️ Cloudinary غير مُفعّل بعد — أدخل Cloud Name و Unsigned Upload Preset من تبويب الإعدادات لتفعيل الرفع.
        </div>
      )}

      {photos.length > 0 && (
        <div className="flex flex-wrap gap-2.5">
          {photos.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="relative group w-20 h-20 rounded-xl overflow-hidden border"
              style={{ borderColor: 'var(--border)', background: 'var(--card)' }}
            >
              <img
                src={getCloudinaryThumbUrl(url)}
                alt={`${title || 'جهاز'} ${idx + 1}`}
                onClick={() => setLightboxIndex(idx)}
                className="w-full h-full object-cover cursor-pointer transition group-hover:scale-105"
              />
              <button
                type="button"
                onClick={() => setLightboxIndex(idx)}
                title="تكبير الصورة"
                className="absolute bottom-1 right-1 w-6 h-6 rounded-lg bg-black/65 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer"
              >
                <MagnifyingGlassPlus size={13} />
              </button>
              <button
                type="button"
                onClick={() => removePhoto(idx)}
                title="حذف الصورة من الجهاز"
                className="absolute top-1 left-1 w-6 h-6 rounded-lg bg-rose-600/90 text-white flex items-center justify-center opacity-85 hover:opacity-100 transition cursor-pointer"
              >
                <Trash size={12} weight="bold" />
              </button>
            </div>
          ))}
        </div>
      )}

      {lightboxIndex !== null && (
        <PhotoLightboxModal
          photos={photos}
          initialIndex={lightboxIndex}
          title={title}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>
  );
}
