import { useEffect, useState, type FormEvent } from 'react';
import { FloppyDisk, PencilSimple, X } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAppStore } from '../store/useAppStore';
import type { Device } from '../types';

export function EditDeviceModal() {
  const editingDeviceIndex = useAppStore((s) => s.editingDeviceIndex);
  const devices = useAppStore((s) => s.devices);
  const setEditingDeviceIndex = useAppStore((s) => s.setEditingDeviceIndex);

  useEffect(() => {
    if (editingDeviceIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditingDeviceIndex(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingDeviceIndex, setEditingDeviceIndex]);

  if (editingDeviceIndex === null || !devices[editingDeviceIndex]) return null;

  return (
    <EditDeviceModalInner
      key={editingDeviceIndex}
      index={editingDeviceIndex}
      initialDevice={devices[editingDeviceIndex]}
      onClose={() => setEditingDeviceIndex(null)}
    />
  );
}

function EditDeviceModalInner({
  index,
  initialDevice,
  onClose,
}: {
  index: number;
  initialDevice: Device;
  onClose: () => void;
}) {
  const fieldNames = useAppStore((s) => s.fieldNames);
  const updateDevice = useAppStore((s) => s.updateDevice);
  const [form, setForm] = useState<Device>(() => ({ ...initialDevice }));

  const setField = (key: keyof Device, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!form.department.trim() || !form.deviceName.trim() || !form.condition.trim()) {
      toast.error('يرجى ملء الحقول المطلوبة');
      return;
    }
    updateDevice(index, {
      ...form,
      maintenanceContract: form.maintenanceContract.trim() || 'لا يوجد',
      notes: form.notes.trim() || '-',
    });
    onClose();
    toast.success('تم تحديث بيانات الجهاز');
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
          className="px-5 py-4 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--border)' }}
        >
          <h3 className="text-base font-extrabold flex items-center gap-2">
            <PencilSimple size={18} className="text-[var(--primary)]" weight="duotone" />
            <span>تعديل بيانات الجهاز</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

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
              <label className="block text-xs font-bold mb-1">{fieldNames.serialNumber}</label>
              <input
                value={form.serialNumber}
                onChange={(e) => setField('serialNumber', e.target.value)}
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
              <input
                list="condition-list"
                value={form.condition}
                onChange={(e) => setField('condition', e.target.value)}
                placeholder="اكتب أو اختر الحالة..."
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
              <span>حفظ التعديلات</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
