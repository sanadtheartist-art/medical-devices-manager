import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowsClockwise, FileXls, FloppyDisk, PlusCircle, X } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAppStore } from '../../store/useAppStore';
import type { Device } from '../../types';
import { parseExcelFile } from '../../utils/export';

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

export function InputTab() {
  const fieldNames = useAppStore((s) => s.fieldNames);
  const addDevice = useAppStore((s) => s.addDevice);
  const importDevices = useAppStore((s) => s.importDevices);

  const [form, setForm] = useState<Device>(EMPTY_DEVICE);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const setField = (key: keyof Device, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const resetForm = () => setForm(EMPTY_DEVICE);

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
      const { devices, sheetName } = await parseExcelFile(file);
      importDevices(devices);
      toast.success(`تم استيراد ${devices.length} جهاز بنجاح (${sheetName})`);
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
                value={form.brand}
                onChange={(e) => setField('brand', e.target.value)}
                placeholder="الماركة أو الشركة المصنعة"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">📟 {fieldNames.model}</label>
              <input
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
