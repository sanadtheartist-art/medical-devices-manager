import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarX, ChartPieSlice, FirstAidKit, Globe, Wrench, Lightning } from '@phosphor-icons/react';
import { useAppStore } from '../../store/useAppStore';
import { isBadCondition, isGoodCondition } from '../../utils/devices';
import { CountUp } from '../CountUp';
import { PageIntro } from '../PageIntro';

interface GroupRow {
  name: string;
  total: number;
  good: number;
  bad: number;
}

function buildGroupStats(devices: ReturnType<typeof useAppStore.getState>['devices'], key: keyof typeof devices[number]): GroupRow[] {
  const map: Record<string, GroupRow> = {};
  for (const d of devices) {
    const k = (d[key] || 'غير محدد').toString();
    if (!map[k]) map[k] = { name: k, total: 0, good: 0, bad: 0 };
    map[k].total++;
    if (isGoodCondition(d.condition)) map[k].good++;
    if (isBadCondition(d.condition)) map[k].bad++;
  }
  return Object.values(map).sort((a, b) => b.total - a.total);
}

export function StatsTab() {
  const devices = useAppStore((s) => s.devices);
  const fieldNames = useAppStore((s) => s.fieldNames);

  const summary = useMemo(() => {
    const total = devices.length;
    const working = devices.filter((d) => isGoodCondition(d.condition)).length;
    const notWorking = devices.filter((d) => isBadCondition(d.condition)).length;
    const other = total - working - notWorking;
    const pct = (n: number) => (total ? Math.round((n / total) * 100) + '%' : '0%');
    return { total, working, notWorking, other, pct };
  }, [devices]);

  const byDept = useMemo(() => buildGroupStats(devices, 'department'), [devices]);
  const byCountry = useMemo(() => buildGroupStats(devices, 'originCountry'), [devices]);
  const byContract = useMemo(() => buildGroupStats(devices, 'maintenanceContract'), [devices]);
  const byCondition = useMemo(() => buildGroupStats(devices, 'condition'), [devices]);

  const oldDevices = useMemo(
    () =>
      devices
        .filter((d) => d.supplyDate && parseInt(d.supplyDate, 10) <= 2005)
        .sort((a, b) => parseInt(a.supplyDate || '9999', 10) - parseInt(b.supplyDate || '9999', 10)),
    [devices]
  );

  const pieData = [
    { name: 'صالح / تعمل', value: summary.working, color: '#10b981' },
    { name: 'غير صالح / لا تعمل', value: summary.notWorking, color: '#f43f5e' },
    { name: 'أخرى / صيانة', value: summary.other, color: '#f59e0b' },
  ].filter((item) => item.value > 0);

  const topDeptsChart = byDept.slice(0, 8);

  return (
    <div className="space-y-5">
      <PageIntro
        title="ملخص الأرقام"
        text="نظرة سريعة: كم جهازاً يعمل، وكم جهازاً يحتاج انتباهاً، وكيف تتوزع الأجهزة على الأقسام."
      />
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="theme-card rounded-2xl p-5 text-center relative overflow-hidden border-t-4 border-t-[var(--primary)]">
          <div className="text-3xl sm:text-4xl font-black font-num" style={{ color: 'var(--primary)' }}>
            <CountUp target={summary.total} />
          </div>
          <div className="text-xs font-bold mt-1.5" style={{ color: 'var(--text-light)' }}>
            إجمالي الأجهزة
          </div>
        </div>

        <div className="theme-card rounded-2xl p-5 text-center relative overflow-hidden border-t-4 border-t-emerald-500">
          <div className="text-3xl sm:text-4xl font-black font-num text-emerald-500">
            <CountUp target={summary.working} />
          </div>
          <div className="text-xs font-bold mt-1.5" style={{ color: 'var(--text-light)' }}>
            صالح / تعمل
          </div>
          <div className="text-xs font-extrabold text-emerald-500 mt-1">{summary.pct(summary.working)}</div>
        </div>

        <div className="theme-card rounded-2xl p-5 text-center relative overflow-hidden border-t-4 border-t-rose-500">
          <div className="text-3xl sm:text-4xl font-black font-num text-rose-500">
            <CountUp target={summary.notWorking} />
          </div>
          <div className="text-xs font-bold mt-1.5" style={{ color: 'var(--text-light)' }}>
            غير صالح / عطل
          </div>
          <div className="text-xs font-extrabold text-rose-500 mt-1">{summary.pct(summary.notWorking)}</div>
        </div>

        <div className="theme-card rounded-2xl p-5 text-center relative overflow-hidden border-t-4 border-t-amber-500">
          <div className="text-3xl sm:text-4xl font-black font-num text-amber-500">
            <CountUp target={summary.other} />
          </div>
          <div className="text-xs font-bold mt-1.5" style={{ color: 'var(--text-light)' }}>
            أخرى / تحت الصيانة
          </div>
          <div className="text-xs font-extrabold text-amber-500 mt-1">{summary.pct(summary.other)}</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="theme-card rounded-2xl p-5">
          <h3 className="text-sm font-extrabold mb-3 flex items-center gap-2">
            <ChartPieSlice size={18} className="text-[var(--primary)]" weight="duotone" />
            <span>توزيع حالة الأجهزة</span>
          </h3>
          <div className="h-64 w-full min-w-0">
            {pieData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm" style={{ color: 'var(--text-light)' }}>
                لا توجد بيانات لعرض الرسم البياني
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={256} minWidth={0}>
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '12px',
                      color: 'var(--text)',
                      fontFamily: 'Cairo',
                    }}
                    itemStyle={{ color: 'var(--text)' }}
                    labelStyle={{ color: 'var(--text)', fontWeight: 700 }}
                  />
                  <Legend wrapperStyle={{ fontFamily: 'Cairo', fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="theme-card rounded-2xl p-5">
          <h3 className="text-sm font-extrabold mb-3 flex items-center gap-2">
            <FirstAidKit size={18} className="text-[var(--primary)]" weight="duotone" />
            <span>أكبر الأقسام من حيث عدد الأجهزة</span>
          </h3>
          <div className="h-64 w-full min-w-0">
            {topDeptsChart.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm" style={{ color: 'var(--text-light)' }}>
                لا توجد بيانات للأقسام
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={256} minWidth={0}>
                <BarChart data={topDeptsChart} margin={{ top: 10, right: 10, left: 0, bottom: 24 }}>
                  <XAxis
                    dataKey="name"
                    reversed
                    interval={0}
                    tick={{ fill: 'var(--text-light)', fontSize: 11, fontFamily: 'Cairo' }}
                  />
                  <YAxis tick={{ fill: 'var(--text-light)', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '12px',
                      color: 'var(--text)',
                      fontFamily: 'Cairo',
                    }}
                    itemStyle={{ color: 'var(--text)' }}
                    labelStyle={{ color: 'var(--text)', fontWeight: 700 }}
                  />
                  <Bar dataKey="total" name="الإجمالي" fill="var(--primary)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Distribution Tables */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <DistributionCard
          title="توزيع حسب القسم"
          icon={<FirstAidKit size={18} className="text-[var(--primary)]" weight="duotone" />}
          rows={byDept}
          showGoodBad
        />
        <DistributionCard
          title="توزيع حسب بلد المنشأ"
          icon={<Globe size={18} className="text-[var(--primary)]" weight="duotone" />}
          rows={byCountry}
        />
        <DistributionCard
          title="توزيع حسب عقد الصيانة"
          icon={<Wrench size={18} className="text-[var(--primary)]" weight="duotone" />}
          rows={byContract}
        />
        <DistributionCard
          title="توزيع حسب الحالة الفنية"
          icon={<Lightning size={18} className="text-[var(--primary)]" weight="duotone" />}
          rows={byCondition}
        />
      </div>

      {/* Old Devices <= 2005 */}
      <div className="theme-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
          <CalendarX size={18} className="text-amber-400" weight="duotone" />
          <h3 className="text-sm font-extrabold">أقدم الأجهزة (≤ 2005)</h3>
        </div>
        {oldDevices.length === 0 ? (
          <p className="p-6 text-center text-xs sm:text-sm" style={{ color: 'var(--text-light)' }}>
            لا توجد أجهزة بتاريخ توريد ≤ 2005
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs border-collapse">
              <thead>
                <tr style={{ background: 'rgba(var(--primary-rgb), 0.1)' }}>
                  <th className="px-4 py-2.5 font-bold">{fieldNames.deviceName}</th>
                  <th className="px-4 py-2.5 font-bold">{fieldNames.department}</th>
                  <th className="px-4 py-2.5 font-bold">{fieldNames.supplyDate}</th>
                  <th className="px-4 py-2.5 font-bold">{fieldNames.condition}</th>
                </tr>
              </thead>
              <tbody>
                {oldDevices.map((d, i) => (
                  <tr key={i} className="border-t" style={{ borderColor: 'var(--border)' }}>
                    <td className="px-4 py-2.5 font-bold">{d.deviceName}</td>
                    <td className="px-4 py-2.5">{d.department}</td>
                    <td className="px-4 py-2.5 font-num">{d.supplyDate}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full font-bold ${
                          isGoodCondition(d.condition)
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {d.condition}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function DistributionCard({
  title,
  icon,
  rows,
  showGoodBad = false,
}: {
  title: string;
  icon: React.ReactNode;
  rows: GroupRow[];
  showGoodBad?: boolean;
}) {
  const maxTotal = rows.reduce((m, r) => Math.max(m, r.total), 0);

  return (
    <div className="theme-card rounded-2xl overflow-hidden">
      <div className="px-5 py-3.5 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
        {icon}
        <h3 className="text-sm font-extrabold">{title}</h3>
      </div>
      <div className="max-h-72 overflow-y-auto">
        <table className="w-full text-right text-xs border-collapse">
          <thead>
            <tr style={{ background: 'rgba(var(--primary-rgb), 0.1)' }}>
              <th className="px-3.5 py-2.5 font-bold">البند</th>
              <th className="px-3.5 py-2.5 font-bold text-center">الإجمالي</th>
              {showGoodBad && (
                <>
                  <th className="px-3 py-2.5 font-bold text-center text-emerald-400">صالح</th>
                  <th className="px-3 py-2.5 font-bold text-center text-rose-400">عطل</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={showGoodBad ? 4 : 2} className="p-5 text-center" style={{ color: 'var(--text-light)' }}>
                  لا توجد بيانات
                </td>
              </tr>
            ) : (
              rows.map((r) => {
                const widthPct = maxTotal > 0 ? (r.total / maxTotal) * 100 : 0;
                return (
                  <tr key={r.name} className="border-t" style={{ borderColor: 'var(--border)' }}>
                    <td className="px-3.5 py-2 font-bold">{r.name}</td>
                    <td className="px-3.5 py-2 text-center relative min-w-[75px]">
                      <div
                        className="absolute right-1 top-1 bottom-1 rounded"
                        style={{
                          width: `calc(${widthPct}% - 8px)`,
                          background: 'rgba(var(--primary-rgb), 0.16)',
                        }}
                      />
                      <span className="relative z-10 font-extrabold font-num">{r.total}</span>
                    </td>
                    {showGoodBad && (
                      <>
                        <td className="px-3 py-2 text-center font-bold font-num text-emerald-400">{r.good}</td>
                        <td className="px-3 py-2 text-center font-bold font-num text-rose-400">{r.bad}</td>
                      </>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
