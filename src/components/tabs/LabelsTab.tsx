import { useMemo, useState } from 'react';
import { MagnifyingGlass, Printer } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAppStore } from '../../store/useAppStore';
import { printLabelsWindow } from '../../utils/export';

export function LabelsTab() {
  const devices = useAppStore((s) => s.devices);
  const fieldNames = useAppStore((s) => s.fieldNames);
  const printSettings = useAppStore((s) => s.printSettings);
  const facilityName = useAppStore((s) => s.facilityName);

  const [search, setSearch] = useState('');
  const [dept, setDept] = useState('');

  const departments = useMemo(
    () =>
      [...new Set(devices.map((d) => d.department).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, 'ar')
      ),
    [devices]
  );

  const filteredLabels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return devices.filter(
      (d) =>
        (!q || Object.values(d).join(' ').toLowerCase().includes(q)) &&
        (!dept || d.department === dept)
    );
  }, [devices, search, dept]);

  const handlePrint = () => {
    if (!filteredLabels.length) {
      toast.error('لا توجد ملصقات للطباعة');
      return;
    }
    const ok = printLabelsWindow(filteredLabels, fieldNames, printSettings, facilityName);
    if (ok) toast.success('تم فتح نافذة طباعة الملصقات');
    else toast.error('يرجى السماح بالنوافذ المنبثقة');
  };

  return (
    <div className="space-y-4">
      <div className="theme-card rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <MagnifyingGlass
            size={15}
            className="absolute right-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-light)' }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث في الملصقات..."
            className="w-full pr-9 pl-3 py-2 rounded-xl text-sm theme-input"
          />
        </div>

        <select
          value={dept}
          onChange={(e) => setDept(e.target.value)}
          className="px-3 py-2 rounded-xl text-sm theme-input min-w-[170px]"
        >
          <option value="">-- كل الأقسام --</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer"
          style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
        >
          <Printer size={17} weight="bold" />
          <span>طباعة الملصقات ({filteredLabels.length})</span>
        </button>
      </div>

      {filteredLabels.length === 0 ? (
        <div className="theme-card rounded-2xl p-10 text-center text-sm" style={{ color: 'var(--text-light)' }}>
          لا توجد أجهزة لعرض الملصقات
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLabels.map((d, idx) => (
            <div
              key={`${d.serialNumber}-${idx}`}
              className="theme-card rounded-2xl p-4 relative overflow-hidden border-2"
              style={{ borderColor: 'var(--border)' }}
            >
              <div
                className="absolute top-0 right-0 w-1.5 h-full"
                style={{ background: 'linear-gradient(180deg, var(--primary), var(--primary-dark))' }}
              />
              <div className="flex items-center justify-between gap-2 mb-3 pr-2">
                <span className="font-extrabold text-sm truncate">{d.deviceName || '—'}</span>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white shrink-0"
                  style={{ background: 'var(--primary-dark)' }}
                >
                  {d.department || '—'}
                </span>
              </div>

              <div className="space-y-1.5 text-xs pr-2">
                <LabelRow k={fieldNames.brand} v={d.brand || '—'} />
                <LabelRow k={fieldNames.model} v={d.model || '—'} />
                <LabelRow k={fieldNames.serialNumber} v={d.serialNumber || '—'} />
                <div className="grid grid-cols-2 gap-2">
                  <LabelRow k={fieldNames.originCountry} v={d.originCountry || '—'} />
                  <LabelRow k={fieldNames.supplyDate} v={d.supplyDate || '—'} />
                </div>
                <LabelRow k={fieldNames.maintenanceContract} v={d.maintenanceContract || 'لا يوجد'} />
                <LabelRow k={fieldNames.condition} v={d.condition || '—'} />
                {d.notes && d.notes !== '-' && <LabelRow k={fieldNames.notes} v={d.notes} />}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function LabelRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="font-semibold shrink-0" style={{ color: 'var(--text-light)' }}>
        {k}:
      </span>
      <span className="font-bold truncate">{v}</span>
    </div>
  );
}
