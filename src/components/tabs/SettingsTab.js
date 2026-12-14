import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef, useState } from 'react';
import { CloudArrowUp, Database, Eye, FileCode, FileXls, FloppyDisk, Hospital, PencilLine, Printer, Trash, UploadSimple, X, } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAppStore } from '../../store/useAppStore';
import { DEFAULT_CLOUDINARY_SETTINGS } from '../../utils/devices';
import { exportToExcel, exportToPDF, parseExcelFile } from '../../utils/export';
import { PageIntro } from '../PageIntro';
const FIELD_KEYS = [
    'department',
    'deviceName',
    'brand',
    'model',
    'serialNumber',
    'originCountry',
    'supplyDate',
    'maintenanceContract',
    'condition',
    'notes',
];
export function SettingsTab() {
    const devices = useAppStore((s) => s.devices);
    const history = useAppStore((s) => s.history);
    const facilityName = useAppStore((s) => s.facilityName);
    const logoUrl = useAppStore((s) => s.logoUrl);
    const fieldNames = useAppStore((s) => s.fieldNames);
    const printSettings = useAppStore((s) => s.printSettings);
    const cloudinarySettings = useAppStore((s) => s.cloudinarySettings) ?? DEFAULT_CLOUDINARY_SETTINGS;
    const includePhotoLinksInExcel = useAppStore((s) => s.includePhotoLinksInExcel);
    const setIncludePhotoLinksInExcel = useAppStore((s) => s.setIncludePhotoLinksInExcel);
    const updateFacilitySettings = useAppStore((s) => s.updateFacilitySettings);
    const updatePrintSettings = useAppStore((s) => s.updatePrintSettings);
    const updateFieldNames = useAppStore((s) => s.updateFieldNames);
    const updateCloudinarySettings = useAppStore((s) => s.updateCloudinarySettings);
    const importDevices = useAppStore((s) => s.importDevices);
    const restoreFullPayload = useAppStore((s) => s.restoreFullPayload);
    const clearAllDevices = useAppStore((s) => s.clearAllDevices);
    const [facNameDraft, setFacNameDraft] = useState(null);
    const [facLogoDraft, setFacLogoDraft] = useState(null);
    const [psDraft, setPsDraft] = useState(null);
    const [fnDraft, setFnDraft] = useState(null);
    const [cldDraft, setCldDraft] = useState(null);
    const facName = facNameDraft ?? facilityName;
    const facLogo = facLogoDraft ?? logoUrl;
    const psForm = psDraft ?? printSettings;
    const fnForm = fnDraft ?? fieldNames;
    const cldForm = cldDraft ?? cloudinarySettings;
    const setPsForm = (updater) => {
        setPsDraft((prev) => updater(prev ?? printSettings));
    };
    const setFnForm = (updater) => {
        setFnDraft((prev) => updater(prev ?? fieldNames));
    };
    const setCldForm = (updater) => {
        setCldDraft((prev) => updater(prev ?? cloudinarySettings));
    };
    const excelImportRef = useRef(null);
    const jsonImportRef = useRef(null);
    const handleImageUpload = (e, key) => {
        const file = e.target.files?.[0];
        if (!file)
            return;
        if (file.size > 2 * 1024 * 1024) {
            toast.error('حجم الصورة يجب أن يكون أقل من 2MB');
            return;
        }
        const reader = new FileReader();
        reader.onload = (ev) => {
            const base64 = ev.target?.result;
            if (typeof base64 === 'string') {
                setPsForm((prev) => ({ ...prev, [key]: base64 }));
                updatePrintSettings({ [key]: base64 });
                toast.success('تم رفع الصورة بنجاح');
            }
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    };
    const handleSaveFacility = () => {
        updateFacilitySettings(facName, facLogo);
        setFacNameDraft(null);
        setFacLogoDraft(null);
        toast.success('تم حفظ الإعدادات');
    };
    const handleSavePrint = () => {
        updatePrintSettings(psForm);
        setPsDraft(null);
        toast.success('تم حفظ إعدادات الطباعة');
    };
    const handlePreviewPrint = () => {
        updatePrintSettings(psForm);
        const sample = devices.length
            ? devices.slice(0, 5)
            : [
                {
                    department: 'قسم نموذجي',
                    deviceName: 'جهاز نموذجي',
                    brand: 'ماركة',
                    model: 'موديل',
                    serialNumber: 'SN-001',
                    originCountry: 'مصر',
                    supplyDate: '2020',
                    maintenanceContract: 'لا يوجد',
                    condition: 'تعمل',
                    notes: '-',
                },
            ];
        const ok = exportToPDF(sample, 'معاينة إعدادات الطباعة', fnForm, psForm, facName);
        if (!ok)
            toast.error('يرجى السماح بالنوافذ المنبثقة');
    };
    const handleSaveFieldNames = () => {
        updateFieldNames(fnForm);
        setFnDraft(null);
        toast.success('تم حفظ أسماء الحقول');
    };
    const handleSaveCloudinary = () => {
        updateCloudinarySettings(cldForm);
        setCldDraft(null);
        toast.success('تم حفظ إعدادات Cloudinary');
    };
    const handleBackupJSON = () => {
        const json = JSON.stringify({ devices, history, facilityName, logoUrl, fieldNames, printSettings, cloudinarySettings }, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'medical_devices_backup.json';
        a.click();
        URL.revokeObjectURL(url);
        toast.success('تم تنزيل النسخة الاحتياطية');
    };
    const handleImportJSON = (e) => {
        const file = e.target.files?.[0];
        if (!file)
            return;
        const reader = new FileReader();
        reader.onload = async (ev) => {
            try {
                const parsed = JSON.parse(String(ev.target?.result || '{}'));
                await restoreFullPayload({
                    devices: parsed.devices ?? devices,
                    history: parsed.history ?? history,
                    facilityName: parsed.facilityName ?? facilityName,
                    logoUrl: parsed.logoUrl ?? logoUrl,
                    fieldNames: parsed.fieldNames ? { ...fieldNames, ...parsed.fieldNames } : fieldNames,
                    printSettings: parsed.printSettings
                        ? { ...printSettings, ...parsed.printSettings }
                        : printSettings,
                });
                toast.success(`تم الاستيراد بنجاح: ${(parsed.devices || devices).length} جهاز`);
            }
            catch (err) {
                const msg = err instanceof Error ? err.message : 'ملف غير صالح';
                toast.error('خطأ في قراءة الملف: ' + msg);
            }
            finally {
                e.target.value = '';
            }
        };
        reader.readAsText(file);
    };
    const handleImportExcel = async (e) => {
        const file = e.target.files?.[0];
        if (!file)
            return;
        try {
            const { devices: imported, sheetName } = await parseExcelFile(file);
            importDevices(imported);
            toast.success(`تم استيراد ${imported.length} جهاز بنجاح (${sheetName})`);
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'خطأ في قراءة الملف';
            toast.error('خطأ: ' + msg);
        }
        finally {
            e.target.value = '';
        }
    };
    return (_jsxs("div", { className: "space-y-5", children: [_jsx(PageIntro, { title: "\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A", text: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0648\u0634\u0639\u0627\u0631\u0647 \u064A\u0638\u0647\u0631\u0627\u0646 \u0641\u064A \u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631. \u0628\u0627\u0642\u064A \u0627\u0644\u062E\u064A\u0627\u0631\u0627\u062A \u0644\u0644\u0637\u0628\u0627\u0639\u0629 \u0648\u062D\u0641\u0638 \u0646\u0633\u062E\u0629 \u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629\u060C \u0648\u064A\u0645\u0643\u0646 \u062A\u0631\u0643\u0647\u0627 \u0643\u0645\u0627 \u0647\u064A." }), _jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-2 gap-5", children: [_jsxs("div", { className: "theme-card rounded-2xl overflow-hidden", children: [_jsxs("div", { className: "px-5 py-3.5 border-b flex items-center gap-2", style: { borderColor: 'var(--border)' }, children: [_jsx(Hospital, { size: 19, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("h3", { className: "text-sm sm:text-base font-extrabold", children: "\u0645\u0639\u0644\u0648\u0645\u0627\u062A \u0627\u0644\u0645\u0646\u0634\u0623\u0629" })] }), _jsxs("div", { className: "p-5 space-y-3.5", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0646\u0634\u0623\u0629" }), _jsx("input", { value: facName, onChange: (e) => setFacNameDraft(e.target.value), placeholder: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0623\u0648 \u0627\u0644\u0645\u0646\u0634\u0623\u0629", className: "w-full px-3.5 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0634\u0639\u0627\u0631 \u0627\u0644\u0645\u0646\u0634\u0623\u0629 (URL)" }), _jsx("input", { value: facLogo, onChange: (e) => setFacLogoDraft(e.target.value), placeholder: "\u0631\u0627\u0628\u0637 \u0627\u0644\u0634\u0639\u0627\u0631...", className: "w-full px-3.5 py-2 rounded-xl text-sm theme-input" })] }), facLogo && (_jsx("img", { src: facLogo, alt: "\u0634\u0639\u0627\u0631", className: "max-h-16 rounded-xl border p-1", style: { borderColor: 'var(--border)' } })), _jsxs("button", { type: "button", onClick: handleSaveFacility, className: "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(FloppyDisk, { size: 16, weight: "bold" }), _jsx("span", { children: "\u062D\u0641\u0638 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A" })] })] })] }), _jsxs("div", { className: "theme-card rounded-2xl overflow-hidden", children: [_jsxs("div", { className: "px-5 py-3.5 border-b flex items-center gap-2", style: { borderColor: 'var(--border)' }, children: [_jsx(Database, { size: 19, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("h3", { className: "text-sm sm:text-base font-extrabold", children: "\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A" })] }), _jsxs("div", { className: "p-5 flex flex-col gap-2.5", children: [_jsxs("label", { className: "inline-flex items-center gap-2 text-xs font-bold px-3 py-2 rounded-xl border cursor-pointer select-none", style: { borderColor: 'var(--border)', background: 'var(--bg)' }, children: [_jsx("input", { type: "checkbox", checked: includePhotoLinksInExcel, onChange: (e) => setIncludePhotoLinksInExcel(e.target.checked), className: "w-4 h-4", style: { accentColor: 'var(--primary)' } }), _jsx("span", { children: "\u062A\u0636\u0645\u064A\u0646 \u0631\u0648\u0627\u0628\u0637 \u0627\u0644\u0635\u0648\u0631 \u0641\u064A \u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629 Excel" })] }), _jsxs("button", { type: "button", onClick: () => {
                                            exportToExcel(devices, 'backup', fieldNames, {
                                                includePhotoLinks: includePhotoLinksInExcel,
                                            });
                                            toast.success('تم تنزيل النسخة الاحتياطية Excel');
                                        }, className: "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-500 transition cursor-pointer", children: [_jsx(FileXls, { size: 17, weight: "bold" }), _jsx("span", { children: "\u0646\u0633\u062E \u0627\u062D\u062A\u064A\u0627\u0637\u064A Excel" })] }), _jsxs("button", { type: "button", onClick: handleBackupJSON, className: "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-sky-600 text-white hover:bg-sky-500 transition cursor-pointer", children: [_jsx(FileCode, { size: 17, weight: "bold" }), _jsx("span", { children: "\u0646\u0633\u062E \u0627\u062D\u062A\u064A\u0627\u0637\u064A JSON" })] }), _jsx("input", { ref: excelImportRef, type: "file", accept: ".xlsx,.xls", onChange: handleImportExcel, className: "hidden" }), _jsxs("button", { type: "button", onClick: () => excelImportRef.current?.click(), className: "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 transition cursor-pointer", children: [_jsx(UploadSimple, { size: 17, weight: "bold" }), _jsx("span", { children: "\u0627\u0633\u062A\u064A\u0631\u0627\u062F Excel" })] }), _jsx("input", { ref: jsonImportRef, type: "file", accept: ".json", onChange: handleImportJSON, className: "hidden" }), _jsxs("button", { type: "button", onClick: () => jsonImportRef.current?.click(), className: "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition hover:opacity-80 cursor-pointer", style: { borderColor: 'var(--primary)', color: 'var(--primary)' }, children: [_jsx(UploadSimple, { size: 17, weight: "bold" }), _jsx("span", { children: "\u0627\u0633\u062A\u064A\u0631\u0627\u062F JSON" })] }), _jsxs("button", { type: "button", onClick: () => {
                                            if (window.confirm('هل تريد حذف جميع البيانات؟ لا يمكن التراجع!')) {
                                                clearAllDevices();
                                                toast.success('تم حذف جميع البيانات');
                                            }
                                        }, className: "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-rose-600 text-white hover:bg-rose-500 transition cursor-pointer", children: [_jsx(Trash, { size: 17, weight: "bold" }), _jsx("span", { children: "\u062D\u0630\u0641 \u062C\u0645\u064A\u0639 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A" })] })] })] })] }), _jsxs("div", { className: "theme-card rounded-2xl overflow-hidden", children: [_jsxs("div", { className: "px-5 py-3.5 border-b flex items-center gap-2", style: { borderColor: 'var(--border)' }, children: [_jsx(CloudArrowUp, { size: 19, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("h3", { className: "text-sm sm:text-base font-extrabold", children: "\u0625\u0639\u062F\u0627\u062F\u0627\u062A Cloudinary \u0644\u0635\u0648\u0631 \u0627\u0644\u0623\u062C\u0647\u0632\u0629" })] }), _jsxs("div", { className: "p-5 space-y-4", children: [_jsxs("p", { className: "text-xs leading-relaxed", style: { color: 'var(--text-light)' }, children: ["\u062A\u064F\u0631\u0641\u0639 \u0635\u0648\u0631 \u0627\u0644\u0623\u062C\u0647\u0632\u0629 \u0645\u0628\u0627\u0634\u0631\u0629 \u0645\u0646 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0625\u0644\u0649 \u062D\u0633\u0627\u0628 Cloudinary \u0639\u0628\u0631", ' ', _jsx("strong", { children: "Unsigned Upload Preset" }), " (\u0645\u0646 \u0644\u0648\u062D\u0629 \u062A\u062D\u0643\u0645 Cloudinary \u2190 Settings \u2190 Upload \u2190 Add upload preset \u2190 Signing Mode: Unsigned). \u0644\u0627 \u062A\u0636\u0639 API Secret \u0647\u0646\u0627 \u0623\u0628\u062F\u0627\u064B. \u0627\u0644\u0635\u0648\u0631 \u0644\u0644\u0639\u0631\u0636 \u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u0648\u0642\u0639 \u0641\u0642\u0637 \u0648\u0644\u0627 \u062A\u064F\u0635\u062F\u0651\u0631 \u0641\u064A Excel \u0623\u0648 PDF."] }), _jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-3.5", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "Cloud Name" }), _jsx("input", { value: cldForm.cloudName, onChange: (e) => setCldForm((p) => ({ ...p, cloudName: e.target.value })), placeholder: "\u0645\u062B\u0627\u0644: dxyz123abc", dir: "ltr", className: "w-full px-3.5 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "Unsigned Upload Preset" }), _jsx("input", { value: cldForm.uploadPreset, onChange: (e) => setCldForm((p) => ({ ...p, uploadPreset: e.target.value })), placeholder: "\u0645\u062B\u0627\u0644: medical_devices_unsigned", dir: "ltr", className: "w-full px-3.5 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0627\u0633\u0645 \u0627\u0644\u0645\u062C\u0644\u062F (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)" }), _jsx("input", { value: cldForm.folder, onChange: (e) => setCldForm((p) => ({ ...p, folder: e.target.value })), placeholder: "medical-devices", dir: "ltr", className: "w-full px-3.5 py-2 rounded-xl text-sm theme-input" })] })] }), _jsxs("button", { type: "button", onClick: handleSaveCloudinary, className: "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(FloppyDisk, { size: 16, weight: "bold" }), _jsx("span", { children: "\u062D\u0641\u0638 \u0625\u0639\u062F\u0627\u062F\u0627\u062A Cloudinary" })] })] })] }), _jsxs("div", { className: "theme-card rounded-2xl overflow-hidden", children: [_jsxs("div", { className: "px-5 py-3.5 border-b flex items-center gap-2", style: { borderColor: 'var(--border)' }, children: [_jsx(Printer, { size: 19, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("h3", { className: "text-sm sm:text-base font-extrabold", children: "\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0637\u0628\u0627\u0639\u0629 \u0648\u0627\u0644\u062A\u0635\u062F\u064A\u0631" })] }), _jsxs("div", { className: "p-5 space-y-5", children: [_jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4", children: [_jsx(ImageUploadBox, { label: "\uD83D\uDCCE \u0634\u0639\u0627\u0631 \u0627\u0644\u0631\u0623\u0633 (Header Logo)", image: psForm.headerLogo, accept: "image/png,image/jpeg,image/svg+xml", placeholder: "\u0627\u0636\u063A\u0637 \u0644\u0631\u0641\u0639 \u0634\u0639\u0627\u0631 PNG", onUpload: (e) => handleImageUpload(e, 'headerLogo'), onRemove: () => {
                                            setPsForm((p) => ({ ...p, headerLogo: '' }));
                                            updatePrintSettings({ headerLogo: '' });
                                            toast.info('تم حذف الصورة');
                                        } }), _jsx(ImageUploadBox, { label: "\uD83D\uDCA7 \u0639\u0644\u0627\u0645\u0629 \u0645\u0627\u0626\u064A\u0629 (Watermark)", image: psForm.watermark, accept: "image/png,image/jpeg", placeholder: "\u0627\u0636\u063A\u0637 \u0644\u0631\u0641\u0639 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0627\u0644\u0645\u0627\u0626\u064A\u0629", onUpload: (e) => handleImageUpload(e, 'watermark'), onRemove: () => {
                                            setPsForm((p) => ({ ...p, watermark: '' }));
                                            updatePrintSettings({ watermark: '' });
                                            toast.info('تم حذف الصورة');
                                        } }), _jsx(ImageUploadBox, { label: "\uD83D\uDCCE \u0623\u064A\u0642\u0648\u0646\u0629 \u0627\u0644\u062A\u0630\u064A\u064A\u0644 (Footer Icon)", image: psForm.footerLogo, accept: "image/png,image/jpeg,image/svg+xml", placeholder: "\u0627\u0636\u063A\u0637 \u0644\u0631\u0641\u0639 \u0623\u064A\u0642\u0648\u0646\u0629 \u0635\u063A\u064A\u0631\u0629", onUpload: (e) => handleImageUpload(e, 'footerLogo'), onRemove: () => {
                                            setPsForm((p) => ({ ...p, footerLogo: '' }));
                                            updatePrintSettings({ footerLogo: '' });
                                            toast.info('تم حذف الصورة');
                                        } }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\uD83D\uDCDD \u0646\u0635 \u0631\u0623\u0633 \u0627\u0644\u0635\u0641\u062D\u0629" }), _jsx("input", { value: psForm.headerText, onChange: (e) => setPsForm((p) => ({ ...p, headerText: e.target.value })), placeholder: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0646\u0634\u0623\u0629 \u0623\u0648 \u0646\u0635 \u0645\u062E\u0635\u0635", className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\uD83D\uDCDD \u0646\u0635 \u0641\u0631\u0639\u064A \u0644\u0644\u0631\u0623\u0633" }), _jsx("input", { value: psForm.headerSubtitle, onChange: (e) => setPsForm((p) => ({ ...p, headerSubtitle: e.target.value })), placeholder: "\u0645\u062B\u0627\u0644: \u0642\u0633\u0645 \u0627\u0644\u0647\u0646\u062F\u0633\u0629 \u0627\u0644\u0637\u0628\u064A\u0629", className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\uD83D\uDCDD \u0646\u0635 \u0627\u0644\u062A\u0630\u064A\u064A\u0644 (Footer)" }), _jsx("input", { value: psForm.footerText, onChange: (e) => setPsForm((p) => ({ ...p, footerText: e.target.value })), placeholder: "DESIGNED BY : MAHMOUD SANAD", className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\uD83C\uDFA8 \u0644\u0648\u0646 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0623\u0633\u0627\u0633\u064A" }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("input", { type: "color", value: psForm.primaryColor, onChange: (e) => setPsForm((p) => ({ ...p, primaryColor: e.target.value })), className: "w-11 h-10 rounded-lg border cursor-pointer bg-transparent", style: { borderColor: 'var(--border)' } }), _jsx("span", { className: "text-xs font-mono font-bold", children: psForm.primaryColor })] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\uD83D\uDCA7 \u0634\u0641\u0627\u0641\u064A\u0629 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0627\u0644\u0645\u0627\u0626\u064A\u0629" }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("input", { type: "range", min: 5, max: 30, value: psForm.watermarkOpacity, onChange: (e) => setPsForm((p) => ({ ...p, watermarkOpacity: Number(e.target.value) })), className: "flex-1", style: { accentColor: 'var(--primary)' } }), _jsxs("span", { className: "text-xs font-num font-bold w-10 text-center", children: [psForm.watermarkOpacity, "%"] })] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\uD83D\uDCD0 \u062D\u062C\u0645 \u0627\u0644\u0635\u0641\u062D\u0629" }), _jsxs("select", { value: psForm.pageSize, onChange: (e) => setPsForm((p) => ({ ...p, pageSize: e.target.value })), className: "w-full px-3 py-2 rounded-xl text-sm theme-input", children: [_jsx("option", { value: "A4", children: "A4" }), _jsx("option", { value: "Letter", children: "Letter" })] })] })] }), _jsxs("div", { className: "flex flex-wrap gap-5 pt-1", children: [_jsxs("label", { className: "inline-flex items-center gap-2 text-xs font-bold cursor-pointer", children: [_jsx("input", { type: "checkbox", checked: psForm.showPageNumbers, onChange: (e) => setPsForm((p) => ({ ...p, showPageNumbers: e.target.checked })), className: "w-4 h-4", style: { accentColor: 'var(--primary)' } }), _jsx("span", { children: "\u0639\u0631\u0636 \u0623\u0631\u0642\u0627\u0645 \u0627\u0644\u0635\u0641\u062D\u0627\u062A" })] }), _jsxs("label", { className: "inline-flex items-center gap-2 text-xs font-bold cursor-pointer", children: [_jsx("input", { type: "checkbox", checked: psForm.showDate, onChange: (e) => setPsForm((p) => ({ ...p, showDate: e.target.checked })), className: "w-4 h-4", style: { accentColor: 'var(--primary)' } }), _jsx("span", { children: "\u0639\u0631\u0636 \u0627\u0644\u062A\u0627\u0631\u064A\u062E" })] }), _jsxs("label", { className: "inline-flex items-center gap-2 text-xs font-bold cursor-pointer", children: [_jsx("input", { type: "checkbox", checked: psForm.showWatermark, onChange: (e) => setPsForm((p) => ({ ...p, showWatermark: e.target.checked })), className: "w-4 h-4", style: { accentColor: 'var(--primary)' } }), _jsx("span", { children: "\u062A\u0641\u0639\u064A\u0644 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0627\u0644\u0645\u0627\u0626\u064A\u0629" })] })] }), _jsxs("div", { className: "flex items-center gap-2.5 flex-wrap", children: [_jsxs("button", { type: "button", onClick: handleSavePrint, className: "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(FloppyDisk, { size: 16, weight: "bold" }), _jsx("span", { children: "\u062D\u0641\u0638 \u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0637\u0628\u0627\u0639\u0629" })] }), _jsxs("button", { type: "button", onClick: handlePreviewPrint, className: "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border cursor-pointer", style: { borderColor: 'var(--primary)', color: 'var(--primary)' }, children: [_jsx(Eye, { size: 16, weight: "bold" }), _jsx("span", { children: "\u0645\u0639\u0627\u064A\u0646\u0629" })] })] })] })] }), _jsxs("div", { className: "theme-card rounded-2xl overflow-hidden", children: [_jsxs("div", { className: "px-5 py-3.5 border-b flex items-center gap-2", style: { borderColor: 'var(--border)' }, children: [_jsx(PencilLine, { size: 19, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("h3", { className: "text-sm sm:text-base font-extrabold", children: "\u062A\u062E\u0635\u064A\u0635 \u0623\u0633\u0645\u0627\u0621 \u0627\u0644\u062D\u0642\u0648\u0644" })] }), _jsxs("div", { className: "p-5 space-y-4", children: [_jsx("div", { className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3", children: FIELD_KEYS.map((key, idx) => (_jsxs("div", { children: [_jsxs("label", { className: "block text-[11px] font-bold mb-1", style: { color: 'var(--text-light)' }, children: ["\u062D\u0642\u0644 ", idx + 1] }), _jsx("input", { value: fnForm[key], onChange: (e) => setFnForm((prev) => ({ ...prev, [key]: e.target.value })), className: "w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input" })] }, key))) }), _jsxs("button", { type: "button", onClick: handleSaveFieldNames, className: "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(FloppyDisk, { size: 16, weight: "bold" }), _jsx("span", { children: "\u062D\u0641\u0638 \u0623\u0633\u0645\u0627\u0621 \u0627\u0644\u062D\u0642\u0648\u0644" })] })] })] }), _jsx("div", { className: "text-center text-xs font-bold pt-2 pb-4", style: { color: 'var(--text-light)' }, children: "DESIGNED BY : MAHMOUD SANAD | \u0646\u0638\u0627\u0645 \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0623\u062C\u0647\u0632\u0629 \u0627\u0644\u0637\u0628\u064A\u0629 React Edition" })] }));
}
function ImageUploadBox({ label, image, accept, placeholder, onUpload, onRemove, }) {
    const inputRef = useRef(null);
    return (_jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1.5", children: label }), _jsxs("div", { onClick: () => inputRef.current?.click(), className: "relative border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center gap-1.5 min-h-[104px] cursor-pointer transition hover:border-[var(--primary)]", style: { borderColor: 'var(--border)', background: 'var(--bg)' }, children: [_jsx("input", { ref: inputRef, type: "file", accept: accept, onChange: onUpload, className: "hidden" }), image ? (_jsxs(_Fragment, { children: [_jsx("img", { src: image, alt: label, className: "max-h-14 object-contain rounded" }), _jsx("span", { className: "text-[11px] font-bold text-emerald-400", children: "\u062A\u0645 \u0627\u0644\u0631\u0641\u0639 \u2713" }), _jsx("button", { type: "button", onClick: (e) => {
                                    e.stopPropagation();
                                    onRemove();
                                }, title: "\u062D\u0630\u0641", className: "absolute top-2 left-2 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer", children: _jsx(X, { size: 12, weight: "bold" }) })] })) : (_jsxs(_Fragment, { children: [_jsx(UploadSimple, { size: 22, style: { color: 'var(--primary)' } }), _jsx("span", { className: "text-xs font-semibold", style: { color: 'var(--text-light)' }, children: placeholder })] }))] })] }));
}
