import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useRef, useState } from 'react';
import { ArrowCounterClockwise, CheckSquare, Drop, MagnifyingGlass, PaintBrush, Printer, SlidersHorizontal, Square, Trash, UploadSimple, } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAppStore } from '../../store/useAppStore';
import { DEFAULT_LABEL_SETTINGS, adjustColor, getLabelRatioLayout, isBadCondition, isGoodCondition, } from '../../utils/devices';
import { printLabelsWindow } from '../../utils/export';
import { PageIntro } from '../PageIntro';
const COLOR_SWATCHES = ['#667eea', '#059669', '#0284c7', '#e11d48', '#d97706', '#1e293b'];
const PRESETS = [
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
    const [selectedSet, setSelectedSet] = useState(() => new Set());
    const wmFileRef = useRef(null);
    const handleWatermarkUpload = (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file)
            return;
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
    const departments = useMemo(() => [...new Set(devices.map((d) => d.department).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar')), [devices]);
    const filteredIndexed = useMemo(() => {
        const q = search.trim().toLowerCase();
        return devices
            .map((d, idx) => ({ device: d, absIndex: idx }))
            .filter(({ device: d }) => (!q || Object.values(d).join(' ').toLowerCase().includes(q)) &&
            (!dept || d.department === dept));
    }, [devices, search, dept]);
    const selectedFiltered = useMemo(() => filteredIndexed.filter((item) => selectedSet.has(item.absIndex)), [filteredIndexed, selectedSet]);
    const devicesToPrint = useMemo(() => (selectedFiltered.length > 0 ? selectedFiltered : filteredIndexed).map((item) => item.device), [selectedFiltered, filteredIndexed]);
    const toggleSelect = (absIndex) => {
        setSelectedSet((prev) => {
            const next = new Set(prev);
            if (next.has(absIndex))
                next.delete(absIndex);
            else
                next.add(absIndex);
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
        const ok = printLabelsWindow(devicesToPrint, fieldNames, printSettings, facilityName, ls, logoUrl);
        if (ok)
            toast.success(`تم فتح نافذة الطباعة (${devicesToPrint.length} ملصق)`);
        else
            toast.error('يرجى السماح بالنوافذ المنبثقة');
    };
    const toggleField = (key) => {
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
    const showPerLabelWm = hasWmContent && (ls.watermarkMode === 'per-label' || ls.watermarkMode === 'both');
    const gridColsClass = ls.columns === 1
        ? 'grid-cols-1 max-w-md mx-auto'
        : ls.columns === 2
            ? 'grid-cols-1 sm:grid-cols-2'
            : ls.columns === 4
                ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
    return (_jsxs("div", { className: "space-y-4", children: [_jsx(PageIntro, { title: "\u0645\u0644\u0635\u0642\u0627\u062A \u0627\u0644\u0623\u062C\u0647\u0632\u0629", text: "\u0627\u0637\u0628\u0639 \u0628\u0637\u0627\u0642\u0629 \u0635\u063A\u064A\u0631\u0629 \u0644\u0643\u0644 \u062C\u0647\u0627\u0632 \u0644\u062A\u0644\u0635\u0642\u0647\u0627 \u0639\u0644\u064A\u0647. \u0627\u062E\u062A\u0631 \u0627\u0644\u0623\u062C\u0647\u0632\u0629\u060C \u062B\u0645 \u0627\u0636\u063A\u0637 \u0637\u0628\u0627\u0639\u0629." }), _jsxs("div", { className: "theme-card rounded-2xl p-4 space-y-3", children: [_jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [_jsxs("div", { className: "relative flex-1 min-w-[200px]", children: [_jsx(MagnifyingGlass, { size: 15, className: "absolute right-3 top-1/2 -translate-y-1/2", style: { color: 'var(--text-light)' } }), _jsx("input", { type: "text", value: search, onChange: (e) => setSearch(e.target.value), placeholder: "\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0645\u0644\u0635\u0642\u0627\u062A...", className: "w-full pr-9 pl-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("select", { value: dept, onChange: (e) => setDept(e.target.value), className: "px-3 py-2 rounded-xl text-sm theme-input min-w-[170px]", children: [_jsx("option", { value: "", children: "-- \u0643\u0644 \u0627\u0644\u0623\u0642\u0633\u0627\u0645 --" }), departments.map((d) => (_jsx("option", { value: d, children: d }, d)))] }), _jsxs("button", { type: "button", onClick: () => setStudioOpen((v) => !v), className: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer", style: studioOpen
                                    ? {
                                        background: 'rgba(var(--primary-rgb), 0.16)',
                                        borderColor: 'var(--primary)',
                                        color: 'var(--primary)',
                                    }
                                    : { borderColor: 'var(--border)', color: 'var(--text)' }, children: [_jsx(SlidersHorizontal, { size: 17, weight: "bold" }), _jsx("span", { children: studioOpen ? 'إخفاء محرر التصميم' : 'تصميم وتنسيق الملصقات' })] }), _jsxs("button", { type: "button", onClick: handlePrint, className: "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(Printer, { size: 17, weight: "bold" }), _jsx("span", { children: selectedFiltered.length > 0
                                            ? `طباعة المحدد (${selectedFiltered.length})`
                                            : `طباعة الكل (${filteredIndexed.length})` })] })] }), filteredIndexed.length > 0 && (_jsxs("div", { className: "flex items-center justify-between gap-2 flex-wrap text-xs pt-1 border-t", style: { borderColor: 'var(--border)' }, children: [_jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsxs("button", { type: "button", onClick: selectAllFiltered, className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border cursor-pointer", style: { borderColor: 'var(--primary)', color: 'var(--primary)' }, children: [_jsx(CheckSquare, { size: 14 }), _jsxs("span", { children: ["\u062A\u062D\u062F\u064A\u062F \u0627\u0644\u0643\u0644 (", filteredIndexed.length, ")"] })] }), selectedFiltered.length > 0 && (_jsxs("button", { type: "button", onClick: clearSelection, className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border cursor-pointer", style: { borderColor: 'var(--border)', color: 'var(--text-light)' }, children: [_jsx(Square, { size: 14 }), _jsx("span", { children: "\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u062A\u062D\u062F\u064A\u062F" })] }))] }), _jsx("span", { style: { color: 'var(--text-light)' }, children: selectedFiltered.length > 0
                                    ? `سيتم طباعة ${selectedFiltered.length} ملصق محدد فقط`
                                    : 'اضغط على أي ملصق لتحديده، أو اطبع جميع النتائج مباشرة' })] }))] }), studioOpen && (_jsxs("div", { className: "theme-card rounded-2xl p-5 space-y-5", children: [_jsxs("div", { className: "flex items-center justify-between gap-2 flex-wrap", children: [_jsxs("h3", { className: "text-sm sm:text-base font-extrabold flex items-center gap-2", children: [_jsx(PaintBrush, { size: 19, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("span", { children: "\u0627\u0633\u062A\u0648\u062F\u064A\u0648 \u062A\u0635\u0645\u064A\u0645 \u0648\u0637\u0628\u0627\u0639\u0629 \u0627\u0644\u0645\u0644\u0635\u0642\u0627\u062A (\u0645\u0639\u0627\u064A\u0646\u0629 \u0645\u0628\u0627\u0634\u0631\u0629)" })] }), _jsxs("button", { type: "button", onClick: () => {
                                    resetLabelSettings();
                                    toast.info('تمت استعادة الإعدادات الافتراضية للملصقات');
                                }, className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition hover:opacity-80 cursor-pointer", style: { borderColor: 'var(--border)', color: 'var(--text-light)' }, children: [_jsx(ArrowCounterClockwise, { size: 14 }), _jsx("span", { children: "\u0625\u0639\u0627\u062F\u0629 \u0636\u0628\u0637 \u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u064A" })] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-2", children: "\uD83C\uDFA8 \u0627\u0644\u0642\u0627\u0644\u0628 \u0627\u0644\u062C\u0627\u0647\u0632" }), _jsx("div", { className: "grid grid-cols-2 sm:grid-cols-4 gap-2.5", children: PRESETS.map((p) => {
                                    const active = ls.preset === p.id;
                                    return (_jsxs("button", { type: "button", onClick: () => updateLabelSettings({ preset: p.id }), className: "text-right p-3 rounded-xl border transition cursor-pointer", style: active
                                            ? {
                                                borderColor: 'var(--primary)',
                                                background: 'rgba(var(--primary-rgb), 0.14)',
                                            }
                                            : { borderColor: 'var(--border)', background: 'var(--bg)' }, children: [_jsx("div", { className: "text-xs font-extrabold", children: p.label }), _jsx("div", { className: "text-[11px] mt-0.5", style: { color: 'var(--text-light)' }, children: p.desc })] }, p.id));
                                }) })] }), _jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1.5", children: "\u0644\u0648\u0646 \u0627\u0644\u0645\u0644\u0635\u0642 \u0627\u0644\u0623\u0633\u0627\u0633\u064A" }), _jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsx("input", { type: "color", value: pColor, onChange: (e) => updateLabelSettings({ accentColor: e.target.value }), className: "w-9 h-9 rounded-lg border cursor-pointer bg-transparent", style: { borderColor: 'var(--border)' } }), COLOR_SWATCHES.map((hex) => (_jsx("button", { type: "button", onClick: () => updateLabelSettings({ accentColor: hex }), className: `w-6 h-6 rounded-full border-2 cursor-pointer transition ${pColor.toLowerCase() === hex ? 'scale-115 border-white' : 'border-transparent'}`, style: { background: hex }, title: hex }, hex)))] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1.5", children: "\u0639\u062F\u062F \u0627\u0644\u0645\u0644\u0635\u0642\u0627\u062A \u0641\u064A \u0627\u0644\u0635\u0641" }), _jsx("div", { className: "grid grid-cols-4 gap-1.5", children: [1, 2, 3, 4].map((cols) => (_jsx("button", { type: "button", onClick: () => updateLabelSettings({ columns: cols }), className: "py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer", style: ls.columns === cols
                                                ? { background: 'var(--primary)', borderColor: 'var(--primary)', color: '#fff' }
                                                : { borderColor: 'var(--border)', background: 'var(--bg)' }, children: cols }, cols))) })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1.5", children: "\u062D\u062C\u0645 / \u0643\u062B\u0627\u0641\u0629 \u0627\u0644\u0645\u0644\u0635\u0642" }), _jsxs("select", { value: ls.density, onChange: (e) => updateLabelSettings({ density: e.target.value }), className: "w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input", children: [_jsx("option", { value: "compact", children: "\u0635\u063A\u064A\u0631 (\u0645\u0643\u062B\u0641)" }), _jsx("option", { value: "normal", children: "\u0645\u062A\u0648\u0633\u0637 (\u0642\u064A\u0627\u0633\u064A)" }), _jsx("option", { value: "spacious", children: "\u0643\u0628\u064A\u0631 (\u0648\u0627\u0633\u0639)" })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-2", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1.5", children: "\u062D\u062C\u0645 \u0627\u0644\u0648\u0631\u0642" }), _jsxs("select", { value: ls.pageSize, onChange: (e) => updateLabelSettings({ pageSize: e.target.value }), className: "w-full px-2.5 py-2 rounded-xl text-xs theme-input", children: [_jsx("option", { value: "A4", children: "A4" }), _jsx("option", { value: "Letter", children: "Letter" }), _jsx("option", { value: "Sticker100x50", children: "\u0645\u0644\u0635\u0642 100\u00D750mm" }), _jsx("option", { value: "Sticker80x40", children: "\u0645\u0644\u0635\u0642 80\u00D740mm" })] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1.5", children: "\u0627\u0644\u0627\u062A\u062C\u0627\u0647" }), _jsxs("select", { value: ls.orientation, onChange: (e) => updateLabelSettings({ orientation: e.target.value }), className: "w-full px-2.5 py-2 rounded-xl text-xs theme-input", children: [_jsx("option", { value: "portrait", children: "\u0637\u0648\u0644\u064A" }), _jsx("option", { value: "landscape", children: "\u0639\u0631\u0636\u064A" })] })] })] }), _jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1.5", children: ["\u062D\u062C\u0645 \u0627\u0644\u062E\u0637: ", _jsxs("span", { className: "font-num", children: [ls.fontSize, "px"] })] }), _jsx("input", { type: "range", min: 9, max: 14, value: ls.fontSize, onChange: (e) => updateLabelSettings({ fontSize: Number(e.target.value) }), className: "w-full", style: { accentColor: 'var(--primary)' } })] }), _jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1.5", children: ["\u0627\u0633\u062A\u062F\u0627\u0631\u0629 \u0627\u0644\u0632\u0648\u0627\u064A\u0627: ", _jsxs("span", { className: "font-num", children: [ls.borderRadius, "px"] })] }), _jsx("input", { type: "range", min: 0, max: 18, value: ls.borderRadius, onChange: (e) => updateLabelSettings({ borderRadius: Number(e.target.value) }), className: "w-full", style: { accentColor: 'var(--primary)' } })] }), _jsxs("div", { className: "grid grid-cols-2 gap-2", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1.5", children: "\u0646\u0648\u0639 \u0627\u0644\u0625\u0637\u0627\u0631" }), _jsxs("select", { value: ls.borderStyle, onChange: (e) => updateLabelSettings({ borderStyle: e.target.value }), className: "w-full px-2.5 py-2 rounded-xl text-xs theme-input", children: [_jsx("option", { value: "solid", children: "\u0645\u062A\u0635\u0644" }), _jsx("option", { value: "dashed", children: "\u0645\u062A\u0642\u0637\u0639" }), _jsx("option", { value: "double", children: "\u0645\u0632\u062F\u0648\u062C" }), _jsx("option", { value: "none", children: "\u0628\u062F\u0648\u0646 \u0625\u0637\u0627\u0631" })] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1.5", children: "\u0633\u0645\u0643 \u0627\u0644\u0625\u0637\u0627\u0631" }), _jsxs("select", { value: ls.borderWidth, onChange: (e) => updateLabelSettings({ borderWidth: Number(e.target.value) }), className: "w-full px-2.5 py-2 rounded-xl text-xs theme-input", children: [_jsx("option", { value: 1, children: "1px" }), _jsx("option", { value: 2, children: "2px" }), _jsx("option", { value: 3, children: "3px" })] })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-2", children: [_jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1.5", children: ["\u0627\u0644\u0645\u0633\u0627\u0641\u0629 (", ls.gapMm, "mm)"] }), _jsx("input", { type: "range", min: 1, max: 10, value: ls.gapMm, onChange: (e) => updateLabelSettings({ gapMm: Number(e.target.value) }), className: "w-full", style: { accentColor: 'var(--primary)' } })] }), _jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1.5", children: ["\u0627\u0644\u0647\u0648\u0627\u0645\u0634 (", ls.marginMm, "mm)"] }), _jsx("input", { type: "range", min: 2, max: 16, value: ls.marginMm, onChange: (e) => updateLabelSettings({ marginMm: Number(e.target.value) }), className: "w-full", style: { accentColor: 'var(--primary)' } })] })] })] }), _jsxs("div", { className: "pt-3 border-t space-y-3", style: { borderColor: 'var(--border)' }, children: [_jsxs("div", { className: "flex items-center justify-between gap-2 flex-wrap", children: [_jsx("label", { className: "text-xs font-extrabold", children: "\uD83D\uDCD0 \u0646\u0633\u0628\u0629 \u0623\u0628\u0639\u0627\u062F \u0627\u0644\u0645\u0644\u0635\u0642 (Label Ratio)" }), _jsx("span", { className: "text-[11px]", style: { color: 'var(--text-light)' }, children: ls.labelRatio === 'auto'
                                            ? 'تلقائي حسب المحتوى'
                                            : ls.labelRatio === 'custom'
                                                ? `مخصص (${ls.labelCustomWidth} : ${ls.labelCustomHeight})`
                                                : `نسبة ${ls.labelRatio}` })] }), _jsx("div", { className: "flex flex-wrap items-center gap-2", children: [
                                    { id: 'auto', label: 'تلقائي' },
                                    { id: '2:1', label: '2:1 (شريط عريض)' },
                                    { id: '16:9', label: '16:9 (عريض)' },
                                    { id: '4:3', label: '4:3 (قياسي)' },
                                    { id: '1:1', label: '1:1 (مربع)' },
                                    { id: '3:4', label: '3:4 (طولي)' },
                                    { id: 'custom', label: 'مخصص (W:H)' },
                                ].map((r) => (_jsx("button", { type: "button", onClick: () => updateLabelSettings({ labelRatio: r.id }), className: "px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer", style: ls.labelRatio === r.id
                                        ? { background: 'var(--primary)', borderColor: 'var(--primary)', color: '#fff' }
                                        : { borderColor: 'var(--border)', color: 'var(--text-light)', background: 'var(--bg)' }, children: r.label }, r.id))) }), _jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-3 items-end", children: [ls.labelRatio === 'custom' && (_jsxs(_Fragment, { children: [_jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0646\u0633\u0628\u0629 \u0627\u0644\u0639\u0631\u0636 (W)" }), _jsx("input", { type: "number", min: 10, max: 500, value: ls.labelCustomWidth ?? 100, onChange: (e) => updateLabelSettings({ labelCustomWidth: Number(e.target.value) || 100 }), className: "w-full px-3 py-1.5 rounded-xl text-xs sm:text-sm theme-input font-num" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0646\u0633\u0628\u0629 \u0627\u0644\u0627\u0631\u062A\u0641\u0627\u0639 (H)" }), _jsx("input", { type: "number", min: 10, max: 500, value: ls.labelCustomHeight ?? 50, onChange: (e) => updateLabelSettings({ labelCustomHeight: Number(e.target.value) || 50 }), className: "w-full px-3 py-1.5 rounded-xl text-xs sm:text-sm theme-input font-num" })] })] })), _jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1", children: ["\u0623\u0642\u0644 \u0627\u0631\u062A\u0641\u0627\u0639 \u0644\u0644\u0645\u0644\u0635\u0642:", ' ', _jsx("span", { className: "font-num", children: ls.labelMinHeightMm > 0 ? `${ls.labelMinHeightMm}mm` : 'تلقائي' })] }), _jsx("input", { type: "range", min: 0, max: 100, step: 5, value: ls.labelMinHeightMm ?? 0, onChange: (e) => updateLabelSettings({ labelMinHeightMm: Number(e.target.value) }), className: "w-full", style: { accentColor: 'var(--primary)' } })] })] })] }), _jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2 border-t", style: { borderColor: 'var(--border)' }, children: [_jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1.5", children: "\u0648\u0633\u0645 \u0645\u062E\u0635\u0635 \u0623\u0639\u0644\u0649 \u0643\u0644 \u0645\u0644\u0635\u0642 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)" }), _jsx("input", { value: ls.customBadgeText, onChange: (e) => updateLabelSettings({ customBadgeText: e.target.value }), placeholder: "\u0645\u062B\u0627\u0644: \u0642\u0633\u0645 \u0627\u0644\u0647\u0646\u062F\u0633\u0629 \u0627\u0644\u0637\u0628\u064A\u0629", className: "w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input" })] }), _jsx("div", { className: "lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-2.5 items-center pt-1", children: [
                                    { key: 'showPageHeader', label: 'ترويسة الصفحة بالطباعة' },
                                    { key: 'showPageFooter', label: 'تذييل الصفحة بالطباعة' },
                                    { key: 'showFacilityInLabel', label: 'اسم المنشأة بكل ملصق' },
                                    { key: 'showLogoInLabel', label: 'الشعار بكل ملصق' },
                                    { key: 'showAccentStripe', label: 'شريط جانبي ملون' },
                                    { key: 'highlightSerial', label: 'إبراز الرقم المسلسل' },
                                    { key: 'showConditionBadge', label: 'شارة ملونة للحالة' },
                                ].map((sw) => (_jsxs("label", { className: "inline-flex items-center gap-2 text-xs font-semibold cursor-pointer", children: [_jsx("input", { type: "checkbox", checked: Boolean(ls[sw.key]), onChange: (e) => updateLabelSettings({ [sw.key]: e.target.checked }), style: { accentColor: 'var(--primary)' } }), _jsx("span", { children: sw.label })] }, sw.key))) })] }), _jsxs("div", { className: "pt-3 border-t space-y-3", style: { borderColor: 'var(--border)' }, children: [_jsxs("div", { className: "flex items-center justify-between gap-2 flex-wrap", children: [_jsxs("label", { className: "text-xs font-extrabold flex items-center gap-1.5", children: [_jsx(Drop, { size: 16, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("span", { children: "\u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0627\u0644\u0645\u0627\u0626\u064A\u0629 (Watermark)" })] }), _jsx("div", { className: "flex items-center gap-1.5 flex-wrap", children: [
                                            { id: 'per-label', label: 'داخل كل ملصق' },
                                            { id: 'page', label: 'على الصفحة' },
                                            { id: 'both', label: 'كلاهما' },
                                            { id: 'none', label: 'بدون' },
                                        ].map((mode) => (_jsx("button", { type: "button", onClick: () => updateLabelSettings({ watermarkMode: mode.id }), className: "px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer", style: ls.watermarkMode === mode.id
                                                ? { background: 'var(--primary)', borderColor: 'var(--primary)', color: '#fff' }
                                                : { borderColor: 'var(--border)', color: 'var(--text-light)', background: 'var(--bg)' }, children: mode.label }, mode.id))) })] }), _jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-3 items-end", children: [_jsxs("div", { children: [_jsxs("div", { className: "flex items-center justify-between gap-2 mb-1", children: [_jsx("label", { className: "text-xs font-bold", children: "\u0646\u0635 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0627\u0644\u0645\u0627\u0626\u064A\u0629 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)" }), _jsx("button", { type: "button", onClick: () => updateLabelSettings({
                                                            watermarkText: facilityDisplay,
                                                            watermarkMode: ls.watermarkMode === 'none' ? 'per-label' : ls.watermarkMode,
                                                        }), className: "text-[10px] font-bold underline cursor-pointer", style: { color: 'var(--primary)' }, children: "\u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0627\u0633\u0645 \u0627\u0644\u0645\u0646\u0634\u0623\u0629" })] }), _jsx("input", { value: ls.watermarkText || '', onChange: (e) => {
                                                    const nextText = e.target.value;
                                                    updateLabelSettings({
                                                        watermarkText: nextText,
                                                        watermarkMode: nextText.trim() && ls.watermarkMode === 'none'
                                                            ? 'per-label'
                                                            : ls.watermarkMode,
                                                    });
                                                }, placeholder: `مثال: ${facilityDisplay}`, className: "w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input" })] }), _jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1", children: ["\u0635\u0648\u0631\u0629 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0627\u0644\u0645\u0627\u0626\u064A\u0629 ", printSettings.watermark ? '(مرفوعة ✓)' : '(غير مرفوعة)'] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("input", { ref: wmFileRef, type: "file", accept: "image/png,image/jpeg", onChange: handleWatermarkUpload, className: "hidden" }), _jsxs("button", { type: "button", onClick: () => wmFileRef.current?.click(), className: "flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer", style: { borderColor: 'var(--primary)', color: 'var(--primary)' }, children: [_jsx(UploadSimple, { size: 15, weight: "bold" }), _jsx("span", { children: printSettings.watermark ? 'تغيير الصورة' : 'رفع صورة' })] }), printSettings.watermark && (_jsx("button", { type: "button", onClick: () => {
                                                            updatePrintSettings({ watermark: '' });
                                                            toast.info('تم حذف صورة العلامة المائية');
                                                        }, title: "\u062D\u0630\u0641 \u0635\u0648\u0631\u0629 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0627\u0644\u0645\u0627\u0626\u064A\u0629", className: "p-2 rounded-xl bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer", children: _jsx(Trash, { size: 15, weight: "bold" }) }))] })] }), _jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1", children: ["\u0634\u0641\u0627\u0641\u064A\u0629 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0627\u0644\u0645\u0627\u0626\u064A\u0629: ", _jsxs("span", { className: "font-num", children: [ls.watermarkOpacity ?? 12, "%"] })] }), _jsx("input", { type: "range", min: 5, max: 40, value: ls.watermarkOpacity ?? 12, onChange: (e) => updateLabelSettings({ watermarkOpacity: Number(e.target.value) }), className: "w-full", style: { accentColor: 'var(--primary)' } })] })] }), _jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1", children: [_jsxs("div", { children: [_jsxs("div", { className: "flex items-center justify-between gap-2 mb-1 flex-wrap", children: [_jsxs("label", { className: "text-xs font-bold", children: ["\u0632\u0627\u0648\u064A\u0629 \u0627\u0644\u062F\u0648\u0631\u0627\u0646: ", _jsxs("span", { className: "font-num", dir: "ltr", children: [wmRotation, "\u00B0"] })] }), _jsx("div", { className: "flex items-center gap-1", children: [0, -25, -45, 45, 90].map((deg) => (_jsxs("button", { type: "button", onClick: () => updateLabelSettings({ watermarkRotation: deg }), className: "px-1.5 py-0.5 rounded text-[10px] font-bold border font-num cursor-pointer", dir: "ltr", style: wmRotation === deg
                                                                ? { background: 'var(--primary)', borderColor: 'var(--primary)', color: '#fff' }
                                                                : { borderColor: 'var(--border)', color: 'var(--text-light)' }, children: [deg, "\u00B0"] }, deg))) })] }), _jsx("input", { type: "range", min: -90, max: 90, step: 5, value: wmRotation, onChange: (e) => updateLabelSettings({ watermarkRotation: Number(e.target.value) }), className: "w-full", style: { accentColor: 'var(--primary)' } })] }), _jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1", children: ["\u062D\u062C\u0645 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0627\u0644\u0645\u0627\u0626\u064A\u0629: ", _jsxs("span", { className: "font-num", children: [wmScale, "%"] })] }), _jsx("input", { type: "range", min: 30, max: 100, step: 5, value: wmScale, onChange: (e) => updateLabelSettings({ watermarkScale: Number(e.target.value) }), className: "w-full", style: { accentColor: 'var(--primary)' } })] })] })] }), _jsxs("div", { className: "pt-2 border-t", style: { borderColor: 'var(--border)' }, children: [_jsx("label", { className: "block text-xs font-bold mb-2", children: "\u0627\u0644\u062D\u0642\u0648\u0644 \u0627\u0644\u0645\u0639\u0631\u0648\u0636\u0629 \u0639\u0644\u0649 \u0643\u0644 \u0645\u0644\u0635\u0642" }), _jsx("div", { className: "flex flex-wrap gap-2", children: [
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
                                ].map((f) => {
                                    const active = ls.visibleFields[f.key];
                                    return (_jsxs("button", { type: "button", onClick: () => toggleField(f.key), className: "px-3 py-1 rounded-full text-xs font-bold border transition cursor-pointer", style: active
                                            ? {
                                                background: 'rgba(var(--primary-rgb), 0.16)',
                                                borderColor: 'var(--primary)',
                                                color: 'var(--primary)',
                                            }
                                            : { borderColor: 'var(--border)', color: 'var(--text-light)' }, children: [active ? '✓ ' : '', f.label] }, f.key));
                                }) })] })] })), filteredIndexed.length === 0 ? (_jsx("div", { className: "theme-card rounded-2xl p-10 text-center text-sm", style: { color: 'var(--text-light)' }, children: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0623\u062C\u0647\u0632\u0629 \u0644\u0639\u0631\u0636 \u0627\u0644\u0645\u0644\u0635\u0642\u0627\u062A" })) : (_jsxs("div", { className: "relative rounded-2xl p-4 sm:p-5 border bg-white text-slate-800 shadow-inner overflow-hidden", style: { borderColor: 'var(--border)' }, children: [showPageWm && (_jsx("div", { className: "absolute inset-0 flex items-center justify-center pointer-events-none z-20", style: { opacity: wmOpacity, transform: `rotate(${wmRotation}deg)` }, children: wmImage ? (_jsx("img", { src: wmImage, alt: "", className: "object-contain", style: {
                                maxWidth: `${Math.round(280 * (wmScale / 65))}px`,
                                maxHeight: `${Math.round(280 * (wmScale / 65))}px`,
                            } })) : (_jsx("span", { className: "font-black whitespace-nowrap select-none", style: { color: pColor, fontSize: `${Math.round(34 * (wmScale / 65))}px` }, children: wmText })) })), ls.showPageHeader && (_jsxs("div", { className: "text-center mb-4 p-3 rounded-xl text-white", style: { background: `linear-gradient(135deg, ${pColor}, ${pColorDark})` }, children: [printSettings.headerLogo && (_jsx("img", { src: printSettings.headerLogo, alt: "", className: "max-h-10 mx-auto mb-1 object-contain rounded" })), _jsx("div", { className: "text-sm font-black", children: facilityDisplay }), printSettings.headerSubtitle && (_jsx("div", { className: "text-[11px] opacity-90", children: printSettings.headerSubtitle }))] })), _jsx("div", { className: `grid ${gridColsClass}`, style: { gap: `${ls.gapMm * 3}px` }, children: filteredIndexed.map(({ device: d, absIndex }, idx) => {
                            const isSelected = selectedSet.has(absIndex);
                            const vf = ls.visibleFields;
                            const condGood = isGoodCondition(d.condition);
                            const condBad = isBadCondition(d.condition);
                            const condBg = condGood ? '#dcfce7' : condBad ? '#ffe4e6' : '#fef3c7';
                            const condFg = condGood ? '#166534' : condBad ? '#9f1239' : '#92400e';
                            return (_jsxs("div", { onClick: () => toggleSelect(absIndex), style: {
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
                                }, className: `relative overflow-hidden bg-white cursor-pointer transition hover:shadow-md flex flex-col justify-between ${isSelected ? 'ring-2 ring-emerald-500 ring-offset-2' : ''}`, children: [_jsx("div", { className: "absolute top-1.5 left-1.5 z-10", children: _jsx("input", { type: "checkbox", checked: isSelected, onChange: () => toggleSelect(absIndex), onClick: (e) => e.stopPropagation(), style: { accentColor: '#10b981' }, className: "w-3.5 h-3.5 cursor-pointer" }) }), showPerLabelWm && (_jsx("div", { className: "absolute inset-0 flex items-center justify-center pointer-events-none z-10", style: { opacity: wmOpacity, transform: `rotate(${wmRotation}deg)` }, children: wmImage ? (_jsx("img", { src: wmImage, alt: "", className: "object-contain", style: { maxWidth: `${wmScale}%`, maxHeight: `${wmScale}%` } })) : (_jsx("span", { className: "font-black whitespace-nowrap select-none text-center", style: {
                                                color: pColor,
                                                fontSize: `${Math.round(Math.max(ls.fontSize + 6, 15) * (wmScale / 65))}px`,
                                            }, children: wmText })) })), ls.showAccentStripe && ls.preset === 'classic' && (_jsx("div", { className: "absolute top-0 right-0 w-1.5 h-full", style: { background: `linear-gradient(180deg, ${pColor}, ${pColorDark})` } })), (ls.showFacilityInLabel || ls.showLogoInLabel || ls.customBadgeText) && (_jsxs("div", { className: `flex items-center justify-between gap-2 pb-1 mb-1.5 border-b border-dashed border-slate-200 text-slate-600 font-bold ${ls.preset === 'modern' ? 'px-3 pt-2 bg-slate-50 mb-0' : ''} ${ls.showAccentStripe && ls.preset === 'classic' ? 'pr-2' : ''}`, style: { fontSize: `${Math.max(ls.fontSize - 2, 8)}px` }, children: [_jsxs("div", { className: "flex items-center gap-1.5 min-w-0", children: [ls.showLogoInLabel && miniLogoSrc && (_jsx("img", { src: miniLogoSrc, alt: "", className: "w-4 h-4 object-contain rounded-sm" })), ls.showFacilityInLabel && _jsx("span", { className: "truncate", children: facilityDisplay })] }), ls.customBadgeText && (_jsx("span", { className: "px-1.5 py-0.5 rounded-full font-extrabold shrink-0", style: { background: `${pColor}18`, color: pColor }, children: ls.customBadgeText }))] })), _jsxs("div", { className: `flex items-center justify-between gap-2 shrink-0 ${ls.preset === 'modern'
                                            ? 'text-white'
                                            : ls.preset === 'official'
                                                ? 'pb-1 border-b-2'
                                                : ls.preset === 'minimal'
                                                    ? 'pb-1 border-b border-slate-300'
                                                    : ''} ${ratioLayout.isWide ? 'mb-1' : 'mb-1.5'} ${ls.showAccentStripe && ls.preset === 'classic' ? 'pr-2' : ''}`, style: {
                                            padding: ls.preset === 'modern' ? ratioLayout.modernHeaderPadCss : undefined,
                                            marginBottom: ls.preset === 'modern' ? 0 : undefined,
                                            background: ls.preset === 'modern'
                                                ? `linear-gradient(135deg, ${pColor}, ${pColorDark})`
                                                : undefined,
                                            borderColor: ls.preset === 'official' ? pColor : undefined,
                                        }, children: [_jsxs("span", { className: "font-extrabold truncate pl-5", style: { fontSize: `${ratioLayout.titleSizePx}px` }, children: [vf.indexNumber && (_jsxs("span", { className: "font-black ml-1", style: { color: ls.preset === 'modern' ? '#fff' : pColor }, children: ["#", idx + 1] })), d.deviceName || '—'] }), vf.department && (_jsx("span", { className: "px-2 py-0.5 rounded-full font-bold shrink-0", style: {
                                                    fontSize: `${Math.max(ratioLayout.fontSizePx - 2, 8)}px`,
                                                    background: ls.preset === 'modern'
                                                        ? 'rgba(255,255,255,0.22)'
                                                        : ls.preset === 'minimal'
                                                            ? '#e2e8f0'
                                                            : pColor,
                                                    color: ls.preset === 'minimal' ? '#0f172a' : '#fff',
                                                }, children: d.department || '—' }))] }), _jsxs("div", { className: `flex-1 min-h-0 grid ${ratioLayout.bodyCols === 2 ? 'grid-cols-2' : 'grid-cols-1'} ${ls.showAccentStripe && ls.preset === 'classic' ? 'pr-2' : ''}`, style: {
                                            padding: ls.preset === 'modern' ? ratioLayout.paddingCss : undefined,
                                            columnGap: '8px',
                                            rowGap: `${ratioLayout.rowGapPx}px`,
                                            alignContent: aspectRatioCss ? 'space-evenly' : 'start',
                                        }, children: [vf.brand && (_jsx(LabelRow, { k: fieldNames.brand, v: d.brand || '—', keyMinWidth: ratioLayout.keyMinWidthPx })), vf.model && (_jsx(LabelRow, { k: fieldNames.model, v: d.model || '—', keyMinWidth: ratioLayout.keyMinWidthPx })), vf.serialNumber &&
                                                (ls.highlightSerial ? (_jsxs("div", { className: "col-span-full flex items-center justify-between gap-2 bg-slate-50 border border-dashed border-slate-400 rounded-md px-2 py-0.5", children: [_jsxs("span", { className: "text-slate-500 font-bold", children: [fieldNames.serialNumber, ":"] }), _jsx("span", { className: "font-mono font-extrabold text-slate-900", children: d.serialNumber || '—' })] })) : (_jsx(LabelRow, { k: fieldNames.serialNumber, v: d.serialNumber || '—', keyMinWidth: ratioLayout.keyMinWidthPx }))), ratioLayout.isWide ? (_jsxs(_Fragment, { children: [vf.originCountry && (_jsx(LabelRow, { k: fieldNames.originCountry, v: d.originCountry || '—', keyMinWidth: ratioLayout.keyMinWidthPx })), vf.supplyDate && (_jsx(LabelRow, { k: fieldNames.supplyDate, v: d.supplyDate || '—', keyMinWidth: ratioLayout.keyMinWidthPx }))] })) : ((vf.originCountry || vf.supplyDate) && (_jsxs("div", { className: `grid gap-2 ${vf.originCountry && vf.supplyDate ? 'grid-cols-2' : 'grid-cols-1'}`, children: [vf.originCountry && (_jsx(LabelRow, { k: fieldNames.originCountry, v: d.originCountry || '—', keyMinWidth: ratioLayout.keyMinWidthPx })), vf.supplyDate && (_jsx(LabelRow, { k: fieldNames.supplyDate, v: d.supplyDate || '—', keyMinWidth: ratioLayout.keyMinWidthPx }))] }))), vf.maintenanceContract && (_jsx(LabelRow, { k: fieldNames.maintenanceContract, v: d.maintenanceContract || 'لا يوجد', keyMinWidth: ratioLayout.keyMinWidthPx })), vf.condition &&
                                                (ls.showConditionBadge ? (_jsxs("div", { className: "flex items-baseline gap-1.5 min-w-0", children: [_jsxs("span", { className: "font-semibold text-slate-500 shrink-0", style: { minWidth: `${ratioLayout.keyMinWidthPx}px` }, children: [fieldNames.condition, ":"] }), _jsx("span", { className: "px-2 py-0.5 rounded-full font-extrabold truncate", style: {
                                                                background: condBg,
                                                                color: condFg,
                                                                fontSize: `${Math.max(ratioLayout.fontSizePx - 1, 8)}px`,
                                                            }, children: d.condition || '—' })] })) : (_jsx(LabelRow, { k: fieldNames.condition, v: d.condition || '—', keyMinWidth: ratioLayout.keyMinWidthPx }))), vf.notes && d.notes && d.notes !== '-' && (_jsx("div", { className: "col-span-full", children: _jsx(LabelRow, { k: fieldNames.notes, v: d.notes, keyMinWidth: ratioLayout.keyMinWidthPx }) }))] })] }, `${d.serialNumber}-${absIndex}`));
                        }) }), ls.showPageFooter && (_jsx("div", { className: "text-center mt-4 pt-2 border-t border-slate-200 text-[10px] text-slate-500", children: printSettings.footerText || 'DESIGNED BY : MAHMOUD SANAD' }))] }))] }));
}
function LabelRow({ k, v, keyMinWidth = 56, }) {
    return (_jsxs("div", { className: "flex items-baseline gap-1 min-w-0", children: [_jsxs("span", { className: "font-semibold text-slate-500 shrink-0", style: { minWidth: `${keyMinWidth}px` }, children: [k, ":"] }), _jsx("span", { className: "font-bold text-slate-800 truncate", children: v })] }));
}
