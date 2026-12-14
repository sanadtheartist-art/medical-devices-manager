import { useEffect, useState, type FormEvent } from 'react';
import { Checks, FloppyDisk, X } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAppStore } from '../store/useAppStore';
import type { Device } from '../types';
import { DEVICE_CONDITION_OPTIONS } from '../utils/devices.ts';
import { getManufacturerCountry } from '../utils/manufacturers.ts';
import { DeviceConditionSelect } from './DeviceConditionSelect.tsx';

interface BulkEditModalProps {
  selectedIndices: number[];
  onClose: () => void;
  onSuccess: () => void;
}

type StringDeviceKey = Exclude<keyof Device, 'photos' | 'id' | 'maintenanceLogs'>;

const BULK_FIELDS: {
  key: StringDeviceKey;
  labelKey: StringDeviceKey;
  listId?: string;
  type?: 'number' | 'condition';
  placeholder: string;
}[] = [
  { key: 'department', labelKey: 'department', listId: 'dept-list', placeholder: 'القسم الجديد...' },
  { key: 'condition', labelKey: 'condition', type: 'condition', placeholder: 'الحالة الفنية الجديدة...' },
  { key: 'maintenanceContract', labelKey: 'maintenanceContract', listId: 'contract-list', placeholder: 'عقد الصيانة الجديد...' },
  { key: 'originCountry', labelKey: 'originCountry', listId: 'country-list', placeholder: 'بلد المنشأ الجديد...' },
  { key: 'supplyDate', labelKey: 'supplyDate', type: 'number', placeholder: 'مثال: 2024' },
  { key: 'brand', labelKey: 'brand', listId: 'brand-list', placeholder: 'الماركة الجديدة...' },
  { key: 'notes', labelKey: 'notes', placeholder: 'ملاحظات موحدة...' },
];

export function BulkEditModal({ selectedIndices, onClose, onSuccess }: BulkEditModalProps) {
  const fieldNames = useAppStore((s) => s.fieldNames);
  const bulkUpdateDevices = useAppStore((s) => s.bulkUpdateDevices);

  const [enabledFields, setEnabledFields] = useState<Record<string, boolean>>({});
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const toggleField = (key: string) => {
    setEnabledFields((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const setVal = (key: string, val: string) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    setEnabledFields((prev) => ({ ...prev, [key]: true }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const patch: Partial<Device> = {};
    let hasAny = false;

    for (const f of BULK_FIELDS) {
      if (enabledFields[f.key]) {
        patch[f.key] = (values[f.key] || '').trim();
        hasAny = true;
      }
    }

    if (
      enabledFields.condition &&
      !DEVICE_CONDITION_OPTIONS.some((condition) => condition === values.condition)
    ) {
      toast.error('اختر حالة الجهاز: يعمل أو معطل');
      return;
    }

    if (!hasAny) {
      toast.error('اختر حقلاً واحداً على الأقل للتعديل الجماعي');
      return;
    }

    if (enabledFields.brand && !enabledFields.originCountry) {
      const country = getManufacturerCountry(values.brand || '');
      if (country) patch.originCountry = country;
    }

    bulkUpdateDevices(selectedIndices, patch);
    toast.success(`تم تحديث ${selectedIndices.length} جهاز بنجاح`);
    onSuccess();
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
        className="w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
      >
        <div
          className="px-5 py-4 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--border)' }}
        >
          <h3 className="text-base font-extrabold flex items-center gap-2">
            <Checks size={20} className="text-[var(--primary)]" weight="duotone" />
            <span>تعديل جماعي ({selectedIndices.length} جهاز محدد)</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-3.5">
          <p className="text-xs" style={{ color: 'var(--text-light)' }}>
            حدّد الحقول التي تريد تعديلها فقط — ستبقى باقي بيانات كل جهاز كما هي.
          </p>

          <div className="space-y-3">
            {BULK_FIELDS.map((f) => {
              const checked = !!enabledFields[f.key];
              return (
                <div
                  key={f.key}
                  className="p-3 rounded-xl border transition"
                  style={{
                    borderColor: checked ? 'var(--primary)' : 'var(--border)',
                    background: checked ? 'rgba(var(--primary-rgb), 0.06)' : 'transparent',
                  }}
                >
                  <label className="flex items-center gap-2 text-xs font-bold mb-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleField(f.key)}
                      style={{ accentColor: 'var(--primary)' }}
                    />
                    <span>{fieldNames[f.labelKey as keyof typeof fieldNames]}</span>
                  </label>
                  {f.type === 'condition' ? (
                    <DeviceConditionSelect
                      value={values[f.key] || ''}
                      onChange={(value) => setVal(f.key, value)}
                      required={checked}
                      className="w-full px-3 py-2 rounded-xl text-sm theme-input"
                    />
                  ) : (
                    <input
                      type={f.type || 'text'}
                      list={f.listId}
                      value={values[f.key] || ''}
                      onChange={(e) => setVal(f.key, e.target.value)}
                      placeholder={f.placeholder}
                      className="w-full px-3 py-2 rounded-xl text-sm theme-input"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div
            className="pt-3 border-t flex items-center justify-end gap-2.5"
            style={{ borderColor: 'var(--border)' }}
          >
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer"
              style={{ borderColor: 'var(--border)', color: 'var(--text-light)' }}
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
              style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
            >
              <FloppyDisk size={16} weight="bold" />
              <span>تطبيق على {selectedIndices.length} جهاز</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
