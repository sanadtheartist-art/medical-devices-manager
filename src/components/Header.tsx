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
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف';
      toast.error('تعذر تسجيل الخروج: ' + msg);
    }
  };

  const syncDotClass =
    syncStatusType === 'active'
      ? 'bg-emerald-400'
      : syncStatusType === 'error'
      ? 'bg-rose-400'
      : 'bg-amber-400';

  return (
    <header
      className="no-print relative overflow-hidden shadow-lg border-b border-white/10"
      style={{ background: 'var(--header-gradient)' }}
    >
      <div
        className="absolute inset-0 pointer-events-none opacity-30"
        style={{
          background:
            'radial-gradient(circle at 82% -20%, rgba(255,255,255,.35), transparent 22rem)',
        }}
      />
      <div className="relative max-w-7xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3.5 flex items-center justify-between gap-2 flex-wrap">
        {/* Logo & Title */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center text-xl sm:text-2xl shrink-0 overflow-hidden shadow-inner">
            {logoUrl ? (
              <img src={logoUrl} alt="شعار المنشأة" className="w-9 h-9 object-contain rounded-lg" />
            ) : (
              <span>🏥</span>
            )}
          </div>
          <div className="min-w-0 text-white">
            <h1 className="text-base sm:text-lg font-black truncate leading-tight">
              {facilityName}
            </h1>
            <div className="text-xs text-white/85 truncate flex items-center gap-2">
              <span>سجّل الأجهزة، ابحث عنها، وتابع صيانتها</span>
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/20 text-[11px] font-semibold">
                <span className={`w-2 h-2 rounded-full ${syncDotClass}`} />
                {syncStatusType === 'active'
                  ? 'يُحفظ تلقائياً'
                  : isLocalMode
                  ? 'على هذا الجهاز فقط'
                  : syncStatusType === 'error'
                  ? 'تعذّر الحفظ'
                  : syncStatusText}
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="px-3.5 py-1.5 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 text-white text-center flex items-center gap-2">
            <CountUp target={deviceCount} className="text-lg font-black font-num leading-none" />
            <span className="text-[11px] text-white/85 font-semibold">جهاز مسجل</span>
          </div>

          {isAuthenticated && (
            <div className="flex items-center gap-2 bg-white/10 border border-white/15 rounded-xl px-2.5 py-1.5 text-white">
              <CloudCheck size={16} className="text-emerald-300 shrink-0" />
              <span className="hidden sm:inline text-xs max-w-[140px] truncate">{userEmail}</span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 transition cursor-pointer"
                title="تسجيل الخروج"
              >
                <SignOut size={14} />
                <span>خروج</span>
              </button>
            </div>
          )}

          {!isAuthenticated && isLocalMode && (
            <button
              type="button"
              onClick={() => setLocalMode(false)}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-300/30 text-amber-100 hover:bg-amber-500/30 transition cursor-pointer"
              title="تسجيل الدخول للمزامنة السحابية"
            >
              <CloudSlash size={15} />
              <span className="hidden sm:inline">بدون حساب</span>
              <SignIn size={14} />
            </button>
          )}

          <button
            type="button"
            onClick={cycleTheme}
            title={`تغيير المظهر (${THEME_META[theme].label})`}
            className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center text-lg transition cursor-pointer"
          >
            {THEME_META[theme].icon}
          </button>
        </div>
      </div>
    </header>
  );
}
