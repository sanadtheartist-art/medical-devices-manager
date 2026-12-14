import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useRef, useState } from 'react';
import { ArrowsClockwise, CloudArrowDown, FileXls, FloppyDisk, MagicWand, PlusCircle, Sparkle, X, } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAppStore } from '../../store/useAppStore';
import { normalizeDevice } from '../../utils/devices';
import { parseExcelFile } from '../../utils/export';
import { DevicePhotosField } from '../DevicePhotosField';
import { PageIntro } from '../PageIntro';
import { getDeviceSuggestions, } from '../../utils/suggestions';
const EMPTY_DEVICE = {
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
    photos: [],
};
const AUTO_SUGGEST_KEY = 'medicalDevicesAutoSuggest';
function loadAutoSuggestPref() {
    try {
        const raw = localStorage.getItem(AUTO_SUGGEST_KEY);
        return raw === null ? true : raw === 'true';
    }
    catch {
        return true;
    }
}
export function InputTab() {
    const devices = useAppStore((s) => s.devices);
    const snapshotDevices = useAppStore((s) => s.snapshotDevices);
    const cloudSnapshots = useAppStore((s) => s.cloudSnapshots);
    const snapshotsLoading = useAppStore((s) => s.snapshotsLoading);
    const snapshotsError = useAppStore((s) => s.snapshotsError);
    const isAuthenticated = useAppStore((s) => s.isAuthenticated);
    const loadCloudSnapshots = useAppStore((s) => s.loadCloudSnapshots);
    const fieldNames = useAppStore((s) => s.fieldNames);
    const addDevice = useAppStore((s) => s.addDevice);
    const importDevices = useAppStore((s) => s.importDevices);
    const [form, setForm] = useState(EMPTY_DEVICE);
    const [autoSuggest, setAutoSuggest] = useState(loadAutoSuggestPref);
    const [dismissedSuggestions, setDismissedSuggestions] = useState(false);
    const [sourceFilter, setSourceFilter] = useState('all');
    const [selectedSnapshotId, setSelectedSnapshotId] = useState('');
    const [fieldFocused, setFieldFocused] = useState(false);
    const fileInputRef = useRef(null);
    const activeSnapshotPool = useMemo(() => {
        if (!selectedSnapshotId)
            return snapshotDevices;
        const snap = cloudSnapshots.find((s) => s.id === selectedSnapshotId);
        return (snap?.data?.devices || []).map(normalizeDevice);
    }, [selectedSnapshotId, cloudSnapshots, snapshotDevices]);
    const setField = (key, value) => {
        setForm((prev) => ({ ...prev, [key]: value }));
        if (key === 'department' || key === 'deviceName' || key === 'brand' || key === 'model') {
            setDismissedSuggestions(false);
        }
    };
    const toggleAutoSuggest = () => {
        setAutoSuggest((prev) => {
            const next = !prev;
            try {
                localStorage.setItem(AUTO_SUGGEST_KEY, String(next));
            }
            catch {
                // ignore
            }
            toast.info(next ? 'تم تفعيل الاقتراح التلقائي من قاعدة البيانات واللقطات' : 'تم إيقاف الاقتراح التلقائي');
            return next;
        });
    };
    const handlePullSnapshots = async () => {
        const res = await loadCloudSnapshots();
        if (res.error) {
            toast.error(res.error);
        }
        else {
            setDismissedSuggestions(false);
            toast.success(`تم سحب ${res.deviceCount} نموذج جهاز من ${res.snapshotCount} لقطة محفوظة`);
        }
    };
    const suggestions = useMemo(() => {
        if (!autoSuggest || dismissedSuggestions)
            return [];
        if (devices.length === 0 && activeSnapshotPool.length === 0)
            return [];
        const includeWhenEmpty = fieldFocused || sourceFilter === 'snapshots' || selectedSnapshotId !== '';
        return getDeviceSuggestions(devices, activeSnapshotPool, {
            department: form.department,
            deviceName: form.deviceName,
            brand: form.brand,
            model: form.model,
        }, { limit: 12, sourceFilter, includeWhenEmpty });
    }, [
        autoSuggest,
        dismissedSuggestions,
        devices,
        activeSnapshotPool,
        fieldFocused,
        sourceFilter,
        selectedSnapshotId,
        form.department,
        form.deviceName,
        form.brand,
        form.model,
    ]);
    const applySuggestion = (s) => {
        setForm((prev) => ({
            ...prev,
            department: prev.department.trim() ? prev.department : s.department,
            deviceName: s.deviceName || prev.deviceName,
            brand: s.brand || prev.brand,
            model: s.model || prev.model,
            originCountry: s.originCountry || prev.originCountry,
            maintenanceContract: s.maintenanceContract || prev.maintenanceContract,
            condition: prev.condition.trim() ? prev.condition : s.condition,
        }));
        setDismissedSuggestions(true);
        toast.success('تم إكمال بيانات الجهاز من الاقتراح');
    };
    const resetForm = () => {
        setForm(EMPTY_DEVICE);
        setDismissedSuggestions(false);
    };
    const handleSubmit = (e) => {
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
    const handleExcelImport = async (e) => {
        const file = e.target.files?.[0];
        if (!file)
            return;
        try {
            const { devices: imported, sheetName } = await parseExcelFile(file);
            importDevices(imported);
            toast.success(`تم استيراد ${imported.length} جهاز بنجاح (${sheetName})`);
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'خطأ في قراءة الملف';
            toast.error('خطأ في قراءة الملف: ' + msg);
        }
        finally {
            e.target.value = '';
        }
    };
    return (_jsxs("div", { className: "space-y-4", children: [_jsx(PageIntro, { title: "\u0625\u0636\u0627\u0641\u0629 \u062C\u0647\u0627\u0632", text: "\u0627\u0645\u0644\u0623 \u0627\u0644\u0642\u0633\u0645 \u0648\u0627\u0633\u0645 \u0627\u0644\u062C\u0647\u0627\u0632 \u0648\u062D\u0627\u0644\u062A\u0647\u060C \u062B\u0645 \u0627\u0636\u063A\u0637 \u062D\u0641\u0638. \u0628\u0627\u0642\u064A \u0627\u0644\u062E\u0627\u0646\u0627\u062A \u0627\u062E\u062A\u064A\u0627\u0631\u064A\u0629 \u0648\u064A\u0645\u0643\u0646 \u0625\u0643\u0645\u0627\u0644\u0647\u0627 \u0644\u0627\u062D\u0642\u0627\u064B." }), _jsxs("div", { className: "theme-card rounded-2xl overflow-hidden", children: [_jsxs("div", { className: "px-5 py-4 border-b flex items-center justify-between gap-3 flex-wrap", style: { borderColor: 'var(--border)' }, children: [_jsxs("h3", { className: "text-base font-extrabold flex items-center gap-2", children: [_jsx(PlusCircle, { size: 20, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("span", { children: "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062C\u0647\u0627\u0632" })] }), _jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsxs("button", { type: "button", onClick: toggleAutoSuggest, title: "\u064A\u0642\u062A\u0631\u062D \u0623\u062C\u0647\u0632\u0629 \u0645\u0634\u0627\u0628\u0647\u0629 \u0644\u0645\u0627 \u0633\u062C\u0651\u0644\u062A\u0647 \u0645\u0646 \u0642\u0628\u0644 \u0644\u0645\u0644\u0621 \u0627\u0644\u062E\u0627\u0646\u0627\u062A \u0628\u0633\u0631\u0639\u0629", className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer", style: autoSuggest
                                            ? {
                                                background: 'rgba(var(--primary-rgb), 0.16)',
                                                borderColor: 'var(--primary)',
                                                color: 'var(--primary)',
                                            }
                                            : {
                                                borderColor: 'var(--border)',
                                                color: 'var(--text-light)',
                                            }, children: [_jsx(Sparkle, { size: 15, weight: autoSuggest ? 'fill' : 'regular' }), _jsxs("span", { children: ["\u0627\u0642\u062A\u0631\u0627\u062D\u0627\u062A: ", autoSuggest ? 'تعمل' : 'متوقفة'] })] }), _jsxs("button", { type: "button", onClick: resetForm, className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition hover:opacity-80 cursor-pointer", style: { borderColor: 'var(--primary)', color: 'var(--primary)' }, children: [_jsx(ArrowsClockwise, { size: 15 }), _jsx("span", { children: "\u0645\u0633\u062D" })] }), _jsx("input", { ref: fileInputRef, type: "file", accept: ".xlsx,.xls", onChange: handleExcelImport, className: "hidden" }), _jsxs("button", { type: "button", onClick: () => fileInputRef.current?.click(), className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 transition cursor-pointer", children: [_jsx(FileXls, { size: 15, weight: "bold" }), _jsx("span", { children: "\u0631\u0641\u0639 \u0645\u0644\u0641 \u0625\u0643\u0633\u0644" })] })] })] }), _jsxs("div", { className: "p-5 space-y-4", children: [autoSuggest && (_jsxs("details", { className: "rounded-xl border", style: {
                                    background: 'rgba(var(--primary-rgb), 0.05)',
                                    borderColor: 'var(--border)',
                                }, children: [_jsx("summary", { className: "px-3 py-2.5 text-sm font-bold cursor-pointer", children: "\u0645\u0646 \u0623\u064A\u0646 \u062A\u0623\u062A\u064A \u0627\u0644\u0627\u0642\u062A\u0631\u0627\u062D\u0627\u062A\u061F" }), _jsxs("div", { className: "px-3 pb-3 flex items-center justify-between gap-2.5 flex-wrap", children: [_jsxs("div", { className: "flex items-center gap-1.5 flex-wrap", children: [_jsx("span", { className: "text-xs font-bold ml-1", style: { color: 'var(--text-light)' }, children: "\u0645\u0635\u062F\u0631 \u0627\u0644\u0627\u0642\u062A\u0631\u0627\u062D\u0627\u062A:" }), [
                                                        { id: 'all', label: `الكل (${devices.length + activeSnapshotPool.length})` },
                                                        { id: 'snapshots', label: `من اللقطات (${activeSnapshotPool.length})` },
                                                        { id: 'active', label: `الحالي (${devices.length})` },
                                                    ].map((tab) => (_jsx("button", { type: "button", onClick: () => {
                                                            setSourceFilter(tab.id);
                                                            setDismissedSuggestions(false);
                                                        }, className: "px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer", style: sourceFilter === tab.id
                                                            ? {
                                                                background: 'var(--primary)',
                                                                borderColor: 'var(--primary)',
                                                                color: '#fff',
                                                            }
                                                            : {
                                                                borderColor: 'var(--border)',
                                                                color: 'var(--text-light)',
                                                                background: 'var(--card)',
                                                            }, children: tab.label }, tab.id)))] }), _jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [cloudSnapshots.length > 0 && (_jsxs("select", { value: selectedSnapshotId, onChange: (e) => {
                                                            setSelectedSnapshotId(e.target.value);
                                                            setSourceFilter('snapshots');
                                                            setDismissedSuggestions(false);
                                                        }, className: "px-2.5 py-1 rounded-lg text-xs theme-input max-w-[220px]", title: "\u0627\u062E\u062A\u0631 \u0644\u0642\u0637\u0629 \u0645\u062D\u062F\u062F\u0629 \u0644\u0633\u062D\u0628 \u0627\u0644\u0627\u0642\u062A\u0631\u0627\u062D\u0627\u062A \u0645\u0646\u0647\u0627", children: [_jsxs("option", { value: "", children: ["\u0643\u0644 \u0627\u0644\u0644\u0642\u0637\u0627\u062A (", cloudSnapshots.length, ")"] }), cloudSnapshots.map((snap) => (_jsxs("option", { value: snap.id, children: [snap.name, " (", snap.deviceCount, ")"] }, snap.id)))] })), _jsxs("button", { type: "button", onClick: handlePullSnapshots, disabled: snapshotsLoading, className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border transition hover:opacity-90 disabled:opacity-50 cursor-pointer", style: {
                                                            borderColor: 'var(--primary)',
                                                            color: 'var(--primary)',
                                                            background: 'var(--card)',
                                                        }, children: [_jsx(CloudArrowDown, { size: 15, weight: "bold" }), _jsx("span", { children: snapshotsLoading
                                                                    ? 'جاري السحب...'
                                                                    : isAuthenticated
                                                                        ? 'سحب من اللقطات'
                                                                        : 'تحديث اللقطات (يلزم الدخول)' })] })] }), snapshotsError && (_jsx("div", { className: "w-full text-[11px] font-semibold text-rose-400", children: snapshotsError }))] })] })), _jsxs("form", { onSubmit: handleSubmit, children: [_jsxs("div", { className: "field-section", children: [_jsx("h4", { children: "\u0661. \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u0644\u0644\u062D\u0641\u0638" }), _jsx("p", { className: "field-hint", children: "\u0647\u0630\u0647 \u0627\u0644\u062B\u0644\u0627\u062B \u062E\u0627\u0646\u0627\u062A \u0643\u0627\u0641\u064A\u0629. \u0627\u0644\u062D\u0642\u0648\u0644 \u0627\u0644\u062A\u064A \u0639\u0644\u064A\u0647\u0627 \u0646\u062C\u0645\u0629 \u0644\u0627 \u064A\u0645\u0643\u0646 \u062A\u0631\u0643\u0647\u0627 \u0641\u0627\u0631\u063A\u0629." }), _jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4", children: [_jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1.5", children: ["\uD83C\uDFE5 ", fieldNames.department, " ", _jsx("span", { className: "text-rose-500", children: "*" })] }), _jsx("input", { list: "dept-list", value: form.department, onFocus: () => setFieldFocused(true), onChange: (e) => setField('department', e.target.value), placeholder: "\u0627\u062E\u062A\u0631 \u0623\u0648 \u0627\u0643\u062A\u0628 \u0627\u0644\u0642\u0633\u0645", required: true, className: "w-full px-3.5 py-2.5 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1.5", children: ["\uD83D\uDD2C ", fieldNames.deviceName, " ", _jsx("span", { className: "text-rose-500", children: "*" })] }), _jsx("input", { list: "device-name-list", value: form.deviceName, onFocus: () => setFieldFocused(true), onChange: (e) => setField('deviceName', e.target.value), placeholder: "\u0627\u0633\u0645 \u0627\u0644\u062C\u0647\u0627\u0632 \u0627\u0644\u0637\u0628\u064A", required: true, className: "w-full px-3.5 py-2.5 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1.5", children: ["\u26A1 ", fieldNames.condition, " ", _jsx("span", { className: "text-rose-500", children: "*" })] }), _jsx("input", { list: "condition-list", value: form.condition, onChange: (e) => setField('condition', e.target.value), placeholder: "\u0645\u062B\u0627\u0644: \u062A\u0639\u0645\u0644\u060C \u0644\u0627 \u062A\u0639\u0645\u0644\u060C \u062A\u062D\u062A \u0627\u0644\u0635\u064A\u0627\u0646\u0629", required: true, className: "w-full px-3.5 py-2.5 rounded-xl text-sm theme-input" })] })] })] }), _jsxs("div", { className: "field-section mt-4", children: [_jsx("h4", { children: "\u0662. \u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u062E\u062A\u064A\u0627\u0631\u064A\u0629" }), _jsx("p", { className: "field-hint", children: "\u0623\u0636\u0641\u0647\u0627 \u0625\u0646 \u0643\u0627\u0646\u062A \u0645\u0643\u062A\u0648\u0628\u0629 \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632. \u064A\u0645\u0643\u0646\u0643 \u062A\u0639\u062F\u064A\u0644\u0647\u0627 \u0644\u0627\u062D\u0642\u0627\u064B \u0645\u0646 \u0635\u0641\u062D\u0629 \u0627\u0644\u0623\u062C\u0647\u0632\u0629." }), _jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4", children: [_jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1.5", children: ["\uD83C\uDFF7\uFE0F ", fieldNames.brand] }), _jsx("input", { list: "brand-list", value: form.brand, onFocus: () => setFieldFocused(true), onChange: (e) => setField('brand', e.target.value), placeholder: "\u0627\u0644\u0645\u0627\u0631\u0643\u0629 \u0623\u0648 \u0627\u0644\u0634\u0631\u0643\u0629 \u0627\u0644\u0645\u0635\u0646\u0639\u0629", className: "w-full px-3.5 py-2.5 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1.5", children: ["\uD83D\uDCDF ", fieldNames.model] }), _jsx("input", { list: "model-list", value: form.model, onFocus: () => setFieldFocused(true), onChange: (e) => setField('model', e.target.value), placeholder: "\u0631\u0642\u0645 \u0623\u0648 \u0627\u0633\u0645 \u0627\u0644\u0645\u0648\u062F\u064A\u0644", className: "w-full px-3.5 py-2.5 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1.5", children: ["\uD83D\uDD22 ", fieldNames.serialNumber] }), _jsx("input", { value: form.serialNumber, onChange: (e) => setField('serialNumber', e.target.value), placeholder: "\u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u0645\u0637\u0628\u0648\u0639 \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632", className: "w-full px-3.5 py-2.5 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1.5", children: ["\uD83C\uDF0D ", fieldNames.originCountry] }), _jsx("input", { list: "country-list", value: form.originCountry, onChange: (e) => setField('originCountry', e.target.value), placeholder: "\u0627\u062E\u062A\u0631 \u0623\u0648 \u0627\u0643\u062A\u0628 \u0627\u0644\u0628\u0644\u062F", className: "w-full px-3.5 py-2.5 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1.5", children: ["\uD83D\uDCC5 ", fieldNames.supplyDate] }), _jsx("input", { type: "number", min: 1980, max: 2035, value: form.supplyDate, onChange: (e) => setField('supplyDate', e.target.value), placeholder: "\u0645\u062B\u0627\u0644: 2018", className: "w-full px-3.5 py-2.5 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1.5", children: ["\uD83D\uDD27 ", fieldNames.maintenanceContract] }), _jsx("input", { list: "contract-list", value: form.maintenanceContract, onChange: (e) => setField('maintenanceContract', e.target.value), placeholder: "\u0627\u062E\u062A\u0631 \u0623\u0648 \u0627\u0643\u062A\u0628", className: "w-full px-3.5 py-2.5 rounded-xl text-sm theme-input" })] }), _jsxs("div", { className: "sm:col-span-2 lg:col-span-3", children: [_jsxs("label", { className: "block text-xs font-bold mb-1.5", children: ["\uD83D\uDCDD ", fieldNames.notes] }), _jsx("textarea", { rows: 2, value: form.notes, onChange: (e) => setField('notes', e.target.value), placeholder: "\u0623\u064A \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0625\u0636\u0627\u0641\u064A\u0629...", className: "w-full px-3.5 py-2.5 rounded-xl text-sm theme-input resize-y" })] })] })] }), suggestions.length > 0 && (_jsxs("div", { className: "mt-4 rounded-xl p-3.5 border space-y-2.5", style: {
                                            background: 'rgba(var(--primary-rgb), 0.07)',
                                            borderColor: 'rgba(var(--primary-rgb), 0.25)',
                                        }, children: [_jsxs("div", { className: "flex items-center justify-between gap-2", children: [_jsxs("div", { className: "flex items-center gap-1.5 text-xs font-extrabold", style: { color: 'var(--primary)' }, children: [_jsx(MagicWand, { size: 16, weight: "duotone" }), _jsx("span", { children: "\u0623\u062C\u0647\u0632\u0629 \u0645\u0634\u0627\u0628\u0647\u0629 \u2014 \u0627\u0636\u063A\u0637 \u0648\u0627\u062D\u062F\u0629 \u0644\u062A\u0645\u0644\u0623 \u0627\u0644\u062E\u0627\u0646\u0627\u062A" })] }), _jsx("button", { type: "button", onClick: () => setDismissedSuggestions(true), className: "p-1 rounded-lg hover:bg-white/10 transition cursor-pointer", title: "\u0625\u062E\u0641\u0627\u0621 \u0627\u0644\u0627\u0642\u062A\u0631\u0627\u062D\u0627\u062A", children: _jsx(X, { size: 14 }) })] }), _jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-2 max-h-64 overflow-y-auto", children: suggestions.map((s) => (_jsxs("button", { type: "button", onClick: () => applySuggestion(s), className: "text-right p-2.5 rounded-xl border transition hover:border-[var(--primary)] cursor-pointer flex items-center justify-between gap-2", style: { background: 'var(--card)', borderColor: 'var(--border)' }, children: [_jsxs("div", { className: "min-w-0", children: [_jsxs("div", { className: "text-xs font-extrabold truncate", children: [s.deviceName || 'جهاز بدون اسم', s.department ? ` (${s.department})` : ''] }), _jsx("div", { className: "text-[11px] truncate mt-0.5", style: { color: 'var(--text-light)' }, children: [
                                                                        s.brand,
                                                                        s.model,
                                                                        s.originCountry,
                                                                        s.maintenanceContract !== 'لا يوجد' ? s.maintenanceContract : '',
                                                                    ]
                                                                        .filter(Boolean)
                                                                        .join(' • ') || 'بدون تفاصيل إضافية' })] }), _jsxs("div", { className: "flex items-center gap-1.5 shrink-0", children: [s.source === 'snapshot' && (_jsx("span", { className: "px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400", children: "\u0645\u0646 \u0627\u0644\u0644\u0642\u0637\u0627\u062A" })), s.source === 'both' && (_jsx("span", { className: "px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400", children: "\u062D\u0627\u0644\u064A + \u0644\u0642\u0637\u0627\u062A" })), _jsxs("span", { className: "px-2 py-0.5 rounded-full text-[10px] font-extrabold font-num", style: { background: 'rgba(var(--primary-rgb), 0.16)', color: 'var(--primary)' }, children: ["\u00D7", s.activeCount + s.snapshotCount] })] })] }, s.key))) })] })), _jsx("div", { className: "mt-4", children: _jsx(DevicePhotosField, { photos: form.photos || [], onChange: (photos) => setForm((prev) => ({ ...prev, photos })), title: form.deviceName }) }), _jsxs("div", { className: "flex items-center gap-3 mt-5 flex-wrap", children: [_jsxs("button", { type: "submit", className: "inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white shadow-md transition hover:opacity-95 cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(FloppyDisk, { size: 18, weight: "bold" }), _jsx("span", { children: "\u062D\u0641\u0638 \u0627\u0644\u062C\u0647\u0627\u0632" })] }), _jsx("span", { className: "text-xs", style: { color: 'var(--text-light)' }, children: "\u0628\u0639\u062F \u0627\u0644\u062D\u0641\u0638 \u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u0628\u062D\u062B \u0639\u0646\u0647 \u0645\u0646 \u0635\u0641\u062D\u0629 \u0627\u0644\u0623\u062C\u0647\u0632\u0629." }), _jsxs("button", { type: "button", onClick: resetForm, className: "inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold border transition hover:opacity-80 cursor-pointer", style: { borderColor: 'var(--border)', color: 'var(--text-light)' }, children: [_jsx(X, { size: 16 }), _jsx("span", { children: "\u0625\u0644\u063A\u0627\u0621" })] })] })] })] })] })] }));
}
