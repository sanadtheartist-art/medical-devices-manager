import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { LockKey, SignIn, WifiSlash } from '@phosphor-icons/react';
import { getAuthErrorMessage, signInFirebase } from '../services/firebase';
import { useAppStore } from '../store/useAppStore';
export function AuthGate() {
    const isAuthenticated = useAppStore((s) => s.isAuthenticated);
    const isLocalMode = useAppStore((s) => s.isLocalMode);
    const authChecking = useAppStore((s) => s.authChecking);
    const setLocalMode = useAppStore((s) => s.setLocalMode);
    const [email, setEmail] = useState('sanad@admin.com');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    if (isAuthenticated || isLocalMode)
        return null;
    if (authChecking) {
        return (_jsx("section", { className: "fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-950/90 backdrop-blur-md", "aria-busy": "true", children: _jsxs("div", { className: "rounded-2xl px-8 py-6 border shadow-2xl flex flex-col items-center gap-3", style: { background: 'var(--glass-bg)', borderColor: 'var(--border)' }, children: [_jsx("div", { className: "w-8 h-8 rounded-full border-3 border-white/20 border-t-[var(--primary)] animate-spin" }), _jsx("p", { className: "text-sm font-bold", style: { color: 'var(--text)' }, children: "\u062C\u0627\u0631\u064A \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u062C\u0644\u0633\u0629..." })] }) }));
    }
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await signInFirebase(email, password);
            setPassword('');
        }
        catch (err) {
            const code = err?.code;
            setError(getAuthErrorMessage(code));
        }
        finally {
            setLoading(false);
        }
    };
    return (_jsx("section", { className: "fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-950/90 backdrop-blur-md", role: "dialog", "aria-modal": "true", "aria-labelledby": "firebaseAuthTitle", children: _jsxs("form", { onSubmit: handleSubmit, className: "w-full max-w-md rounded-2xl p-7 border shadow-2xl", style: {
                background: 'var(--glass-bg)',
                borderColor: 'var(--border)',
            }, children: [_jsxs("div", { className: "flex items-center gap-3 mb-2", children: [_jsx("div", { className: "w-10 h-10 rounded-xl flex items-center justify-center text-white", style: { background: 'var(--header-gradient)' }, children: _jsx(LockKey, { size: 22, weight: "duotone" }) }), _jsx("h2", { id: "firebaseAuthTitle", className: "text-xl font-extrabold", style: { color: 'var(--text)' }, children: "\u0623\u0647\u0644\u0627\u064B \u0628\u0643" })] }), _jsx("p", { className: "text-sm leading-relaxed mb-5", style: { color: 'var(--text-light)' }, children: "\u0627\u0643\u062A\u0628 \u0627\u0644\u0628\u0631\u064A\u062F \u0648\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062A\u064A \u0623\u0639\u0637\u0627\u0647\u0627 \u0644\u0643 \u0645\u0633\u0624\u0648\u0644 \u0627\u0644\u0646\u0638\u0627\u0645. \u0628\u0639\u062F\u0647\u0627 \u062A\u0638\u0647\u0631 \u0623\u062C\u0647\u0632\u0629 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0648\u064A\u0645\u0643\u0646\u0643 \u062A\u0639\u062F\u064A\u0644\u0647\u0627\u060C \u0648\u062A\u064F\u062D\u0641\u0638 \u0627\u0644\u062A\u063A\u064A\u064A\u0631\u0627\u062A \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B." }), _jsxs("div", { className: "mb-4", children: [_jsx("label", { htmlFor: "firebaseAuthEmail", className: "block text-xs font-bold mb-1.5", style: { color: 'var(--text)' }, children: "\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A" }), _jsx("input", { id: "firebaseAuthEmail", type: "email", value: email, onChange: (e) => setEmail(e.target.value), autoComplete: "username", required: true, className: "w-full px-3.5 py-2.5 rounded-xl text-sm theme-input" })] }), _jsxs("div", { className: "mb-5", children: [_jsx("label", { htmlFor: "firebaseAuthPassword", className: "block text-xs font-bold mb-1.5", style: { color: 'var(--text)' }, children: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631" }), _jsx("input", { id: "firebaseAuthPassword", type: "password", value: password, onChange: (e) => setPassword(e.target.value), autoComplete: "current-password", required: true, placeholder: "\u2022\u2022\u2022\u2022\u2022\u2022", className: "w-full px-3.5 py-2.5 rounded-xl text-sm theme-input" }), _jsx("small", { className: "block mt-1.5 text-xs leading-relaxed", style: { color: 'var(--text-light)' }, children: "\u0625\u0646 \u0646\u0633\u064A\u062A\u0647\u0627\u060C \u0627\u0633\u0623\u0644 \u0645\u0633\u0624\u0648\u0644 \u0627\u0644\u0646\u0638\u0627\u0645. \u0627\u0644\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u0629 \u062D\u0627\u0644\u064A\u0627\u064B: 246810" })] }), _jsxs("button", { type: "submit", disabled: loading, className: "w-full py-2.5 px-4 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(SignIn, { size: 18, weight: "bold" }), _jsx("span", { children: loading ? 'جاري الدخول...' : 'دخول إلى الأجهزة' })] }), error && (_jsx("div", { className: "mt-3 text-xs font-semibold text-rose-400", role: "alert", "aria-live": "polite", children: error })), _jsx("div", { className: "mt-4 pt-4 border-t text-center", style: { borderColor: 'var(--border)' }, children: _jsxs("button", { type: "button", onClick: () => setLocalMode(true), className: "inline-flex items-center gap-1.5 text-xs font-semibold opacity-80 hover:opacity-100 transition cursor-pointer", style: { color: 'var(--text-light)' }, children: [_jsx(WifiSlash, { size: 15 }), _jsx("span", { children: "\u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632 \u0641\u0642\u0637\u060C \u0628\u062F\u0648\u0646 \u062D\u0641\u0638 \u0639\u0644\u0649 \u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A" })] }) })] }) }));
}
