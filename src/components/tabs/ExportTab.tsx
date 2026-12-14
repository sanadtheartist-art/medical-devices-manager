import { useMemo, useState } from 'react';
import { FileCsv, FilePdf, FileXls, Funnel, MagnifyingGlass } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAppStore } from '../../store/useAppStore';
import type { Device } from '../../types';
import { exportToCSV, exportToExcel, exportToPDF } from '../../utils/export';
import { PageIntro } from '../PageIntro';

type ExportCategoryKey = 'departments' | 'conditions' | 'contracts' | 'countries' | 'devices';

const CATEGORIES: {
  id: ExportCategoryKey;
  title: string;
  subtitle: string;
  deviceField: keyof Device;
  emoji: string;
}[] = [
  { id: 'departments', title: 'تصدير بالاختيار — حسب القسم', subtitle: 'الأقسام المتاحة', deviceField: 'department', emoji: '🏥' },
  { id: 'conditions', title: 'تصدير بالاختيار — حسب الحالة الفنية', subtitle: 'الحالات', deviceField: 'condition', emoji: '⚡' },
  { id: 'contracts', title: 'تصدير بالاختيار — حسب عقد الصيانة', subtitle: 'العقود', deviceField: 'maintenanceContract', emoji: '🔧' },
  { id: 'countries', title: 'تصدير بالاختيار — حسب بلد المنشأ', subtitle: 'البلدان', deviceField: 'originCountry', emoji: '🌍' },
  { id: 'devices', title: 'تصدير بالاختيار — حسب نوع الجهاز', subtitle: 'أنواع الأجهزة', deviceField: 'deviceName', emoji: '🔬' },
];

export function ExportTab() {
  const devices = useAppStore((s) => s.devices);
  const fieldNames = useAppStore((s) => s.fieldNames);
  const printSettings = useAppStore((s) => s.printSettings);
  const facilityName = useAppStore((s) => s.facilityName);
  const includePhotoLinksInExcel = useAppStore((s) => s.includePhotoLinksInExcel);
  const setIncludePhotoLinksInExcel = useAppStore((s) => s.setIncludePhotoLinksInExcel);

  const [search, setSearch] = useState('');
  const [range, setRange] = useState<'all' | 'first10' | 'first25' | 'first50' | 'last10' | 'last25'>('all');
  const [selectedMap, setSelectedMap] = useState<Record<ExportCategoryKey, string[]>>({
    departments: [],
    conditions: [],
    contracts: [],
    countries: [],
    devices: [],
  });

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = devices.filter(
      (d) => !q || Object.values(d).join(' ').toLowerCase().includes(q)
    );
    if (range === 'first10') list = list.slice(0, 10);
    else if (range === 'first25') list = list.slice(0, 25);
    else if (range === 'first50') list = list.slice(0, 50);
    else if (range === 'last10') list = list.slice(-10);
    else if (range === 'last25') list = list.slice(-25);
    return list;
  }, [devices, search, range]);

  const optionsByCategory = useMemo(() => {
    const uniq = (field: keyof Device) =>
      [...new Set(devices.map((d) => (d[field] || '').toString()).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, 'ar')
      );
    return {
      departments: uniq('department'),
      conditions: uniq('condition'),
      contracts: uniq('maintenanceContract'),
      countries: uniq('originCountry'),
      devices: uniq('deviceName'),
    };
  }, [devices]);

  const runExport = (list: Device[], filePrefix: string, pdfTitle: string, fmt: 'excel' | 'pdf' | 'csv') => {
    if (!list.length) {
      toast.error('لا توجد بيانات للتصدير');
      return;
    }
    if (fmt === 'excel') {
      exportToExcel(list, filePrefix, fieldNames, {
        includePhotoLinks: includePhotoLinksInExcel,
      });
      toast.success('تم تصدير البيانات إلى Excel بنجاح');
    } else if (fmt === 'pdf') {
      const ok = exportToPDF(list, pdfTitle, fieldNames, printSettings, facilityName);
      if (ok) toast.success('تم فتح نافذة الطباعة');
      else toast.error('يرجى السماح بالنوافذ المنبثقة');
    } else {
      exportToCSV(list, filePrefix, fieldNames);
      toast.success('تم تصدير CSV بنجاح');
    }
  };

  const toggleItem = (cat: ExportCategoryKey, val: string) => {
    setSelectedMap((prev) => {
      const cur = prev[cat];
      const next = cur.includes(val) ? cur.filter((v) => v !== val) : [...cur, val];
      return { ...prev, [cat]: next };
    });
  };

  const selectAll = (cat: ExportCategoryKey) => {
    setSelectedMap((prev) => ({ ...prev, [cat]: optionsByCategory[cat] }));
  };

  const deselectAll = (cat: ExportCategoryKey) => {
    setSelectedMap((prev) => ({ ...prev, [cat]: [] }));
  };

  return (
    <div className="space-y-4">
      <PageIntro
        title="تنزيل القائمة"
        text="احفظ الأجهزة كملف إكسل أو PDF لترسلها أو تطبعها. يمكنك تنزيل الكل، أو جزءاً حسب القسم أو الحالة."
      />
      {/* Excel Photo Links Option */}
      <div className="theme-card rounded-2xl px-5 py-3.5 flex items-center justify-between gap-3 flex-wrap">
        <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-bold cursor-pointer select-none">
          <input
            type="checkbox"
            checked={includePhotoLinksInExcel}
            onChange={(e) => setIncludePhotoLinksInExcel(e.target.checked)}
            className="w-4 h-4"
            style={{ accentColor: 'var(--primary)' }}
          />
          <span>أضف روابط صور الجهاز داخل ملف الإكسل</span>
        </label>
        <span className="text-[11px]" style={{ color: 'var(--text-light)' }}>
          {includePhotoLinksInExcel
            ? 'سيتم إضافة عمود "روابط الصور" في ملفات Excel فقط'
            : 'معطّل افتراضياً — ملفات Excel بدون روابط صور'}
        </span>
      </div>

      {/* Full Export */}
      <div className="theme-card rounded-2xl p-5 space-y-3">
        <h4 className="text-sm font-extrabold">كل الأجهزة ({devices.length})</h4>
        <div className="flex items-center gap-2.5 flex-wrap">
          <ExportButtons onExport={(fmt) => runExport(devices, 'full_export', 'كل الأجهزة', fmt)} />
        </div>
      </div>

      {/* Text Search Export */}
      <div className="theme-card rounded-2xl p-5 space-y-3">
        <h4 className="text-sm font-extrabold flex items-center gap-2">
          <Funnel size={17} className="text-[var(--primary)]" />
          <span>تصدير بفلتر نصي</span>
        </h4>
        <div className="flex flex-wrap items-center gap-2.5">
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
              placeholder="ابحث للتصفية..."
              className="w-full pr-9 pl-3 py-2 rounded-xl text-sm theme-input"
            />
          </div>
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as typeof range)}
            className="px-3 py-2 rounded-xl text-sm theme-input w-40"
          >
            <option value="all">الكل</option>
            <option value="first10">أول 10</option>
            <option value="first25">أول 25</option>
            <option value="first50">أول 50</option>
            <option value="last10">آخر 10</option>
            <option value="last25">آخر 25</option>
          </select>
          <span
            className="px-3 py-1.5 rounded-xl text-xs font-extrabold"
            style={{ background: 'rgba(var(--primary-rgb), 0.14)', color: 'var(--primary)' }}
          >
            {searchResults.length} جهاز
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <ExportButtons
            small
            onExport={(fmt) => runExport(searchResults, 'search_export', 'نتائج البحث', fmt)}
          />
        </div>
      </div>

      {/* Multi-select Categories */}
      {CATEGORIES.map((cat) => {
        const opts = optionsByCategory[cat.id];
        const selected = selectedMap[cat.id];
        const matchedDevices = devices.filter((d) =>
          selected.includes((d[cat.deviceField] || '').toString())
        );

        return (
          <div key={cat.id} className="theme-card rounded-2xl p-5 space-y-3">
            <h4 className="text-sm font-extrabold">
              {cat.emoji} {cat.title}
            </h4>
            <div
              className="rounded-xl p-3.5 border space-y-3"
              style={{
                background: 'rgba(var(--primary-rgb), 0.06)',
                borderColor: 'rgba(var(--primary-rgb), 0.18)',
              }}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold">{cat.subtitle}</span>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => selectAll(cat.id)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer"
                    style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
                  >
                    تحديد الكل
                  </button>
                  <button
                    type="button"
                    onClick={() => deselectAll(cat.id)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer"
                    style={{ borderColor: 'var(--border)', color: 'var(--text-light)' }}
                  >
                    إلغاء الكل
                  </button>
                  <span
                    className="px-2.5 py-1 rounded-lg text-[11px] font-extrabold"
                    style={{ background: 'rgba(var(--primary-rgb), 0.16)', color: 'var(--primary)' }}
                  >
                    {selected.length} محدد ({matchedDevices.length} جهاز)
                  </span>
                </div>
              </div>

              {opts.length === 0 ? (
                <p className="text-xs py-2" style={{ color: 'var(--text-light)' }}>
                  لا توجد عناصر متاحة
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1">
                  {opts.map((val) => {
                    const checked = selected.includes(val);
                    return (
                      <label
                        key={val}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition"
                        style={{
                          background: checked ? 'rgba(var(--primary-rgb), 0.14)' : 'var(--card)',
                          borderColor: checked ? 'var(--primary)' : 'var(--border)',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleItem(cat.id, val)}
                          style={{ accentColor: 'var(--primary)' }}
                        />
                        <span className="truncate">{val}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center gap-2 flex-wrap">
                <ExportButtons
                  small
                  onExport={(fmt) => {
                    if (!selected.length) {
                      toast.error('يرجى اختيار عناصر للتصدير');
                      return;
                    }
                    runExport(matchedDevices, `${cat.id}_export`, `تصدير - ${cat.subtitle}`, fmt);
                  }}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ExportButtons({
  onExport,
  small = false,
}: {
  onExport: (fmt: 'excel' | 'pdf' | 'csv') => void;
  small?: boolean;
}) {
  const pad = small ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs sm:text-sm';
  return (
    <>
      <button
        type="button"
        onClick={() => onExport('excel')}
        className={`inline-flex items-center gap-1.5 rounded-xl font-bold bg-emerald-600 text-white hover:bg-emerald-500 transition cursor-pointer ${pad}`}
      >
        <FileXls size={16} weight="bold" />
        <span>Excel</span>
      </button>
      <button
        type="button"
        onClick={() => onExport('pdf')}
        className={`inline-flex items-center gap-1.5 rounded-xl font-bold bg-rose-600 text-white hover:bg-rose-500 transition cursor-pointer ${pad}`}
      >
        <FilePdf size={16} weight="bold" />
        <span>PDF</span>
      </button>
      <button
        type="button"
        onClick={() => onExport('csv')}
        className={`inline-flex items-center gap-1.5 rounded-xl font-bold bg-sky-600 text-white hover:bg-sky-500 transition cursor-pointer ${pad}`}
      >
        <FileCsv size={16} weight="bold" />
        <span>CSV</span>
      </button>
    </>
  );
}
