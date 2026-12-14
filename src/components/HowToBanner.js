import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { X } from '@phosphor-icons/react';
import { useAppStore } from '../store/useAppStore';
const DISMISS_KEY = 'mdm-howto-dismissed';
const STEPS = [
    {
        tab: 'input',
        title: 'أضف الجهاز',
        text: 'اكتب القسم، اسم الجهاز، وهل يعمل. ثم اضغط حفظ.',
    },
    {
        tab: 'view',
        title: 'ابحث عنه لاحقاً',
        text: 'من صفحة الأجهزة ابحث بالاسم أو القسم وعدّل ما تريد.',
    },
    {
        tab: 'maintenance',
        title: 'تابع الصيانة',
        text: 'إذا تعطّل جهاز أو اقترب موعد صيانته، سجّل ذلك هنا.',
    },
];
export function HowToBanner() {
    const setActiveTab = useAppStore((s) => s.setActiveTab);
    const [visible, setVisible] = useState(() => {
        try {
            return localStorage.getItem(DISMISS_KEY) !== '1';
        }
        catch {
            return true;
        }
    });
    if (!visible)
        return null;
    const dismiss = () => {
        try {
            localStorage.setItem(DISMISS_KEY, '1');
        }
        catch {
            // ignore
        }
        setVisible(false);
    };
    return (_jsxs("section", { className: "howto-card no-print", "aria-label": "\u0643\u064A\u0641 \u062A\u0633\u062A\u062E\u062F\u0645 \u0627\u0644\u0646\u0638\u0627\u0645", children: [_jsxs("div", { className: "flex items-start justify-between gap-3 mb-3", children: [_jsxs("div", { children: [_jsx("p", { className: "howto-kicker", children: "\u0627\u0628\u062F\u0623 \u0645\u0646 \u0647\u0646\u0627" }), _jsx("h2", { className: "text-lg font-extrabold leading-snug", children: "\u062B\u0644\u0627\u062B \u062E\u0637\u0648\u0627\u062A\u060C \u0648\u0647\u0630\u0627 \u0643\u0644 \u0645\u0627 \u062A\u062D\u062A\u0627\u062C\u0647" })] }), _jsxs("button", { type: "button", onClick: dismiss, className: "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer shrink-0", style: { color: 'var(--text-light)' }, children: [_jsx("span", { children: "\u0625\u062E\u0641\u0627\u0621" }), _jsx(X, { size: 14 })] })] }), _jsx("ol", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: STEPS.map((step, index) => (_jsx("li", { children: _jsxs("button", { type: "button", onClick: () => {
                            setActiveTab(step.tab);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                        }, className: "howto-step w-full text-right cursor-pointer", children: [_jsx("span", { className: "howto-num", children: index + 1 }), _jsxs("span", { children: [_jsx("span", { className: "block text-sm font-extrabold", children: step.title }), _jsx("span", { className: "block text-xs mt-1 leading-relaxed", style: { color: 'var(--text-light)' }, children: step.text })] })] }) }, step.tab))) })] }));
}
