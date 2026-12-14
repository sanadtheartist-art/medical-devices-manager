import {
  ChartBar,
  ClockCounterClockwise,
  DotsThree,
  Export,
  FileText,
  Gear,
  ListDashes,
  Plus,
  PlusCircle,
  Tag,
  Wrench,
} from '@phosphor-icons/react';
import { useState, type ReactNode } from 'react';
import { useAppStore } from '../store/useAppStore';
import type { TabId } from '../types';

const TABS: { id: TabId; label: string; hint: string; icon: ReactNode; daily: boolean }[] = [
  { id: 'view', label: 'الأجهزة', hint: 'ابحث عن جهاز أو عدّل بياناته', icon: <ListDashes size={18} weight="duotone" />, daily: true },
  { id: 'input', label: 'إضافة جهاز', hint: 'سجّل جهازاً جديداً', icon: <PlusCircle size={18} weight="duotone" />, daily: true },
  { id: 'maintenance', label: 'الصيانة', hint: 'الأجهزة التي تحتاج متابعة', icon: <Wrench size={18} weight="duotone" />, daily: true },
  { id: 'contracts', label: 'العقود', hint: 'اتفاقيات الصيانة مع الشركات', icon: <FileText size={18} weight="duotone" />, daily: false },
  { id: 'stats', label: 'الملخص', hint: 'كم جهازاً يعمل وكم يحتاج انتباهاً', icon: <ChartBar size={18} weight="duotone" />, daily: false },
  { id: 'export', label: 'تنزيل', hint: 'احفظ القائمة كملف إكسل أو PDF', icon: <Export size={18} weight="duotone" />, daily: false },
  { id: 'labels', label: 'ملصقات', hint: 'اطبع بطاقة صغيرة لكل جهاز', icon: <Tag size={18} weight="duotone" />, daily: false },
  { id: 'history', label: 'السجل', hint: 'ما الذي تغيّر، والنسخ المحفوظة', icon: <ClockCounterClockwise size={18} weight="duotone" />, daily: false },
  { id: 'settings', label: 'الإعدادات', hint: 'اسم المستشفى والطباعة', icon: <Gear size={18} weight="duotone" />, daily: false },
];

export function TabsNav() {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const daily = TABS.filter((tab) => tab.daily);
  const extra = TABS.filter((tab) => !tab.daily);

  return (
    <nav
      className="no-print hidden md:block border-b backdrop-blur-xl"
      style={{
        background: 'var(--glass-bg)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="max-w-7xl mx-auto px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
        <span className="text-[11px] font-extrabold px-1 shrink-0" style={{ color: 'var(--text-lighter)' }}>
          يومي
        </span>
        {daily.map((tab) => (
          <TabButton key={tab.id} tab={tab} active={activeTab === tab.id} onSelect={setActiveTab} />
        ))}
        <span className="w-px h-6 mx-1 shrink-0" style={{ background: 'var(--border)' }} />
        <span className="text-[11px] font-extrabold px-1 shrink-0" style={{ color: 'var(--text-lighter)' }}>
          أدوات
        </span>
        {extra.map((tab) => (
          <TabButton key={tab.id} tab={tab} active={activeTab === tab.id} onSelect={setActiveTab} />
        ))}
      </div>
    </nav>
  );
}

function TabButton({
  tab,
  active,
  onSelect,
}: {
  tab: (typeof TABS)[number];
  active: boolean;
  onSelect: (id: TabId) => void;
}) {
  return (
    <button
      type="button"
      title={tab.hint}
      onClick={() => onSelect(tab.id)}
      aria-current={active ? 'page' : undefined}
      className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition cursor-pointer"
      style={
        active
          ? {
              background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))',
              color: '#fff',
              boxShadow: '0 4px 14px rgba(var(--primary-rgb), 0.35)',
            }
          : {
              color: 'var(--text-light)',
              background: 'transparent',
            }
      }
    >
      {tab.icon}
      <span>{tab.label}</span>
    </button>
  );
}

export function MobileBottomNav() {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const [moreOpen, setMoreOpen] = useState(false);
  const daily = TABS.filter((tab) => tab.daily);
  const extra = TABS.filter((tab) => !tab.daily);
  const moreActive = extra.some((tab) => tab.id === activeTab);

  const go = (id: TabId) => {
    setMoreOpen(false);
    setActiveTab(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {activeTab !== 'input' && (
        <button
          type="button"
          onClick={() => go('input')}
          title="إضافة جهاز جديد"
          className="no-print md:hidden fixed bottom-20 left-4 z-30 w-14 h-14 rounded-full text-white shadow-xl flex items-center justify-center transition hover:scale-105 cursor-pointer"
          style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
        >
          <Plus size={24} weight="bold" />
        </button>
      )}

      {moreOpen && (
        <div className="no-print md:hidden fixed inset-0 z-30" onClick={() => setMoreOpen(false)}>
          <div
            className="absolute bottom-[4.6rem] inset-x-3 rounded-2xl border p-3 shadow-2xl"
            style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-xs font-extrabold mb-2 px-1" style={{ color: 'var(--text-light)' }}>
              أدوات إضافية
            </p>
            <div className="grid grid-cols-2 gap-2">
              {extra.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => go(tab.id)}
                    aria-current={active ? 'page' : undefined}
                    className="flex items-center gap-2 px-3 py-3 rounded-xl text-sm font-bold text-right cursor-pointer"
                    style={{
                      color: active ? 'var(--primary)' : 'var(--text)',
                      background: active ? 'rgba(var(--primary-rgb), 0.12)' : 'var(--bg)',
                    }}
                  >
                    {tab.icon}
                    <span>
                      <span className="block">{tab.label}</span>
                      <span className="block text-[11px] font-semibold mt-0.5" style={{ color: 'var(--text-light)' }}>
                        {tab.hint}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 border-t backdrop-blur-lg grid grid-cols-4 gap-1 py-1.5 px-2"
        style={{
          background: 'var(--glass-bg)',
          borderColor: 'var(--border)',
        }}
      >
        {daily.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => go(tab.id)}
              aria-current={active ? 'page' : undefined}
              className="flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer"
              style={{
                color: active ? 'var(--primary)' : 'var(--text-light)',
                background: active ? 'rgba(var(--primary-rgb), 0.12)' : 'transparent',
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen((open) => !open)}
          aria-expanded={moreOpen}
          className="flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer"
          style={{
            color: moreActive || moreOpen ? 'var(--primary)' : 'var(--text-light)',
            background: moreActive || moreOpen ? 'rgba(var(--primary-rgb), 0.12)' : 'transparent',
          }}
        >
          <DotsThree size={18} weight="bold" />
          <span>المزيد</span>
        </button>
      </nav>
    </>
  );
}
