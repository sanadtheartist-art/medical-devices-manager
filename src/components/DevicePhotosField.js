import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef, useState } from 'react';
import { Camera, Gear, MagnifyingGlassPlus, Trash, UploadSimple } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { getCloudinaryThumbUrl, isCloudinaryConfigured, uploadImageToCloudinary, } from '../services/cloudinary';
import { useAppStore } from '../store/useAppStore';
import { DEFAULT_CLOUDINARY_SETTINGS } from '../utils/devices';
import { CameraCaptureModal } from './CameraCaptureModal';
import { PhotoLightboxModal } from './PhotoLightboxModal';
export function DevicePhotosField({ photos, onChange, title, label = 'صور الجهاز (Cloudinary)', hint = 'تُعرض الصور داخل الموقع فقط (أو في عمود الروابط الاختياري عند تصدير Excel).', }) {
    const cloudinarySettings = useAppStore((s) => s.cloudinarySettings) ?? DEFAULT_CLOUDINARY_SETTINGS;
    const setActiveTab = useAppStore((s) => s.setActiveTab);
    const setEditingDeviceIndex = useAppStore((s) => s.setEditingDeviceIndex);
    const setDuplicateSourceIndex = useAppStore((s) => s.setDuplicateSourceIndex);
    const setMaintenanceDeviceIndex = useAppStore((s) => s.setMaintenanceDeviceIndex);
    const [uploadingCount, setUploadingCount] = useState(0);
    const [lightboxIndex, setLightboxIndex] = useState(null);
    const [cameraOpen, setCameraOpen] = useState(false);
    const fileInputRef = useRef(null);
    const captureInputRef = useRef(null);
    const configured = isCloudinaryConfigured(cloudinarySettings);
    const uploadFiles = async (files) => {
        if (!files.length)
            return;
        if (!configured) {
            toast.error('يرجى إدخال إعدادات Cloudinary (Cloud Name و Upload Preset) في الإعدادات أولاً');
            return;
        }
        setUploadingCount(files.length);
        const uploadedUrls = [];
        for (const file of files) {
            try {
                const url = await uploadImageToCloudinary(file, cloudinarySettings);
                uploadedUrls.push(url);
            }
            catch (err) {
                const msg = err instanceof Error ? err.message : 'فشل رفع الصورة';
                toast.error(msg);
            }
        }
        setUploadingCount(0);
        if (uploadedUrls.length > 0) {
            onChange([...photos, ...uploadedUrls]);
            toast.success(`تم رفع ${uploadedUrls.length} صورة إلى Cloudinary`);
        }
    };
    const handleFilesSelected = async (e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        await uploadFiles(files);
    };
    const removePhoto = (idx) => {
        onChange(photos.filter((_, i) => i !== idx));
    };
    const goToCloudinarySettings = () => {
        setEditingDeviceIndex(null);
        setDuplicateSourceIndex(null);
        setMaintenanceDeviceIndex(null);
        setActiveTab('settings');
    };
    return (_jsxs("div", { className: "rounded-xl p-3.5 border space-y-3", style: {
            borderColor: 'var(--border)',
            background: 'rgba(var(--primary-rgb), 0.04)',
        }, children: [_jsxs("div", { className: "flex items-center justify-between gap-2 flex-wrap", children: [_jsxs("div", { children: [_jsxs("div", { className: "text-xs font-extrabold flex items-center gap-1.5", children: [_jsx(Camera, { size: 16, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("span", { children: label }), photos.length > 0 && (_jsx("span", { className: "px-2 py-0.5 rounded-full text-[10px] font-bold font-num", style: { background: 'rgba(var(--primary-rgb), 0.16)', color: 'var(--primary)' }, children: photos.length }))] }), _jsx("p", { className: "text-[11px] mt-0.5", style: { color: 'var(--text-light)' }, children: hint })] }), _jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [!configured && (_jsxs("button", { type: "button", onClick: goToCloudinarySettings, className: "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 cursor-pointer", children: [_jsx(Gear, { size: 14 }), _jsx("span", { children: "\u0625\u0639\u062F\u0627\u062F Cloudinary" })] })), _jsx("input", { ref: fileInputRef, type: "file", accept: "image/*", multiple: true, onChange: handleFilesSelected, className: "hidden" }), _jsx("input", { ref: captureInputRef, type: "file", accept: "image/*", capture: "environment", onChange: handleFilesSelected, className: "hidden" }), _jsxs("button", { type: "button", disabled: uploadingCount > 0, onClick: () => {
                                    if (!configured) {
                                        toast.error('يرجى إعداد Cloudinary أولاً');
                                        return;
                                    }
                                    setCameraOpen(true);
                                }, className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-50 cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(Camera, { size: 15, weight: "bold" }), _jsx("span", { children: "\u0627\u0644\u062A\u0642\u0627\u0637 \u0635\u0648\u0631\u0629" })] }), _jsxs("button", { type: "button", disabled: uploadingCount > 0, onClick: () => fileInputRef.current?.click(), className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition hover:opacity-90 disabled:opacity-50 cursor-pointer", style: {
                                    borderColor: 'var(--primary)',
                                    color: 'var(--primary)',
                                    background: 'var(--card)',
                                }, children: [_jsx(UploadSimple, { size: 15, weight: "bold" }), _jsx("span", { children: uploadingCount > 0 ? `جاري الرفع (${uploadingCount})...` : 'اختيار صور' })] })] })] }), !configured && (_jsx("div", { className: "text-[11px] font-semibold text-amber-400", children: "\u26A0\uFE0F Cloudinary \u063A\u064A\u0631 \u0645\u064F\u0641\u0639\u0651\u0644 \u0628\u0639\u062F \u2014 \u0623\u062F\u062E\u0644 Cloud Name \u0648 Unsigned Upload Preset \u0645\u0646 \u062A\u0628\u0648\u064A\u0628 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0644\u062A\u0641\u0639\u064A\u0644 \u0627\u0644\u0631\u0641\u0639." })), photos.length > 0 && (_jsx("div", { className: "flex flex-wrap gap-2.5", children: photos.map((url, idx) => (_jsxs("div", { className: "relative group w-20 h-20 rounded-xl overflow-hidden border", style: { borderColor: 'var(--border)', background: 'var(--card)' }, children: [_jsx("img", { src: getCloudinaryThumbUrl(url), alt: `${title || 'صورة'} ${idx + 1}`, onClick: () => setLightboxIndex(idx), className: "w-full h-full object-cover cursor-pointer transition group-hover:scale-105" }), _jsx("button", { type: "button", onClick: () => setLightboxIndex(idx), title: "\u062A\u0643\u0628\u064A\u0631 \u0627\u0644\u0635\u0648\u0631\u0629", className: "absolute bottom-1 right-1 w-6 h-6 rounded-lg bg-black/65 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer", children: _jsx(MagnifyingGlassPlus, { size: 13 }) }), _jsx("button", { type: "button", onClick: () => removePhoto(idx), title: "\u062D\u0630\u0641 \u0627\u0644\u0635\u0648\u0631\u0629", className: "absolute top-1 left-1 w-6 h-6 rounded-lg bg-rose-600/90 text-white flex items-center justify-center opacity-85 hover:opacity-100 transition cursor-pointer", children: _jsx(Trash, { size: 12, weight: "bold" }) })] }, `${url}-${idx}`))) })), cameraOpen && (_jsx(CameraCaptureModal, { onCapture: (file) => void uploadFiles([file]), onFallbackFilePick: () => captureInputRef.current?.click(), onClose: () => setCameraOpen(false) })), lightboxIndex !== null && (_jsx(PhotoLightboxModal, { photos: photos, initialIndex: lightboxIndex, title: title, onClose: () => setLightboxIndex(null) }))] }));
}
