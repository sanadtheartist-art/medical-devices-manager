import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowCounterClockwise,
  CheckSquare,
  Drop,
  MagnifyingGlass,
  PaintBrush,
  Printer,
  SlidersHorizontal,
  Square,
  Trash,
  UploadSimple,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAppStore } from '../../store/useAppStore';
import type {
  LabelBorderStyle,
  LabelDensity,
  LabelOrientation,
  LabelPaperSize,
  LabelPreset,
  LabelRatioPreset,
  LabelVisibleFields,
  LabelWatermarkMode,
} from '../../types';
import {
  DEFAULT_LABEL_SETTINGS,
  adjustColor,
  getLabelRatioLayout,
  isBadCondition,
  isGoodCondition,
} from '../../utils/devices';
import { printLabelsWindow } from '../../utils/export';
import { PageIntro } from '../PageIntro';

const COLOR_SWATCHES = ['#667eea', '#059669', '#0284c7', '#e11d48', '#d97706', '#1e293b'];

const PRESETS: { id: LabelPreset; label: string; desc: string }[] = [
  { id: 'classic', label: 'كلاسيكي', desc: 'شريط جانبي ملون' },
  { id: 'modern', label: 'شريط علوي', desc: 'ترويسة ملونة كاملة' },
  { id: 'official', label: 'رسمي', desc: 'إطار مؤسسي واضح' },
  { id: 'minimal', label: 'حراري / بسيط', desc: 'مناسب للطباعة الحرارية' },
];

export function LabelsTab() {
  const devices = useAppStore((s) => s.devices);
  const fieldNames = useAppStore((s) => s.fieldNames);
  const printSettings = useAppStore((s) => s.printSettings);
  const facilityName = useAppStore((s) => s.facilityName);
  const logoUrl = useAppStore((s) => s.logoUrl);
  const ls = useAppStore((s) => s.labelSettings) ?? DEFAULT_LABEL_SETTINGS;
  const updateLabelSettings = useAppStore((s) => s.updateLabelSettings);
  const resetLabelSettings = useAppStore((s) => s.resetLabelSettings);
  const updatePrintSettings = useAppStore((s) => s.updatePrintSettings);

  const [search, setSearch] = useState('');
  const [dept, setDept] = useState('');
  const [studioOpen, setStudioOpen] = useState(true);
  const [selectedSet, setSelectedSet] = useState<Set<number>>(() => new Set());
  const wmFileRef = useRef<HTMLInputElement>(null);

  const handleWatermarkUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('حجم الصورة يجب أن يكون أقل من 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const base64 = ev.target?.result;
      if (typeof base64 === 'string') {
        updatePrintSettings({ watermark: base64, showWatermark: true });
        if (ls.watermarkMode === 'none') {
          updateLabelSettings({ watermarkMode: 'per-label' });
        }
        toast.success('تم رفع صورة العلامة المائية');
      }
    };
    reader.readAsDataURL(file);
  };

  const departments = useMemo(
    () =>
      [...new Set(devices.map((d) => d.department).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, 'ar')
      ),
    [devices]
  );

  const filteredIndexed = useMemo(() => {
    const q = search.trim().toLowerCase();
    return devices
      .map((d, idx) => ({ device: d, absIndex: idx }))
      .filter(
        ({ device: d }) =>
          (!q || Object.values(d).join(' ').toLowerCase().includes(q)) &&
          (!dept || d.department === dept)
      );
  }, [devices, search, dept]);

  const selectedFiltered = useMemo(
    () => filteredIndexed.filter((item) => selectedSet.has(item.absIndex)),
    [filteredIndexed, selectedSet]
  );

  const devicesToPrint = useMemo(
    () =>
      (selectedFiltered.length > 0 ? selectedFiltered : filteredIndexed).map(
        (item) => item.device
      ),
    [selectedFiltered, filteredIndexed]
  );

  const toggleSelect = (absIndex: number) => {
    setSelectedSet((prev) => {
      const next = new Set(prev);
      if (next.has(absIndex)) next.delete(absIndex);
      else next.add(absIndex);
      return next;
    });
  };

  const selectAllFiltered = () => {
    setSelectedSet(new Set(filteredIndexed.map((item) => item.absIndex)));
  };

  const clearSelection = () => {
    setSelectedSet(new Set());
  };

  const handlePrint = () => {
    if (!devicesToPrint.length) {
      toast.error('لا توجد ملصقات للطباعة');
      return;
    }
    const ok = printLabelsWindow(
      devicesToPrint,
      fieldNames,
      printSettings,
      facilityName,
      ls,
      logoUrl
    );
    if (ok) toast.success(`تم فتح نافذة الطباعة (${devicesToPrint.length} ملصق)`);
    else toast.error('يرجى السماح بالنوافذ المنبثقة');
  };

  const toggleField = (key: keyof LabelVisibleFields) => {
    updateLabelSettings({
      visibleFields: {
        ...ls.visibleFields,
        [key]: !ls.visibleFields[key],
      },
    });
  };

  const pColor = ls.accentColor || '#667eea';
  const pColorDark = adjustColor(pColor, -30);
  const facilityDisplay = printSettings.headerText || facilityName;
  const miniLogoSrc = printSettings.headerLogo || logoUrl;
  const wmImage = printSettings.showWatermark && printSettings.watermark ? printSettings.watermark : '';
  const wmText = ls.watermarkText?.trim() || '';
  const wmOpacity = (ls.watermarkOpacity ?? printSettings.watermarkOpacity ?? 12) / 100;
  const wmRotation = ls.watermarkRotation ?? -25;
  const wmScale = ls.watermarkScale ?? 65;
  const ratioLayout = getLabelRatioLayout(ls);
  const aspectRatioCss = ratioLayout.aspectRatioCss;
  const hasWmContent = Boolean(wmImage || wmText);
  const showPageWm = hasWmContent && (ls.watermarkMode === 'page' || ls.watermarkMode === 'both');
  const showPerLabelWm =
    hasWmContent && (ls.watermarkMode === 'per-label' || ls.watermarkMode === 'both');

  const gridColsClass =
    ls.columns === 1
      ? 'grid-cols-1 max-w-md mx-auto'
      : ls.columns === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : ls.columns === 4
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className="space-y-4">
      <PageIntro
        title="ملصقات الأجهزة"
        text="اطبع بطاقة صغيرة لكل جهاز لتلصقها عليه. اختر الأجهزة، ثم اضغط طباعة."
      />
      {/* Top Bar */}
      <div className="theme-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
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
            onClick={() => setStudioOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer"
            style={
              studioOpen
                ? {
                    background: 'rgba(var(--primary-rgb), 0.16)',
                    borderColor: 'var(--primary)',
                    color: 'var(--primary)',
                  }
                : { borderColor: 'var(--border)', color: 'var(--text)' }
            }
          >
            <SlidersHorizontal size={17} weight="bold" />
            <span>{studioOpen ? 'إخفاء محرر التصميم' : 'تصميم وتنسيق الملصقات'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer"
            style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
          >
            <Printer size={17} weight="bold" />
            <span>
              {selectedFiltered.length > 0
                ? `طباعة المحدد (${selectedFiltered.length})`
                : `طباعة الكل (${filteredIndexed.length})`}
            </span>
          </button>
        </div>

        {/* Selection Bar */}
        {filteredIndexed.length > 0 && (
          <div className="flex items-center justify-between gap-2 flex-wrap text-xs pt-1 border-t" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={selectAllFiltered}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border cursor-pointer"
                style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
              >
                <CheckSquare size={14} />
                <span>تحديد الكل ({filteredIndexed.length})</span>
              </button>
              {selectedFiltered.length > 0 && (
                <button
                  type="button"
                  onClick={clearSelection}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border cursor-pointer"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-light)' }}
                >
                  <Square size={14} />
                  <span>إلغاء التحديد</span>
                </button>
              )}
            </div>
            <span style={{ color: 'var(--text-light)' }}>
              {selectedFiltered.length > 0
                ? `سيتم طباعة ${selectedFiltered.length} ملصق محدد فقط`
                : 'اضغط على أي ملصق لتحديده، أو اطبع جميع النتائج مباشرة'}
            </span>
          </div>
        )}
      </div>

      {/* Label Studio Customizer Panel */}
      {studioOpen && (
        <div className="theme-card rounded-2xl p-5 space-y-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-sm sm:text-base font-extrabold flex items-center gap-2">
              <PaintBrush size={19} className="text-[var(--primary)]" weight="duotone" />
              <span>استوديو تصميم وطباعة الملصقات (معاينة مباشرة)</span>
            </h3>
            <button
              type="button"
              onClick={() => {
                resetLabelSettings();
                toast.info('تمت استعادة الإعدادات الافتراضية للملصقات');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition hover:opacity-80 cursor-pointer"
              style={{ borderColor: 'var(--border)', color: 'var(--text-light)' }}
            >
              <ArrowCounterClockwise size={14} />
              <span>إعادة ضبط الافتراضي</span>
            </button>
          </div>

          {/* Presets */}
          <div>
            <label className="block text-xs font-bold mb-2">🎨 القالب الجاهز</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {PRESETS.map((p) => {
                const active = ls.preset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => updateLabelSettings({ preset: p.id })}
                    className="text-right p-3 rounded-xl border transition cursor-pointer"
                    style={
                      active
                        ? {
                            borderColor: 'var(--primary)',
                            background: 'rgba(var(--primary-rgb), 0.14)',
                          }
                        : { borderColor: 'var(--border)', background: 'var(--bg)' }
                    }
                  >
                    <div className="text-xs font-extrabold">{p.label}</div>
                    <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-light)' }}>
                      {p.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Colors, Layout & Paper Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Accent Color */}
            <div>
              <label className="block text-xs font-bold mb-1.5">لون الملصق الأساسي</label>
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="color"
                  value={pColor}
                  onChange={(e) => updateLabelSettings({ accentColor: e.target.value })}
                  className="w-9 h-9 rounded-lg border cursor-pointer bg-transparent"
                  style={{ borderColor: 'var(--border)' }}
                />
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => updateLabelSettings({ accentColor: hex })}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer transition ${
                      pColor.toLowerCase() === hex ? 'scale-115 border-white' : 'border-transparent'
                    }`}
                    style={{ background: hex }}
                    title={hex}
                  />
                ))}
              </div>
            </div>

            {/* Columns */}
            <div>
              <label className="block text-xs font-bold mb-1.5">عدد الملصقات في الصف</label>
              <div className="grid grid-cols-4 gap-1.5">
                {([1, 2, 3, 4] as const).map((cols) => (
                  <button
                    key={cols}
                    type="button"
                    onClick={() => updateLabelSettings({ columns: cols })}
                    className="py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer"
                    style={
                      ls.columns === cols
                        ? { background: 'var(--primary)', borderColor: 'var(--primary)', color: '#fff' }
                        : { borderColor: 'var(--border)', background: 'var(--bg)' }
                    }
                  >
                    {cols}
                  </button>
                ))}
              </div>
            </div>

            {/* Density */}
            <div>
              <label className="block text-xs font-bold mb-1.5">حجم / كثافة الملصق</label>
              <select
                value={ls.density}
                onChange={(e) => updateLabelSettings({ density: e.target.value as LabelDensity })}
                className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
              >
                <option value="compact">صغير (مكثف)</option>
                <option value="normal">متوسط (قياسي)</option>
                <option value="spacious">كبير (واسع)</option>
              </select>
            </div>

            {/* Paper Size & Orientation */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold mb-1.5">حجم الورق</label>
                <select
                  value={ls.pageSize}
                  onChange={(e) =>
                    updateLabelSettings({ pageSize: e.target.value as LabelPaperSize })
                  }
                  className="w-full px-2.5 py-2 rounded-xl text-xs theme-input"
                >
                  <option value="A4">A4</option>
                  <option value="Letter">Letter</option>
                  <option value="Sticker100x50">ملصق 100×50mm</option>
                  <option value="Sticker80x40">ملصق 80×40mm</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">الاتجاه</label>
                <select
                  value={ls.orientation}
                  onChange={(e) =>
                    updateLabelSettings({ orientation: e.target.value as LabelOrientation })
                  }
                  className="w-full px-2.5 py-2 rounded-xl text-xs theme-input"
                >
                  <option value="portrait">طولي</option>
                  <option value="landscape">عرضي</option>
                </select>
              </div>
            </div>

            {/* Font Size */}
            <div>
              <label className="block text-xs font-bold mb-1.5">
                حجم الخط: <span className="font-num">{ls.fontSize}px</span>
              </label>
              <input
                type="range"
                min={9}
                max={14}
                value={ls.fontSize}
                onChange={(e) => updateLabelSettings({ fontSize: Number(e.target.value) })}
                className="w-full"
                style={{ accentColor: 'var(--primary)' }}
              />
            </div>

            {/* Border Radius */}
            <div>
              <label className="block text-xs font-bold mb-1.5">
                استدارة الزوايا: <span className="font-num">{ls.borderRadius}px</span>
              </label>
              <input
                type="range"
                min={0}
                max={18}
                value={ls.borderRadius}
                onChange={(e) => updateLabelSettings({ borderRadius: Number(e.target.value) })}
                className="w-full"
                style={{ accentColor: 'var(--primary)' }}
              />
            </div>

            {/* Border Style & Width */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold mb-1.5">نوع الإطار</label>
                <select
                  value={ls.borderStyle}
                  onChange={(e) =>
                    updateLabelSettings({ borderStyle: e.target.value as LabelBorderStyle })
                  }
                  className="w-full px-2.5 py-2 rounded-xl text-xs theme-input"
                >
                  <option value="solid">متصل</option>
                  <option value="dashed">متقطع</option>
                  <option value="double">مزدوج</option>
                  <option value="none">بدون إطار</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">سمك الإطار</label>
                <select
                  value={ls.borderWidth}
                  onChange={(e) => updateLabelSettings({ borderWidth: Number(e.target.value) })}
                  className="w-full px-2.5 py-2 rounded-xl text-xs theme-input"
                >
                  <option value={1}>1px</option>
                  <option value={2}>2px</option>
                  <option value={3}>3px</option>
                </select>
              </div>
            </div>

            {/* Gap & Page Margin */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold mb-1.5">المسافة ({ls.gapMm}mm)</label>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={ls.gapMm}
                  onChange={(e) => updateLabelSettings({ gapMm: Number(e.target.value) })}
                  className="w-full"
                  style={{ accentColor: 'var(--primary)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">الهوامش ({ls.marginMm}mm)</label>
                <input
                  type="range"
                  min={2}
                  max={16}
                  value={ls.marginMm}
                  onChange={(e) => updateLabelSettings({ marginMm: Number(e.target.value) })}
                  className="w-full"
                  style={{ accentColor: 'var(--primary)' }}
                />
              </div>
            </div>
          </div>

          {/* Label Aspect Ratio & Height */}
          <div className="pt-3 border-t space-y-3" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="text-xs font-extrabold">📐 نسبة أبعاد الملصق (Label Ratio)</label>
              <span className="text-[11px]" style={{ color: 'var(--text-light)' }}>
                {ls.labelRatio === 'auto'
                  ? 'تلقائي حسب المحتوى'
                  : ls.labelRatio === 'custom'
                  ? `مخصص (${ls.labelCustomWidth} : ${ls.labelCustomHeight})`
                  : `نسبة ${ls.labelRatio}`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'auto', label: 'تلقائي' },
                  { id: '2:1', label: '2:1 (شريط عريض)' },
                  { id: '16:9', label: '16:9 (عريض)' },
                  { id: '4:3', label: '4:3 (قياسي)' },
                  { id: '1:1', label: '1:1 (مربع)' },
                  { id: '3:4', label: '3:4 (طولي)' },
                  { id: 'custom', label: 'مخصص (W:H)' },
                ] as { id: LabelRatioPreset; label: string }[]
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => updateLabelSettings({ labelRatio: r.id })}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer"
                  style={
                    ls.labelRatio === r.id
                      ? { background: 'var(--primary)', borderColor: 'var(--primary)', color: '#fff' }
                      : { borderColor: 'var(--border)', color: 'var(--text-light)', background: 'var(--bg)' }
                  }
                >
                  {r.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              {ls.labelRatio === 'custom' && (
                <>
                  <div>
                    <label className="block text-xs font-bold mb-1">نسبة العرض (W)</label>
                    <input
                      type="number"
                      min={10}
                      max={500}
                      value={ls.labelCustomWidth ?? 100}
                      onChange={(e) =>
                        updateLabelSettings({ labelCustomWidth: Number(e.target.value) || 100 })
                      }
                      className="w-full px-3 py-1.5 rounded-xl text-xs sm:text-sm theme-input font-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">نسبة الارتفاع (H)</label>
                    <input
                      type="number"
                      min={10}
                      max={500}
                      value={ls.labelCustomHeight ?? 50}
                      onChange={(e) =>
                        updateLabelSettings({ labelCustomHeight: Number(e.target.value) || 50 })
                      }
                      className="w-full px-3 py-1.5 rounded-xl text-xs sm:text-sm theme-input font-num"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-bold mb-1">
                  أقل ارتفاع للملصق:{' '}
                  <span className="font-num">
                    {ls.labelMinHeightMm > 0 ? `${ls.labelMinHeightMm}mm` : 'تلقائي'}
                  </span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={ls.labelMinHeightMm ?? 0}
                  onChange={(e) => updateLabelSettings({ labelMinHeightMm: Number(e.target.value) })}
                  className="w-full"
                  style={{ accentColor: 'var(--primary)' }}
                />
              </div>
            </div>
          </div>

          {/* Custom Badge Text + Display Switches */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
            <div>
              <label className="block text-xs font-bold mb-1.5">وسم مخصص أعلى كل ملصق (اختياري)</label>
              <input
                value={ls.customBadgeText}
                onChange={(e) => updateLabelSettings({ customBadgeText: e.target.value })}
                placeholder="مثال: قسم الهندسة الطبية"
                className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
              />
            </div>

            <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-2.5 items-center pt-1">
              {(
                [
                  { key: 'showPageHeader', label: 'ترويسة الصفحة بالطباعة' },
                  { key: 'showPageFooter', label: 'تذييل الصفحة بالطباعة' },
                  { key: 'showFacilityInLabel', label: 'اسم المنشأة بكل ملصق' },
                  { key: 'showLogoInLabel', label: 'الشعار بكل ملصق' },
                  { key: 'showAccentStripe', label: 'شريط جانبي ملون' },
                  { key: 'highlightSerial', label: 'إبراز الرقم المسلسل' },
                  { key: 'showConditionBadge', label: 'شارة ملونة للحالة' },
                ] as const
              ).map((sw) => (
                <label key={sw.key} className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(ls[sw.key])}
                    onChange={(e) => updateLabelSettings({ [sw.key]: e.target.checked })}
                    style={{ accentColor: 'var(--primary)' }}
                  />
                  <span>{sw.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Watermark Controls */}
          <div className="pt-3 border-t space-y-3" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="text-xs font-extrabold flex items-center gap-1.5">
                <Drop size={16} className="text-[var(--primary)]" weight="duotone" />
                <span>العلامة المائية (Watermark)</span>
              </label>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { id: 'per-label', label: 'داخل كل ملصق' },
                    { id: 'page', label: 'على الصفحة' },
                    { id: 'both', label: 'كلاهما' },
                    { id: 'none', label: 'بدون' },
                  ] as { id: LabelWatermarkMode; label: string }[]
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => updateLabelSettings({ watermarkMode: mode.id })}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer"
                    style={
                      ls.watermarkMode === mode.id
                        ? { background: 'var(--primary)', borderColor: 'var(--primary)', color: '#fff' }
                        : { borderColor: 'var(--border)', color: 'var(--text-light)', background: 'var(--bg)' }
                    }
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-xs font-bold">نص العلامة المائية (اختياري)</label>
                  <button
                    type="button"
                    onClick={() =>
                      updateLabelSettings({
                        watermarkText: facilityDisplay,
                        watermarkMode: ls.watermarkMode === 'none' ? 'per-label' : ls.watermarkMode,
                      })
                    }
                    className="text-[10px] font-bold underline cursor-pointer"
                    style={{ color: 'var(--primary)' }}
                  >
                    استخدام اسم المنشأة
                  </button>
                </div>
                <input
                  value={ls.watermarkText || ''}
                  onChange={(e) => {
                    const nextText = e.target.value;
                    updateLabelSettings({
                      watermarkText: nextText,
                      watermarkMode:
                        nextText.trim() && ls.watermarkMode === 'none'
                          ? 'per-label'
                          : ls.watermarkMode,
                    });
                  }}
                  placeholder={`مثال: ${facilityDisplay}`}
                  className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  صورة العلامة المائية {printSettings.watermark ? '(مرفوعة ✓)' : '(غير مرفوعة)'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    ref={wmFileRef}
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={handleWatermarkUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => wmFileRef.current?.click()}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer"
                    style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
                  >
                    <UploadSimple size={15} weight="bold" />
                    <span>{printSettings.watermark ? 'تغيير الصورة' : 'رفع صورة'}</span>
                  </button>
                  {printSettings.watermark && (
                    <button
                      type="button"
                      onClick={() => {
                        updatePrintSettings({ watermark: '' });
                        toast.info('تم حذف صورة العلامة المائية');
                      }}
                      title="حذف صورة العلامة المائية"
                      className="p-2 rounded-xl bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                    >
                      <Trash size={15} weight="bold" />
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  شفافية العلامة المائية: <span className="font-num">{ls.watermarkOpacity ?? 12}%</span>
                </label>
                <input
                  type="range"
                  min={5}
                  max={40}
                  value={ls.watermarkOpacity ?? 12}
                  onChange={(e) => updateLabelSettings({ watermarkOpacity: Number(e.target.value) })}
                  className="w-full"
                  style={{ accentColor: 'var(--primary)' }}
                />
              </div>
            </div>

            {/* Rotation & Size Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                  <label className="text-xs font-bold">
                    زاوية الدوران: <span className="font-num" dir="ltr">{wmRotation}°</span>
                  </label>
                  <div className="flex items-center gap-1">
                    {([0, -25, -45, 45, 90] as const).map((deg) => (
                      <button
                        key={deg}
                        type="button"
                        onClick={() => updateLabelSettings({ watermarkRotation: deg })}
                        className="px-1.5 py-0.5 rounded text-[10px] font-bold border font-num cursor-pointer"
                        dir="ltr"
                        style={
                          wmRotation === deg
                            ? { background: 'var(--primary)', borderColor: 'var(--primary)', color: '#fff' }
                            : { borderColor: 'var(--border)', color: 'var(--text-light)' }
                        }
                      >
                        {deg}°
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="range"
                  min={-90}
                  max={90}
                  step={5}
                  value={wmRotation}
                  onChange={(e) => updateLabelSettings({ watermarkRotation: Number(e.target.value) })}
                  className="w-full"
                  style={{ accentColor: 'var(--primary)' }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  حجم العلامة المائية: <span className="font-num">{wmScale}%</span>
                </label>
                <input
                  type="range"
                  min={30}
                  max={100}
                  step={5}
                  value={wmScale}
                  onChange={(e) => updateLabelSettings({ watermarkScale: Number(e.target.value) })}
                  className="w-full"
                  style={{ accentColor: 'var(--primary)' }}
                />
              </div>
            </div>
          </div>

          {/* Visible Fields Checkboxes */}
          <div className="pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
            <label className="block text-xs font-bold mb-2">الحقول المعروضة على كل ملصق</label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { key: 'indexNumber', label: 'ترقيم (#)' },
                  { key: 'department', label: fieldNames.department },
                  { key: 'brand', label: fieldNames.brand },
                  { key: 'model', label: fieldNames.model },
                  { key: 'serialNumber', label: fieldNames.serialNumber },
                  { key: 'originCountry', label: fieldNames.originCountry },
                  { key: 'supplyDate', label: fieldNames.supplyDate },
                  { key: 'maintenanceContract', label: fieldNames.maintenanceContract },
                  { key: 'condition', label: fieldNames.condition },
                  { key: 'notes', label: fieldNames.notes },
                ] as const
              ).map((f) => {
                const active = ls.visibleFields[f.key];
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => toggleField(f.key)}
                    className="px-3 py-1 rounded-full text-xs font-bold border transition cursor-pointer"
                    style={
                      active
                        ? {
                            background: 'rgba(var(--primary-rgb), 0.16)',
                            borderColor: 'var(--primary)',
                            color: 'var(--primary)',
                          }
                        : { borderColor: 'var(--border)', color: 'var(--text-light)' }
                    }
                  >
                    {active ? '✓ ' : ''}
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Live Preview Grid */}
      {filteredIndexed.length === 0 ? (
        <div className="theme-card rounded-2xl p-10 text-center text-sm" style={{ color: 'var(--text-light)' }}>
          لا توجد أجهزة لعرض الملصقات
        </div>
      ) : (
        <div
          className="relative rounded-2xl p-4 sm:p-5 border bg-white text-slate-800 shadow-inner overflow-hidden"
          style={{ borderColor: 'var(--border)' }}
        >
          {showPageWm && (
            <div
              className="absolute inset-0 flex items-center justify-center pointer-events-none z-20"
              style={{ opacity: wmOpacity, transform: `rotate(${wmRotation}deg)` }}
            >
              {wmImage ? (
                <img
                  src={wmImage}
                  alt=""
                  className="object-contain"
                  style={{
                    maxWidth: `${Math.round(280 * (wmScale / 65))}px`,
                    maxHeight: `${Math.round(280 * (wmScale / 65))}px`,
                  }}
                />
              ) : (
                <span
                  className="font-black whitespace-nowrap select-none"
                  style={{ color: pColor, fontSize: `${Math.round(34 * (wmScale / 65))}px` }}
                >
                  {wmText}
                </span>
              )}
            </div>
          )}
          {ls.showPageHeader && (
            <div
              className="text-center mb-4 p-3 rounded-xl text-white"
              style={{ background: `linear-gradient(135deg, ${pColor}, ${pColorDark})` }}
            >
              {printSettings.headerLogo && (
                <img
                  src={printSettings.headerLogo}
                  alt=""
                  className="max-h-10 mx-auto mb-1 object-contain rounded"
                />
              )}
              <div className="text-sm font-black">{facilityDisplay}</div>
              {printSettings.headerSubtitle && (
                <div className="text-[11px] opacity-90">{printSettings.headerSubtitle}</div>
              )}
            </div>
          )}

          <div
            className={`grid ${gridColsClass}`}
            style={{ gap: `${ls.gapMm * 3}px` }}
          >
            {filteredIndexed.map(({ device: d, absIndex }, idx) => {
              const isSelected = selectedSet.has(absIndex);
              const vf = ls.visibleFields;
              const condGood = isGoodCondition(d.condition);
              const condBad = isBadCondition(d.condition);
              const condBg = condGood ? '#dcfce7' : condBad ? '#ffe4e6' : '#fef3c7';
              const condFg = condGood ? '#166534' : condBad ? '#9f1239' : '#92400e';

              return (
                <div
                  key={`${d.serialNumber}-${absIndex}`}
                  onClick={() => toggleSelect(absIndex)}
                  style={{
                    borderRadius: `${ls.borderRadius}px`,
                    borderWidth: ls.borderStyle === 'none' ? 0 : `${ls.borderWidth}px`,
                    borderStyle: ls.borderStyle === 'none' ? 'none' : ls.borderStyle,
                    borderColor: isSelected
                      ? '#10b981'
                      : ls.preset === 'minimal'
                      ? '#cbd5e1'
                      : pColor,
                    fontSize: `${ratioLayout.fontSizePx}px`,
                    padding: ls.preset === 'modern' ? 0 : ratioLayout.paddingCss,
                    aspectRatio: aspectRatioCss,
                    minHeight: ls.labelMinHeightMm > 0 ? `${ls.labelMinHeightMm}mm` : undefined,
                  }}
                  className={`relative overflow-hidden bg-white cursor-pointer transition hover:shadow-md flex flex-col justify-between ${
                    isSelected ? 'ring-2 ring-emerald-500 ring-offset-2' : ''
                  }`}
                >
                  {/* Selection indicator */}
                  <div className="absolute top-1.5 left-1.5 z-10">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(absIndex)}
                      onClick={(e) => e.stopPropagation()}
                      style={{ accentColor: '#10b981' }}
                      className="w-3.5 h-3.5 cursor-pointer"
                    />
                  </div>

                  {/* Per-Label Watermark */}
                  {showPerLabelWm && (
                    <div
                      className="absolute inset-0 flex items-center justify-center pointer-events-none z-10"
                      style={{ opacity: wmOpacity, transform: `rotate(${wmRotation}deg)` }}
                    >
                      {wmImage ? (
                        <img
                          src={wmImage}
                          alt=""
                          className="object-contain"
                          style={{ maxWidth: `${wmScale}%`, maxHeight: `${wmScale}%` }}
                        />
                      ) : (
                        <span
                          className="font-black whitespace-nowrap select-none text-center"
                          style={{
                            color: pColor,
                            fontSize: `${Math.round(Math.max(ls.fontSize + 6, 15) * (wmScale / 65))}px`,
                          }}
                        >
                          {wmText}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Classic right stripe */}
                  {ls.showAccentStripe && ls.preset === 'classic' && (
                    <div
                      className="absolute top-0 right-0 w-1.5 h-full"
                      style={{ background: `linear-gradient(180deg, ${pColor}, ${pColorDark})` }}
                    />
                  )}

                  {/* Facility Mini-Header inside label */}
                  {(ls.showFacilityInLabel || ls.showLogoInLabel || ls.customBadgeText) && (
                    <div
                      className={`flex items-center justify-between gap-2 pb-1 mb-1.5 border-b border-dashed border-slate-200 text-slate-600 font-bold ${
                        ls.preset === 'modern' ? 'px-3 pt-2 bg-slate-50 mb-0' : ''
                      } ${ls.showAccentStripe && ls.preset === 'classic' ? 'pr-2' : ''}`}
                      style={{ fontSize: `${Math.max(ls.fontSize - 2, 8)}px` }}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {ls.showLogoInLabel && miniLogoSrc && (
                          <img src={miniLogoSrc} alt="" className="w-4 h-4 object-contain rounded-sm" />
                        )}
                        {ls.showFacilityInLabel && <span className="truncate">{facilityDisplay}</span>}
                      </div>
                      {ls.customBadgeText && (
                        <span
                          className="px-1.5 py-0.5 rounded-full font-extrabold shrink-0"
                          style={{ background: `${pColor}18`, color: pColor }}
                        >
                          {ls.customBadgeText}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Label Header */}
                  <div
                    className={`flex items-center justify-between gap-2 shrink-0 ${
                      ls.preset === 'modern'
                        ? 'text-white'
                        : ls.preset === 'official'
                        ? 'pb-1 border-b-2'
                        : ls.preset === 'minimal'
                        ? 'pb-1 border-b border-slate-300'
                        : ''
                    } ${ratioLayout.isWide ? 'mb-1' : 'mb-1.5'} ${
                      ls.showAccentStripe && ls.preset === 'classic' ? 'pr-2' : ''
                    }`}
                    style={{
                      padding: ls.preset === 'modern' ? ratioLayout.modernHeaderPadCss : undefined,
                      marginBottom: ls.preset === 'modern' ? 0 : undefined,
                      background:
                        ls.preset === 'modern'
                          ? `linear-gradient(135deg, ${pColor}, ${pColorDark})`
                          : undefined,
                      borderColor: ls.preset === 'official' ? pColor : undefined,
                    }}
                  >
                    <span
                      className="font-extrabold truncate pl-5"
                      style={{ fontSize: `${ratioLayout.titleSizePx}px` }}
                    >
                      {vf.indexNumber && (
                        <span
                          className="font-black ml-1"
                          style={{ color: ls.preset === 'modern' ? '#fff' : pColor }}
                        >
                          #{idx + 1}
                        </span>
                      )}
                      {d.deviceName || '—'}
                    </span>

                    {vf.department && (
                      <span
                        className="px-2 py-0.5 rounded-full font-bold shrink-0"
                        style={{
                          fontSize: `${Math.max(ratioLayout.fontSizePx - 2, 8)}px`,
                          background:
                            ls.preset === 'modern'
                              ? 'rgba(255,255,255,0.22)'
                              : ls.preset === 'minimal'
                              ? '#e2e8f0'
                              : pColor,
                          color: ls.preset === 'minimal' ? '#0f172a' : '#fff',
                        }}
                      >
                        {d.department || '—'}
                      </span>
                    )}
                  </div>

                  {/* Body (Adaptive to Label Ratio) */}
                  <div
                    className={`flex-1 min-h-0 grid ${
                      ratioLayout.bodyCols === 2 ? 'grid-cols-2' : 'grid-cols-1'
                    } ${ls.showAccentStripe && ls.preset === 'classic' ? 'pr-2' : ''}`}
                    style={{
                      padding: ls.preset === 'modern' ? ratioLayout.paddingCss : undefined,
                      columnGap: '8px',
                      rowGap: `${ratioLayout.rowGapPx}px`,
                      alignContent: aspectRatioCss ? 'space-evenly' : 'start',
                    }}
                  >
                    {vf.brand && (
                      <LabelRow
                        k={fieldNames.brand}
                        v={d.brand || '—'}
                        keyMinWidth={ratioLayout.keyMinWidthPx}
                      />
                    )}
                    {vf.model && (
                      <LabelRow
                        k={fieldNames.model}
                        v={d.model || '—'}
                        keyMinWidth={ratioLayout.keyMinWidthPx}
                      />
                    )}

                    {vf.serialNumber &&
                      (ls.highlightSerial ? (
                        <div className="col-span-full flex items-center justify-between gap-2 bg-slate-50 border border-dashed border-slate-400 rounded-md px-2 py-0.5">
                          <span className="text-slate-500 font-bold">{fieldNames.serialNumber}:</span>
                          <span className="font-mono font-extrabold text-slate-900">
                            {d.serialNumber || '—'}
                          </span>
                        </div>
                      ) : (
                        <LabelRow
                          k={fieldNames.serialNumber}
                          v={d.serialNumber || '—'}
                          keyMinWidth={ratioLayout.keyMinWidthPx}
                        />
                      ))}

                    {ratioLayout.isWide ? (
                      <>
                        {vf.originCountry && (
                          <LabelRow
                            k={fieldNames.originCountry}
                            v={d.originCountry || '—'}
                            keyMinWidth={ratioLayout.keyMinWidthPx}
                          />
                        )}
                        {vf.supplyDate && (
                          <LabelRow
                            k={fieldNames.supplyDate}
                            v={d.supplyDate || '—'}
                            keyMinWidth={ratioLayout.keyMinWidthPx}
                          />
                        )}
                      </>
                    ) : (
                      (vf.originCountry || vf.supplyDate) && (
                        <div
                          className={`grid gap-2 ${
                            vf.originCountry && vf.supplyDate ? 'grid-cols-2' : 'grid-cols-1'
                          }`}
                        >
                          {vf.originCountry && (
                            <LabelRow
                              k={fieldNames.originCountry}
                              v={d.originCountry || '—'}
                              keyMinWidth={ratioLayout.keyMinWidthPx}
                            />
                          )}
                          {vf.supplyDate && (
                            <LabelRow
                              k={fieldNames.supplyDate}
                              v={d.supplyDate || '—'}
                              keyMinWidth={ratioLayout.keyMinWidthPx}
                            />
                          )}
                        </div>
                      )
                    )}

                    {vf.maintenanceContract && (
                      <LabelRow
                        k={fieldNames.maintenanceContract}
                        v={d.maintenanceContract || 'لا يوجد'}
                        keyMinWidth={ratioLayout.keyMinWidthPx}
                      />
                    )}

                    {vf.condition &&
                      (ls.showConditionBadge ? (
                        <div className="flex items-baseline gap-1.5 min-w-0">
                          <span
                            className="font-semibold text-slate-500 shrink-0"
                            style={{ minWidth: `${ratioLayout.keyMinWidthPx}px` }}
                          >
                            {fieldNames.condition}:
                          </span>
                          <span
                            className="px-2 py-0.5 rounded-full font-extrabold truncate"
                            style={{
                              background: condBg,
                              color: condFg,
                              fontSize: `${Math.max(ratioLayout.fontSizePx - 1, 8)}px`,
                            }}
                          >
                            {d.condition || '—'}
                          </span>
                        </div>
                      ) : (
                        <LabelRow
                          k={fieldNames.condition}
                          v={d.condition || '—'}
                          keyMinWidth={ratioLayout.keyMinWidthPx}
                        />
                      ))}

                    {vf.notes && d.notes && d.notes !== '-' && (
                      <div className="col-span-full">
                        <LabelRow
                          k={fieldNames.notes}
                          v={d.notes}
                          keyMinWidth={ratioLayout.keyMinWidthPx}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {ls.showPageFooter && (
            <div className="text-center mt-4 pt-2 border-t border-slate-200 text-[10px] text-slate-500">
              {printSettings.footerText || 'DESIGNED BY : MAHMOUD SANAD'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function LabelRow({
  k,
  v,
  keyMinWidth = 56,
}: {
  k: string;
  v: string;
  keyMinWidth?: number;
}) {
  return (
    <div className="flex items-baseline gap-1 min-w-0">
      <span
        className="font-semibold text-slate-500 shrink-0"
        style={{ minWidth: `${keyMinWidth}px` }}
      >
        {k}:
      </span>
      <span className="font-bold text-slate-800 truncate">{v}</span>
    </div>
  );
}
