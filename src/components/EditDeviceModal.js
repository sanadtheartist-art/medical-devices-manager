import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CaretLeft, CaretRight, CopySimple, FloppyDisk, PencilSimple, Wrench, X, } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAppStore } from '../store/useAppStore';
import { DevicePhotosField } from './DevicePhotosField';
export function EditDeviceModal() {
    const editingDeviceIndex = useAppStore((s) => s.editingDeviceIndex);
    const editingDeviceRefs = useAppStore((s) => s.editingDeviceRefs);
    const duplicateSourceIndex = useAppStore((s) => s.duplicateSourceIndex);
    const devices = useAppStore((s) => s.devices);
    const setEditingDeviceIndex = useAppStore((s) => s.setEditingDeviceIndex);
    const setDuplicateSourceIndex = useAppStore((s) => s.setDuplicateSourceIndex);
    const isDuplicate = editingDeviceIndex === null && duplicateSourceIndex !== null;
    const activeIndex = editingDeviceIndex ?? duplicateSourceIndex;
    useEffect(() => {
        if (activeIndex === null)
            return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                setEditingDeviceIndex(null);
                setDuplicateSourceIndex(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [activeIndex, setEditingDeviceIndex, setDuplicateSourceIndex]);
    if (activeIndex === null || !devices[activeIndex])
        return null;
    const initialDevice = isDuplicate
        ? { ...devices[activeIndex], serialNumber: '', photos: [] }
        : { ...devices[activeIndex], photos: [...(devices[activeIndex].photos || [])] };
    const navList = !isDuplicate
        ? editingDeviceRefs && editingDeviceRefs.length > 0
            ? editingDeviceRefs
            : devices
        : [];
    const currentRef = devices[activeIndex];
    const rawNavPos = navList.indexOf(currentRef);
    const navPos = rawNavPos >= 0 ? rawNavPos : 0;
    return (_jsx(EditDeviceModalInner, { index: activeIndex, isDuplicate: isDuplicate, initialDevice: initialDevice, navList: navList, navPos: navPos, onNavigate: (targetPos) => {
            const targetRef = navList[targetPos];
            if (!targetRef)
                return;
            const nextAbsIdx = useAppStore.getState().devices.indexOf(targetRef);
            if (nextAbsIdx !== -1) {
                setEditingDeviceIndex(nextAbsIdx);
            }
        }, onClose: () => {
            setEditingDeviceIndex(null);
            setDuplicateSourceIndex(null);
        } }, `${isDuplicate ? 'dup' : 'edit'}-${activeIndex}`));
}
function isDeviceEqual(a, b) {
    const aPhotos = a.photos || [];
    const bPhotos = b.photos || [];
    return (a.department === b.department &&
        a.deviceName === b.deviceName &&
        a.brand === b.brand &&
        a.model === b.model &&
        a.serialNumber === b.serialNumber &&
        a.originCountry === b.originCountry &&
        a.supplyDate === b.supplyDate &&
        a.maintenanceContract === b.maintenanceContract &&
        a.condition === b.condition &&
        a.notes === b.notes &&
        aPhotos.length === bPhotos.length &&
        aPhotos.every((p, i) => p === bPhotos[i]));
}
function EditDeviceModalInner({ index, isDuplicate, initialDevice, navList, navPos, onNavigate, onClose, }) {
    const fieldNames = useAppStore((s) => s.fieldNames);
    const updateDevice = useAppStore((s) => s.updateDevice);
    const addDevice = useAppStore((s) => s.addDevice);
    const setEditingDeviceIndex = useAppStore((s) => s.setEditingDeviceIndex);
    const setMaintenanceDeviceIndex = useAppStore((s) => s.setMaintenanceDeviceIndex);
    const [form, setForm] = useState(() => ({ ...initialDevice }));
    const isDirty = useMemo(() => !isDeviceEqual(form, initialDevice), [form, initialDevice]);
    const hasPrev = !isDuplicate && navPos > 0;
    const hasNext = !isDuplicate && navPos >= 0 && navPos < navList.length - 1;
    const setField = (key, value) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };
    const tryNavigate = useCallback((targetPos) => {
        if (targetPos < 0 || targetPos >= navList.length || targetPos === navPos)
            return;
        if (isDirty && !window.confirm('لديك تعديلات غير محفوظة. هل تريد تجاهلها والانتقال؟')) {
            return;
        }
        onNavigate(targetPos);
    }, [navList.length, navPos, isDirty, onNavigate]);
    useEffect(() => {
        if (isDuplicate || navList.length <= 1)
            return;
        const onKeyDown = (e) => {
            if (!e.altKey)
                return;
            if (e.key === 'ArrowRight' && hasPrev) {
                e.preventDefault();
                tryNavigate(navPos - 1);
            }
            else if (e.key === 'ArrowLeft' && hasNext) {
                e.preventDefault();
                tryNavigate(navPos + 1);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isDuplicate, navList.length, hasPrev, hasNext, navPos, tryNavigate]);
    const buildPayload = () => {
        if (!form.department.trim() || !form.deviceName.trim() || !form.condition.trim()) {
            toast.error('يرجى ملء الحقول المطلوبة');
            return null;
        }
        return {
            ...form,
            maintenanceContract: form.maintenanceContract.trim() || 'لا يوجد',
            notes: form.notes.trim() || '-',
        };
    };
    const handleSave = (e) => {
        e.preventDefault();
        const payload = buildPayload();
        if (!payload)
            return;
        if (isDuplicate) {
            addDevice(payload);
            toast.success('تمت إضافة النسخة المكررة بنجاح');
        }
        else {
            updateDevice(index, payload);
            toast.success('تم تحديث بيانات الجهاز');
        }
        onClose();
    };
    const handleSaveAndNext = () => {
        const payload = buildPayload();
        if (!payload)
            return;
        const nextRef = hasNext ? navList[navPos + 1] : null;
        updateDevice(index, payload);
        toast.success('تم الحفظ والانتقال للجهاز التالي');
        if (nextRef) {
            const nextAbsIdx = useAppStore.getState().devices.indexOf(nextRef);
            if (nextAbsIdx !== -1) {
                setEditingDeviceIndex(nextAbsIdx);
                return;
            }
        }
        onClose();
    };
    return (_jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm", onClick: (e) => {
            if (e.target === e.currentTarget)
                onClose();
        }, children: _jsxs("div", { className: "w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden max-h-[92vh] flex flex-col", style: { background: 'var(--card)', borderColor: 'var(--border)' }, children: [_jsxs("div", { className: "px-5 py-3.5 border-b flex items-center justify-between gap-2 flex-wrap", style: { borderColor: 'var(--border)' }, children: [_jsx("h3", { className: "text-base font-extrabold flex items-center gap-2", children: isDuplicate ? (_jsxs(_Fragment, { children: [_jsx(CopySimple, { size: 18, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("span", { children: "\u062A\u0643\u0631\u0627\u0631 \u062C\u0647\u0627\u0632 \u0648\u0625\u0636\u0627\u0641\u0629 \u0648\u062D\u062F\u0629 \u062C\u062F\u064A\u062F\u0629" })] })) : (_jsxs(_Fragment, { children: [_jsx(PencilSimple, { size: 18, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("span", { children: "\u062A\u0639\u062F\u064A\u0644 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062C\u0647\u0627\u0632" })] })) }), _jsxs("div", { className: "flex items-center gap-2", children: [!isDuplicate && (_jsxs("button", { type: "button", onClick: () => {
                                        if (isDirty && !window.confirm('لديك تعديلات غير محفوظة. هل تريد الانتقال لسجل الصيانة بدون حفظ التعديل الحالي؟')) {
                                            return;
                                        }
                                        onClose();
                                        setMaintenanceDeviceIndex(index);
                                    }, className: "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 transition cursor-pointer", title: "\u0641\u062A\u062D \u0633\u062C\u0644 \u0627\u0644\u0635\u064A\u0627\u0646\u0629 \u0648\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0641\u0646\u064A \u0644\u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632", children: [_jsx(Wrench, { size: 14, weight: "bold" }), _jsx("span", { children: "\u0633\u062C\u0644 \u0627\u0644\u0635\u064A\u0627\u0646\u0629" })] })), _jsx("button", { type: "button", onClick: onClose, className: "w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 transition cursor-pointer", children: _jsx(X, { size: 18 }) })] })] }), !isDuplicate && navList.length > 1 && (_jsxs("div", { className: "px-5 py-2.5 border-b flex items-center justify-between gap-2 flex-wrap", style: {
                        background: 'rgba(var(--primary-rgb), 0.06)',
                        borderColor: 'var(--border)',
                    }, children: [_jsxs("div", { className: "flex items-center gap-1.5", children: [_jsxs("button", { type: "button", disabled: !hasPrev, onClick: () => tryNavigate(navPos - 1), title: "\u0627\u0644\u062C\u0647\u0627\u0632 \u0627\u0644\u0633\u0627\u0628\u0642 (Alt + \u2192)", className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition disabled:opacity-35 cursor-pointer", style: { borderColor: 'var(--border)', background: 'var(--card)' }, children: [_jsx(CaretRight, { size: 14, weight: "bold" }), _jsx("span", { children: "\u0627\u0644\u0633\u0627\u0628\u0642" })] }), _jsxs("span", { className: "px-2.5 py-1 rounded-lg text-xs font-extrabold font-num", style: { background: 'rgba(var(--primary-rgb), 0.16)', color: 'var(--primary)' }, children: [navPos + 1, " / ", navList.length] }), _jsxs("button", { type: "button", disabled: !hasNext, onClick: () => tryNavigate(navPos + 1), title: "\u0627\u0644\u062C\u0647\u0627\u0632 \u0627\u0644\u062A\u0627\u0644\u064A (Alt + \u2190)", className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition disabled:opacity-35 cursor-pointer", style: { borderColor: 'var(--border)', background: 'var(--card)' }, children: [_jsx("span", { children: "\u0627\u0644\u062A\u0627\u0644\u064A" }), _jsx(CaretLeft, { size: 14, weight: "bold" })] })] }), _jsx("select", { value: navPos, onChange: (e) => tryNavigate(Number(e.target.value)), "aria-label": "\u0627\u0644\u0627\u0646\u062A\u0642\u0627\u0644 \u0627\u0644\u0633\u0631\u064A\u0639 \u0625\u0644\u0649 \u062C\u0647\u0627\u0632", className: "px-2.5 py-1 rounded-lg text-xs theme-input max-w-[230px]", children: navList.map((d, i) => (_jsxs("option", { value: i, children: [i + 1, ". ", d.deviceName || 'بدون اسم', " \u2014 ", d.department || '-'] }, `${d.serialNumber}-${d.deviceName}-${i}`))) })] })), _jsxs("form", { onSubmit: handleSave, className: "p-5 overflow-y-auto space-y-4", children: [_jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3.5", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: fieldNames.department }), _jsx("input", { list: "dept-list", value: form.department, onChange: (e) => setField('department', e.target.value), required: true, className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: fieldNames.deviceName }), _jsx("input", { list: "device-name-list", value: form.deviceName, onChange: (e) => setField('deviceName', e.target.value), required: true, className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: fieldNames.brand }), _jsx("input", { list: "brand-list", value: form.brand, onChange: (e) => setField('brand', e.target.value), className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: fieldNames.model }), _jsx("input", { list: "model-list", value: form.model, onChange: (e) => setField('model', e.target.value), className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsxs("label", { className: "block text-xs font-bold mb-1", children: [fieldNames.serialNumber, isDuplicate && (_jsx("span", { className: "text-[11px] font-semibold mr-1.5", style: { color: 'var(--primary)' }, children: "(\u0623\u062F\u062E\u0644 \u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u062C\u062F\u064A\u062F)" }))] }), _jsx("input", { autoFocus: isDuplicate, value: form.serialNumber, onChange: (e) => setField('serialNumber', e.target.value), placeholder: isDuplicate ? 'أدخل Serial Number للوحدة الجديدة' : '', className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: fieldNames.originCountry }), _jsx("input", { list: "country-list", value: form.originCountry, onChange: (e) => setField('originCountry', e.target.value), className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: fieldNames.supplyDate }), _jsx("input", { type: "number", min: 1980, max: 2035, value: form.supplyDate, onChange: (e) => setField('supplyDate', e.target.value), className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: fieldNames.maintenanceContract }), _jsx("input", { list: "contract-list", value: form.maintenanceContract, onChange: (e) => setField('maintenanceContract', e.target.value), className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { className: "sm:col-span-2", children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: fieldNames.condition }), _jsx("input", { list: "condition-list", value: form.condition, onChange: (e) => setField('condition', e.target.value), placeholder: "\u0627\u0643\u062A\u0628 \u0623\u0648 \u0627\u062E\u062A\u0631 \u0627\u0644\u062D\u0627\u0644\u0629...", required: true, className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { className: "sm:col-span-2", children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: fieldNames.notes }), _jsx("textarea", { rows: 2, value: form.notes, onChange: (e) => setField('notes', e.target.value), className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsx("div", { className: "sm:col-span-2", children: _jsx(DevicePhotosField, { photos: form.photos || [], onChange: (photos) => setForm((prev) => ({ ...prev, photos })), title: form.deviceName }) })] }), _jsxs("div", { className: "pt-3 border-t flex items-center justify-between gap-2.5 flex-wrap", style: { borderColor: 'var(--border)' }, children: [_jsx("div", { className: "text-[11px]", style: { color: 'var(--text-light)' }, children: isDirty ? '● توجد تعديلات غير محفوظة' : '' }), _jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsx("button", { type: "button", onClick: onClose, className: "px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer", style: { borderColor: 'var(--border)', color: 'var(--text-light)' }, children: "\u0625\u0644\u063A\u0627\u0621" }), !isDuplicate && hasNext && (_jsxs("button", { type: "button", onClick: handleSaveAndNext, className: "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition hover:opacity-90 cursor-pointer", style: { borderColor: 'var(--primary)', color: 'var(--primary)' }, children: [_jsx(FloppyDisk, { size: 15, weight: "bold" }), _jsx("span", { children: "\u062D\u0641\u0638 \u0648\u0627\u0644\u062A\u0627\u0644\u064A" }), _jsx(CaretLeft, { size: 13, weight: "bold" })] })), _jsxs("button", { type: "submit", className: "inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(FloppyDisk, { size: 16, weight: "bold" }), _jsx("span", { children: isDuplicate ? 'إضافة النسخة' : 'حفظ التعديلات' })] })] })] })] })] }) }));
}
