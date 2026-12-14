import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { BellRinging, MagnifyingGlass, Printer, WarningCircle, Wrench, } from '@phosphor-icons/react';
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
    const [selectedQuickIdx, setSelectedQuickIdx] = useState('');
    const [lightboxState, setLightboxState] = useState(null);
    const [todayMs] = useState(() => {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        return d.getTime();
    });
    const { allLogs, dueSoonOrOverdue, attentionDevices } = useMemo(() => {
        const soonLimitMs = todayMs + 30 * 86400000;
        const logs = [];
        const dueList = [];
        const attention = [];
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
        if (!q)
            return allLogs;
        return allLogs.filter(({ deviceName, department, serialNumber, log }) => [deviceName, department, serialNumber, log.type, log.performedBy, log.notes, log.partsReplaced]
            .join(' ')
            .toLowerCase()
            .includes(q));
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
        if (!ok)
            toast.error('يرجى السماح بالنوافذ المنبثقة');
    };
    return (_jsxs("div", { className: "space-y-5", children: [_jsx(PageIntro, { title: "\u0627\u0644\u0635\u064A\u0627\u0646\u0629", text: "\u0647\u0646\u0627 \u0627\u0644\u0623\u062C\u0647\u0632\u0629 \u0627\u0644\u0645\u0639\u0637\u0651\u0644\u0629 \u0648\u0645\u0648\u0627\u0639\u064A\u062F \u0627\u0644\u0635\u064A\u0627\u0646\u0629 \u0627\u0644\u0642\u0631\u064A\u0628\u0629. \u0627\u062E\u062A\u0631 \u062C\u0647\u0627\u0632\u0627\u064B \u0645\u0646 \u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0644\u062A\u0633\u062C\u064A\u0644 \u0645\u0627 \u062A\u0645 \u0639\u0645\u0644\u0647 \u0623\u0648 \u0644\u0637\u0628\u0627\u0639\u0629 \u062A\u0642\u0631\u064A\u0631." }), _jsxs("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-3", children: [_jsxs("div", { className: "theme-card rounded-2xl p-4 text-center border-t-3 border-t-[var(--primary)]", children: [_jsx("div", { className: "text-2xl font-black font-num", style: { color: 'var(--primary)' }, children: allLogs.length }), _jsx("div", { className: "text-xs font-bold mt-1", style: { color: 'var(--text-light)' }, children: "\u0625\u062C\u0645\u0627\u0644\u064A \u0633\u062C\u0644\u0627\u062A \u0627\u0644\u0635\u064A\u0627\u0646\u0629" })] }), _jsxs("div", { className: "theme-card rounded-2xl p-4 text-center border-t-3 border-t-amber-500", children: [_jsx("div", { className: "text-2xl font-black font-num text-amber-400", children: dueSoonOrOverdue.length }), _jsx("div", { className: "text-xs font-bold mt-1", style: { color: 'var(--text-light)' }, children: "\u0635\u064A\u0627\u0646\u0627\u062A \u0645\u0633\u062A\u062D\u0642\u0629 (\u226430 \u064A\u0648\u0645)" })] }), _jsxs("div", { className: "theme-card rounded-2xl p-4 text-center border-t-3 border-t-rose-500", children: [_jsx("div", { className: "text-2xl font-black font-num text-rose-400", children: attentionDevices.length }), _jsx("div", { className: "text-xs font-bold mt-1", style: { color: 'var(--text-light)' }, children: "\u0623\u062C\u0647\u0632\u0629 \u0645\u0639\u0637\u0644\u0629 / \u062A\u062D\u062A \u0627\u0644\u0635\u064A\u0627\u0646\u0629" })] }), _jsxs("div", { className: "theme-card rounded-2xl p-4 text-center border-t-3 border-t-emerald-500", children: [_jsx("div", { className: "text-2xl font-black font-num text-emerald-400", children: devices.filter((d) => (d.maintenanceLogs || []).length > 0).length }), _jsx("div", { className: "text-xs font-bold mt-1", style: { color: 'var(--text-light)' }, children: "\u0623\u062C\u0647\u0632\u0629 \u0644\u0647\u0627 \u0633\u062C\u0644 \u0635\u064A\u0627\u0646\u0629" })] })] }), _jsxs("div", { className: "theme-card rounded-2xl p-4 space-y-3", children: [_jsxs("h3", { className: "text-sm font-extrabold flex items-center gap-2", children: [_jsx(Wrench, { size: 18, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("span", { children: "\u0627\u062E\u062A\u0631 \u0627\u0644\u062C\u0647\u0627\u0632\u060C \u062B\u0645 \u0633\u062C\u0651\u0644 \u0627\u0644\u0635\u064A\u0627\u0646\u0629 \u0623\u0648 \u0627\u0637\u0628\u0639 \u062A\u0642\u0631\u064A\u0631\u0627\u064B" })] }), _jsxs("div", { className: "flex flex-wrap gap-2.5 items-center", children: [_jsxs("select", { value: selectedQuickIdx, onChange: (e) => setSelectedQuickIdx(e.target.value), className: "flex-1 min-w-[240px] px-3 py-2 rounded-xl text-xs sm:text-sm theme-input", children: [_jsxs("option", { value: "", children: ["-- \u0627\u062E\u062A\u0631 \u062C\u0647\u0627\u0632\u0627\u064B \u0645\u0646 \u0627\u0644\u0642\u0627\u0626\u0645\u0629 (", devices.length, ") --"] }), devices.map((d, idx) => (_jsxs("option", { value: idx, children: [d.deviceName, " \u2014 ", d.department, " ", d.serialNumber ? `(SN: ${d.serialNumber})` : ''] }, `${d.serialNumber}-${idx}`)))] }), _jsxs("button", { type: "button", onClick: () => {
                                    const idx = Number(selectedQuickIdx);
                                    if (!selectedQuickIdx || Number.isNaN(idx) || !devices[idx]) {
                                        toast.error('اختر جهازاً أولاً');
                                        return;
                                    }
                                    setMaintenanceDeviceIndex(idx);
                                }, className: "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(Wrench, { size: 15, weight: "bold" }), _jsx("span", { children: "\u062A\u0633\u062C\u064A\u0644 / \u0639\u0631\u0636 \u0627\u0644\u0635\u064A\u0627\u0646\u0629" })] }), _jsxs("button", { type: "button", onClick: handleQuickPrint, className: "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer", style: { borderColor: 'var(--primary)', color: 'var(--primary)' }, children: [_jsx(Printer, { size: 15, weight: "bold" }), _jsx("span", { children: "\u0637\u0628\u0627\u0639\u0629 \u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u062C\u0647\u0627\u0632" })] })] })] }), (dueSoonOrOverdue.length > 0 || attentionDevices.length > 0) && (_jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-2 gap-4", children: [dueSoonOrOverdue.length > 0 && (_jsxs("div", { className: "theme-card rounded-2xl p-4 space-y-2.5", children: [_jsxs("h4", { className: "text-xs sm:text-sm font-extrabold flex items-center gap-2 text-amber-400", children: [_jsx(BellRinging, { size: 17, weight: "duotone" }), _jsxs("span", { children: ["\u062A\u0646\u0628\u064A\u0647\u0627\u062A \u0627\u0644\u0635\u064A\u0627\u0646\u0629 \u0627\u0644\u062F\u0648\u0631\u064A\u0629 \u0627\u0644\u0645\u0633\u062A\u062D\u0642\u0629 (", dueSoonOrOverdue.length, ")"] })] }), _jsx("div", { className: "space-y-2 max-h-60 overflow-y-auto", children: dueSoonOrOverdue.map((item) => (_jsxs("div", { className: "p-2.5 rounded-xl border flex items-center justify-between gap-2", style: { borderColor: 'var(--border)', background: 'var(--bg)' }, children: [_jsxs("div", { className: "min-w-0", children: [_jsx("div", { className: "text-xs font-extrabold truncate", children: item.deviceName }), _jsxs("div", { className: "text-[11px]", style: { color: 'var(--text-light)' }, children: [item.department, " \u2022 \u0627\u0644\u0645\u0648\u0639\u062F:", ' ', _jsxs("span", { className: `font-num font-bold ${item.overdue ? 'text-rose-400' : 'text-amber-400'}`, children: [item.nextDueDate, " ", item.overdue ? '(متأخرة)' : ''] })] })] }), _jsx("button", { type: "button", onClick: () => setMaintenanceDeviceIndex(item.deviceIndex), className: "px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 shrink-0 cursor-pointer", children: "\u062A\u0633\u062C\u064A\u0644" })] }, `${item.deviceIndex}-${item.nextDueDate}`))) })] })), attentionDevices.length > 0 && (_jsxs("div", { className: "theme-card rounded-2xl p-4 space-y-2.5", children: [_jsxs("h4", { className: "text-xs sm:text-sm font-extrabold flex items-center gap-2 text-rose-400", children: [_jsx(WarningCircle, { size: 17, weight: "duotone" }), _jsxs("span", { children: ["\u0623\u062C\u0647\u0632\u0629 \u062A\u062D\u062A\u0627\u062C \u0645\u062A\u0627\u0628\u0639\u0629 / \u0645\u0639\u0637\u0644\u0629 (", attentionDevices.length, ")"] })] }), _jsx("div", { className: "space-y-2 max-h-60 overflow-y-auto", children: attentionDevices.map(({ device: d, deviceIndex }) => (_jsxs("div", { className: "p-2.5 rounded-xl border flex items-center justify-between gap-2", style: { borderColor: 'var(--border)', background: 'var(--bg)' }, children: [_jsxs("div", { className: "min-w-0", children: [_jsx("div", { className: "text-xs font-extrabold truncate", children: d.deviceName }), _jsxs("div", { className: "text-[11px]", style: { color: 'var(--text-light)' }, children: [d.department, " \u2022 ", _jsx("span", { className: "text-rose-400 font-bold", children: d.condition })] })] }), _jsx("button", { type: "button", onClick: () => setMaintenanceDeviceIndex(deviceIndex), className: "px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 shrink-0 cursor-pointer", children: "\u0645\u062A\u0627\u0628\u0639\u0629 / \u062A\u0642\u0631\u064A\u0631" })] }, deviceIndex))) })] }))] })), _jsxs("div", { className: "theme-card rounded-2xl overflow-hidden", children: [_jsxs("div", { className: "px-5 py-3.5 border-b flex items-center justify-between gap-3 flex-wrap", style: { borderColor: 'var(--border)' }, children: [_jsxs("h3", { className: "text-sm sm:text-base font-extrabold", children: ["\uD83D\uDD27 \u0633\u062C\u0644 \u0627\u0644\u0635\u064A\u0627\u0646\u0629 \u0627\u0644\u0634\u0627\u0645\u0644 (", filteredLogs.length, ")"] }), _jsxs("div", { className: "relative min-w-[220px] flex-1 max-w-sm", children: [_jsx(MagnifyingGlass, { size: 14, className: "absolute right-3 top-1/2 -translate-y-1/2", style: { color: 'var(--text-light)' } }), _jsx("input", { type: "text", value: search, onChange: (e) => setSearch(e.target.value), placeholder: "\u0628\u062D\u062B \u0641\u064A \u0633\u062C\u0644\u0627\u062A \u0627\u0644\u0635\u064A\u0627\u0646\u0629...", className: "w-full pr-8 pl-3 py-1.5 rounded-xl text-xs theme-input" })] })] }), filteredLogs.length === 0 ? (_jsx("div", { className: "p-8 text-center text-xs sm:text-sm", style: { color: 'var(--text-light)' }, children: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0633\u062C\u0644\u0627\u062A \u0635\u064A\u0627\u0646\u0629 \u0645\u0637\u0627\u0628\u0642\u0629. \u0627\u062E\u062A\u0631 \u062C\u0647\u0627\u0632\u0627\u064B \u0645\u0646 \u0627\u0644\u0623\u0639\u0644\u0649 \u0623\u0648 \u0627\u0636\u063A\u0637 \u0632\u0631 \u0627\u0644\u0635\u064A\u0627\u0646\u0629 \uD83D\uDD27 \u0641\u064A \u062C\u062F\u0648\u0644 \u0627\u0644\u0623\u062C\u0647\u0632\u0629." })) : (_jsx("div", { className: "divide-y max-h-[540px] overflow-y-auto", style: { borderColor: 'var(--border)' }, children: filteredLogs.map(({ deviceIndex, deviceName, department, serialNumber, log }) => (_jsxs("div", { className: "p-4 flex items-start justify-between gap-3 flex-wrap border-b last:border-b-0", style: { borderColor: 'var(--border)' }, children: [_jsxs("div", { className: "space-y-1 min-w-0 flex-1", children: [_jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsx("span", { className: "text-sm font-extrabold", children: deviceName }), _jsx("span", { className: "text-xs px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400 font-bold", children: department }), _jsx("span", { className: "text-[11px] px-2 py-0.5 rounded-full text-white font-bold", style: { background: 'var(--primary-dark)' }, children: log.type }), _jsx("span", { className: "text-xs font-num", style: { color: 'var(--text-light)' }, children: log.date })] }), _jsxs("div", { className: "text-xs flex items-center gap-3 flex-wrap", style: { color: 'var(--text-light)' }, children: [serialNumber && _jsxs("span", { className: "font-mono", children: ["SN: ", serialNumber] }), log.performedBy && _jsxs("span", { children: ["\u0628\u0648\u0627\u0633\u0637\u0629: ", log.performedBy] }), log.partsReplaced && _jsxs("span", { children: ["\u0642\u0637\u0639 \u0627\u0644\u063A\u064A\u0627\u0631: ", log.partsReplaced] }), log.cost && _jsxs("span", { children: ["\u0627\u0644\u062A\u0643\u0644\u0641\u0629: ", log.cost] }), log.statusAfter && _jsxs("span", { children: ["\u0627\u0644\u062D\u0627\u0644\u0629: ", log.statusAfter] })] }), log.notes && _jsx("p", { className: "text-xs", children: log.notes }), log.photos && log.photos.length > 0 && (_jsx("div", { className: "flex gap-1.5 pt-1 flex-wrap", children: log.photos.map((url, idx) => (_jsx("img", { src: getCloudinaryThumbUrl(url, 80), alt: "", onClick: () => setLightboxState({
                                                    photos: log.photos || [],
                                                    title: `${deviceName} — ${log.type}`,
                                                }), className: "w-11 h-11 rounded-lg object-cover border cursor-pointer hover:scale-105 transition", style: { borderColor: 'var(--border)' } }, `${url}-${idx}`))) }))] }), _jsxs("div", { className: "flex items-center gap-1.5 shrink-0", children: [_jsx("button", { type: "button", onClick: () => setMaintenanceDeviceIndex(deviceIndex), className: "px-2.5 py-1.5 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 cursor-pointer", children: "\u0641\u062A\u062D \u0627\u0644\u0633\u062C\u0644" }), _jsx("button", { type: "button", onClick: () => {
                                                const ok = printDeviceReport(devices[deviceIndex], fieldNames, printSettings, facilityName, { includePhotos: true });
                                                if (!ok)
                                                    toast.error('يرجى السماح بالنوافذ المنبثقة');
                                            }, title: "\u0637\u0628\u0627\u0639\u0629 \u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u062C\u0647\u0627\u0632", className: "p-2 rounded-xl bg-indigo-500/15 text-indigo-400 hover:bg-indigo-500/25 cursor-pointer", children: _jsx(Printer, { size: 15, weight: "bold" }) })] })] }, `${deviceIndex}-${log.id}`))) }))] }), lightboxState && (_jsx(PhotoLightboxModal, { photos: lightboxState.photos, title: lightboxState.title, onClose: () => setLightboxState(null) }))] }));
}
