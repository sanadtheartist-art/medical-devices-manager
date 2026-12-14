import {
  ChartBar,
  ClockCounterClockwise,
  Export,
  FileText,
  Gear,
  ListDashes,
  Plus,
  PlusCircle,
  Tag,
  Wrench,
} from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { useAppStore } from '../store/useAppStore';
import type { TabId } from '../types';

const TABS: { id: TabId; label: string; mobileLabel: string; icon: ReactNode }[] = [
  { id: 'input', label: 'إدخال بيانات', mobileLabel: 'إدخال', icon: <PlusCircle size={18} weight="duotone" /> },
  { id: 'view', label: 'عرض الأجهزة', mobileLabel: 'الأجهزة', icon: <ListDashes size={18} weight="duotone" /> },
  { id: 'contracts', label: 'عقود الصيانة', mobileLabel: 'العقود', icon: <FileText size={18} weight="duotone" /> },
  { id: 'maintenance', label: 'الصيانة والتقارير', mobileLabel: 'الصيانة', icon: <Wrench size={18} weight="duotone" /> },
  { id: 'stats', label: 'إحصائيات', mobileLabel: 'إحصائيات', icon: <ChartBar size={18} weight="duotone" /> },
  { id: 'export', label: 'تصدير متقدم', mobileLabel: 'تصدير', icon: <Export size={18} weight="duotone" /> },
  { id: 'labels', label: 'ملصقات', mobileLabel: 'ملصقات', icon: <Tag size={18} weight="duotone" /> },
  { id: 'history', label: 'السجل', mobileLabel: 'السجل', icon: <ClockCounterClockwise size={18} weight="duotone" /> },
  { id: 'settings', label: 'الإعدادات', mobileLabel: 'إعدادات', icon: <Gear size={18} weight="duotone" /> },
];

export function TabsNav() {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);

  return (
    <nav
      className="no-print hidden md:block border-b backdrop-blur-xl"
      style={{
        background: 'var(--glass-bg)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="max-w-7xl mx-auto px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer"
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
        })}
      </div>
    </nav>
  );
}

export function MobileBottomNav() {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);

  return (
    <>
      {activeTab !== 'input' && (
        <button
          type="button"
          onClick={() => {
            setActiveTab('input');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          title="إضافة جهاز جديد"
          className="no-print md:hidden fixed bottom-20 left-4 z-30 w-13 h-13 rounded-full text-white shadow-xl flex items-center justify-center transition hover:scale-105 cursor-pointer"
          style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
        >
          <Plus size={24} weight="bold" />
        </button>
      )}

      <nav
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 border-t backdrop-blur-lg flex items-center justify-start sm:justify-around gap-1 overflow-x-auto py-1.5 px-2"
        style={{
          background: 'var(--glass-bg)',
          borderColor: 'var(--border)',
        }}
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className="flex flex-col items-center gap-0.5 min-w-[54px] shrink-0 px-2 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer"
              style={{
                color: active ? 'var(--primary)' : 'var(--text-light)',
                background: active ? 'rgba(var(--primary-rgb), 0.12)' : 'transparent',
              }}
            >
              {tab.icon}
              <span>{tab.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
