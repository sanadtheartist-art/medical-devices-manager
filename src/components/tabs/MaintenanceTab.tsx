import { useMemo, useState } from 'react';
import {
  BellRinging,
  MagnifyingGlass,
  Printer,
  WarningCircle,
  Wrench,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { getCloudinaryThumbUrl } from '../../services/cloudinary';
import { useAppStore } from '../../store/useAppStore';
import { isBadCondition, isMaintenanceCondition } from '../../utils/devices';
import { printDeviceReport } from '../../utils/export';
import { PhotoLightboxModal } from '../PhotoLightboxModal';
import { PageIntro } from '../PageIntro';

export function MaintenanceTab() {
  const devices = useAppStore((s) => s.devices);
  const fieldNames = useAppStore((s) => s.fieldNames);
  const printSettings = useAppStore((s) => s.printSettings);
  const facilityName = useAppStore((s) => s.facilityName);
  const setMaintenanceDeviceIndex = useAppStore((s) => s.setMaintenanceDeviceIndex);

  const [search, setSearch] = useState('');
  const [selectedQuickIdx, setSelectedQuickIdx] = useState<string>('');
  const [lightboxState, setLightboxState] = useState<{ photos: string[]; title: string } | null>(
    null
  );
  const [todayMs] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  });

  const { allLogs, dueSoonOrOverdue, attentionDevices } = useMemo(() => {
    const soonLimitMs = todayMs + 30 * 86400000;

    const logs: {
      deviceIndex: number;
      deviceName: string;
      department: string;
      serialNumber: string;
      log: NonNullable<(typeof devices)[number]['maintenanceLogs']>[number];
    }[] = [];

    const dueList: {
      deviceIndex: number;
      deviceName: string;
      department: string;
      nextDueDate: string;
      overdue: boolean;
    }[] = [];

    const attention: { device: (typeof devices)[number]; deviceIndex: number }[] = [];

    devices.forEach((d, idx) => {
      if (isBadCondition(d.condition) || isMaintenanceCondition(d.condition)) {
        attention.push({ device: d, deviceIndex: idx });
      }
      const dLogs = d.maintenanceLogs || [];
      let latestNextDue = '';
      for (const l of dLogs) {
        logs.push({
          deviceIndex: idx,
          deviceName: d.deviceName,
          department: d.department,
          serialNumber: d.serialNumber,
          log: l,
        });
        if (l.nextDueDate && (!latestNextDue || l.nextDueDate > latestNextDue)) {
          latestNextDue = l.nextDueDate;
        }
      }

      if (latestNextDue) {
        const dtMs = Date.parse(latestNextDue);
        if (!Number.isNaN(dtMs) && dtMs <= soonLimitMs) {
          dueList.push({
            deviceIndex: idx,
            deviceName: d.deviceName,
            department: d.department,
            nextDueDate: latestNextDue,
            overdue: dtMs < todayMs,
          });
        }
      }
    });

    logs.sort((a, b) => (b.log.date || '').localeCompare(a.log.date || ''));
    dueList.sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate));

    return {
      allLogs: logs,
      dueSoonOrOverdue: dueList,
      attentionDevices: attention,
    };
  }, [devices, todayMs]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allLogs;
    return allLogs.filter(({ deviceName, department, serialNumber, log }) =>
      [deviceName, department, serialNumber, log.type, log.performedBy, log.notes, log.partsReplaced]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [allLogs, search]);

  const handleQuickPrint = () => {
    const idx = Number(selectedQuickIdx);
    if (!selectedQuickIdx || Number.isNaN(idx) || !devices[idx]) {
      toast.error('اختر جهازاً أولاً');
      return;
    }
    const ok = printDeviceReport(devices[idx], fieldNames, printSettings, facilityName, {
      includePhotos: true,
    });
    if (!ok) toast.error('يرجى السماح بالنوافذ المنبثقة');
  };

  return (
    <div className="space-y-5">
      <PageIntro
        title="الصيانة"
        text="هنا الأجهزة المعطّلة ومواعيد الصيانة القريبة. اختر جهازاً من القائمة لتسجيل ما تم عمله أو لطباعة تقرير."
      />
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="theme-card rounded-2xl p-4 text-center border-t-3 border-t-[var(--primary)]">
          <div className="text-2xl font-black font-num" style={{ color: 'var(--primary)' }}>
            {allLogs.length}
          </div>
          <div className="text-xs font-bold mt-1" style={{ color: 'var(--text-light)' }}>
            إجمالي سجلات الصيانة
          </div>
        </div>
        <div className="theme-card rounded-2xl p-4 text-center border-t-3 border-t-amber-500">
          <div className="text-2xl font-black font-num text-amber-400">
            {dueSoonOrOverdue.length}
          </div>
          <div className="text-xs font-bold mt-1" style={{ color: 'var(--text-light)' }}>
            صيانات مستحقة (≤30 يوم)
          </div>
        </div>
        <div className="theme-card rounded-2xl p-4 text-center border-t-3 border-t-rose-500">
          <div className="text-2xl font-black font-num text-rose-400">
            {attentionDevices.length}
          </div>
          <div className="text-xs font-bold mt-1" style={{ color: 'var(--text-light)' }}>
            أجهزة معطلة / تحت الصيانة
          </div>
        </div>
        <div className="theme-card rounded-2xl p-4 text-center border-t-3 border-t-emerald-500">
          <div className="text-2xl font-black font-num text-emerald-400">
            {devices.filter((d) => (d.maintenanceLogs || []).length > 0).length}
          </div>
          <div className="text-xs font-bold mt-1" style={{ color: 'var(--text-light)' }}>
            أجهزة لها سجل صيانة
          </div>
        </div>
      </div>

      {/* Quick Device Picker for Maintenance / Report */}
      <div className="theme-card rounded-2xl p-4 space-y-3">
        <h3 className="text-sm font-extrabold flex items-center gap-2">
          <Wrench size={18} className="text-[var(--primary)]" weight="duotone" />
          <span>اختر الجهاز، ثم سجّل الصيانة أو اطبع تقريراً</span>
        </h3>
        <div className="flex flex-wrap gap-2.5 items-center">
          <select
            value={selectedQuickIdx}
            onChange={(e) => setSelectedQuickIdx(e.target.value)}
            className="flex-1 min-w-[240px] px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
          >
            <option value="">-- اختر جهازاً من القائمة ({devices.length}) --</option>
            {devices.map((d, idx) => (
              <option key={`${d.serialNumber}-${idx}`} value={idx}>
                {d.deviceName} — {d.department} {d.serialNumber ? `(SN: ${d.serialNumber})` : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              const idx = Number(selectedQuickIdx);
              if (!selectedQuickIdx || Number.isNaN(idx) || !devices[idx]) {
                toast.error('اختر جهازاً أولاً');
                return;
              }
              setMaintenanceDeviceIndex(idx);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
            style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
          >
            <Wrench size={15} weight="bold" />
            <span>تسجيل / عرض الصيانة</span>
          </button>

          <button
            type="button"
            onClick={handleQuickPrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer"
            style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
          >
            <Printer size={15} weight="bold" />
            <span>طباعة تقرير الجهاز</span>
          </button>
        </div>
      </div>

      {/* Alerts Grid: Scheduled Due & Attention Devices */}
      {(dueSoonOrOverdue.length > 0 || attentionDevices.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {dueSoonOrOverdue.length > 0 && (
            <div className="theme-card rounded-2xl p-4 space-y-2.5">
              <h4 className="text-xs sm:text-sm font-extrabold flex items-center gap-2 text-amber-400">
                <BellRinging size={17} weight="duotone" />
                <span>تنبيهات الصيانة الدورية المستحقة ({dueSoonOrOverdue.length})</span>
              </h4>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {dueSoonOrOverdue.map((item) => (
                  <div
                    key={`${item.deviceIndex}-${item.nextDueDate}`}
                    className="p-2.5 rounded-xl border flex items-center justify-between gap-2"
                    style={{ borderColor: 'var(--border)', background: 'var(--bg)' }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{item.deviceName}</div>
                      <div className="text-[11px]" style={{ color: 'var(--text-light)' }}>
                        {item.department} • الموعد:{' '}
                        <span className={`font-num font-bold ${item.overdue ? 'text-rose-400' : 'text-amber-400'}`}>
                          {item.nextDueDate} {item.overdue ? '(متأخرة)' : ''}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMaintenanceDeviceIndex(item.deviceIndex)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 shrink-0 cursor-pointer"
                    >
                      تسجيل
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {attentionDevices.length > 0 && (
            <div className="theme-card rounded-2xl p-4 space-y-2.5">
              <h4 className="text-xs sm:text-sm font-extrabold flex items-center gap-2 text-rose-400">
                <WarningCircle size={17} weight="duotone" />
                <span>أجهزة تحتاج متابعة / معطلة ({attentionDevices.length})</span>
              </h4>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {attentionDevices.map(({ device: d, deviceIndex }) => (
                  <div
                    key={deviceIndex}
                    className="p-2.5 rounded-xl border flex items-center justify-between gap-2"
                    style={{ borderColor: 'var(--border)', background: 'var(--bg)' }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{d.deviceName}</div>
                      <div className="text-[11px]" style={{ color: 'var(--text-light)' }}>
                        {d.department} • <span className="text-rose-400 font-bold">{d.condition}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMaintenanceDeviceIndex(deviceIndex)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 shrink-0 cursor-pointer"
                    >
                      متابعة / تقرير
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* All Maintenance Logs Feed */}
      <div className="theme-card rounded-2xl overflow-hidden">
        <div
          className="px-5 py-3.5 border-b flex items-center justify-between gap-3 flex-wrap"
          style={{ borderColor: 'var(--border)' }}
        >
          <h3 className="text-sm sm:text-base font-extrabold">🔧 سجل الصيانة الشامل ({filteredLogs.length})</h3>
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <MagnifyingGlass
              size={14}
              className="absolute right-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--text-light)' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث في سجلات الصيانة..."
              className="w-full pr-8 pl-3 py-1.5 rounded-xl text-xs theme-input"
            />
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="p-8 text-center text-xs sm:text-sm" style={{ color: 'var(--text-light)' }}>
            لا توجد سجلات صيانة مطابقة. اختر جهازاً من الأعلى أو اضغط زر الصيانة 🔧 في جدول الأجهزة.
          </div>
        ) : (
          <div className="divide-y max-h-[540px] overflow-y-auto" style={{ borderColor: 'var(--border)' }}>
            {filteredLogs.map(({ deviceIndex, deviceName, department, serialNumber, log }) => (
              <div
                key={`${deviceIndex}-${log.id}`}
                className="p-4 flex items-start justify-between gap-3 flex-wrap border-b last:border-b-0"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-extrabold">{deviceName}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400 font-bold">
                      {department}
                    </span>
                    <span
                      className="text-[11px] px-2 py-0.5 rounded-full text-white font-bold"
                      style={{ background: 'var(--primary-dark)' }}
                    >
                      {log.type}
                    </span>
                    <span className="text-xs font-num" style={{ color: 'var(--text-light)' }}>
                      {log.date}
                    </span>
                  </div>
                  <div className="text-xs flex items-center gap-3 flex-wrap" style={{ color: 'var(--text-light)' }}>
                    {serialNumber && <span className="font-mono">SN: {serialNumber}</span>}
                    {log.performedBy && <span>بواسطة: {log.performedBy}</span>}
                    {log.partsReplaced && <span>قطع الغيار: {log.partsReplaced}</span>}
                    {log.cost && <span>التكلفة: {log.cost}</span>}
                    {log.statusAfter && <span>الحالة: {log.statusAfter}</span>}
                  </div>
                  {log.notes && <p className="text-xs">{log.notes}</p>}
                  {log.photos && log.photos.length > 0 && (
                    <div className="flex gap-1.5 pt-1 flex-wrap">
                      {log.photos.map((url, idx) => (
                        <img
                          key={`${url}-${idx}`}
                          src={getCloudinaryThumbUrl(url, 80)}
                          alt=""
                          onClick={() =>
                            setLightboxState({
                              photos: log.photos || [],
                              title: `${deviceName} — ${log.type}`,
                            })
                          }
                          className="w-11 h-11 rounded-lg object-cover border cursor-pointer hover:scale-105 transition"
                          style={{ borderColor: 'var(--border)' }}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMaintenanceDeviceIndex(deviceIndex)}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 cursor-pointer"
                  >
                    فتح السجل
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const ok = printDeviceReport(
                        devices[deviceIndex],
                        fieldNames,
                        printSettings,
                        facilityName,
                        { includePhotos: true }
                      );
                      if (!ok) toast.error('يرجى السماح بالنوافذ المنبثقة');
                    }}
                    title="طباعة تقرير الجهاز"
                    className="p-2 rounded-xl bg-indigo-500/15 text-indigo-400 hover:bg-indigo-500/25 cursor-pointer"
                  >
                    <Printer size={15} weight="bold" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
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
