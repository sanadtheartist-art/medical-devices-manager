import { useState, type FormEvent } from 'react';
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

  if (isAuthenticated || isLocalMode) return null;

  if (authChecking) {
    return (
      <section
        className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-950/90 backdrop-blur-md"
        aria-busy="true"
      >
        <div
          className="rounded-2xl px-8 py-6 border shadow-2xl flex flex-col items-center gap-3"
          style={{ background: 'var(--glass-bg)', borderColor: 'var(--border)' }}
        >
          <div className="w-8 h-8 rounded-full border-3 border-white/20 border-t-[var(--primary)] animate-spin" />
          <p className="text-sm font-bold" style={{ color: 'var(--text)' }}>
            جاري التحقق من الجلسة...
          </p>
        </div>
      </section>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signInFirebase(email, password);
      setPassword('');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      setError(getAuthErrorMessage(code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-950/90 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="firebaseAuthTitle"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl p-7 border shadow-2xl"
        style={{
          background: 'var(--glass-bg)',
          borderColor: 'var(--border)',
        }}
      >
        <div className="flex items-center gap-3 mb-2">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
            style={{ background: 'var(--header-gradient)' }}
          >
            <LockKey size={22} weight="duotone" />
          </div>
          <h2 id="firebaseAuthTitle" className="text-xl font-extrabold" style={{ color: 'var(--text)' }}>
            أهلاً بك
          </h2>
        </div>

        <p className="text-sm leading-relaxed mb-5" style={{ color: 'var(--text-light)' }}>
          اكتب البريد وكلمة المرور التي أعطاها لك مسؤول النظام. بعدها تظهر أجهزة المستشفى ويمكنك تعديلها، وتُحفظ التغييرات تلقائياً.
        </p>

        <div className="mb-4">
          <label htmlFor="firebaseAuthEmail" className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text)' }}>
            البريد الإلكتروني
          </label>
          <input
            id="firebaseAuthEmail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            required
            className="w-full px-3.5 py-2.5 rounded-xl text-sm theme-input"
          />
        </div>

        <div className="mb-5">
          <label htmlFor="firebaseAuthPassword" className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text)' }}>
            كلمة المرور
          </label>
          <input
            id="firebaseAuthPassword"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
            placeholder="••••••"
            className="w-full px-3.5 py-2.5 rounded-xl text-sm theme-input"
          />
          <small className="block mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-light)' }}>
            إن نسيتها، اسأل مسؤول النظام. الكلمة المستخدمة حالياً: 246810
          </small>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 px-4 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
          style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
        >
          <SignIn size={18} weight="bold" />
          <span>{loading ? 'جاري الدخول...' : 'دخول إلى الأجهزة'}</span>
        </button>

        {error && (
          <div className="mt-3 text-xs font-semibold text-rose-400" role="alert" aria-live="polite">
            {error}
          </div>
        )}

        <div className="mt-4 pt-4 border-t text-center" style={{ borderColor: 'var(--border)' }}>
          <button
            type="button"
            onClick={() => setLocalMode(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold opacity-80 hover:opacity-100 transition cursor-pointer"
            style={{ color: 'var(--text-light)' }}
          >
            <WifiSlash size={15} />
            <span>المتابعة على هذا الجهاز فقط، بدون حفظ على الإنترنت</span>
          </button>
        </div>
      </form>
    </section>
  );
}
