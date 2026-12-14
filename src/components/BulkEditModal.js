import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Checks, FloppyDisk, X } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAppStore } from '../store/useAppStore';
const BULK_FIELDS = [
    { key: 'department', labelKey: 'department', listId: 'dept-list', placeholder: 'القسم الجديد...' },
    { key: 'condition', labelKey: 'condition', listId: 'condition-list', placeholder: 'الحالة الفنية الجديدة...' },
    { key: 'maintenanceContract', labelKey: 'maintenanceContract', listId: 'contract-list', placeholder: 'عقد الصيانة الجديد...' },
    { key: 'originCountry', labelKey: 'originCountry', listId: 'country-list', placeholder: 'بلد المنشأ الجديد...' },
    { key: 'supplyDate', labelKey: 'supplyDate', type: 'number', placeholder: 'مثال: 2024' },
    { key: 'brand', labelKey: 'brand', listId: 'brand-list', placeholder: 'الماركة الجديدة...' },
    { key: 'notes', labelKey: 'notes', placeholder: 'ملاحظات موحدة...' },
];
export function BulkEditModal({ selectedIndices, onClose, onSuccess }) {
    const fieldNames = useAppStore((s) => s.fieldNames);
    const bulkUpdateDevices = useAppStore((s) => s.bulkUpdateDevices);
    const [enabledFields, setEnabledFields] = useState({});
    const [values, setValues] = useState({});
    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.key === 'Escape')
                onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [onClose]);
    const toggleField = (key) => {
        setEnabledFields((prev) => ({ ...prev, [key]: !prev[key] }));
    };
    const setVal = (key, val) => {
        setValues((prev) => ({ ...prev, [key]: val }));
        setEnabledFields((prev) => ({ ...prev, [key]: true }));
    };
    const handleSubmit = (e) => {
        e.preventDefault();
        const patch = {};
        let hasAny = false;
        for (const f of BULK_FIELDS) {
            if (enabledFields[f.key]) {
                patch[f.key] = (values[f.key] || '').trim();
                hasAny = true;
            }
        }
        if (!hasAny) {
            toast.error('اختر حقلاً واحداً على الأقل للتعديل الجماعي');
            return;
        }
        bulkUpdateDevices(selectedIndices, patch);
        toast.success(`تم تحديث ${selectedIndices.length} جهاز بنجاح`);
        onSuccess();
        onClose();
    };
    return (_jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm", onClick: (e) => {
            if (e.target === e.currentTarget)
                onClose();
        }, children: _jsxs("div", { className: "w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden max-h-[92vh] flex flex-col", style: { background: 'var(--card)', borderColor: 'var(--border)' }, children: [_jsxs("div", { className: "px-5 py-4 border-b flex items-center justify-between", style: { borderColor: 'var(--border)' }, children: [_jsxs("h3", { className: "text-base font-extrabold flex items-center gap-2", children: [_jsx(Checks, { size: 20, className: "text-[var(--primary)]", weight: "duotone" }), _jsxs("span", { children: ["\u062A\u0639\u062F\u064A\u0644 \u062C\u0645\u0627\u0639\u064A (", selectedIndices.length, " \u062C\u0647\u0627\u0632 \u0645\u062D\u062F\u062F)"] })] }), _jsx("button", { type: "button", onClick: onClose, className: "w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 transition cursor-pointer", children: _jsx(X, { size: 18 }) })] }), _jsxs("form", { onSubmit: handleSubmit, className: "p-5 overflow-y-auto space-y-3.5", children: [_jsx("p", { className: "text-xs", style: { color: 'var(--text-light)' }, children: "\u062D\u062F\u0651\u062F \u0627\u0644\u062D\u0642\u0648\u0644 \u0627\u0644\u062A\u064A \u062A\u0631\u064A\u062F \u062A\u0639\u062F\u064A\u0644\u0647\u0627 \u0641\u0642\u0637 \u2014 \u0633\u062A\u0628\u0642\u0649 \u0628\u0627\u0642\u064A \u0628\u064A\u0627\u0646\u0627\u062A \u0643\u0644 \u062C\u0647\u0627\u0632 \u0643\u0645\u0627 \u0647\u064A." }), _jsx("div", { className: "space-y-3", children: BULK_FIELDS.map((f) => {
                                const checked = !!enabledFields[f.key];
                                return (_jsxs("div", { className: "p-3 rounded-xl border transition", style: {
                                        borderColor: checked ? 'var(--primary)' : 'var(--border)',
                                        background: checked ? 'rgba(var(--primary-rgb), 0.06)' : 'transparent',
                                    }, children: [_jsxs("label", { className: "flex items-center gap-2 text-xs font-bold mb-1.5 cursor-pointer", children: [_jsx("input", { type: "checkbox", checked: checked, onChange: () => toggleField(f.key), style: { accentColor: 'var(--primary)' } }), _jsx("span", { children: fieldNames[f.labelKey] })] }), _jsx("input", { type: f.type || 'text', list: f.listId, value: values[f.key] || '', onChange: (e) => setVal(f.key, e.target.value), placeholder: f.placeholder, className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }, f.key));
                            }) }), _jsxs("div", { className: "pt-3 border-t flex items-center justify-end gap-2.5", style: { borderColor: 'var(--border)' }, children: [_jsx("button", { type: "button", onClick: onClose, className: "px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer", style: { borderColor: 'var(--border)', color: 'var(--text-light)' }, children: "\u0625\u0644\u063A\u0627\u0621" }), _jsxs("button", { type: "submit", className: "inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(FloppyDisk, { size: 16, weight: "bold" }), _jsxs("span", { children: ["\u062A\u0637\u0628\u064A\u0642 \u0639\u0644\u0649 ", selectedIndices.length, " \u062C\u0647\u0627\u0632"] })] })] })] })] }) }));
}
