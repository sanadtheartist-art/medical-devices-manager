import { useCallback, useEffect, useState } from 'react';
import {
  ArrowsClockwise,
  Camera,
  ClockCounterClockwise,
  CloudArrowUp,
  DownloadSimple,
  Lightning,
  Trash,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import {
  createCloudSnapshot,
  deleteCloudSnapshot,
  fetchCloudSnapshots,
  getCloudSnapshotById,
} from '../../services/firebase';
import { useAppStore } from '../../store/useAppStore';
import type { CloudSnapshot } from '../../types';

export function HistoryTab() {
  const history = useAppStore((s) => s.history);
  const devices = useAppStore((s) => s.devices);
  const facilityName = useAppStore((s) => s.facilityName);
  const logoUrl = useAppStore((s) => s.logoUrl);
  const fieldNames = useAppStore((s) => s.fieldNames);
  const printSettings = useAppStore((s) => s.printSettings);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const syncStatusText = useAppStore((s) => s.syncStatusText);
  const syncStatusType = useAppStore((s) => s.syncStatusType);
  const syncNowToFirebase = useAppStore((s) => s.syncNowToFirebase);
  const restoreFullPayload = useAppStore((s) => s.restoreFullPayload);
  const clearHistory = useAppStore((s) => s.clearHistory);

  const [snapshotName, setSnapshotName] = useState('');
  const [snapshots, setSnapshots] = useState<CloudSnapshot[]>([]);
  const [loadingSnapshots, setLoadingSnapshots] = useState(isAuthenticated);
  const [snapshotError, setSnapshotError] = useState('');
  const [creatingSnapshot, setCreatingSnapshot] = useState(false);
  const [migrating, setMigrating] = useState(false);

  const loadSnapshots = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingSnapshots(true);
    setSnapshotError('');
    try {
      const list = await fetchCloudSnapshots();
      setSnapshots(list);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف';
      setSnapshotError('فشل تحميل القائمة: تأكد من تفعيل الفهرسة (Indexes) في Firebase. ' + msg);
    } finally {
      setLoadingSnapshots(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    fetchCloudSnapshots()
      .then((list) => {
        if (active) {
          setSnapshots(list);
          setSnapshotError('');
        }
      })
      .catch((err: unknown) => {
        if (active) {
          const msg = err instanceof Error ? err.message : 'خطأ غير معروف';
          setSnapshotError('فشل تحميل القائمة: تأكد من تفعيل الفهرسة (Indexes) في Firebase. ' + msg);
        }
      })
      .finally(() => {
        if (active) setLoadingSnapshots(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleMigrate = async () => {
    if (
      !window.confirm(
        'هل أنت متأكد من رفع البيانات المحلية للسحابة؟ سيتم استبدال جميع البيانات الموجودة على الأجهزة الأخرى بهذه البيانات.'
      )
    ) {
      return;
    }
    setMigrating(true);
    try {
      const ok = await syncNowToFirebase();
      if (!ok) throw new Error('تعذر رفع البيانات. تحقق من تسجيل الدخول وقواعد Firestore.');
      toast.success('تم رفع البيانات المحلية للسحابة بنجاح');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف';
      toast.error('فشل رفع البيانات: ' + msg);
    } finally {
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
        facilityName,
        logoUrl,
        fieldNames,
        printSettings,
      });
      setSnapshotName('');
      toast.success('تم حفظ اللقطة بنجاح');
      await loadSnapshots();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف';
      toast.error('فشل حفظ اللقطة: ' + msg);
    } finally {
      setCreatingSnapshot(false);
    }
  };

  const handleRestore = async (snap: CloudSnapshot) => {
    if (
      !window.confirm(
        `تحذير: استعادة اللقطة "${snap.name}" ستؤدي إلى استبدال جميع البيانات الحالية فوراً عند جميع المستخدمين!\nهل أنت متأكد؟`
      )
    ) {
      return;
    }
    toast.info('جاري استعادة اللقطة...');
    try {
      const payload = await getCloudSnapshotById(snap.id);
      const ok = await restoreFullPayload(payload);
      if (!ok) throw new Error('تعذر حفظ البيانات المستعادة إلى Firebase');
      toast.success('تم استعادة اللقطة بنجاح');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف';
      toast.error('فشل الاستعادة: ' + msg);
    }
  };

  const handleDeleteSnapshot = async (snap: CloudSnapshot) => {
    if (!window.confirm(`هل أنت متأكد من حذف اللقطة "${snap.name}" نهائياً؟`)) return;
    try {
      await deleteCloudSnapshot(snap.id);
      toast.success('تم الحذف بنجاح');
      await loadSnapshots();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف';
      toast.error('فشل الحذف: ' + msg);
    }
  };

  const badgeColor =
    syncStatusType === 'active'
      ? 'text-emerald-400 bg-emerald-500/15'
      : syncStatusType === 'error'
      ? 'text-rose-400 bg-rose-500/15'
      : 'text-amber-400 bg-amber-500/15';

  return (
    <div className="space-y-5">
      {/* Firebase Cloud Sync & Snapshots */}
      <div
        className="rounded-2xl p-5 border-2 relative overflow-hidden space-y-4"
        style={{
          background: 'linear-gradient(135deg, rgba(var(--primary-rgb), 0.08), rgba(168, 85, 247, 0.05))',
          borderColor: 'rgba(var(--primary-rgb), 0.25)',
        }}
      >
        <div className="flex items-center gap-3.5 flex-wrap">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg shrink-0"
            style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
          >
            <Lightning size={24} weight="fill" />
          </div>
          <div className="flex-1 min-w-[200px]">
            <h4 className="text-base font-extrabold flex items-center gap-2 flex-wrap">
              <span>المزامنة السحابية اللحظية (Firebase)</span>
              <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold ${badgeColor}`}>
                ● {syncStatusText}
              </span>
            </h4>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-light)' }}>
              يتم حفظ جميع التعديلات فوراً وبشكل تلقائي إلى السحابة عند تسجيل الدخول.
            </p>
          </div>
        </div>

        <div
          className="p-4 rounded-xl text-center border"
          style={{ background: 'rgba(var(--primary-rgb), 0.08)', borderColor: 'var(--border)' }}
        >
          <button
            type="button"
            disabled={migrating || !isAuthenticated}
            onClick={handleMigrate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white disabled:opacity-50 cursor-pointer"
            style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
          >
            <CloudArrowUp size={17} weight="bold" />
            <span>{migrating ? 'جاري الرفع...' : 'رفع البيانات المحلية الحالية للسحابة'}</span>
          </button>
          <p className="text-[11px] mt-2" style={{ color: 'var(--text-light)' }}>
            استخدم هذا الزر لنقل بياناتك المحفوظة محلياً إلى Firebase
          </p>
        </div>

        {/* Create Snapshot */}
        <div className="theme-card rounded-xl p-4 space-y-3">
          <h5 className="text-xs sm:text-sm font-extrabold flex items-center gap-1.5">
            <Camera size={16} className="text-[var(--primary)]" weight="duotone" />
            <span>أخذ لقطة (نسخة مسماة) للرجوع إليها لاحقاً</span>
          </h5>
          <div className="flex gap-2.5 flex-wrap">
            <input
              type="text"
              value={snapshotName}
              onChange={(e) => setSnapshotName(e.target.value)}
              placeholder="مثال: نسخة قبل الصيانة الشاملة..."
              className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl text-sm theme-input"
            />
            <button
              type="button"
              disabled={creatingSnapshot || !isAuthenticated}
              onClick={handleCreateSnapshot}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white disabled:opacity-50 cursor-pointer"
              style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
            >
              <Camera size={16} weight="bold" />
              <span>{creatingSnapshot ? 'جاري الحفظ...' : 'حفظ لقطة جديدة'}</span>
            </button>
          </div>
        </div>

        {/* Snapshots List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs sm:text-sm font-extrabold">🗂️ اللقطات المحفوظة (Snapshots)</h4>
            <button
              type="button"
              onClick={loadSnapshots}
              disabled={!isAuthenticated || loadingSnapshots}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border disabled:opacity-40 cursor-pointer"
              style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
            >
              <ArrowsClockwise size={13} />
              <span>تحديث</span>
            </button>
          </div>

          <div className="theme-card rounded-xl overflow-hidden max-h-80 overflow-y-auto">
            {!isAuthenticated ? (
              <div className="p-6 text-center text-xs" style={{ color: 'var(--text-light)' }}>
                سجّل الدخول إلى Firebase لعرض وإدارة اللقطات السحابية.
              </div>
            ) : loadingSnapshots ? (
              <div className="p-6 text-center text-xs" style={{ color: 'var(--text-light)' }}>
                جاري تحميل اللقطات...
              </div>
            ) : snapshotError ? (
              <div className="p-5 text-center text-xs text-rose-400">{snapshotError}</div>
            ) : snapshots.length === 0 ? (
              <div className="p-6 text-center text-xs" style={{ color: 'var(--text-light)' }}>
                📂 لا توجد لقطات محفوظة حالياً.
              </div>
            ) : (
              snapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="px-4 py-3 border-b last:border-b-0 flex items-center justify-between gap-3 flex-wrap"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div>
                    <div className="text-xs sm:text-sm font-bold">{snap.name}</div>
                    <div className="text-[11px] flex items-center gap-3 mt-0.5" style={{ color: 'var(--text-light)' }}>
                      <span>📅 {snap.date}</span>
                      <span>🔬 {snap.deviceCount} جهاز</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRestore(snap)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
                    >
                      <DownloadSimple size={14} weight="bold" />
                      <span>استعادة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSnapshot(snap)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 cursor-pointer"
                    >
                      <Trash size={14} weight="bold" />
                      <span>حذف</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* History List */}
      <div className="theme-card rounded-2xl overflow-hidden">
        <div
          className="px-5 py-3.5 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--border)' }}
        >
          <h3 className="text-sm sm:text-base font-extrabold flex items-center gap-2">
            <ClockCounterClockwise size={19} className="text-[var(--primary)]" weight="duotone" />
            <span>سجل الأحداث</span>
          </h3>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('مسح سجل الأحداث؟')) {
                clearHistory();
                toast.success('تم مسح سجل الأحداث');
              }
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 cursor-pointer"
          >
            <Trash size={14} weight="bold" />
            <span>مسح السجل</span>
          </button>
        </div>

        <div className="max-h-[520px] overflow-y-auto divide-y" style={{ borderColor: 'var(--border)' }}>
          {history.length === 0 ? (
            <p className="p-8 text-center text-xs sm:text-sm" style={{ color: 'var(--text-light)' }}>
              لا يوجد سجل أحداث
            </p>
          ) : (
            history.map((h, i) => (
              <div
                key={`${h.ts}-${i}`}
                className="px-4 py-3 flex items-center gap-3 border-b last:border-b-0"
                style={{ borderColor: 'var(--border)' }}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0"
                  style={{ background: 'rgba(var(--primary-rgb), 0.14)' }}
                >
                  {h.icon || '📝'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-bold truncate">{h.text}</div>
                  <div className="text-[11px]" style={{ color: 'var(--text-light)' }}>
                    {h.time}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
