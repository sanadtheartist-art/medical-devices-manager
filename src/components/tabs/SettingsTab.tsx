import { useRef, useState, type ChangeEvent } from 'react';
import {
  CloudArrowUp,
  Database,
  Eye,
  FileCode,
  FileXls,
  FloppyDisk,
  Hospital,
  PencilLine,
  Printer,
  Trash,
  UploadSimple,
  X,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAppStore } from '../../store/useAppStore';
import type { CloudinarySettings, FieldNames, PersistedPayload, PrintSettings } from '../../types';
import { DEFAULT_CLOUDINARY_SETTINGS } from '../../utils/devices';
import { exportToExcel, exportToPDF, parseExcelFile } from '../../utils/export';
import { PageIntro } from '../PageIntro';

const FIELD_KEYS: (keyof FieldNames)[] = [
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

  const [facNameDraft, setFacNameDraft] = useState<string | null>(null);
  const [facLogoDraft, setFacLogoDraft] = useState<string | null>(null);
  const [psDraft, setPsDraft] = useState<PrintSettings | null>(null);
  const [fnDraft, setFnDraft] = useState<FieldNames | null>(null);
  const [cldDraft, setCldDraft] = useState<CloudinarySettings | null>(null);

  const facName = facNameDraft ?? facilityName;
  const facLogo = facLogoDraft ?? logoUrl;
  const psForm = psDraft ?? printSettings;
  const fnForm = fnDraft ?? fieldNames;
  const cldForm = cldDraft ?? cloudinarySettings;

  const setPsForm = (updater: (prev: PrintSettings) => PrintSettings) => {
    setPsDraft((prev) => updater(prev ?? printSettings));
  };

  const setFnForm = (updater: (prev: FieldNames) => FieldNames) => {
    setFnDraft((prev) => updater(prev ?? fieldNames));
  };

  const setCldForm = (updater: (prev: CloudinarySettings) => CloudinarySettings) => {
    setCldDraft((prev) => updater(prev ?? cloudinarySettings));
  };

  const excelImportRef = useRef<HTMLInputElement>(null);
  const jsonImportRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (
    e: ChangeEvent<HTMLInputElement>,
    key: 'headerLogo' | 'watermark' | 'footerLogo'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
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
    if (!ok) toast.error('يرجى السماح بالنوافذ المنبثقة');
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
    const json = JSON.stringify(
      { devices, history, facilityName, logoUrl, fieldNames, printSettings, cloudinarySettings },
      null,
      2
    );
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'medical_devices_backup.json';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('تم تنزيل النسخة الاحتياطية');
  };

  const handleImportJSON = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '{}')) as Partial<PersistedPayload>;
        await restoreFullPayload({
          devices: parsed.devices ?? devices,
          history: parsed.history ?? history,
          facilityName: parsed.facilityName ?? facilityName,
          logoUrl: parsed.logoUrl ?? logoUrl,
          fieldNames: parsed.fieldNames ? { ...fieldNames, ...parsed.fieldNames } : fieldNames,
          printSettings: parsed.printSettings
            ? {
                ...printSettings,
                ...parsed.printSettings,
                printFields: { ...printSettings.printFields, ...parsed.printSettings.printFields },
              }
            : printSettings,
        });
        toast.success(`تم الاستيراد بنجاح: ${(parsed.devices || devices).length} جهاز`);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'ملف غير صالح';
        toast.error('خطأ في قراءة الملف: ' + msg);
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleImportExcel = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { devices: imported, sheetName } = await parseExcelFile(file);
      importDevices(imported);
      toast.success(`تم استيراد ${imported.length} جهاز بنجاح (${sheetName})`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطأ في قراءة الملف';
      toast.error('خطأ: ' + msg);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      <PageIntro
        title="الإعدادات"
        text="اسم المستشفى وشعاره يظهران في التقارير. باقي الخيارات للطباعة وحفظ نسخة احتياطية، ويمكن تركها كما هي."
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Facility Info */}
        <div className="theme-card rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
            <Hospital size={19} className="text-[var(--primary)]" weight="duotone" />
            <h3 className="text-sm sm:text-base font-extrabold">معلومات المنشأة</h3>
          </div>
          <div className="p-5 space-y-3.5">
            <div>
              <label className="block text-xs font-bold mb-1">اسم المنشأة</label>
              <input
                value={facName}
                onChange={(e) => setFacNameDraft(e.target.value)}
                placeholder="اسم المستشفى أو المنشأة"
                className="w-full px-3.5 py-2 rounded-xl text-sm theme-input"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">شعار المنشأة (URL)</label>
              <input
                value={facLogo}
                onChange={(e) => setFacLogoDraft(e.target.value)}
                placeholder="رابط الشعار..."
                className="w-full px-3.5 py-2 rounded-xl text-sm theme-input"
              />
            </div>
            {facLogo && (
              <img
                src={facLogo}
                alt="شعار"
                className="max-h-16 rounded-xl border p-1"
                style={{ borderColor: 'var(--border)' }}
              />
            )}
            <button
              type="button"
              onClick={handleSaveFacility}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer"
              style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
            >
              <FloppyDisk size={16} weight="bold" />
              <span>حفظ الإعدادات</span>
            </button>
          </div>
        </div>

        {/* Data Management */}
        <div className="theme-card rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
            <Database size={19} className="text-[var(--primary)]" weight="duotone" />
            <h3 className="text-sm sm:text-base font-extrabold">إدارة البيانات والنسخ الاحتياطي</h3>
          </div>
          <div className="p-5 flex flex-col gap-2.5">
            <label
              className="inline-flex items-center gap-2 text-xs font-bold px-3 py-2 rounded-xl border cursor-pointer select-none"
              style={{ borderColor: 'var(--border)', background: 'var(--bg)' }}
            >
              <input
                type="checkbox"
                checked={includePhotoLinksInExcel}
                onChange={(e) => setIncludePhotoLinksInExcel(e.target.checked)}
                className="w-4 h-4"
                style={{ accentColor: 'var(--primary)' }}
              />
              <span>تضمين روابط الصور في النسخة الاحتياطية Excel</span>
            </label>
            <button
              type="button"
              onClick={() => {
                exportToExcel(devices, 'backup', fieldNames, {
                  includePhotoLinks: includePhotoLinksInExcel,
                });
                toast.success('تم تنزيل النسخة الاحتياطية Excel');
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-500 transition cursor-pointer"
            >
              <FileXls size={17} weight="bold" />
              <span>نسخ احتياطي Excel</span>
            </button>

            <button
              type="button"
              onClick={handleBackupJSON}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-sky-600 text-white hover:bg-sky-500 transition cursor-pointer"
            >
              <FileCode size={17} weight="bold" />
              <span>نسخ احتياطي JSON</span>
            </button>

            <input ref={excelImportRef} type="file" accept=".xlsx,.xls" onChange={handleImportExcel} className="hidden" />
            <button
              type="button"
              onClick={() => excelImportRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 transition cursor-pointer"
            >
              <UploadSimple size={17} weight="bold" />
              <span>استيراد Excel</span>
            </button>

            <input ref={jsonImportRef} type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
            <button
              type="button"
              onClick={() => jsonImportRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition hover:opacity-80 cursor-pointer"
              style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
            >
              <UploadSimple size={17} weight="bold" />
              <span>استيراد JSON</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (window.confirm('هل تريد حذف جميع البيانات؟ لا يمكن التراجع!')) {
                  clearAllDevices();
                  toast.success('تم حذف جميع البيانات');
                }
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-rose-600 text-white hover:bg-rose-500 transition cursor-pointer"
            >
              <Trash size={17} weight="bold" />
              <span>حذف جميع البيانات</span>
            </button>
          </div>
        </div>
      </div>

      {/* Cloudinary Photo Storage Settings */}
      <div className="theme-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
          <CloudArrowUp size={19} className="text-[var(--primary)]" weight="duotone" />
          <h3 className="text-sm sm:text-base font-extrabold">إعدادات Cloudinary لصور الأجهزة</h3>
        </div>
        <div className="p-5 space-y-4">
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-light)' }}>
            تُرفع صور الأجهزة مباشرة من المتصفح إلى حساب Cloudinary عبر{' '}
            <strong>Unsigned Upload Preset</strong> (من لوحة تحكم Cloudinary ← Settings ← Upload ← Add upload preset ← Signing Mode: Unsigned).
            لا تضع API Secret هنا أبداً. الصور للعرض داخل الموقع فقط ولا تُصدّر في Excel أو PDF.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold mb-1">Cloud Name</label>
              <input
                value={cldForm.cloudName}
                onChange={(e) => setCldForm((p) => ({ ...p, cloudName: e.target.value }))}
                placeholder="مثال: dxyz123abc"
                dir="ltr"
                className="w-full px-3.5 py-2 rounded-xl text-sm theme-input"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Unsigned Upload Preset</label>
              <input
                value={cldForm.uploadPreset}
                onChange={(e) => setCldForm((p) => ({ ...p, uploadPreset: e.target.value }))}
                placeholder="مثال: medical_devices_unsigned"
                dir="ltr"
                className="w-full px-3.5 py-2 rounded-xl text-sm theme-input"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">اسم المجلد (اختياري)</label>
              <input
                value={cldForm.folder}
                onChange={(e) => setCldForm((p) => ({ ...p, folder: e.target.value }))}
                placeholder="medical-devices"
                dir="ltr"
                className="w-full px-3.5 py-2 rounded-xl text-sm theme-input"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={handleSaveCloudinary}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer"
            style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
          >
            <FloppyDisk size={16} weight="bold" />
            <span>حفظ إعدادات Cloudinary</span>
          </button>
        </div>
      </div>

      {/* Print & Export Settings */}
      <div className="theme-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
          <Printer size={19} className="text-[var(--primary)]" weight="duotone" />
          <h3 className="text-sm sm:text-base font-extrabold">إعدادات الطباعة والتصدير</h3>
        </div>
        <div className="p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <ImageUploadBox
              label="📎 شعار الرأس (Header Logo)"
              image={psForm.headerLogo}
              accept="image/png,image/jpeg,image/svg+xml"
              placeholder="اضغط لرفع شعار PNG"
              onUpload={(e) => handleImageUpload(e, 'headerLogo')}
              onRemove={() => {
                setPsForm((p) => ({ ...p, headerLogo: '' }));
                updatePrintSettings({ headerLogo: '' });
                toast.info('تم حذف الصورة');
              }}
            />

            <ImageUploadBox
              label="💧 علامة مائية (Watermark)"
              image={psForm.watermark}
              accept="image/png,image/jpeg"
              placeholder="اضغط لرفع العلامة المائية"
              onUpload={(e) => handleImageUpload(e, 'watermark')}
              onRemove={() => {
                setPsForm((p) => ({ ...p, watermark: '' }));
                updatePrintSettings({ watermark: '' });
                toast.info('تم حذف الصورة');
              }}
            />

            <ImageUploadBox
              label="📎 أيقونة التذييل (Footer Icon)"
              image={psForm.footerLogo}
              accept="image/png,image/jpeg,image/svg+xml"
              placeholder="اضغط لرفع أيقونة صغيرة"
              onUpload={(e) => handleImageUpload(e, 'footerLogo')}
              onRemove={() => {
                setPsForm((p) => ({ ...p, footerLogo: '' }));
                updatePrintSettings({ footerLogo: '' });
                toast.info('تم حذف الصورة');
              }}
            />

            <div>
              <label className="block text-xs font-bold mb-1">📝 نص رأس الصفحة</label>
              <input
                value={psForm.headerText}
                onChange={(e) => setPsForm((p) => ({ ...p, headerText: e.target.value }))}
                placeholder="اسم المنشأة أو نص مخصص"
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">📝 نص فرعي للرأس</label>
              <input
                value={psForm.headerSubtitle}
                onChange={(e) => setPsForm((p) => ({ ...p, headerSubtitle: e.target.value }))}
                placeholder="مثال: قسم الهندسة الطبية"
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">📝 نص التذييل (Footer)</label>
              <input
                value={psForm.footerText}
                onChange={(e) => setPsForm((p) => ({ ...p, footerText: e.target.value }))}
                placeholder="DESIGNED BY : MAHMOUD SANAD"
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">🎨 لون التصدير الأساسي</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={psForm.primaryColor}
                  onChange={(e) => setPsForm((p) => ({ ...p, primaryColor: e.target.value }))}
                  className="w-11 h-10 rounded-lg border cursor-pointer bg-transparent"
                  style={{ borderColor: 'var(--border)' }}
                />
                <span className="text-xs font-mono font-bold">{psForm.primaryColor}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">💧 شفافية العلامة المائية</label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={5}
                  max={30}
                  value={psForm.watermarkOpacity}
                  onChange={(e) =>
                    setPsForm((p) => ({ ...p, watermarkOpacity: Number(e.target.value) }))
                  }
                  className="flex-1"
                  style={{ accentColor: 'var(--primary)' }}
                />
                <span className="text-xs font-num font-bold w-10 text-center">
                  {psForm.watermarkOpacity}%
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">📐 حجم الصفحة</label>
              <select
                value={psForm.pageSize}
                onChange={(e) =>
                  setPsForm((p) => ({ ...p, pageSize: e.target.value as PrintSettings['pageSize'] }))
                }
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              >
                <option value="A4">A4</option>
                <option value="Letter">Letter</option>
                <option value="Legal">Legal</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">↔️ اتجاه الصفحة</label>
              <select
                value={psForm.orientation}
                onChange={(e) =>
                  setPsForm((p) => ({
                    ...p,
                    orientation: e.target.value as PrintSettings['orientation'],
                  }))
                }
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              >
                <option value="landscape">أفقي — مناسب للجداول</option>
                <option value="portrait">رأسي</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">📏 هوامش الصفحة</label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={5}
                  max={20}
                  value={psForm.pageMarginMm}
                  onChange={(e) => setPsForm((p) => ({ ...p, pageMarginMm: Number(e.target.value) }))}
                  className="flex-1"
                  style={{ accentColor: 'var(--primary)' }}
                />
                <span className="text-xs font-num font-bold w-12 text-center">
                  {psForm.pageMarginMm} مم
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">🔠 حجم الخط</label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={8}
                  max={16}
                  value={psForm.fontSize}
                  onChange={(e) => setPsForm((p) => ({ ...p, fontSize: Number(e.target.value) }))}
                  className="flex-1"
                  style={{ accentColor: 'var(--primary)' }}
                />
                <span className="text-xs font-num font-bold w-10 text-center">
                  {psForm.fontSize} px
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">↕️ كثافة صفوف الجدول</label>
              <select
                value={psForm.rowDensity}
                onChange={(e) =>
                  setPsForm((p) => ({
                    ...p,
                    rowDensity: e.target.value as PrintSettings['rowDensity'],
                  }))
                }
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              >
                <option value="compact">مضغوط — صفوف أكثر في الصفحة</option>
                <option value="normal">عادي</option>
                <option value="comfortable">مريح — تباعد أكبر</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={psForm.showPageNumbers}
                onChange={(e) => setPsForm((p) => ({ ...p, showPageNumbers: e.target.checked }))}
                className="w-4 h-4"
                style={{ accentColor: 'var(--primary)' }}
              />
              <span>عرض أرقام الصفحات</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={psForm.showDate}
                onChange={(e) => setPsForm((p) => ({ ...p, showDate: e.target.checked }))}
                className="w-4 h-4"
                style={{ accentColor: 'var(--primary)' }}
              />
              <span>عرض التاريخ</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={psForm.showWatermark}
                onChange={(e) => setPsForm((p) => ({ ...p, showWatermark: e.target.checked }))}
                className="w-4 h-4"
                style={{ accentColor: 'var(--primary)' }}
              />
              <span>تفعيل العلامة المائية</span>
            </label>
            {([
              ['showHeader', 'عرض رأس التقرير'],
              ['showFooter', 'عرض تذييل التقرير'],
              ['showHeaderLogo', 'عرض شعار الرأس'],
              ['showFooterLogo', 'عرض أيقونة التذييل'],
              ['showRowNumbers', 'عرض ترقيم الصفوف'],
              ['repeatTableHeader', 'تكرار رأس الجدول بكل صفحة'],
              ['alternateRowColors', 'تظليل الصفوف بالتناوب'],
              ['highlightConditions', 'تمييز الحالة الفنية بالألوان'],
              ['printColors', 'طباعة الألوان والخلفيات'],
            ] as const).map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={psForm[key]}
                  onChange={(e) => setPsForm((p) => ({ ...p, [key]: e.target.checked }))}
                  className="w-4 h-4"
                  style={{ accentColor: 'var(--primary)' }}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div className="field-section">
            <h4>الأعمدة الظاهرة في قوائم الأجهزة المطبوعة</h4>
            <p className="field-hint">اختر المعلومات التي تظهر في ملف PDF وقائمة الطباعة.</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {FIELD_KEYS.map((key) => (
                <label key={key} className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={psForm.printFields[key]}
                    onChange={(e) =>
                      setPsForm((p) => ({
                        ...p,
                        printFields: { ...p.printFields, [key]: e.target.checked },
                      }))
                    }
                    className="w-4 h-4"
                    style={{ accentColor: 'var(--primary)' }}
                  />
                  <span>{fnForm[key]}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={handleSavePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer"
              style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
            >
              <FloppyDisk size={16} weight="bold" />
              <span>حفظ إعدادات الطباعة</span>
            </button>
            <button
              type="button"
              onClick={handlePreviewPrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border cursor-pointer"
              style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
            >
              <Eye size={16} weight="bold" />
              <span>معاينة</span>
            </button>
          </div>
        </div>
      </div>

      {/* Custom Field Names */}
      <div className="theme-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
          <PencilLine size={19} className="text-[var(--primary)]" weight="duotone" />
          <h3 className="text-sm sm:text-base font-extrabold">تخصيص أسماء الحقول</h3>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {FIELD_KEYS.map((key, idx) => (
              <div key={key}>
                <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--text-light)' }}>
                  حقل {idx + 1}
                </label>
                <input
                  value={fnForm[key]}
                  onChange={(e) => setFnForm((prev) => ({ ...prev, [key]: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
                />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={handleSaveFieldNames}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer"
            style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
          >
            <FloppyDisk size={16} weight="bold" />
            <span>حفظ أسماء الحقول</span>
          </button>
        </div>
      </div>

      <div className="text-center text-xs font-bold pt-2 pb-4" style={{ color: 'var(--text-light)' }}>
        DESIGNED BY : MAHMOUD SANAD | نظام إدارة الأجهزة الطبية React Edition
      </div>
    </div>
  );
}

function ImageUploadBox({
  label,
  image,
  accept,
  placeholder,
  onUpload,
  onRemove,
}: {
  label: string;
  image: string;
  accept: string;
  placeholder: string;
  onUpload: (e: ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <label className="block text-xs font-bold mb-1.5">{label}</label>
      <div
        onClick={() => inputRef.current?.click()}
        className="relative border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center gap-1.5 min-h-[104px] cursor-pointer transition hover:border-[var(--primary)]"
        style={{ borderColor: 'var(--border)', background: 'var(--bg)' }}
      >
        <input ref={inputRef} type="file" accept={accept} onChange={onUpload} className="hidden" />
        {image ? (
          <>
            <img src={image} alt={label} className="max-h-14 object-contain rounded" />
            <span className="text-[11px] font-bold text-emerald-400">تم الرفع ✓</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              title="حذف"
              className="absolute top-2 left-2 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
            >
              <X size={12} weight="bold" />
            </button>
          </>
        ) : (
          <>
            <UploadSimple size={22} style={{ color: 'var(--primary)' }} />
            <span className="text-xs font-semibold" style={{ color: 'var(--text-light)' }}>
              {placeholder}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
