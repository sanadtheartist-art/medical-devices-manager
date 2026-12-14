import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { FileCsv, FilePdf, FileXls, Funnel, MagnifyingGlass } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAppStore } from '../../store/useAppStore';
import { exportToCSV, exportToExcel, exportToPDF } from '../../utils/export';
import { PageIntro } from '../PageIntro';
const CATEGORIES = [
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
    const [range, setRange] = useState('all');
    const [selectedMap, setSelectedMap] = useState({
        departments: [],
        conditions: [],
        contracts: [],
        countries: [],
        devices: [],
    });
    const searchResults = useMemo(() => {
        const q = search.trim().toLowerCase();
        let list = devices.filter((d) => !q || Object.values(d).join(' ').toLowerCase().includes(q));
        if (range === 'first10')
            list = list.slice(0, 10);
        else if (range === 'first25')
            list = list.slice(0, 25);
        else if (range === 'first50')
            list = list.slice(0, 50);
        else if (range === 'last10')
            list = list.slice(-10);
        else if (range === 'last25')
            list = list.slice(-25);
        return list;
    }, [devices, search, range]);
    const optionsByCategory = useMemo(() => {
        const uniq = (field) => [...new Set(devices.map((d) => (d[field] || '').toString()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar'));
        return {
            departments: uniq('department'),
            conditions: uniq('condition'),
            contracts: uniq('maintenanceContract'),
            countries: uniq('originCountry'),
            devices: uniq('deviceName'),
        };
    }, [devices]);
    const runExport = (list, filePrefix, pdfTitle, fmt) => {
        if (!list.length) {
            toast.error('لا توجد بيانات للتصدير');
            return;
        }
        if (fmt === 'excel') {
            exportToExcel(list, filePrefix, fieldNames, {
                includePhotoLinks: includePhotoLinksInExcel,
            });
            toast.success('تم تصدير البيانات إلى Excel بنجاح');
        }
        else if (fmt === 'pdf') {
            const ok = exportToPDF(list, pdfTitle, fieldNames, printSettings, facilityName);
            if (ok)
                toast.success('تم فتح نافذة الطباعة');
            else
                toast.error('يرجى السماح بالنوافذ المنبثقة');
        }
        else {
            exportToCSV(list, filePrefix, fieldNames);
            toast.success('تم تصدير CSV بنجاح');
        }
    };
    const toggleItem = (cat, val) => {
        setSelectedMap((prev) => {
            const cur = prev[cat];
            const next = cur.includes(val) ? cur.filter((v) => v !== val) : [...cur, val];
            return { ...prev, [cat]: next };
        });
    };
    const selectAll = (cat) => {
        setSelectedMap((prev) => ({ ...prev, [cat]: optionsByCategory[cat] }));
    };
    const deselectAll = (cat) => {
        setSelectedMap((prev) => ({ ...prev, [cat]: [] }));
    };
    return (_jsxs("div", { className: "space-y-4", children: [_jsx(PageIntro, { title: "\u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u0642\u0627\u0626\u0645\u0629", text: "\u0627\u062D\u0641\u0638 \u0627\u0644\u0623\u062C\u0647\u0632\u0629 \u0643\u0645\u0644\u0641 \u0625\u0643\u0633\u0644 \u0623\u0648 PDF \u0644\u062A\u0631\u0633\u0644\u0647\u0627 \u0623\u0648 \u062A\u0637\u0628\u0639\u0647\u0627. \u064A\u0645\u0643\u0646\u0643 \u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u0643\u0644\u060C \u0623\u0648 \u062C\u0632\u0621\u0627\u064B \u062D\u0633\u0628 \u0627\u0644\u0642\u0633\u0645 \u0623\u0648 \u0627\u0644\u062D\u0627\u0644\u0629." }), _jsxs("div", { className: "theme-card rounded-2xl px-5 py-3.5 flex items-center justify-between gap-3 flex-wrap", children: [_jsxs("label", { className: "inline-flex items-center gap-2.5 text-xs sm:text-sm font-bold cursor-pointer select-none", children: [_jsx("input", { type: "checkbox", checked: includePhotoLinksInExcel, onChange: (e) => setIncludePhotoLinksInExcel(e.target.checked), className: "w-4 h-4", style: { accentColor: 'var(--primary)' } }), _jsx("span", { children: "\u0623\u0636\u0641 \u0631\u0648\u0627\u0628\u0637 \u0635\u0648\u0631 \u0627\u0644\u062C\u0647\u0627\u0632 \u062F\u0627\u062E\u0644 \u0645\u0644\u0641 \u0627\u0644\u0625\u0643\u0633\u0644" })] }), _jsx("span", { className: "text-[11px]", style: { color: 'var(--text-light)' }, children: includePhotoLinksInExcel
                            ? 'سيتم إضافة عمود "روابط الصور" في ملفات Excel فقط'
                            : 'معطّل افتراضياً — ملفات Excel بدون روابط صور' })] }), _jsxs("div", { className: "theme-card rounded-2xl p-5 space-y-3", children: [_jsxs("h4", { className: "text-sm font-extrabold", children: ["\u0643\u0644 \u0627\u0644\u0623\u062C\u0647\u0632\u0629 (", devices.length, ")"] }), _jsx("div", { className: "flex items-center gap-2.5 flex-wrap", children: _jsx(ExportButtons, { onExport: (fmt) => runExport(devices, 'full_export', 'كل الأجهزة', fmt) }) })] }), _jsxs("div", { className: "theme-card rounded-2xl p-5 space-y-3", children: [_jsxs("h4", { className: "text-sm font-extrabold flex items-center gap-2", children: [_jsx(Funnel, { size: 17, className: "text-[var(--primary)]" }), _jsx("span", { children: "\u062A\u0635\u062F\u064A\u0631 \u0628\u0641\u0644\u062A\u0631 \u0646\u0635\u064A" })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-2.5", children: [_jsxs("div", { className: "relative flex-1 min-w-[200px]", children: [_jsx(MagnifyingGlass, { size: 15, className: "absolute right-3 top-1/2 -translate-y-1/2", style: { color: 'var(--text-light)' } }), _jsx("input", { type: "text", value: search, onChange: (e) => setSearch(e.target.value), placeholder: "\u0627\u0628\u062D\u062B \u0644\u0644\u062A\u0635\u0641\u064A\u0629...", className: "w-full pr-9 pl-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("select", { value: range, onChange: (e) => setRange(e.target.value), className: "px-3 py-2 rounded-xl text-sm theme-input w-40", children: [_jsx("option", { value: "all", children: "\u0627\u0644\u0643\u0644" }), _jsx("option", { value: "first10", children: "\u0623\u0648\u0644 10" }), _jsx("option", { value: "first25", children: "\u0623\u0648\u0644 25" }), _jsx("option", { value: "first50", children: "\u0623\u0648\u0644 50" }), _jsx("option", { value: "last10", children: "\u0622\u062E\u0631 10" }), _jsx("option", { value: "last25", children: "\u0622\u062E\u0631 25" })] }), _jsxs("span", { className: "px-3 py-1.5 rounded-xl text-xs font-extrabold", style: { background: 'rgba(var(--primary-rgb), 0.14)', color: 'var(--primary)' }, children: [searchResults.length, " \u062C\u0647\u0627\u0632"] })] }), _jsx("div", { className: "flex items-center gap-2 flex-wrap", children: _jsx(ExportButtons, { small: true, onExport: (fmt) => runExport(searchResults, 'search_export', 'نتائج البحث', fmt) }) })] }), CATEGORIES.map((cat) => {
                const opts = optionsByCategory[cat.id];
                const selected = selectedMap[cat.id];
                const matchedDevices = devices.filter((d) => selected.includes((d[cat.deviceField] || '').toString()));
                return (_jsxs("div", { className: "theme-card rounded-2xl p-5 space-y-3", children: [_jsxs("h4", { className: "text-sm font-extrabold", children: [cat.emoji, " ", cat.title] }), _jsxs("div", { className: "rounded-xl p-3.5 border space-y-3", style: {
                                background: 'rgba(var(--primary-rgb), 0.06)',
                                borderColor: 'rgba(var(--primary-rgb), 0.18)',
                            }, children: [_jsxs("div", { className: "flex items-center justify-between gap-2 flex-wrap", children: [_jsx("span", { className: "text-xs font-bold", children: cat.subtitle }), _jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsx("button", { type: "button", onClick: () => selectAll(cat.id), className: "px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer", style: { borderColor: 'var(--primary)', color: 'var(--primary)' }, children: "\u062A\u062D\u062F\u064A\u062F \u0627\u0644\u0643\u0644" }), _jsx("button", { type: "button", onClick: () => deselectAll(cat.id), className: "px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer", style: { borderColor: 'var(--border)', color: 'var(--text-light)' }, children: "\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0643\u0644" }), _jsxs("span", { className: "px-2.5 py-1 rounded-lg text-[11px] font-extrabold", style: { background: 'rgba(var(--primary-rgb), 0.16)', color: 'var(--primary)' }, children: [selected.length, " \u0645\u062D\u062F\u062F (", matchedDevices.length, " \u062C\u0647\u0627\u0632)"] })] })] }), opts.length === 0 ? (_jsx("p", { className: "text-xs py-2", style: { color: 'var(--text-light)' }, children: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0639\u0646\u0627\u0635\u0631 \u0645\u062A\u0627\u062D\u0629" })) : (_jsx("div", { className: "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1", children: opts.map((val) => {
                                        const checked = selected.includes(val);
                                        return (_jsxs("label", { className: "flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition", style: {
                                                background: checked ? 'rgba(var(--primary-rgb), 0.14)' : 'var(--card)',
                                                borderColor: checked ? 'var(--primary)' : 'var(--border)',
                                            }, children: [_jsx("input", { type: "checkbox", checked: checked, onChange: () => toggleItem(cat.id, val), style: { accentColor: 'var(--primary)' } }), _jsx("span", { className: "truncate", children: val })] }, val));
                                    }) })), _jsx("div", { className: "flex items-center gap-2 flex-wrap", children: _jsx(ExportButtons, { small: true, onExport: (fmt) => {
                                            if (!selected.length) {
                                                toast.error('يرجى اختيار عناصر للتصدير');
                                                return;
                                            }
                                            runExport(matchedDevices, `${cat.id}_export`, `تصدير - ${cat.subtitle}`, fmt);
                                        } }) })] })] }, cat.id));
            })] }));
}
function ExportButtons({ onExport, small = false, }) {
    const pad = small ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs sm:text-sm';
    return (_jsxs(_Fragment, { children: [_jsxs("button", { type: "button", onClick: () => onExport('excel'), className: `inline-flex items-center gap-1.5 rounded-xl font-bold bg-emerald-600 text-white hover:bg-emerald-500 transition cursor-pointer ${pad}`, children: [_jsx(FileXls, { size: 16, weight: "bold" }), _jsx("span", { children: "Excel" })] }), _jsxs("button", { type: "button", onClick: () => onExport('pdf'), className: `inline-flex items-center gap-1.5 rounded-xl font-bold bg-rose-600 text-white hover:bg-rose-500 transition cursor-pointer ${pad}`, children: [_jsx(FilePdf, { size: 16, weight: "bold" }), _jsx("span", { children: "PDF" })] }), _jsxs("button", { type: "button", onClick: () => onExport('csv'), className: `inline-flex items-center gap-1.5 rounded-xl font-bold bg-sky-600 text-white hover:bg-sky-500 transition cursor-pointer ${pad}`, children: [_jsx(FileCsv, { size: 16, weight: "bold" }), _jsx("span", { children: "CSV" })] })] }));
}
