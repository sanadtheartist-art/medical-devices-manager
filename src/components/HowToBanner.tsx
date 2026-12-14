import { useState } from 'react';
import { X } from '@phosphor-icons/react';
import { useAppStore } from '../store/useAppStore';
import type { TabId } from '../types';

const DISMISS_KEY = 'mdm-howto-dismissed';

const STEPS: { tab: TabId; title: string; text: string }[] = [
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
    } catch {
      return true;
    }
  });

  if (!visible) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore
    }
    setVisible(false);
  };

  return (
    <section className="howto-card no-print" aria-label="كيف تستخدم النظام">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <p className="howto-kicker">ابدأ من هنا</p>
          <h2 className="text-lg font-extrabold leading-snug">ثلاث خطوات، وهذا كل ما تحتاجه</h2>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer shrink-0"
          style={{ color: 'var(--text-light)' }}
        >
          <span>إخفاء</span>
          <X size={14} />
        </button>
      </div>
      <ol className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {STEPS.map((step, index) => (
          <li key={step.tab}>
            <button
              type="button"
              onClick={() => {
                setActiveTab(step.tab);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="howto-step w-full text-right cursor-pointer"
            >
              <span className="howto-num">{index + 1}</span>
              <span>
                <span className="block text-sm font-extrabold">{step.title}</span>
                <span className="block text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-light)' }}>
                  {step.text}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
