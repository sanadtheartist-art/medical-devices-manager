import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { CloudCheck, CloudSlash, SignIn, SignOut } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { signOutFirebase } from '../services/firebase';
import { useAppStore } from '../store/useAppStore';
import { THEME_META } from '../utils/devices';
import { CountUp } from './CountUp';
export function Header() {
    const facilityName = useAppStore((s) => s.facilityName);
    const logoUrl = useAppStore((s) => s.logoUrl);
    const deviceCount = useAppStore((s) => s.devices.length);
    const theme = useAppStore((s) => s.theme);
    const cycleTheme = useAppStore((s) => s.cycleTheme);
    const isAuthenticated = useAppStore((s) => s.isAuthenticated);
    const isLocalMode = useAppStore((s) => s.isLocalMode);
    const setLocalMode = useAppStore((s) => s.setLocalMode);
    const userEmail = useAppStore((s) => s.userEmail);
    const syncStatusText = useAppStore((s) => s.syncStatusText);
    const syncStatusType = useAppStore((s) => s.syncStatusType);
    const handleSignOut = async () => {
        try {
            await signOutFirebase();
            toast.info('تم تسجيل الخروج');
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'خطأ غير معروف';
            toast.error('تعذر تسجيل الخروج: ' + msg);
        }
    };
    const syncDotClass = syncStatusType === 'active'
        ? 'bg-emerald-400'
        : syncStatusType === 'error'
            ? 'bg-rose-400'
            : 'bg-amber-400';
    return (_jsxs("header", { className: "no-print relative overflow-hidden shadow-lg border-b border-white/10", style: { background: 'var(--header-gradient)' }, children: [_jsx("div", { className: "absolute inset-0 pointer-events-none opacity-30", style: {
                    background: 'radial-gradient(circle at 82% -20%, rgba(255,255,255,.35), transparent 22rem)',
                } }), _jsxs("div", { className: "relative max-w-7xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3 flex-wrap", children: [_jsxs("div", { className: "flex items-center gap-3 min-w-0", children: [_jsx("div", { className: "w-11 h-11 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center text-2xl shrink-0 overflow-hidden shadow-inner", children: logoUrl ? (_jsx("img", { src: logoUrl, alt: "\u0634\u0639\u0627\u0631 \u0627\u0644\u0645\u0646\u0634\u0623\u0629", className: "w-9 h-9 object-contain rounded-lg" })) : (_jsx("span", { children: "\uD83C\uDFE5" })) }), _jsxs("div", { className: "min-w-0 text-white", children: [_jsx("h1", { className: "text-base sm:text-lg font-black truncate leading-tight", children: facilityName }), _jsxs("div", { className: "text-xs text-white/85 truncate flex items-center gap-2", children: [_jsx("span", { children: "\u0633\u062C\u0651\u0644 \u0627\u0644\u0623\u062C\u0647\u0632\u0629\u060C \u0627\u0628\u062D\u062B \u0639\u0646\u0647\u0627\u060C \u0648\u062A\u0627\u0628\u0639 \u0635\u064A\u0627\u0646\u062A\u0647\u0627" }), _jsxs("span", { className: "hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/20 text-[11px] font-semibold", children: [_jsx("span", { className: `w-2 h-2 rounded-full ${syncDotClass}` }), syncStatusType === 'active'
                                                        ? 'يُحفظ تلقائياً'
                                                        : isLocalMode
                                                            ? 'على هذا الجهاز فقط'
                                                            : syncStatusType === 'error'
                                                                ? 'تعذّر الحفظ'
                                                                : syncStatusText] })] })] })] }), _jsxs("div", { className: "flex items-center gap-2.5 flex-wrap", children: [_jsxs("div", { className: "px-3.5 py-1.5 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 text-white text-center flex items-center gap-2", children: [_jsx(CountUp, { target: deviceCount, className: "text-lg font-black font-num leading-none" }), _jsx("span", { className: "text-[11px] text-white/85 font-semibold", children: "\u062C\u0647\u0627\u0632 \u0645\u0633\u062C\u0644" })] }), isAuthenticated && (_jsxs("div", { className: "flex items-center gap-2 bg-white/10 border border-white/15 rounded-xl px-2.5 py-1.5 text-white", children: [_jsx(CloudCheck, { size: 16, className: "text-emerald-300 shrink-0" }), _jsx("span", { className: "hidden sm:inline text-xs max-w-[140px] truncate", children: userEmail }), _jsxs("button", { type: "button", onClick: handleSignOut, className: "inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 transition cursor-pointer", title: "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062E\u0631\u0648\u062C", children: [_jsx(SignOut, { size: 14 }), _jsx("span", { children: "\u062E\u0631\u0648\u062C" })] })] })), !isAuthenticated && isLocalMode && (_jsxs("button", { type: "button", onClick: () => setLocalMode(false), className: "inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-300/30 text-amber-100 hover:bg-amber-500/30 transition cursor-pointer", title: "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0644\u0644\u0645\u0632\u0627\u0645\u0646\u0629 \u0627\u0644\u0633\u062D\u0627\u0628\u064A\u0629", children: [_jsx(CloudSlash, { size: 15 }), _jsx("span", { className: "hidden sm:inline", children: "\u0628\u062F\u0648\u0646 \u062D\u0633\u0627\u0628" }), _jsx(SignIn, { size: 14 })] })), _jsx("button", { type: "button", onClick: cycleTheme, title: `تغيير المظهر (${THEME_META[theme].label})`, className: "w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center text-lg transition cursor-pointer", children: THEME_META[theme].icon })] })] })] }));
}
