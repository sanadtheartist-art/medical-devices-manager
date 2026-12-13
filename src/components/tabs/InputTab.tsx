import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowsClockwise,
  FileXls,
  FloppyDisk,
  MagicWand,
  PlusCircle,
  Sparkle,
  X,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAppStore } from '../../store/useAppStore';
import type { Device } from '../../types';
import { parseExcelFile } from '../../utils/export';
import { getDeviceSuggestions, type DeviceTemplateSuggestion } from '../../utils/suggestions';

const EMPTY_DEVICE: Device = {
  department: '',
  deviceName: '',
  brand: '',
  model: '',
  serialNumber: '',
  originCountry: '',
  supplyDate: '',
  maintenanceContract: '',
  condition: '',
  notes: '',
};

const AUTO_SUGGEST_KEY = 'medicalDevicesAutoSuggest';

function loadAutoSuggestPref(): boolean {
  try {
    const raw = localStorage.getItem(AUTO_SUGGEST_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function InputTab() {
  const devices = useAppStore((s) => s.devices);
  const snapshotDevices = useAppStore((s) => s.snapshotDevices);
  const fieldNames = useAppStore((s) => s.fieldNames);
  const addDevice = useAppStore((s) => s.addDevice);
  const importDevices = useAppStore((s) => s.importDevices);

  const [form, setForm] = useState<Device>(EMPTY_DEVICE);
  const [autoSuggest, setAutoSuggest] = useState<boolean>(loadAutoSuggestPref);
  const [dismissedSuggestions, setDismissedSuggestions] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const setField = (key: keyof Device, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key === 'deviceName' || key === 'brand' || key === 'model') {
      setDismissedSuggestions(false);
    }
  };

  const toggleAutoSuggest = () => {
    setAutoSuggest((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(AUTO_SUGGEST_KEY, String(next));
      } catch {
        // ignore
      }
      toast.info(next ? 'تم تفعيل الاقتراح التلقائي من قاعدة البيانات' : 'تم إيقاف الاقتراح التلقائي');
      return next;
    });
  };

  const suggestions = useMemo(() => {
    if (!autoSuggest || dismissedSuggestions || (devices.length === 0 && snapshotDevices.length === 0)) {
      return [];
    }
    return getDeviceSuggestions(devices, snapshotDevices, {
      deviceName: form.deviceName,
      brand: form.brand,
      model: form.model,
    });
  }, [
    autoSuggest,
    dismissedSuggestions,
    devices,
    snapshotDevices,
    form.deviceName,
    form.brand,
    form.model,
  ]);

  const applySuggestion = (s: DeviceTemplateSuggestion) => {
    setForm((prev) => ({
      ...prev,
      department: prev.department.trim() ? prev.department : s.department,
      deviceName: s.deviceName || prev.deviceName,
      brand: s.brand || prev.brand,
      model: s.model || prev.model,
      originCountry: s.originCountry || prev.originCountry,
      maintenanceContract: s.maintenanceContract || prev.maintenanceContract,
      condition: prev.condition.trim() ? prev.condition : s.condition,
    }));
    setDismissedSuggestions(true);
    toast.success('تم إكمال بيانات الجهاز من قاعدة البيانات');
  };

  const resetForm = () => {
    setForm(EMPTY_DEVICE);
    setDismissedSuggestions(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.department.trim() || !form.deviceName.trim() || !form.condition.trim()) {
      toast.error('يرجى ملء الحقول المطلوبة');
      return;
    }
    addDevice({
      ...form,
      maintenanceContract: form.maintenanceContract.trim() || 'لا يوجد',
      notes: form.notes.trim() || '-',
    });
    resetForm();
    toast.success('تم حفظ بيانات الجهاز بنجاح');
  };

  const handleExcelImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { devices: imported, sheetName } = await parseExcelFile(file);
      importDevices(imported);
      toast.success(`تم استيراد ${imported.length} جهاز بنجاح (${sheetName})`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطأ في قراءة الملف';
      toast.error('خطأ في قراءة الملف: ' + msg);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="theme-card rounded-2xl overflow-hidden">
      <div
        className="px-5 py-4 border-b flex items-center justify-between gap-3 flex-wrap"
        style={{ borderColor: 'var(--border)' }}
      >
        <h3 className="text-base font-extrabold flex items-center gap-2">
          <PlusCircle size={20} className="text-[var(--primary)]" weight="duotone" />
          <span>إضافة جهاز طبي جديد</span>
        </h3>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={toggleAutoSuggest}
            title="تفعيل أو إيقاف الاقتراح التلقائي من الأجهزة المحفوظة في قاعدة البيانات"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer"
            style={
              autoSuggest
                ? {
                    background: 'rgba(var(--primary-rgb), 0.16)',
                    borderColor: 'var(--primary)',
                    color: 'var(--primary)',
                  }
                : {
                    borderColor: 'var(--border)',
                    color: 'var(--text-light)',
                  }
            }
          >
            <Sparkle size={15} weight={autoSuggest ? 'fill' : 'regular'} />
            <span>اقتراح تلقائي: {autoSuggest ? 'مفعل' : 'متوقف'}</span>
          </button>

          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition hover:opacity-80 cursor-pointer"
            style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
          >
            <ArrowsClockwise size={15} />
            <span>مسح النموذج</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleExcelImport}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 transition cursor-pointer"
          >
            <FileXls size={15} weight="bold" />
            <span>استيراد Excel</span>
          </button>
        </div>
      </div>

      <div className="p-5">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">
                🏥 {fieldNames.department} <span className="text-rose-500">*</span>
              </label>
              <input
                list="dept-list"
                value={form.department}
                onChange={(e) => setField('department', e.target.value)}
                placeholder="اختر أو اكتب القسم"
                required
                className="w-full px-3.5 py-2.5 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                🔬 {fieldNames.deviceName} <span className="text-rose-500">*</span>
              </label>
              <input
                list="device-name-list"
                value={form.deviceName}
                onChange={(e) => setField('deviceName', e.target.value)}
                placeholder="اسم الجهاز الطبي"
                required
                className="w-full px-3.5 py-2.5 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">🏷️ {fieldNames.brand}</label>
              <input
                list="brand-list"
                value={form.brand}
                onChange={(e) => setField('brand', e.target.value)}
                placeholder="الماركة أو الشركة المصنعة"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">📟 {fieldNames.model}</label>
              <input
                list="model-list"
                value={form.model}
                onChange={(e) => setField('model', e.target.value)}
                placeholder="رقم أو اسم الموديل"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">🔢 {fieldNames.serialNumber}</label>
              <input
                value={form.serialNumber}
                onChange={(e) => setField('serialNumber', e.target.value)}
                placeholder="Serial Number"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">🌍 {fieldNames.originCountry}</label>
              <input
                list="country-list"
                value={form.originCountry}
                onChange={(e) => setField('originCountry', e.target.value)}
                placeholder="اختر أو اكتب البلد"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">📅 {fieldNames.supplyDate}</label>
              <input
                type="number"
                min={1980}
                max={2035}
                value={form.supplyDate}
                onChange={(e) => setField('supplyDate', e.target.value)}
                placeholder="مثال: 2018"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">🔧 {fieldNames.maintenanceContract}</label>
              <input
                list="contract-list"
                value={form.maintenanceContract}
                onChange={(e) => setField('maintenanceContract', e.target.value)}
                placeholder="اختر أو اكتب"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                ⚡ {fieldNames.condition} <span className="text-rose-500">*</span>
              </label>
              <input
                list="condition-list"
                value={form.condition}
                onChange={(e) => setField('condition', e.target.value)}
                placeholder="اكتب أو اختر الحالة..."
                required
                className="w-full px-3.5 py-2.5 rounded-xl text-sm theme-input"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-bold mb-1.5">📝 {fieldNames.notes}</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setField('notes', e.target.value)}
                placeholder="أي ملاحظات إضافية..."
                className="w-full px-3.5 py-2.5 rounded-xl text-sm theme-input resize-y"
              />
            </div>
          </div>

          {/* Database Smart Auto-Suggestions */}
          {suggestions.length > 0 && (
            <div
              className="mt-4 rounded-xl p-3.5 border space-y-2.5"
              style={{
                background: 'rgba(var(--primary-rgb), 0.07)',
                borderColor: 'rgba(var(--primary-rgb), 0.25)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold" style={{ color: 'var(--primary)' }}>
                  <MagicWand size={16} weight="duotone" />
                  <span>اقتراحات تلقائية من قاعدة البيانات واللقطات المحفوظة (اضغط لإكمال الحقول):</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDismissedSuggestions(true)}
                  className="p-1 rounded-lg hover:bg-white/10 transition cursor-pointer"
                  title="إخفاء الاقتراحات"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => applySuggestion(s)}
                    className="text-right p-2.5 rounded-xl border transition hover:border-[var(--primary)] cursor-pointer flex items-center justify-between gap-2"
                    style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{s.deviceName}</div>
                      <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--text-light)' }}>
                        {[s.brand, s.model, s.originCountry, s.maintenanceContract !== 'لا يوجد' ? s.maintenanceContract : '']
                          .filter(Boolean)
                          .join(' • ') || 'بدون تفاصيل إضافية'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {s.source === 'snapshot' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400">
                          من اللقطات
                        </span>
                      )}
                      {s.source === 'both' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400">
                          حالي + لقطات
                        </span>
                      )}
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-extrabold font-num"
                        style={{ background: 'rgba(var(--primary-rgb), 0.16)', color: 'var(--primary)' }}
                      >
                        ×{s.activeCount + s.snapshotCount}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 mt-5 flex-wrap">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white shadow-md transition hover:opacity-95 cursor-pointer"
              style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
            >
              <FloppyDisk size={18} weight="bold" />
              <span>حفظ الجهاز</span>
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold border transition hover:opacity-80 cursor-pointer"
              style={{ borderColor: 'var(--border)', color: 'var(--text-light)' }}
            >
              <X size={16} />
              <span>إلغاء</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
