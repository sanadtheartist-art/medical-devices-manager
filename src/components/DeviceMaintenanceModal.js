import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { CalendarCheck, FloppyDisk, Images, Printer, Trash, Wrench, X, } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { getCloudinaryThumbUrl } from '../services/cloudinary';
import { useAppStore } from '../store/useAppStore';
import { DEFAULT_MAINTENANCE_TYPES, isBadCondition, isGoodCondition } from '../utils/devices';
import { printDeviceReport } from '../utils/export';
import { DevicePhotosField } from './DevicePhotosField';
import { PhotoLightboxModal } from './PhotoLightboxModal';
function todayIso() {
    return new Date().toISOString().slice(0, 10);
}
export function DeviceMaintenanceModal() {
    const maintenanceDeviceIndex = useAppStore((s) => s.maintenanceDeviceIndex);
    const devices = useAppStore((s) => s.devices);
    const setMaintenanceDeviceIndex = useAppStore((s) => s.setMaintenanceDeviceIndex);
    useEffect(() => {
        if (maintenanceDeviceIndex === null)
            return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape')
                setMaintenanceDeviceIndex(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [maintenanceDeviceIndex, setMaintenanceDeviceIndex]);
    if (maintenanceDeviceIndex === null || !devices[maintenanceDeviceIndex])
        return null;
    return (_jsx(DeviceMaintenanceInner, { deviceIndex: maintenanceDeviceIndex, onClose: () => setMaintenanceDeviceIndex(null) }, maintenanceDeviceIndex));
}
function DeviceMaintenanceInner({ deviceIndex, onClose, }) {
    const device = useAppStore((s) => s.devices[deviceIndex]);
    const contracts = useAppStore((s) => s.contracts) || [];
    const fieldNames = useAppStore((s) => s.fieldNames);
    const printSettings = useAppStore((s) => s.printSettings);
    const facilityName = useAppStore((s) => s.facilityName);
    const addMaintenanceLog = useAppStore((s) => s.addMaintenanceLog);
    const deleteMaintenanceLog = useAppStore((s) => s.deleteMaintenanceLog);
    const [date, setDate] = useState(todayIso);
    const [type, setType] = useState(DEFAULT_MAINTENANCE_TYPES[0]);
    const [performedBy, setPerformedBy] = useState(device?.maintenanceContract && device.maintenanceContract !== 'لا يوجد'
        ? device.maintenanceContract
        : '');
    const [partsReplaced, setPartsReplaced] = useState('');
    const [cost, setCost] = useState('');
    const [statusAfter, setStatusAfter] = useState(device?.condition || 'صالح');
    const [nextDueDate, setNextDueDate] = useState('');
    const [notes, setNotes] = useState('');
    const [photos, setPhotos] = useState([]);
    const [updateCondition, setUpdateCondition] = useState(true);
    const [includePhotosInReport, setIncludePhotosInReport] = useState(true);
    const [lightboxState, setLightboxState] = useState(null);
    if (!device)
        return null;
    const logs = device.maintenanceLogs || [];
    const handleSubmit = (e) => {
        e.preventDefault();
        if (!date.trim() || !type.trim()) {
            toast.error('يرجى إدخال التاريخ ونوع الصيانة');
            return;
        }
        addMaintenanceLog(deviceIndex, {
            date,
            type,
            performedBy: performedBy.trim() || 'فريق الصيانة الداخلي',
            partsReplaced,
            cost,
            statusAfter,
            nextDueDate,
            notes,
            photos,
        }, updateCondition);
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
        if (ok)
            toast.success('تم فتح تقرير صيانة الجهاز للطباعة');
        else
            toast.error('يرجى السماح بالنوافذ المنبثقة للطباعة');
    };
    return (_jsxs("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm", onClick: (e) => {
            if (e.target === e.currentTarget)
                onClose();
        }, children: [_jsxs("div", { className: "w-full max-w-4xl rounded-2xl border shadow-2xl overflow-hidden max-h-[94vh] flex flex-col", style: { background: 'var(--card)', borderColor: 'var(--border)' }, children: [_jsxs("div", { className: "px-5 py-4 border-b flex items-center justify-between gap-3 flex-wrap", style: { borderColor: 'var(--border)' }, children: [_jsxs("div", { className: "min-w-0", children: [_jsxs("h3", { className: "text-base font-extrabold flex items-center gap-2", children: [_jsx(Wrench, { size: 19, className: "text-[var(--primary)]", weight: "duotone" }), _jsxs("span", { className: "truncate", children: ["\u0633\u062C\u0644 \u0635\u064A\u0627\u0646\u0629 \u0648\u062A\u0642\u0631\u064A\u0631: ", device.deviceName] })] }), _jsxs("div", { className: "text-xs flex items-center gap-2 flex-wrap mt-0.5", style: { color: 'var(--text-light)' }, children: [_jsx("span", { children: device.department }), device.brand && _jsxs("span", { children: ["\u2022 ", device.brand] }), device.model && _jsxs("span", { children: ["\u2022 ", device.model] }), device.serialNumber && _jsxs("span", { className: "font-mono", children: ["\u2022 SN: ", device.serialNumber] })] })] }), _jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsxs("label", { className: "inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer", children: [_jsx("input", { type: "checkbox", checked: includePhotosInReport, onChange: (e) => setIncludePhotosInReport(e.target.checked), style: { accentColor: 'var(--primary)' } }), _jsx("span", { children: "\u062A\u0636\u0645\u064A\u0646 \u0627\u0644\u0635\u0648\u0631 \u0628\u0627\u0644\u062A\u0642\u0631\u064A\u0631" })] }), _jsxs("button", { type: "button", onClick: handlePrintReport, className: "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(Printer, { size: 15, weight: "bold" }), _jsx("span", { children: "\u0637\u0628\u0627\u0639\u0629 \u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u062C\u0647\u0627\u0632" })] }), _jsx("button", { type: "button", onClick: onClose, className: "w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 cursor-pointer", children: _jsx(X, { size: 18 }) })] })] }), _jsxs("div", { className: "p-5 overflow-y-auto space-y-5", children: [_jsxs("form", { onSubmit: handleSubmit, className: "rounded-2xl p-4 border space-y-3.5", style: { background: 'rgba(var(--primary-rgb), 0.05)', borderColor: 'var(--border)' }, children: [_jsxs("h4", { className: "text-sm font-extrabold flex items-center gap-2", children: [_jsx(CalendarCheck, { size: 17, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("span", { children: "\u062A\u0633\u062C\u064A\u0644 \u0639\u0645\u0644\u064A\u0629 \u0635\u064A\u0627\u0646\u0629 / \u0645\u0639\u0627\u064A\u0631\u0629 \u062C\u062F\u064A\u062F\u0629" })] }), _jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0627\u0644\u062A\u0627\u0631\u064A\u062E *" }), _jsx("input", { type: "date", value: date, onChange: (e) => setDate(e.target.value), required: true, className: "w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0646\u0648\u0639 \u0627\u0644\u0635\u064A\u0627\u0646\u0629 *" }), _jsx("input", { list: "maint-type-list", value: type, onChange: (e) => setType(e.target.value), required: true, className: "w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input" }), _jsx("datalist", { id: "maint-type-list", children: DEFAULT_MAINTENANCE_TYPES.map((t) => (_jsx("option", { value: t }, t))) })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0627\u0644\u0642\u0627\u0626\u0645 \u0628\u0627\u0644\u0635\u064A\u0627\u0646\u0629 / \u0627\u0644\u0634\u0631\u0643\u0629" }), _jsx("input", { list: "maint-performer-list", value: performedBy, onChange: (e) => setPerformedBy(e.target.value), placeholder: "\u0627\u0633\u0645 \u0627\u0644\u0634\u0631\u0643\u0629 \u0623\u0648 \u0627\u0644\u0645\u0647\u0646\u062F\u0633", className: "w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input" }), _jsxs("datalist", { id: "maint-performer-list", children: [_jsx("option", { value: "\u0641\u0631\u064A\u0642 \u0627\u0644\u0635\u064A\u0627\u0646\u0629 \u0627\u0644\u062F\u0627\u062E\u0644\u064A" }), contracts.map((c) => (_jsx("option", { value: c.companyName }, c.id)))] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0642\u0637\u0639 \u0627\u0644\u063A\u064A\u0627\u0631 \u0627\u0644\u0645\u0633\u062A\u0628\u062F\u0644\u0629" }), _jsx("input", { value: partsReplaced, onChange: (e) => setPartsReplaced(e.target.value), placeholder: "\u0645\u062B\u0627\u0644: \u0628\u0637\u0627\u0631\u064A\u0629\u060C \u062D\u0633\u0627\u0633 \u0623\u0648\u0643\u0633\u062C\u064A\u0646...", className: "w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0627\u0644\u062A\u0643\u0644\u0641\u0629 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)" }), _jsx("input", { value: cost, onChange: (e) => setCost(e.target.value), placeholder: "\u0645\u062B\u0627\u0644: 1500 \u062C.\u0645 \u0623\u0648 \u0645\u0634\u0645\u0648\u0644 \u0628\u0627\u0644\u0639\u0642\u062F", className: "w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0627\u0644\u062D\u0627\u0644\u0629 \u0628\u0639\u062F \u0627\u0644\u0635\u064A\u0627\u0646\u0629" }), _jsx("input", { list: "condition-list", value: statusAfter, onChange: (e) => setStatusAfter(e.target.value), className: "w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0645\u0648\u0639\u062F \u0627\u0644\u0635\u064A\u0627\u0646\u0629 \u0627\u0644\u0642\u0627\u062F\u0645\u0629 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)" }), _jsx("input", { type: "date", value: nextDueDate, onChange: (e) => setNextDueDate(e.target.value), className: "w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input" })] }), _jsxs("div", { className: "sm:col-span-2", children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0648\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u0639\u0637\u0644 / \u0627\u0644\u0641\u062D\u0635" }), _jsx("input", { value: notes, onChange: (e) => setNotes(e.target.value), placeholder: "\u0648\u0635\u0641 \u0645\u0627 \u062A\u0645 \u0639\u0645\u0644\u0647 \u0623\u0648 \u0627\u0644\u062A\u0648\u0635\u064A\u0627\u062A...", className: "w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input" })] })] }), _jsx(DevicePhotosField, { photos: photos, onChange: setPhotos, title: `صيانة ${device.deviceName}`, label: "\u0635\u0648\u0631 \u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0635\u064A\u0627\u0646\u0629 / \u0627\u0644\u0639\u0637\u0644 (Cloudinary)", hint: "\u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u062A\u0642\u0627\u0637 \u0635\u0648\u0631\u0629 \u0645\u0628\u0627\u0634\u0631\u0629 \u0623\u0648 \u0627\u062E\u062A\u064A\u0627\u0631 \u0635\u0648\u0631 \u0644\u062A\u0648\u062B\u064A\u0642 \u0639\u0645\u0644\u064A\u0629 \u0627\u0644\u0635\u064A\u0627\u0646\u0629." }), _jsxs("div", { className: "flex items-center justify-between gap-3 flex-wrap pt-1", children: [_jsxs("label", { className: "inline-flex items-center gap-2 text-xs font-bold cursor-pointer", children: [_jsx("input", { type: "checkbox", checked: updateCondition, onChange: (e) => setUpdateCondition(e.target.checked), style: { accentColor: 'var(--primary)' } }), _jsxs("span", { children: ["\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u062D\u0627\u0644\u0629 \u0627\u0644\u0641\u0646\u064A\u0629 \u0644\u0644\u062C\u0647\u0627\u0632 \u0625\u0644\u0649 \"", statusAfter || device.condition, "\""] })] }), _jsxs("button", { type: "submit", className: "inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(FloppyDisk, { size: 16, weight: "bold" }), _jsx("span", { children: "\u062D\u0641\u0638 \u0633\u062C\u0644 \u0627\u0644\u0635\u064A\u0627\u0646\u0629" })] })] })] }), _jsxs("div", { className: "space-y-3", children: [_jsxs("h4", { className: "text-sm font-extrabold", children: ["\uD83D\uDCDC \u0627\u0644\u0633\u062C\u0644 \u0627\u0644\u0632\u0645\u0646\u064A \u0644\u0644\u0635\u064A\u0627\u0646\u0629 (", logs.length, ")"] }), logs.length === 0 ? (_jsx("div", { className: "p-8 rounded-2xl border text-center text-xs sm:text-sm", style: { borderColor: 'var(--border)', color: 'var(--text-light)' }, children: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0639\u0645\u0644\u064A\u0627\u062A \u0635\u064A\u0627\u0646\u0629 \u0645\u0633\u062C\u0644\u0629 \u0644\u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632 \u0628\u0639\u062F." })) : (_jsx("div", { className: "space-y-2.5", children: logs.map((log) => {
                                            const statusCls = isGoodCondition(log.statusAfter)
                                                ? 'bg-emerald-500/15 text-emerald-400'
                                                : isBadCondition(log.statusAfter)
                                                    ? 'bg-rose-500/15 text-rose-400'
                                                    : 'bg-amber-500/15 text-amber-400';
                                            return (_jsxs("div", { className: "rounded-xl p-3.5 border space-y-2", style: { borderColor: 'var(--border)', background: 'var(--bg)' }, children: [_jsxs("div", { className: "flex items-start justify-between gap-2 flex-wrap", children: [_jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsx("span", { className: "px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-white", style: { background: 'var(--primary-dark)' }, children: log.type }), _jsx("span", { className: "text-xs font-num font-bold", children: log.date }), log.performedBy && (_jsxs("span", { className: "text-xs font-semibold", style: { color: 'var(--text-light)' }, children: ["\u2022 ", log.performedBy] })), log.statusAfter && (_jsx("span", { className: `px-2 py-0.5 rounded-full text-[10px] font-bold ${statusCls}`, children: log.statusAfter }))] }), _jsx("button", { type: "button", onClick: () => {
                                                                    if (window.confirm('حذف سجل الصيانة هذا؟')) {
                                                                        deleteMaintenanceLog(deviceIndex, log.id);
                                                                        toast.success('تم حذف السجل');
                                                                    }
                                                                }, title: "\u062D\u0630\u0641 \u0627\u0644\u0633\u062C\u0644", className: "p-1.5 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer", children: _jsx(Trash, { size: 14, weight: "bold" }) })] }), _jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs", children: [log.partsReplaced && (_jsxs("div", { children: [_jsx("span", { style: { color: 'var(--text-light)' }, children: "\u0642\u0637\u0639 \u0627\u0644\u063A\u064A\u0627\u0631: " }), _jsx("span", { className: "font-bold", children: log.partsReplaced })] })), log.cost && (_jsxs("div", { children: [_jsx("span", { style: { color: 'var(--text-light)' }, children: "\u0627\u0644\u062A\u0643\u0644\u0641\u0629: " }), _jsx("span", { className: "font-bold", children: log.cost })] })), log.nextDueDate && (_jsxs("div", { children: [_jsx("span", { style: { color: 'var(--text-light)' }, children: "\u0627\u0644\u0635\u064A\u0627\u0646\u0629 \u0627\u0644\u0642\u0627\u062F\u0645\u0629: " }), _jsx("span", { className: "font-bold font-num text-amber-400", children: log.nextDueDate })] }))] }), log.notes && _jsx("p", { className: "text-xs leading-relaxed", children: log.notes }), log.photos && log.photos.length > 0 && (_jsxs("div", { className: "flex items-center gap-2 flex-wrap pt-1", children: [_jsxs("span", { className: "text-[11px] flex items-center gap-1", style: { color: 'var(--text-light)' }, children: [_jsx(Images, { size: 13 }), _jsxs("span", { children: ["\u0627\u0644\u0635\u0648\u0631 (", log.photos.length, "):"] })] }), log.photos.map((url, idx) => (_jsx("img", { src: getCloudinaryThumbUrl(url, 100), alt: "", onClick: () => setLightboxState({
                                                                    photos: log.photos || [],
                                                                    title: `${device.deviceName} — ${log.type} (${log.date})`,
                                                                }), className: "w-12 h-12 rounded-lg object-cover border cursor-pointer hover:scale-105 transition", style: { borderColor: 'var(--border)' } }, `${url}-${idx}`)))] }))] }, log.id));
                                        }) }))] })] })] }), lightboxState && (_jsx(PhotoLightboxModal, { photos: lightboxState.photos, title: lightboxState.title, onClose: () => setLightboxState(null) }))] }));
}
