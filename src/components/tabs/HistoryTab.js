import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { ArrowsClockwise, Camera, ClockCounterClockwise, CloudArrowUp, DownloadSimple, Lightning, Trash, } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { createCloudSnapshot, deleteCloudSnapshot, getCloudSnapshotById, } from '../../services/firebase';
import { useAppStore } from '../../store/useAppStore';
import { PageIntro } from '../PageIntro';
export function HistoryTab() {
    const history = useAppStore((s) => s.history);
    const devices = useAppStore((s) => s.devices);
    const contracts = useAppStore((s) => s.contracts);
    const facilityName = useAppStore((s) => s.facilityName);
    const logoUrl = useAppStore((s) => s.logoUrl);
    const fieldNames = useAppStore((s) => s.fieldNames);
    const printSettings = useAppStore((s) => s.printSettings);
    const labelSettings = useAppStore((s) => s.labelSettings);
    const isAuthenticated = useAppStore((s) => s.isAuthenticated);
    const syncStatusText = useAppStore((s) => s.syncStatusText);
    const syncStatusType = useAppStore((s) => s.syncStatusType);
    const syncNowToFirebase = useAppStore((s) => s.syncNowToFirebase);
    const restoreFullPayload = useAppStore((s) => s.restoreFullPayload);
    const clearHistory = useAppStore((s) => s.clearHistory);
    const snapshots = useAppStore((s) => s.cloudSnapshots);
    const loadingSnapshots = useAppStore((s) => s.snapshotsLoading);
    const snapshotError = useAppStore((s) => s.snapshotsError);
    const loadSnapshots = useAppStore((s) => s.loadCloudSnapshots);
    const [snapshotName, setSnapshotName] = useState('');
    const [creatingSnapshot, setCreatingSnapshot] = useState(false);
    const [migrating, setMigrating] = useState(false);
    const handleMigrate = async () => {
        if (!window.confirm('هل أنت متأكد من رفع البيانات المحلية للسحابة؟ سيتم استبدال جميع البيانات الموجودة على الأجهزة الأخرى بهذه البيانات.')) {
            return;
        }
        setMigrating(true);
        try {
            const ok = await syncNowToFirebase();
            if (!ok)
                throw new Error('تعذر رفع البيانات. تحقق من تسجيل الدخول وقواعد Firestore.');
            toast.success('تم رفع البيانات المحلية للسحابة بنجاح');
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'خطأ غير معروف';
            toast.error('فشل رفع البيانات: ' + msg);
        }
        finally {
            setMigrating(false);
        }
    };
    const handleCreateSnapshot = async () => {
        if (!isAuthenticated) {
            toast.error('يلزم تسجيل الدخول أولاً');
            return;
        }
        setCreatingSnapshot(true);
        try {
            await createCloudSnapshot(snapshotName, {
                devices,
                history,
                contracts,
                facilityName,
                logoUrl,
                fieldNames,
                printSettings,
                labelSettings,
            });
            setSnapshotName('');
            toast.success('تم حفظ اللقطة بنجاح');
            await loadSnapshots();
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'خطأ غير معروف';
            toast.error('فشل حفظ اللقطة: ' + msg);
        }
        finally {
            setCreatingSnapshot(false);
        }
    };
    const handleRestore = async (snap) => {
        if (!window.confirm(`تحذير: استعادة اللقطة "${snap.name}" ستؤدي إلى استبدال جميع البيانات الحالية فوراً عند جميع المستخدمين!\nهل أنت متأكد؟`)) {
            return;
        }
        toast.info('جاري استعادة اللقطة...');
        try {
            const payload = await getCloudSnapshotById(snap.id);
            const ok = await restoreFullPayload(payload);
            if (!ok)
                throw new Error('تعذر حفظ البيانات المستعادة إلى Firebase');
            toast.success('تم استعادة اللقطة بنجاح');
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'خطأ غير معروف';
            toast.error('فشل الاستعادة: ' + msg);
        }
    };
    const handleDeleteSnapshot = async (snap) => {
        if (!window.confirm(`هل أنت متأكد من حذف اللقطة "${snap.name}" نهائياً؟`))
            return;
        try {
            await deleteCloudSnapshot(snap.id);
            toast.success('تم الحذف بنجاح');
            await loadSnapshots();
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'خطأ غير معروف';
            toast.error('فشل الحذف: ' + msg);
        }
    };
    const badgeColor = syncStatusType === 'active'
        ? 'text-emerald-400 bg-emerald-500/15'
        : syncStatusType === 'error'
            ? 'text-rose-400 bg-rose-500/15'
            : 'text-amber-400 bg-amber-500/15';
    return (_jsxs("div", { className: "space-y-5", children: [_jsx(PageIntro, { title: "\u0627\u0644\u0633\u062C\u0644", text: "\u0647\u0646\u0627 \u062A\u0631\u0649 \u0645\u0627 \u062A\u063A\u064A\u0651\u0631 \u0645\u0624\u062E\u0631\u0627\u064B\u060C \u0648\u064A\u0645\u0643\u0646\u0643 \u062D\u0641\u0638 \u0646\u0633\u062E\u0629 \u0645\u0646 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0644\u0644\u0631\u062C\u0648\u0639 \u0625\u0644\u064A\u0647\u0627 \u0644\u0627\u062D\u0642\u0627\u064B." }), _jsxs("div", { className: "rounded-2xl p-5 border-2 relative overflow-hidden space-y-4", style: {
                    background: 'linear-gradient(135deg, rgba(var(--primary-rgb), 0.08), rgba(168, 85, 247, 0.05))',
                    borderColor: 'rgba(var(--primary-rgb), 0.25)',
                }, children: [_jsxs("div", { className: "flex items-center gap-3.5 flex-wrap", children: [_jsx("div", { className: "w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg shrink-0", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: _jsx(Lightning, { size: 24, weight: "fill" }) }), _jsxs("div", { className: "flex-1 min-w-[200px]", children: [_jsxs("h4", { className: "text-base font-extrabold flex items-center gap-2 flex-wrap", children: [_jsx("span", { children: "\u0627\u0644\u062D\u0641\u0638 \u0639\u0644\u0649 \u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A" }), _jsxs("span", { className: `text-[11px] px-2.5 py-0.5 rounded-full font-bold ${badgeColor}`, children: ["\u25CF ", syncStatusText] })] }), _jsx("p", { className: "text-xs mt-0.5", style: { color: 'var(--text-light)' }, children: "\u0628\u0639\u062F \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644\u060C \u0623\u064A \u062A\u0639\u062F\u064A\u0644 \u064A\u064F\u062D\u0641\u0638 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B \u0648\u064A\u0638\u0647\u0631 \u0639\u0644\u0649 \u0627\u0644\u0623\u062C\u0647\u0632\u0629 \u0627\u0644\u0623\u062E\u0631\u0649." })] })] }), _jsxs("div", { className: "p-4 rounded-xl text-center border", style: { background: 'rgba(var(--primary-rgb), 0.08)', borderColor: 'var(--border)' }, children: [_jsxs("button", { type: "button", disabled: migrating || !isAuthenticated, onClick: handleMigrate, className: "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white disabled:opacity-50 cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(CloudArrowUp, { size: 17, weight: "bold" }), _jsx("span", { children: migrating ? 'جاري الرفع...' : 'رفع البيانات المحلية الحالية للسحابة' })] }), _jsx("p", { className: "text-[11px] mt-2", style: { color: 'var(--text-light)' }, children: "\u0627\u0633\u062A\u062E\u062F\u0645 \u0647\u0630\u0627 \u0627\u0644\u0632\u0631 \u0644\u0646\u0642\u0644 \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629 \u0645\u062D\u0644\u064A\u0627\u064B \u0625\u0644\u0649 Firebase" })] }), _jsxs("div", { className: "theme-card rounded-xl p-4 space-y-3", children: [_jsxs("h5", { className: "text-xs sm:text-sm font-extrabold flex items-center gap-1.5", children: [_jsx(Camera, { size: 16, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("span", { children: "\u0623\u062E\u0630 \u0644\u0642\u0637\u0629 (\u0646\u0633\u062E\u0629 \u0645\u0633\u0645\u0627\u0629) \u0644\u0644\u0631\u062C\u0648\u0639 \u0625\u0644\u064A\u0647\u0627 \u0644\u0627\u062D\u0642\u0627\u064B" })] }), _jsxs("div", { className: "flex gap-2.5 flex-wrap", children: [_jsx("input", { type: "text", value: snapshotName, onChange: (e) => setSnapshotName(e.target.value), placeholder: "\u0645\u062B\u0627\u0644: \u0646\u0633\u062E\u0629 \u0642\u0628\u0644 \u0627\u0644\u0635\u064A\u0627\u0646\u0629 \u0627\u0644\u0634\u0627\u0645\u0644\u0629...", className: "flex-1 min-w-[200px] px-3.5 py-2 rounded-xl text-sm theme-input" }), _jsxs("button", { type: "button", disabled: creatingSnapshot || !isAuthenticated, onClick: handleCreateSnapshot, className: "inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white disabled:opacity-50 cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(Camera, { size: 16, weight: "bold" }), _jsx("span", { children: creatingSnapshot ? 'جاري الحفظ...' : 'حفظ لقطة جديدة' })] })] })] }), _jsxs("div", { className: "space-y-2", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h4", { className: "text-xs sm:text-sm font-extrabold", children: "\uD83D\uDDC2\uFE0F \u0627\u0644\u0644\u0642\u0637\u0627\u062A \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629 (Snapshots)" }), _jsxs("button", { type: "button", onClick: loadSnapshots, disabled: !isAuthenticated || loadingSnapshots, className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border disabled:opacity-40 cursor-pointer", style: { borderColor: 'var(--primary)', color: 'var(--primary)' }, children: [_jsx(ArrowsClockwise, { size: 13 }), _jsx("span", { children: "\u062A\u062D\u062F\u064A\u062B" })] })] }), _jsx("div", { className: "theme-card rounded-xl overflow-hidden max-h-80 overflow-y-auto", children: !isAuthenticated ? (_jsx("div", { className: "p-6 text-center text-xs", style: { color: 'var(--text-light)' }, children: "\u0633\u062C\u0651\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0625\u0644\u0649 Firebase \u0644\u0639\u0631\u0636 \u0648\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0644\u0642\u0637\u0627\u062A \u0627\u0644\u0633\u062D\u0627\u0628\u064A\u0629." })) : loadingSnapshots ? (_jsx("div", { className: "p-6 text-center text-xs", style: { color: 'var(--text-light)' }, children: "\u062C\u0627\u0631\u064A \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0644\u0642\u0637\u0627\u062A..." })) : snapshotError ? (_jsx("div", { className: "p-5 text-center text-xs text-rose-400", children: snapshotError })) : snapshots.length === 0 ? (_jsx("div", { className: "p-6 text-center text-xs", style: { color: 'var(--text-light)' }, children: "\uD83D\uDCC2 \u0644\u0627 \u062A\u0648\u062C\u062F \u0644\u0642\u0637\u0627\u062A \u0645\u062D\u0641\u0648\u0638\u0629 \u062D\u0627\u0644\u064A\u0627\u064B." })) : (snapshots.map((snap) => (_jsxs("div", { className: "px-4 py-3 border-b last:border-b-0 flex items-center justify-between gap-3 flex-wrap", style: { borderColor: 'var(--border)' }, children: [_jsxs("div", { children: [_jsx("div", { className: "text-xs sm:text-sm font-bold", children: snap.name }), _jsxs("div", { className: "text-[11px] flex items-center gap-3 mt-0.5", style: { color: 'var(--text-light)' }, children: [_jsxs("span", { children: ["\uD83D\uDCC5 ", snap.date] }), _jsxs("span", { children: ["\uD83D\uDD2C ", snap.deviceCount, " \u062C\u0647\u0627\u0632"] })] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsxs("button", { type: "button", onClick: () => handleRestore(snap), className: "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer", children: [_jsx(DownloadSimple, { size: 14, weight: "bold" }), _jsx("span", { children: "\u0627\u0633\u062A\u0639\u0627\u062F\u0629" })] }), _jsxs("button", { type: "button", onClick: () => handleDeleteSnapshot(snap), className: "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 cursor-pointer", children: [_jsx(Trash, { size: 14, weight: "bold" }), _jsx("span", { children: "\u062D\u0630\u0641" })] })] })] }, snap.id)))) })] })] }), _jsxs("div", { className: "theme-card rounded-2xl overflow-hidden", children: [_jsxs("div", { className: "px-5 py-3.5 border-b flex items-center justify-between", style: { borderColor: 'var(--border)' }, children: [_jsxs("h3", { className: "text-sm sm:text-base font-extrabold flex items-center gap-2", children: [_jsx(ClockCounterClockwise, { size: 19, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("span", { children: "\u0633\u062C\u0644 \u0627\u0644\u0623\u062D\u062F\u0627\u062B" })] }), _jsxs("button", { type: "button", onClick: () => {
                                    if (window.confirm('مسح سجل الأحداث؟')) {
                                        clearHistory();
                                        toast.success('تم مسح سجل الأحداث');
                                    }
                                }, className: "inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 cursor-pointer", children: [_jsx(Trash, { size: 14, weight: "bold" }), _jsx("span", { children: "\u0645\u0633\u062D \u0627\u0644\u0633\u062C\u0644" })] })] }), _jsx("div", { className: "max-h-[520px] overflow-y-auto divide-y", style: { borderColor: 'var(--border)' }, children: history.length === 0 ? (_jsx("p", { className: "p-8 text-center text-xs sm:text-sm", style: { color: 'var(--text-light)' }, children: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0633\u062C\u0644 \u0623\u062D\u062F\u0627\u062B" })) : (history.map((h, i) => (_jsxs("div", { className: "px-4 py-3 flex items-center gap-3 border-b last:border-b-0", style: { borderColor: 'var(--border)' }, children: [_jsx("div", { className: "w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0", style: { background: 'rgba(var(--primary-rgb), 0.14)' }, children: h.icon || '📝' }), _jsxs("div", { className: "min-w-0 flex-1", children: [_jsx("div", { className: "text-xs sm:text-sm font-bold truncate", children: h.text }), _jsx("div", { className: "text-[11px]", style: { color: 'var(--text-light)' }, children: h.time })] })] }, `${h.ts}-${i}`)))) })] })] }));
}
