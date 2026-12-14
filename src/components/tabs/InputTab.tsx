import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowsClockwise,
  CloudArrowDown,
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
import { DEVICE_CONDITION_OPTIONS, normalizeDevice, toDeviceCondition } from '../../utils/devices.ts';
import { parseExcelFile } from '../../utils/export.ts';
import { getManufacturerCountry } from '../../utils/manufacturers.ts';
import { DeviceConditionSelect } from '../DeviceConditionSelect.tsx';
import { DevicePhotosField } from '../DevicePhotosField';
import { PageIntro } from '../PageIntro';
import {
  getDeviceSuggestions,
  type DeviceTemplateSuggestion,
  type SuggestionSourceFilter,
} from '../../utils/suggestions';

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
  photos: [],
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
  const cloudSnapshots = useAppStore((s) => s.cloudSnapshots);
  const snapshotsLoading = useAppStore((s) => s.snapshotsLoading);
  const snapshotsError = useAppStore((s) => s.snapshotsError);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const loadCloudSnapshots = useAppStore((s) => s.loadCloudSnapshots);
  const fieldNames = useAppStore((s) => s.fieldNames);
  const addDevice = useAppStore((s) => s.addDevice);
  const importDevices = useAppStore((s) => s.importDevices);

  const [form, setForm] = useState<Device>(EMPTY_DEVICE);
  const [autoSuggest, setAutoSuggest] = useState<boolean>(loadAutoSuggestPref);
  const [dismissedSuggestions, setDismissedSuggestions] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<SuggestionSourceFilter>('all');
  const [selectedSnapshotId, setSelectedSnapshotId] = useState<string>('');
  const [fieldFocused, setFieldFocused] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeSnapshotPool = useMemo(() => {
    if (!selectedSnapshotId) return snapshotDevices;
    const snap = cloudSnapshots.find((s) => s.id === selectedSnapshotId);
    return (snap?.data?.devices || []).map(normalizeDevice);
  }, [selectedSnapshotId, cloudSnapshots, snapshotDevices]);

  const setField = (key: keyof Device, value: string) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'brand') {
        const country = getManufacturerCountry(value);
        if (country) next.originCountry = country;
      }
      return next;
    });
    if (key === 'department' || key === 'deviceName' || key === 'brand' || key === 'model') {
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
      toast.info(next ? 'تم تفعيل الاقتراح التلقائي من قاعدة البيانات واللقطات' : 'تم إيقاف الاقتراح التلقائي');
      return next;
    });
  };

  const handlePullSnapshots = async () => {
    const res = await loadCloudSnapshots();
    if (res.error) {
      toast.error(res.error);
    } else {
      setDismissedSuggestions(false);
      toast.success(`تم سحب ${res.deviceCount} نموذج جهاز من ${res.snapshotCount} لقطة محفوظة`);
    }
  };

  const suggestions = useMemo(() => {
    if (!autoSuggest || dismissedSuggestions) return [];
    if (devices.length === 0 && activeSnapshotPool.length === 0) return [];
    const includeWhenEmpty =
      fieldFocused || sourceFilter === 'snapshots' || selectedSnapshotId !== '';
    return getDeviceSuggestions(
      devices,
      activeSnapshotPool,
      {
        department: form.department,
        deviceName: form.deviceName,
        brand: form.brand,
        model: form.model,
      },
      { limit: 12, sourceFilter, includeWhenEmpty }
    );
  }, [
    autoSuggest,
    dismissedSuggestions,
    devices,
    activeSnapshotPool,
    fieldFocused,
    sourceFilter,
    selectedSnapshotId,
    form.department,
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
      originCountry: getManufacturerCountry(s.brand) || s.originCountry || prev.originCountry,
      maintenanceContract: s.maintenanceContract || prev.maintenanceContract,
      condition: prev.condition.trim() ? prev.condition : toDeviceCondition(s.condition),
    }));
    setDismissedSuggestions(true);
    toast.success('تم إكمال بيانات الجهاز من الاقتراح');
  };

  const resetForm = () => {
    setForm(EMPTY_DEVICE);
    setDismissedSuggestions(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.department.trim() || !form.deviceName.trim()) {
      toast.error('يرجى ملء الحقول المطلوبة');
      return;
    }
    if (!DEVICE_CONDITION_OPTIONS.some((condition) => condition === form.condition)) {
      toast.error('اختر حالة الجهاز: يعمل أو معطل');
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
    <div className="space-y-4">
    <PageIntro
      title="إضافة جهاز"
      text="املأ القسم واسم الجهاز وحالته، ثم اضغط حفظ. باقي الخانات اختيارية ويمكن إكمالها لاحقاً."
    />
    <div className="theme-card rounded-2xl overflow-hidden">
      <div
        className="px-5 py-4 border-b flex items-center justify-between gap-3 flex-wrap"
        style={{ borderColor: 'var(--border)' }}
      >
        <h3 className="text-base font-extrabold flex items-center gap-2">
          <PlusCircle size={20} className="text-[var(--primary)]" weight="duotone" />
          <span>بيانات الجهاز</span>
        </h3>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={toggleAutoSuggest}
            title="يقترح أجهزة مشابهة لما سجّلته من قبل لملء الخانات بسرعة"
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
            <span>اقتراحات: {autoSuggest ? 'تعمل' : 'متوقفة'}</span>
          </button>

          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition hover:opacity-80 cursor-pointer"
            style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
          >
            <ArrowsClockwise size={15} />
            <span>مسح</span>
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
            <span>رفع ملف إكسل</span>
          </button>
        </div>
      </div>

      <div className="p-5 space-y-4">
        {/* Snapshot Pull & Source Controls */}
        {autoSuggest && (
          <details
            className="rounded-xl border"
            style={{
              background: 'rgba(var(--primary-rgb), 0.05)',
              borderColor: 'var(--border)',
            }}
          >
            <summary className="px-3 py-2.5 text-sm font-bold cursor-pointer">
              من أين تأتي الاقتراحات؟
            </summary>
          <div className="px-3 pb-3 flex items-center justify-between gap-2.5 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold ml-1" style={{ color: 'var(--text-light)' }}>
                مصدر الاقتراحات:
              </span>
              {(
                [
                  { id: 'all', label: `الكل (${devices.length + activeSnapshotPool.length})` },
                  { id: 'snapshots', label: `من اللقطات (${activeSnapshotPool.length})` },
                  { id: 'active', label: `الحالي (${devices.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSourceFilter(tab.id);
                    setDismissedSuggestions(false);
                  }}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer"
                  style={
                    sourceFilter === tab.id
                      ? {
                          background: 'var(--primary)',
                          borderColor: 'var(--primary)',
                          color: '#fff',
                        }
                      : {
                          borderColor: 'var(--border)',
                          color: 'var(--text-light)',
                          background: 'var(--card)',
                        }
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {cloudSnapshots.length > 0 && (
                <select
                  value={selectedSnapshotId}
                  onChange={(e) => {
                    setSelectedSnapshotId(e.target.value);
                    setSourceFilter('snapshots');
                    setDismissedSuggestions(false);
                  }}
                  className="px-2.5 py-1 rounded-lg text-xs theme-input max-w-[220px]"
                  title="اختر لقطة محددة لسحب الاقتراحات منها"
                >
                  <option value="">كل اللقطات ({cloudSnapshots.length})</option>
                  {cloudSnapshots.map((snap) => (
                    <option key={snap.id} value={snap.id}>
                      {snap.name} ({snap.deviceCount})
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={handlePullSnapshots}
                disabled={snapshotsLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
                style={{
                  borderColor: 'var(--primary)',
                  color: 'var(--primary)',
                  background: 'var(--card)',
                }}
              >
                <CloudArrowDown size={15} weight="bold" />
                <span>
                  {snapshotsLoading
                    ? 'جاري السحب...'
                    : isAuthenticated
                    ? 'سحب من اللقطات'
                    : 'تحديث اللقطات (يلزم الدخول)'}
                </span>
              </button>
            </div>

            {snapshotsError && (
              <div className="w-full text-[11px] font-semibold text-rose-400">
                {snapshotsError}
              </div>
            )}
          </div>
          </details>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field-section">
            <h4>١. المطلوب للحفظ</h4>
            <p className="field-hint">هذه الثلاث خانات كافية. الحقول التي عليها نجمة لا يمكن تركها فارغة.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">
                🏥 {fieldNames.department} <span className="text-rose-500">*</span>
              </label>
              <input
                list="dept-list"
                value={form.department}
                onFocus={() => setFieldFocused(true)}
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
                onFocus={() => setFieldFocused(true)}
                onChange={(e) => setField('deviceName', e.target.value)}
                placeholder="اسم الجهاز الطبي"
                required
                className="w-full px-3.5 py-2.5 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                ⚡ {fieldNames.condition} <span className="text-rose-500">*</span>
              </label>
              <DeviceConditionSelect
                value={form.condition}
                onChange={(value) => setField('condition', value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl text-sm theme-input"
              />
            </div>
          </div>
          </div>

          <div className="field-section mt-4">
            <h4>٢. تفاصيل اختيارية</h4>
            <p className="field-hint">أضفها إن كانت مكتوبة على الجهاز. يمكنك تعديلها لاحقاً من صفحة الأجهزة.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">🏷️ {fieldNames.brand}</label>
              <input
                list="brand-list"
                value={form.brand}
                onFocus={() => setFieldFocused(true)}
                onChange={(e) => setField('brand', e.target.value)}
                placeholder="الماركة أو الشركة المصنعة"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm theme-input"
              />
              <p className="text-[11px] mt-1" style={{ color: 'var(--text-light)' }}>
                اختيار شركة معروفة يملأ بلد المنشأ تلقائياً، ويمكنك تغييره.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">📟 {fieldNames.model}</label>
              <input
                list="model-list"
                value={form.model}
                onFocus={() => setFieldFocused(true)}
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
                placeholder="الرقم المطبوع على الجهاز"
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
          </div>

          {/* Database & Snapshot Smart Auto-Suggestions */}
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
                  <span>أجهزة مشابهة — اضغط واحدة لتملأ الخانات</span>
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-64 overflow-y-auto">
                {suggestions.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => applySuggestion(s)}
                    className="text-right p-2.5 rounded-xl border transition hover:border-[var(--primary)] cursor-pointer flex items-center justify-between gap-2"
                    style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">
                        {s.deviceName || 'جهاز بدون اسم'}
                        {s.department ? ` (${s.department})` : ''}
                      </div>
                      <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--text-light)' }}>
                        {[
                          s.brand,
                          s.model,
                          s.originCountry,
                          s.maintenanceContract !== 'لا يوجد' ? s.maintenanceContract : '',
                        ]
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

          <div className="mt-4">
            <DevicePhotosField
              photos={form.photos || []}
              onChange={(photos) => setForm((prev) => ({ ...prev, photos }))}
              title={form.deviceName}
            />
          </div>

          <div className="flex items-center gap-3 mt-5 flex-wrap">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white shadow-md transition hover:opacity-95 cursor-pointer"
              style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
            >
              <FloppyDisk size={18} weight="bold" />
              <span>حفظ الجهاز</span>
            </button>
            <span className="text-xs" style={{ color: 'var(--text-light)' }}>
              بعد الحفظ يمكنك البحث عنه من صفحة الأجهزة.
            </span>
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
    </div>
  );
}
