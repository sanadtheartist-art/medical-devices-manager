import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ChartBar, ClockCounterClockwise, DotsThree, Export, FileText, Gear, ListDashes, Plus, PlusCircle, Tag, Wrench, } from '@phosphor-icons/react';
import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
const TABS = [
    { id: 'view', label: 'الأجهزة', hint: 'ابحث عن جهاز أو عدّل بياناته', icon: _jsx(ListDashes, { size: 18, weight: "duotone" }), daily: true },
    { id: 'input', label: 'إضافة جهاز', hint: 'سجّل جهازاً جديداً', icon: _jsx(PlusCircle, { size: 18, weight: "duotone" }), daily: true },
    { id: 'maintenance', label: 'الصيانة', hint: 'الأجهزة التي تحتاج متابعة', icon: _jsx(Wrench, { size: 18, weight: "duotone" }), daily: true },
    { id: 'contracts', label: 'العقود', hint: 'اتفاقيات الصيانة مع الشركات', icon: _jsx(FileText, { size: 18, weight: "duotone" }), daily: false },
    { id: 'stats', label: 'الملخص', hint: 'كم جهازاً يعمل وكم يحتاج انتباهاً', icon: _jsx(ChartBar, { size: 18, weight: "duotone" }), daily: false },
    { id: 'export', label: 'تنزيل', hint: 'احفظ القائمة كملف إكسل أو PDF', icon: _jsx(Export, { size: 18, weight: "duotone" }), daily: false },
    { id: 'labels', label: 'ملصقات', hint: 'اطبع بطاقة صغيرة لكل جهاز', icon: _jsx(Tag, { size: 18, weight: "duotone" }), daily: false },
    { id: 'history', label: 'السجل', hint: 'ما الذي تغيّر، والنسخ المحفوظة', icon: _jsx(ClockCounterClockwise, { size: 18, weight: "duotone" }), daily: false },
    { id: 'settings', label: 'الإعدادات', hint: 'اسم المستشفى والطباعة', icon: _jsx(Gear, { size: 18, weight: "duotone" }), daily: false },
];
export function TabsNav() {
    const activeTab = useAppStore((s) => s.activeTab);
    const setActiveTab = useAppStore((s) => s.setActiveTab);
    const daily = TABS.filter((tab) => tab.daily);
    const extra = TABS.filter((tab) => !tab.daily);
    return (_jsx("nav", { className: "no-print hidden md:block border-b backdrop-blur-xl", style: {
            background: 'var(--glass-bg)',
            borderColor: 'var(--border)',
        }, children: _jsxs("div", { className: "max-w-7xl mx-auto px-3 py-2 flex items-center gap-1.5 overflow-x-auto", children: [_jsx("span", { className: "text-[11px] font-extrabold px-1 shrink-0", style: { color: 'var(--text-lighter)' }, children: "\u064A\u0648\u0645\u064A" }), daily.map((tab) => (_jsx(TabButton, { tab: tab, active: activeTab === tab.id, onSelect: setActiveTab }, tab.id))), _jsx("span", { className: "w-px h-6 mx-1 shrink-0", style: { background: 'var(--border)' } }), _jsx("span", { className: "text-[11px] font-extrabold px-1 shrink-0", style: { color: 'var(--text-lighter)' }, children: "\u0623\u062F\u0648\u0627\u062A" }), extra.map((tab) => (_jsx(TabButton, { tab: tab, active: activeTab === tab.id, onSelect: setActiveTab }, tab.id)))] }) }));
}
function TabButton({ tab, active, onSelect, }) {
    return (_jsxs("button", { type: "button", title: tab.hint, onClick: () => onSelect(tab.id), className: "flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition cursor-pointer", style: active
            ? {
                background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))',
                color: '#fff',
                boxShadow: '0 4px 14px rgba(var(--primary-rgb), 0.35)',
            }
            : {
                color: 'var(--text-light)',
                background: 'transparent',
            }, children: [tab.icon, _jsx("span", { children: tab.label })] }));
}
export function MobileBottomNav() {
    const activeTab = useAppStore((s) => s.activeTab);
    const setActiveTab = useAppStore((s) => s.setActiveTab);
    const [moreOpen, setMoreOpen] = useState(false);
    const daily = TABS.filter((tab) => tab.daily);
    const extra = TABS.filter((tab) => !tab.daily);
    const moreActive = extra.some((tab) => tab.id === activeTab);
    const go = (id) => {
        setMoreOpen(false);
        setActiveTab(id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    return (_jsxs(_Fragment, { children: [activeTab !== 'input' && (_jsx("button", { type: "button", onClick: () => go('input'), title: "\u0625\u0636\u0627\u0641\u0629 \u062C\u0647\u0627\u0632 \u062C\u062F\u064A\u062F", className: "no-print md:hidden fixed bottom-20 left-4 z-30 w-14 h-14 rounded-full text-white shadow-xl flex items-center justify-center transition hover:scale-105 cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: _jsx(Plus, { size: 24, weight: "bold" }) })), moreOpen && (_jsx("div", { className: "no-print md:hidden fixed inset-0 z-30", onClick: () => setMoreOpen(false), children: _jsxs("div", { className: "absolute bottom-[4.6rem] inset-x-3 rounded-2xl border p-3 shadow-2xl", style: { background: 'var(--card)', borderColor: 'var(--border)' }, onClick: (e) => e.stopPropagation(), children: [_jsx("p", { className: "text-xs font-extrabold mb-2 px-1", style: { color: 'var(--text-light)' }, children: "\u0623\u062F\u0648\u0627\u062A \u0625\u0636\u0627\u0641\u064A\u0629" }), _jsx("div", { className: "grid grid-cols-2 gap-2", children: extra.map((tab) => {
                                const active = activeTab === tab.id;
                                return (_jsxs("button", { type: "button", onClick: () => go(tab.id), className: "flex items-center gap-2 px-3 py-3 rounded-xl text-sm font-bold text-right cursor-pointer", style: {
                                        color: active ? 'var(--primary)' : 'var(--text)',
                                        background: active ? 'rgba(var(--primary-rgb), 0.12)' : 'var(--bg)',
                                    }, children: [tab.icon, _jsxs("span", { children: [_jsx("span", { className: "block", children: tab.label }), _jsx("span", { className: "block text-[11px] font-semibold mt-0.5", style: { color: 'var(--text-light)' }, children: tab.hint })] })] }, tab.id));
                            }) })] }) })), _jsxs("nav", { className: "no-print md:hidden fixed bottom-0 inset-x-0 z-30 border-t backdrop-blur-lg grid grid-cols-4 gap-1 py-1.5 px-2", style: {
                    background: 'var(--glass-bg)',
                    borderColor: 'var(--border)',
                }, children: [daily.map((tab) => {
                        const active = activeTab === tab.id;
                        return (_jsxs("button", { type: "button", onClick: () => go(tab.id), className: "flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer", style: {
                                color: active ? 'var(--primary)' : 'var(--text-light)',
                                background: active ? 'rgba(var(--primary-rgb), 0.12)' : 'transparent',
                            }, children: [tab.icon, _jsx("span", { children: tab.label })] }, tab.id));
                    }), _jsxs("button", { type: "button", onClick: () => setMoreOpen((open) => !open), className: "flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer", style: {
                            color: moreActive || moreOpen ? 'var(--primary)' : 'var(--text-light)',
                            background: moreActive || moreOpen ? 'rgba(var(--primary-rgb), 0.12)' : 'transparent',
                        }, children: [_jsx(DotsThree, { size: 18, weight: "bold" }), _jsx("span", { children: "\u0627\u0644\u0645\u0632\u064A\u062F" })] })] })] }));
}
