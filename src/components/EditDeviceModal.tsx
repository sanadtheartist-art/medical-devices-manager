import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CaretLeft,
  CaretRight,
  CopySimple,
  FloppyDisk,
  PencilSimple,
  Wrench,
  X,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAppStore } from '../store/useAppStore';
import type { Device } from '../types';
import { DEVICE_CONDITION_OPTIONS } from '../utils/devices.ts';
import { getManufacturerCountry } from '../utils/manufacturers.ts';
import { DeviceConditionSelect } from './DeviceConditionSelect.tsx';
import { DevicePhotosField } from './DevicePhotosField';

export function EditDeviceModal() {
  const editingDeviceIndex = useAppStore((s) => s.editingDeviceIndex);
  const editingDeviceRefs = useAppStore((s) => s.editingDeviceRefs);
  const duplicateSourceIndex = useAppStore((s) => s.duplicateSourceIndex);
  const devices = useAppStore((s) => s.devices);
  const setEditingDeviceIndex = useAppStore((s) => s.setEditingDeviceIndex);
  const setDuplicateSourceIndex = useAppStore((s) => s.setDuplicateSourceIndex);

  const isDuplicate = editingDeviceIndex === null && duplicateSourceIndex !== null;
  const activeIndex = editingDeviceIndex ?? duplicateSourceIndex;

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditingDeviceIndex(null);
        setDuplicateSourceIndex(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, setEditingDeviceIndex, setDuplicateSourceIndex]);

  if (activeIndex === null || !devices[activeIndex]) return null;

  const sourceDevice = devices[activeIndex];
  const initialDevice = {
    ...sourceDevice,
    originCountry: sourceDevice.originCountry || getManufacturerCountry(sourceDevice.brand) || '',
    ...(isDuplicate ? { serialNumber: '', photos: [] } : { photos: [...(sourceDevice.photos || [])] }),
  };

  const navList = !isDuplicate
    ? editingDeviceRefs && editingDeviceRefs.length > 0
      ? editingDeviceRefs
      : devices
    : [];
  const currentRef = devices[activeIndex];
  const rawNavPos = navList.indexOf(currentRef);
  const navPos = rawNavPos >= 0 ? rawNavPos : 0;

  return (
    <EditDeviceModalInner
      key={`${isDuplicate ? 'dup' : 'edit'}-${activeIndex}`}
      index={activeIndex}
      isDuplicate={isDuplicate}
      initialDevice={initialDevice}
      navList={navList}
      navPos={navPos}
      onNavigate={(targetPos) => {
        const targetRef = navList[targetPos];
        if (!targetRef) return;
        const nextAbsIdx = useAppStore.getState().devices.indexOf(targetRef);
        if (nextAbsIdx !== -1) {
          setEditingDeviceIndex(nextAbsIdx);
        }
      }}
      onClose={() => {
        setEditingDeviceIndex(null);
        setDuplicateSourceIndex(null);
      }}
    />
  );
}

function isDeviceEqual(a: Device, b: Device): boolean {
  const aPhotos = a.photos || [];
  const bPhotos = b.photos || [];
  return (
    a.department === b.department &&
    a.deviceName === b.deviceName &&
    a.brand === b.brand &&
    a.model === b.model &&
    a.serialNumber === b.serialNumber &&
    a.originCountry === b.originCountry &&
    a.supplyDate === b.supplyDate &&
    a.maintenanceContract === b.maintenanceContract &&
    a.condition === b.condition &&
    a.notes === b.notes &&
    aPhotos.length === bPhotos.length &&
    aPhotos.every((p, i) => p === bPhotos[i])
  );
}

function EditDeviceModalInner({
  index,
  isDuplicate,
  initialDevice,
  navList,
  navPos,
  onNavigate,
  onClose,
}: {
  index: number;
  isDuplicate: boolean;
  initialDevice: Device;
  navList: Device[];
  navPos: number;
  onNavigate: (targetPos: number) => void;
  onClose: () => void;
}) {
  const fieldNames = useAppStore((s) => s.fieldNames);
  const updateDevice = useAppStore((s) => s.updateDevice);
  const addDevice = useAppStore((s) => s.addDevice);
  const setEditingDeviceIndex = useAppStore((s) => s.setEditingDeviceIndex);
  const setMaintenanceDeviceIndex = useAppStore((s) => s.setMaintenanceDeviceIndex);
  const [form, setForm] = useState<Device>(() => ({ ...initialDevice }));

  const isDirty = useMemo(() => !isDeviceEqual(form, initialDevice), [form, initialDevice]);
  const hasPrev = !isDuplicate && navPos > 0;
  const hasNext = !isDuplicate && navPos >= 0 && navPos < navList.length - 1;

  const setField = (key: keyof Device, value: string) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'brand') {
        const country = getManufacturerCountry(value);
        if (country) next.originCountry = country;
      }
      return next;
    });
  };

  const tryNavigate = useCallback(
    (targetPos: number) => {
      if (targetPos < 0 || targetPos >= navList.length || targetPos === navPos) return;
      if (isDirty && !window.confirm('لديك تعديلات غير محفوظة. هل تريد تجاهلها والانتقال؟')) {
        return;
      }
      onNavigate(targetPos);
    },
    [navList.length, navPos, isDirty, onNavigate]
  );

  useEffect(() => {
    if (isDuplicate || navList.length <= 1) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      if (e.key === 'ArrowRight' && hasPrev) {
        e.preventDefault();
        tryNavigate(navPos - 1);
      } else if (e.key === 'ArrowLeft' && hasNext) {
        e.preventDefault();
        tryNavigate(navPos + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDuplicate, navList.length, hasPrev, hasNext, navPos, tryNavigate]);

  const buildPayload = (): Device | null => {
    if (!form.department.trim() || !form.deviceName.trim()) {
      toast.error('يرجى ملء الحقول المطلوبة');
      return null;
    }
    if (!DEVICE_CONDITION_OPTIONS.some((condition) => condition === form.condition)) {
      toast.error('اختر حالة الجهاز: يعمل أو معطل');
      return null;
    }
    return {
      ...form,
      maintenanceContract: form.maintenanceContract.trim() || 'لا يوجد',
      notes: form.notes.trim() || '-',
    };
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const payload = buildPayload();
    if (!payload) return;

    if (isDuplicate) {
      addDevice(payload);
      toast.success('تمت إضافة النسخة المكررة بنجاح');
    } else {
      updateDevice(index, payload);
      toast.success('تم تحديث بيانات الجهاز');
    }
    onClose();
  };

  const handleSaveAndNext = () => {
    const payload = buildPayload();
    if (!payload) return;
    const nextRef = hasNext ? navList[navPos + 1] : null;
    updateDevice(index, payload);
    toast.success('تم الحفظ والانتقال للجهاز التالي');
    if (nextRef) {
      const nextAbsIdx = useAppStore.getState().devices.indexOf(nextRef);
      if (nextAbsIdx !== -1) {
        setEditingDeviceIndex(nextAbsIdx);
        return;
      }
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
      >
        <div
          className="px-5 py-3.5 border-b flex items-center justify-between gap-2 flex-wrap"
          style={{ borderColor: 'var(--border)' }}
        >
          <h3 className="text-base font-extrabold flex items-center gap-2">
            {isDuplicate ? (
              <>
                <CopySimple size={18} className="text-[var(--primary)]" weight="duotone" />
                <span>تكرار جهاز وإضافة وحدة جديدة</span>
              </>
            ) : (
              <>
                <PencilSimple size={18} className="text-[var(--primary)]" weight="duotone" />
                <span>تعديل بيانات الجهاز</span>
              </>
            )}
          </h3>
          <div className="flex items-center gap-2">
            {!isDuplicate && (
              <button
                type="button"
                onClick={() => {
                  if (isDirty && !window.confirm('لديك تعديلات غير محفوظة. هل تريد الانتقال لسجل الصيانة بدون حفظ التعديل الحالي؟')) {
                    return;
                  }
                  onClose();
                  setMaintenanceDeviceIndex(index);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 transition cursor-pointer"
                title="فتح سجل الصيانة والتقرير الفني لهذا الجهاز"
              >
                <Wrench size={14} weight="bold" />
                <span>سجل الصيانة</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 transition cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Device Scroll / Navigation Strip */}
        {!isDuplicate && navList.length > 1 && (
          <div
            className="px-5 py-2.5 border-b flex items-center justify-between gap-2 flex-wrap"
            style={{
              background: 'rgba(var(--primary-rgb), 0.06)',
              borderColor: 'var(--border)',
            }}
          >
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!hasPrev}
                onClick={() => tryNavigate(navPos - 1)}
                title="الجهاز السابق (Alt + →)"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition disabled:opacity-35 cursor-pointer"
                style={{ borderColor: 'var(--border)', background: 'var(--card)' }}
              >
                <CaretRight size={14} weight="bold" />
                <span>السابق</span>
              </button>

              <span
                className="px-2.5 py-1 rounded-lg text-xs font-extrabold font-num"
                style={{ background: 'rgba(var(--primary-rgb), 0.16)', color: 'var(--primary)' }}
              >
                {navPos + 1} / {navList.length}
              </span>

              <button
                type="button"
                disabled={!hasNext}
                onClick={() => tryNavigate(navPos + 1)}
                title="الجهاز التالي (Alt + ←)"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition disabled:opacity-35 cursor-pointer"
                style={{ borderColor: 'var(--border)', background: 'var(--card)' }}
              >
                <span>التالي</span>
                <CaretLeft size={14} weight="bold" />
              </button>
            </div>

            <select
              value={navPos}
              onChange={(e) => tryNavigate(Number(e.target.value))}
              aria-label="الانتقال السريع إلى جهاز"
              className="px-2.5 py-1 rounded-lg text-xs theme-input max-w-[230px]"
            >
              {navList.map((d, i) => (
                <option key={`${d.serialNumber}-${d.deviceName}-${i}`} value={i}>
                  {i + 1}. {d.deviceName || 'بدون اسم'} — {d.department || '-'}
                </option>
              ))}
            </select>
          </div>
        )}

        <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold mb-1">{fieldNames.department}</label>
              <input
                list="dept-list"
                value={form.department}
                onChange={(e) => setField('department', e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">{fieldNames.deviceName}</label>
              <input
                list="device-name-list"
                value={form.deviceName}
                onChange={(e) => setField('deviceName', e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">{fieldNames.brand}</label>
              <input
                list="brand-list"
                value={form.brand}
                onChange={(e) => setField('brand', e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
              <p className="text-[11px] mt-1" style={{ color: 'var(--text-light)' }}>
                اختيار شركة معروفة يملأ بلد المنشأ تلقائياً، ويمكنك تغييره.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">{fieldNames.model}</label>
              <input
                list="model-list"
                value={form.model}
                onChange={(e) => setField('model', e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                {fieldNames.serialNumber}
                {isDuplicate && (
                  <span className="text-[11px] font-semibold mr-1.5" style={{ color: 'var(--primary)' }}>
                    (أدخل الرقم الجديد)
                  </span>
                )}
              </label>
              <input
                autoFocus={isDuplicate}
                value={form.serialNumber}
                onChange={(e) => setField('serialNumber', e.target.value)}
                placeholder={isDuplicate ? 'أدخل Serial Number للوحدة الجديدة' : ''}
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">{fieldNames.originCountry}</label>
              <input
                list="country-list"
                value={form.originCountry}
                onChange={(e) => setField('originCountry', e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">{fieldNames.supplyDate}</label>
              <input
                type="number"
                min={1980}
                max={2035}
                value={form.supplyDate}
                onChange={(e) => setField('supplyDate', e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">{fieldNames.maintenanceContract}</label>
              <input
                list="contract-list"
                value={form.maintenanceContract}
                onChange={(e) => setField('maintenanceContract', e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold mb-1">{fieldNames.condition}</label>
              <DeviceConditionSelect
                value={form.condition}
                onChange={(value) => setField('condition', value)}
                required
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold mb-1">{fieldNames.notes}</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setField('notes', e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div className="sm:col-span-2">
              <DevicePhotosField
                photos={form.photos || []}
                onChange={(photos) => setForm((prev) => ({ ...prev, photos }))}
                title={form.deviceName}
              />
            </div>
          </div>

          <div
            className="pt-3 border-t flex items-center justify-between gap-2.5 flex-wrap"
            style={{ borderColor: 'var(--border)' }}
          >
            <div className="text-[11px]" style={{ color: 'var(--text-light)' }}>
              {isDirty ? '● توجد تعديلات غير محفوظة' : ''}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer"
                style={{ borderColor: 'var(--border)', color: 'var(--text-light)' }}
              >
                إلغاء
              </button>

              {!isDuplicate && hasNext && (
                <button
                  type="button"
                  onClick={handleSaveAndNext}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition hover:opacity-90 cursor-pointer"
                  style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
                >
                  <FloppyDisk size={15} weight="bold" />
                  <span>حفظ والتالي</span>
                  <CaretLeft size={13} weight="bold" />
                </button>
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
                style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
              >
                <FloppyDisk size={16} weight="bold" />
                <span>{isDuplicate ? 'إضافة النسخة' : 'حفظ التعديلات'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
