import type { CloudinarySettings } from '../types';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export function isCloudinaryConfigured(cfg?: CloudinarySettings): boolean {
  return Boolean(cfg?.cloudName?.trim() && cfg?.uploadPreset?.trim());
}

export function getCloudinaryThumbUrl(url: string, size = 160): string {
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  return url.replace('/upload/', `/upload/w_${size},h_${size},c_fill,q_auto,f_auto/`);
}

export async function uploadImageToCloudinary(
  file: File,
  cfg: CloudinarySettings
): Promise<string> {
  const cloudName = cfg.cloudName.trim();
  const uploadPreset = cfg.uploadPreset.trim();
  const folder = cfg.folder.trim();

  if (!cloudName || !uploadPreset) {
    throw new Error('يرجى إدخال بيانات Cloudinary (Cloud Name و Upload Preset) من صفحة الإعدادات أولاً');
  }

  if (!file.type.startsWith('image/')) {
    throw new Error('الملف المختار ليس صورة صالحة');
  }

  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('حجم الصورة يتجاوز الحد الأقصى (10 ميجابايت)');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);
  if (folder) {
    formData.append('folder', folder);
  }

  const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
    method: 'POST',
    body: formData,
  });

  const data = (await res.json()) as {
    secure_url?: string;
    url?: string;
    error?: { message?: string };
  };

  if (!res.ok) {
    throw new Error(data.error?.message || `فشل رفع الصورة (${res.status})`);
  }

  const url = data.secure_url || data.url;
  if (!url) {
    throw new Error('لم يُرجع Cloudinary رابط الصورة');
  }

  return url;
}
