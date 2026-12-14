import { useEffect, useState, type FormEvent } from 'react';
import {
  CalendarCheck,
  FloppyDisk,
  Images,
  Printer,
  Trash,
  Wrench,
  X,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { getCloudinaryThumbUrl } from '../services/cloudinary';
import { useAppStore } from '../store/useAppStore';
import {
  DEFAULT_MAINTENANCE_TYPES,
  DEVICE_CONDITION_OPTIONS,
  isBadCondition,
  isGoodCondition,
  toDeviceCondition,
} from '../utils/devices.ts';
import { printDeviceReport } from '../utils/export';
import { DeviceConditionSelect } from './DeviceConditionSelect.tsx';
import { DevicePhotosField } from './DevicePhotosField';
import { PhotoLightboxModal } from './PhotoLightboxModal';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function DeviceMaintenanceModal() {
  const maintenanceDeviceIndex = useAppStore((s) => s.maintenanceDeviceIndex);
  const devices = useAppStore((s) => s.devices);
  const setMaintenanceDeviceIndex = useAppStore((s) => s.setMaintenanceDeviceIndex);

  useEffect(() => {
    if (maintenanceDeviceIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMaintenanceDeviceIndex(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [maintenanceDeviceIndex, setMaintenanceDeviceIndex]);

  if (maintenanceDeviceIndex === null || !devices[maintenanceDeviceIndex]) return null;

  return (
    <DeviceMaintenanceInner
      key={maintenanceDeviceIndex}
      deviceIndex={maintenanceDeviceIndex}
      onClose={() => setMaintenanceDeviceIndex(null)}
    />
  );
}

function DeviceMaintenanceInner({
  deviceIndex,
  onClose,
}: {
  deviceIndex: number;
  onClose: () => void;
}) {
  const device = useAppStore((s) => s.devices[deviceIndex]);
  const contracts = useAppStore((s) => s.contracts) || [];
  const fieldNames = useAppStore((s) => s.fieldNames);
  const printSettings = useAppStore((s) => s.printSettings);
  const facilityName = useAppStore((s) => s.facilityName);
  const addMaintenanceLog = useAppStore((s) => s.addMaintenanceLog);
  const deleteMaintenanceLog = useAppStore((s) => s.deleteMaintenanceLog);

  const [date, setDate] = useState(todayIso);
  const [type, setType] = useState(DEFAULT_MAINTENANCE_TYPES[0]);
  const [performedBy, setPerformedBy] = useState(
    device?.maintenanceContract && device.maintenanceContract !== 'لا يوجد'
      ? device.maintenanceContract
      : ''
  );
  const [partsReplaced, setPartsReplaced] = useState('');
  const [cost, setCost] = useState('');
  const [statusAfter, setStatusAfter] = useState<string>(toDeviceCondition(device?.condition));
  const [nextDueDate, setNextDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [updateCondition, setUpdateCondition] = useState(true);
  const [includePhotosInReport, setIncludePhotosInReport] = useState(true);
  const [lightboxState, setLightboxState] = useState<{ photos: string[]; title: string } | null>(
    null
  );

  if (!device) return null;

  const logs = device.maintenanceLogs || [];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!date.trim() || !type.trim()) {
      toast.error('يرجى إدخال التاريخ ونوع الصيانة');
      return;
    }
    if (!DEVICE_CONDITION_OPTIONS.some((condition) => condition === statusAfter)) {
      toast.error('اختر حالة الجهاز بعد الصيانة: يعمل أو معطل');
      return;
    }
    addMaintenanceLog(
      deviceIndex,
      {
        date,
        type,
        performedBy: performedBy.trim() || 'فريق الصيانة الداخلي',
        partsReplaced,
        cost,
        statusAfter,
        nextDueDate,
        notes,
        photos,
      },
      updateCondition
    );
    setPartsReplaced('');
    setCost('');
    setNextDueDate('');
    setNotes('');
    setPhotos([]);
    toast.success('تم تسجيل عملية الصيانة بنجاح');
  };

  const handlePrintReport = () => {
    const ok = printDeviceReport(device, fieldNames, printSettings, facilityName, {
      includePhotos: includePhotosInReport,
    });
    if (ok) toast.success('تم فتح تقرير صيانة الجهاز للطباعة');
    else toast.error('يرجى السماح بالنوافذ المنبثقة للطباعة');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-4xl rounded-2xl border shadow-2xl overflow-hidden max-h-[94vh] flex flex-col"
        style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
      >
        {/* Header */}
        <div
          className="px-5 py-4 border-b flex items-center justify-between gap-3 flex-wrap"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="min-w-0">
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <Wrench size={19} className="text-[var(--primary)]" weight="duotone" />
              <span className="truncate">سجل صيانة وتقرير: {device.deviceName}</span>
            </h3>
            <div className="text-xs flex items-center gap-2 flex-wrap mt-0.5" style={{ color: 'var(--text-light)' }}>
              <span>{device.department}</span>
              {device.brand && <span>• {device.brand}</span>}
              {device.model && <span>• {device.model}</span>}
              {device.serialNumber && <span className="font-mono">• SN: {device.serialNumber}</span>}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={includePhotosInReport}
                onChange={(e) => setIncludePhotosInReport(e.target.checked)}
                style={{ accentColor: 'var(--primary)' }}
              />
              <span>تضمين الصور بالتقرير</span>
            </label>
            <button
              type="button"
              onClick={handlePrintReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white cursor-pointer"
              style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
            >
              <Printer size={15} weight="bold" />
              <span>طباعة تقرير الجهاز</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Add Maintenance Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl p-4 border space-y-3.5"
            style={{ background: 'rgba(var(--primary-rgb), 0.05)', borderColor: 'var(--border)' }}
          >
            <h4 className="text-sm font-extrabold flex items-center gap-2">
              <CalendarCheck size={17} className="text-[var(--primary)]" weight="duotone" />
              <span>تسجيل عملية صيانة / معايرة جديدة</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">التاريخ *</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">نوع الصيانة *</label>
                <input
                  list="maint-type-list"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
                />
                <datalist id="maint-type-list">
                  {DEFAULT_MAINTENANCE_TYPES.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">القائم بالصيانة / الشركة</label>
                <input
                  list="maint-performer-list"
                  value={performedBy}
                  onChange={(e) => setPerformedBy(e.target.value)}
                  placeholder="اسم الشركة أو المهندس"
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
                />
                <datalist id="maint-performer-list">
                  <option value="فريق الصيانة الداخلي" />
                  {contracts.map((c) => (
                    <option key={c.id} value={c.companyName} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">قطع الغيار المستبدلة</label>
                <input
                  value={partsReplaced}
                  onChange={(e) => setPartsReplaced(e.target.value)}
                  placeholder="مثال: بطارية، حساس أوكسجين..."
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">التكلفة (اختياري)</label>
                <input
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  placeholder="مثال: 1500 ج.م أو مشمول بالعقد"
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">الحالة بعد الصيانة</label>
                <DeviceConditionSelect
                  value={statusAfter}
                  onChange={setStatusAfter}
                  required
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">موعد الصيانة القادمة (اختياري)</label>
                <input
                  type="date"
                  value={nextDueDate}
                  onChange={(e) => setNextDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold mb-1">ملاحظات وتفاصيل العطل / الفحص</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="وصف ما تم عمله أو التوصيات..."
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
                />
              </div>
            </div>

            <DevicePhotosField
              photos={photos}
              onChange={setPhotos}
              title={`صيانة ${device.deviceName}`}
              label="صور تقرير الصيانة / العطل (Cloudinary)"
              hint="يمكنك التقاط صورة مباشرة أو اختيار صور لتوثيق عملية الصيانة."
            />

            <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={updateCondition}
                  onChange={(e) => setUpdateCondition(e.target.checked)}
                  style={{ accentColor: 'var(--primary)' }}
                />
                <span>تحديث الحالة الفنية للجهاز إلى "{statusAfter || device.condition}"</span>
              </label>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
                style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
              >
                <FloppyDisk size={16} weight="bold" />
                <span>حفظ سجل الصيانة</span>
              </button>
            </div>
          </form>

          {/* Maintenance Timeline */}
          <div className="space-y-3">
            <h4 className="text-sm font-extrabold">
              📜 السجل الزمني للصيانة ({logs.length})
            </h4>

            {logs.length === 0 ? (
              <div
                className="p-8 rounded-2xl border text-center text-xs sm:text-sm"
                style={{ borderColor: 'var(--border)', color: 'var(--text-light)' }}
              >
                لا توجد عمليات صيانة مسجلة لهذا الجهاز بعد.
              </div>
            ) : (
              <div className="space-y-2.5">
                {logs.map((log) => {
                  const statusCls = isGoodCondition(log.statusAfter)
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : isBadCondition(log.statusAfter)
                    ? 'bg-rose-500/15 text-rose-400'
                    : 'bg-amber-500/15 text-amber-400';

                  return (
                    <div
                      key={log.id}
                      className="rounded-xl p-3.5 border space-y-2"
                      style={{ borderColor: 'var(--border)', background: 'var(--bg)' }}
                    >
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-white"
                            style={{ background: 'var(--primary-dark)' }}
                          >
                            {log.type}
                          </span>
                          <span className="text-xs font-num font-bold">{log.date}</span>
                          {log.performedBy && (
                            <span className="text-xs font-semibold" style={{ color: 'var(--text-light)' }}>
                              • {log.performedBy}
                            </span>
                          )}
                          {log.statusAfter && (
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusCls}`}>
                              {log.statusAfter}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm('حذف سجل الصيانة هذا؟')) {
                              deleteMaintenanceLog(deviceIndex, log.id);
                              toast.success('تم حذف السجل');
                            }
                          }}
                          title="حذف السجل"
                          className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                        >
                          <Trash size={14} weight="bold" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                        {log.partsReplaced && (
                          <div>
                            <span style={{ color: 'var(--text-light)' }}>قطع الغيار: </span>
                            <span className="font-bold">{log.partsReplaced}</span>
                          </div>
                        )}
                        {log.cost && (
                          <div>
                            <span style={{ color: 'var(--text-light)' }}>التكلفة: </span>
                            <span className="font-bold">{log.cost}</span>
                          </div>
                        )}
                        {log.nextDueDate && (
                          <div>
                            <span style={{ color: 'var(--text-light)' }}>الصيانة القادمة: </span>
                            <span className="font-bold font-num text-amber-400">{log.nextDueDate}</span>
                          </div>
                        )}
                      </div>

                      {log.notes && <p className="text-xs leading-relaxed">{log.notes}</p>}

                      {log.photos && log.photos.length > 0 && (
                        <div className="flex items-center gap-2 flex-wrap pt-1">
                          <span className="text-[11px] flex items-center gap-1" style={{ color: 'var(--text-light)' }}>
                            <Images size={13} />
                            <span>الصور ({log.photos.length}):</span>
                          </span>
                          {log.photos.map((url, idx) => (
                            <img
                              key={`${url}-${idx}`}
                              src={getCloudinaryThumbUrl(url, 100)}
                              alt=""
                              onClick={() =>
                                setLightboxState({
                                  photos: log.photos || [],
                                  title: `${device.deviceName} — ${log.type} (${log.date})`,
                                })
                              }
                              className="w-12 h-12 rounded-lg object-cover border cursor-pointer hover:scale-105 transition"
                              style={{ borderColor: 'var(--border)' }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {lightboxState && (
        <PhotoLightboxModal
          photos={lightboxState.photos}
          title={lightboxState.title}
          onClose={() => setLightboxState(null)}
        />
      )}
    </div>
  );
}
