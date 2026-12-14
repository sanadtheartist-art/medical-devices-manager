import { useMemo, useState, type FormEvent } from 'react';
import {
  Buildings,
  CalendarPlus,
  CheckSquare,
  FileText,
  FloppyDisk,
  LinkSimple,
  MagnifyingGlass,
  PencilSimple,
  Phone,
  PlusCircle,
  Printer,
  Trash,
  User,
  Wrench,
  X,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { getCloudinaryThumbUrl } from '../../services/cloudinary';
import { useAppStore } from '../../store/useAppStore';
import type { MaintenanceContractRecord } from '../../types';
import { DEFAULT_CONTRACT_TYPES, getContractStatus } from '../../utils/devices';
import { printContractReport } from '../../utils/export';
import { DevicePhotosField } from '../DevicePhotosField';
import { PageIntro } from '../PageIntro';
import { PhotoLightboxModal } from '../PhotoLightboxModal';

interface ContractFormState {
  id: string | null;
  companyName: string;
  contractTitle: string;
  contractType: string;
  contactPerson: string;
  phone: string;
  startDate: string;
  endDate: string;
  plannedVisits: number;
  cost: string;
  notes: string;
  photos: string[];
}

const EMPTY_CONTRACT_FORM: ContractFormState = {
  id: null,
  companyName: '',
  contractTitle: '',
  contractType: DEFAULT_CONTRACT_TYPES[0],
  contactPerson: '',
  phone: '',
  startDate: '',
  endDate: '',
  plannedVisits: 4,
  cost: '',
  notes: '',
  photos: [],
};

export function ContractsTab() {
  const devices = useAppStore((s) => s.devices);
  const rawContracts = useAppStore((s) => s.contracts);
  const contracts = useMemo(() => rawContracts ?? [], [rawContracts]);
  const fieldNames = useAppStore((s) => s.fieldNames);
  const printSettings = useAppStore((s) => s.printSettings);
  const facilityName = useAppStore((s) => s.facilityName);
  const addContract = useAppStore((s) => s.addContract);
  const updateContract = useAppStore((s) => s.updateContract);
  const deleteContract = useAppStore((s) => s.deleteContract);
  const addContractVisit = useAppStore((s) => s.addContractVisit);
  const deleteContractVisit = useAppStore((s) => s.deleteContractVisit);
  const assignDevicesToContract = useAppStore((s) => s.assignDevicesToContract);
  const setMaintenanceDeviceIndex = useAppStore((s) => s.setMaintenanceDeviceIndex);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ContractFormState>(EMPTY_CONTRACT_FORM);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'expiring' | 'expired'>('all');

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [assigningContract, setAssigningContract] = useState<MaintenanceContractRecord | null>(null);
  const [visitFormContractId, setVisitFormContractId] = useState<string | null>(null);
  const [lightboxState, setLightboxState] = useState<{ photos: string[]; title: string } | null>(
    null
  );

  // Visit form state
  const [vDate, setVDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [vType, setVType] = useState('زيارة صيانة وقائية');
  const [vEngineer, setVEngineer] = useState('');
  const [vSummary, setVSummary] = useState('');
  const [vPhotos, setVPhotos] = useState<string[]>([]);

  // Companies already used in devices.maintenanceContract without a contract record yet
  const unlinkedCompanies = useMemo(() => {
    const existingNames = new Set(contracts.map((c) => c.companyName.trim().toLowerCase()));
    const counts = new Map<string, { name: string; count: number }>();
    for (const d of devices) {
      const name = (d.maintenanceContract || '').trim();
      if (!name || name === 'لا يوجد') continue;
      if (existingNames.has(name.toLowerCase())) continue;
      const cur = counts.get(name.toLowerCase());
      if (cur) cur.count++;
      else counts.set(name.toLowerCase(), { name, count: 1 });
    }
    return Array.from(counts.values()).sort((a, b) => b.count - a.count);
  }, [devices, contracts]);

  const analytics = useMemo(() => {
    let active = 0;
    let expiring = 0;
    let expired = 0;
    let totalVisits = 0;
    const contractCompanySet = new Set<string>();

    for (const c of contracts) {
      contractCompanySet.add(c.companyName.trim().toLowerCase());
      const st = getContractStatus(c.startDate, c.endDate).status;
      if (st === 'active') active++;
      else if (st === 'expiring') expiring++;
      else if (st === 'expired') expired++;
      totalVisits += (c.visits || []).length;
    }

    const coveredByContract = devices.filter((d) => {
      const mc = (d.maintenanceContract || '').trim();
      return mc && mc !== 'لا يوجد';
    }).length;

    return {
      totalContracts: contracts.length,
      active,
      expiring,
      expired,
      totalVisits,
      coveredDevices: coveredByContract,
      uncoveredDevices: devices.length - coveredByContract,
    };
  }, [contracts, devices]);

  const filteredContracts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contracts.filter((c) => {
      const st = getContractStatus(c.startDate, c.endDate).status;
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (!q) return true;
      return [c.companyName, c.contractTitle, c.contractType, c.contactPerson, c.phone, c.notes]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [contracts, search, statusFilter]);

  const openNewContractForm = (prefillCompany = '') => {
    setForm({ ...EMPTY_CONTRACT_FORM, companyName: prefillCompany });
    setFormOpen(true);
  };

  const openEditContractForm = (c: MaintenanceContractRecord) => {
    setForm({
      id: c.id,
      companyName: c.companyName,
      contractTitle: c.contractTitle,
      contractType: c.contractType,
      contactPerson: c.contactPerson,
      phone: c.phone,
      startDate: c.startDate,
      endDate: c.endDate,
      plannedVisits: c.plannedVisits || 0,
      cost: c.cost || '',
      notes: c.notes || '',
      photos: [...(c.photos || [])],
    });
    setFormOpen(true);
  };

  const handleSaveContract = (e: FormEvent) => {
    e.preventDefault();
    if (!form.companyName.trim()) {
      toast.error('يرجى إدخال اسم الشركة');
      return;
    }

    if (form.id) {
      updateContract(form.id, {
        companyName: form.companyName,
        contractTitle: form.contractTitle,
        contractType: form.contractType,
        contactPerson: form.contactPerson,
        phone: form.phone,
        startDate: form.startDate,
        endDate: form.endDate,
        plannedVisits: form.plannedVisits,
        cost: form.cost,
        notes: form.notes,
        photos: form.photos,
      });
      toast.success('تم تحديث بيانات عقد الصيانة');
    } else {
      const newId = addContract({
        companyName: form.companyName,
        contractTitle: form.contractTitle,
        contractType: form.contractType,
        contactPerson: form.contactPerson,
        phone: form.phone,
        startDate: form.startDate,
        endDate: form.endDate,
        plannedVisits: form.plannedVisits,
        cost: form.cost,
        notes: form.notes,
        photos: form.photos,
      });
      setExpandedId(newId);
      toast.success('تم إضافة عقد الصيانة بنجاح');
    }

    setForm(EMPTY_CONTRACT_FORM);
    setFormOpen(false);
  };

  const handleSaveVisit = (e: FormEvent, contractId: string) => {
    e.preventDefault();
    if (!vDate) {
      toast.error('يرجى تحديد تاريخ الزيارة');
      return;
    }
    addContractVisit(contractId, {
      date: vDate,
      visitType: vType,
      engineerName: vEngineer,
      summary: vSummary,
      photos: vPhotos,
    });
    setVEngineer('');
    setVSummary('');
    setVPhotos([]);
    setVisitFormContractId(null);
    toast.success('تم تسجيل زيارة الصيانة بنجاح');
  };

  return (
    <div className="space-y-5">
      <PageIntro
        title="عقود الصيانة"
        text="العقد اتفاق مع شركة تصون الأجهزة. أضف العقد، ثم اربطه بالأجهزة التي تغطيها."
      />
      {/* Contract Analytics KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatMiniCard label="إجمالي العقود" value={analytics.totalContracts} color="var(--primary)" />
        <StatMiniCard label="عقود سارية" value={analytics.active} color="#10b981" />
        <StatMiniCard label="تنتهي قريباً (≤30 يوم)" value={analytics.expiring} color="#f59e0b" />
        <StatMiniCard label="عقود منتهية" value={analytics.expired} color="#f43f5e" />
        <StatMiniCard label="أجهزة مغطاة بعقود" value={analytics.coveredDevices} color="#38bdf8" />
        <StatMiniCard label="إجمالي الزيارات" value={analytics.totalVisits} color="#a855f7" />
      </div>

      {/* Unlinked Companies Quick-Create Banner */}
      {unlinkedCompanies.length > 0 && (
        <div
          className="rounded-2xl p-4 border space-y-2"
          style={{
            background: 'rgba(var(--primary-rgb), 0.08)',
            borderColor: 'rgba(var(--primary-rgb), 0.25)',
          }}
        >
          <div className="text-xs font-extrabold" style={{ color: 'var(--primary)' }}>
            🏢 شركات مسجلة في الأجهزة بدون ملف عقد مفصل بعد (اضغط لإنشاء ملف عقد):
          </div>
          <div className="flex flex-wrap gap-2">
            {unlinkedCompanies.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => openNewContractForm(item.name)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border cursor-pointer transition hover:border-[var(--primary)]"
                style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
              >
                <PlusCircle size={14} className="text-[var(--primary)]" />
                <span>{item.name}</span>
                <span className="text-[10px] opacity-75 font-num">({item.count} جهاز)</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search, Filter & Add Bar */}
      <div className="theme-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <MagnifyingGlass
              size={15}
              className="absolute right-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--text-light)' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث باسم الشركة أو رقم العقد أو المهندس..."
              className="w-full pr-9 pl-3 py-2 rounded-xl text-sm theme-input"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
          >
            <option value="all">كل الحالات</option>
            <option value="active">ساري</option>
            <option value="expiring">ينتهي قريباً</option>
            <option value="expired">منتهي</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => openNewContractForm('')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer"
          style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
        >
          <PlusCircle size={17} weight="bold" />
          <span>إضافة عقد صيانة جديد</span>
        </button>
      </div>

      {/* Add / Edit Contract Form */}
      {formOpen && (
        <form
          onSubmit={handleSaveContract}
          className="theme-card rounded-2xl p-5 space-y-4 border-2"
          style={{ borderColor: 'var(--primary)' }}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <FileText size={19} className="text-[var(--primary)]" weight="duotone" />
              <span>{form.id ? 'تعديل عقد الصيانة' : 'إضافة عقد صيانة جديد'}</span>
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold mb-1">اسم الشركة / المورد *</label>
              <input
                value={form.companyName}
                onChange={(e) => setForm((p) => ({ ...p, companyName: e.target.value }))}
                placeholder="مثال: كيميت / المجموعة المصرية"
                required
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">رقم / مسمى العقد</label>
              <input
                value={form.contractTitle}
                onChange={(e) => setForm((p) => ({ ...p, contractTitle: e.target.value }))}
                placeholder="مثال: عقد صيانة 2026 - رقم 14"
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">نوع العقد</label>
              <input
                list="contract-type-list"
                value={form.contractType}
                onChange={(e) => setForm((p) => ({ ...p, contractType: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
              <datalist id="contract-type-list">
                {DEFAULT_CONTRACT_TYPES.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">تاريخ بداية العقد</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">تاريخ انتهاء العقد</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">عدد الزيارات المخططة</label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.plannedVisits}
                onChange={(e) => setForm((p) => ({ ...p, plannedVisits: Number(e.target.value) || 0 }))}
                className="w-full px-3 py-2 rounded-xl text-sm theme-input font-num"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">المهندس / مسؤول التواصل</label>
              <input
                value={form.contactPerson}
                onChange={(e) => setForm((p) => ({ ...p, contactPerson: e.target.value }))}
                placeholder="اسم المهندس المسؤول"
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">رقم الهاتف</label>
              <input
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="01xxxxxxxxx"
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">قيمة العقد (اختياري)</label>
              <input
                value={form.cost}
                onChange={(e) => setForm((p) => ({ ...p, cost: e.target.value }))}
                placeholder="مثال: 120,000 ج.م / سنة"
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-bold mb-1">بنود وملاحظات العقد</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder="تفاصيل التغطية، زمن الاستجابة، الشروط..."
                className="w-full px-3 py-2 rounded-xl text-sm theme-input"
              />
            </div>
          </div>

          <DevicePhotosField
            photos={form.photos}
            onChange={(photos) => setForm((p) => ({ ...p, photos }))}
            title={`عقد ${form.companyName}`}
            label="صور مستندات العقد (Cloudinary)"
            hint="ارفع أو التقط صور أوراق العقد الموقعة لحفظها مع سجل الشركة."
          />

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer"
              style={{ borderColor: 'var(--border)', color: 'var(--text-light)' }}
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
              style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
            >
              <FloppyDisk size={16} weight="bold" />
              <span>{form.id ? 'حفظ التعديلات' : 'حفظ العقد'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Contracts List */}
      {filteredContracts.length === 0 ? (
        <div className="theme-card rounded-2xl p-10 text-center space-y-2">
          <Buildings size={36} className="mx-auto opacity-50 text-[var(--primary)]" weight="duotone" />
          <p className="text-sm font-bold">لا توجد عقود صيانة مسجلة مطابقة</p>
          <p className="text-xs" style={{ color: 'var(--text-light)' }}>
            أضف عقد صيانة جديداً لإدارة الشركات والزيارات والأجهزة المرتبطة بها تلقائياً.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredContracts.map((contract) => {
            const st = getContractStatus(contract.startDate, contract.endDate);
            const stCls =
              st.status === 'active'
                ? 'bg-emerald-500/15 text-emerald-400'
                : st.status === 'expiring'
                ? 'bg-amber-500/15 text-amber-400'
                : st.status === 'expired'
                ? 'bg-rose-500/15 text-rose-400'
                : 'bg-slate-500/15 text-slate-400';

            const linkedIndexedDevices = devices
              .map((d, idx) => ({ device: d, absIndex: idx }))
              .filter(
                ({ device }) =>
                  (device.maintenanceContract || '').trim().toLowerCase() ===
                  contract.companyName.trim().toLowerCase()
              );

            const isExpanded = expandedId === contract.id;
            const visits = contract.visits || [];

            return (
              <div key={contract.id} className="theme-card rounded-2xl overflow-hidden">
                {/* Contract Summary Header */}
                <div className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Buildings size={20} className="text-[var(--primary)]" weight="duotone" />
                        <h3 className="text-base font-black">{contract.companyName}</h3>
                        {contract.contractTitle && (
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/10">
                            {contract.contractTitle}
                          </span>
                        )}
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${stCls}`}>
                          {st.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-4 flex-wrap text-xs" style={{ color: 'var(--text-light)' }}>
                        <span>نوع العقد: <strong style={{ color: 'var(--text)' }}>{contract.contractType}</strong></span>
                        {(contract.startDate || contract.endDate) && (
                          <span className="font-num">
                            الفترة: {contract.startDate || '—'} ← {contract.endDate || '—'}
                          </span>
                        )}
                        {contract.contactPerson && (
                          <span className="inline-flex items-center gap-1">
                            <User size={13} /> {contract.contactPerson}
                          </span>
                        )}
                        {contract.phone && (
                          <span className="inline-flex items-center gap-1 font-num" dir="ltr">
                            <Phone size={13} /> {contract.phone}
                          </span>
                        )}
                        {contract.cost && <span>القيمة: <strong>{contract.cost}</strong></span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setAssigningContract(contract)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-500/15 text-sky-400 hover:bg-sky-500/25 cursor-pointer"
                      >
                        <LinkSimple size={14} weight="bold" />
                        <span>الأجهزة ({linkedIndexedDevices.length})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setExpandedId(contract.id);
                          setVisitFormContractId(
                            visitFormContractId === contract.id ? null : contract.id
                          );
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 cursor-pointer"
                      >
                        <CalendarPlus size={14} weight="bold" />
                        <span>إضافة زيارة</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const ok = printContractReport(
                            contract,
                            linkedIndexedDevices.map((x) => x.device),
                            fieldNames,
                            printSettings,
                            facilityName
                          );
                          if (!ok) toast.error('يرجى السماح بالنوافذ المنبثقة');
                        }}
                        title="طباعة تقرير العقد"
                        className="p-2 rounded-xl bg-indigo-500/15 text-indigo-400 hover:bg-indigo-500/25 cursor-pointer"
                      >
                        <Printer size={15} weight="bold" />
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditContractForm(contract)}
                        title="تعديل العقد"
                        className="p-2 rounded-xl bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 cursor-pointer"
                      >
                        <PencilSimple size={15} weight="bold" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`حذف عقد شركة "${contract.companyName}"؟`)) {
                            deleteContract(contract.id);
                            toast.success('تم حذف العقد');
                          }
                        }}
                        title="حذف العقد"
                        className="p-2 rounded-xl bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                      >
                        <Trash size={15} weight="bold" />
                      </button>
                    </div>
                  </div>

                  {/* Quick Metrics Strip + Expand Toggle */}
                  <div className="flex items-center justify-between gap-3 flex-wrap pt-2 border-t text-xs" style={{ borderColor: 'var(--border)' }}>
                    <div className="flex items-center gap-4 flex-wrap">
                      <span>
                        الزيارات المنفذة:{' '}
                        <strong className="font-num">
                          {visits.length} / {contract.plannedVisits || '∞'}
                        </strong>
                      </span>
                      <span>
                        الأجهزة المشمولة:{' '}
                        <strong className="font-num">{linkedIndexedDevices.length} جهاز</strong>
                      </span>
                      {contract.photos && contract.photos.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxState({
                              photos: contract.photos || [],
                              title: `مستندات عقد ${contract.companyName}`,
                            })
                          }
                          className="underline font-bold cursor-pointer"
                          style={{ color: 'var(--primary)' }}
                        >
                          📷 عرض صور العقد ({contract.photos.length})
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : contract.id)}
                      className="text-xs font-extrabold px-3 py-1 rounded-lg border cursor-pointer"
                      style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
                    >
                      {isExpanded ? 'إخفاء التفاصيل ▲' : 'عرض الأجهزة والزيارات ▼'}
                    </button>
                  </div>
                </div>

                {/* Expanded Section: Visits, Devices & Photos */}
                {isExpanded && (
                  <div
                    className="p-4 sm:p-5 border-t space-y-5"
                    style={{ borderColor: 'var(--border)', background: 'rgba(var(--primary-rgb), 0.03)' }}
                  >
                    {contract.notes && (
                      <div className="text-xs p-3 rounded-xl border" style={{ borderColor: 'var(--border)', background: 'var(--card)' }}>
                        <strong>ملاحظات العقد:</strong> {contract.notes}
                      </div>
                    )}

                    {/* Add Visit Form */}
                    {visitFormContractId === contract.id && (
                      <form
                        onSubmit={(e) => handleSaveVisit(e, contract.id)}
                        className="theme-card rounded-xl p-4 space-y-3 border"
                        style={{ borderColor: 'var(--primary)' }}
                      >
                        <h4 className="text-xs sm:text-sm font-extrabold">📅 تسجيل زيارة صيانة جديدة للعقد</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-bold mb-1">تاريخ الزيارة *</label>
                            <input
                              type="date"
                              value={vDate}
                              onChange={(e) => setVDate(e.target.value)}
                              required
                              className="w-full px-3 py-2 rounded-xl text-xs theme-input"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold mb-1">نوع الزيارة</label>
                            <input
                              value={vType}
                              onChange={(e) => setVType(e.target.value)}
                              placeholder="وقائية / إصلاح / معايرة..."
                              className="w-full px-3 py-2 rounded-xl text-xs theme-input"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold mb-1">اسم المهندس</label>
                            <input
                              value={vEngineer}
                              onChange={(e) => setVEngineer(e.target.value)}
                              placeholder={contract.contactPerson || 'اسم مهندس الشركة'}
                              className="w-full px-3 py-2 rounded-xl text-xs theme-input"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block text-xs font-bold mb-1">ملخص الزيارة والأجهزة المفحوصة</label>
                            <textarea
                              rows={2}
                              value={vSummary}
                              onChange={(e) => setVSummary(e.target.value)}
                              placeholder="تفاصيل ما تم في الزيارة..."
                              className="w-full px-3 py-2 rounded-xl text-xs theme-input"
                            />
                          </div>
                        </div>

                        <DevicePhotosField
                          photos={vPhotos}
                          onChange={setVPhotos}
                          title={`زيارة ${contract.companyName}`}
                          label="صور تقرير الزيارة (Cloudinary)"
                          hint="ارفع أو التقط صورة لتقرير الزيارة أو توقيع المهندس."
                        />

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setVisitFormContractId(null)}
                            className="px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer"
                            style={{ borderColor: 'var(--border)', color: 'var(--text-light)' }}
                          >
                            إلغاء
                          </button>
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold text-white cursor-pointer"
                            style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
                          >
                            <FloppyDisk size={14} weight="bold" />
                            <span>حفظ الزيارة</span>
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Visits List */}
                    <div className="space-y-2">
                      <h4 className="text-xs sm:text-sm font-extrabold">📅 سجل الزيارات خلال العقد ({visits.length})</h4>
                      {visits.length === 0 ? (
                        <p className="text-xs" style={{ color: 'var(--text-light)' }}>
                          لا توجد زيارات مسجلة لهذا العقد بعد.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {visits.map((v) => (
                            <div
                              key={v.id}
                              className="p-3 rounded-xl border space-y-1.5"
                              style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 text-xs">
                                  <span className="font-extrabold text-[var(--primary)]">{v.visitType}</span>
                                  <span className="font-num" style={{ color: 'var(--text-light)' }}>{v.date}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm('حذف هذه الزيارة؟')) {
                                      deleteContractVisit(contract.id, v.id);
                                    }
                                  }}
                                  className="p-1 rounded text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                                >
                                  <Trash size={13} />
                                </button>
                              </div>
                              {v.engineerName && (
                                <div className="text-[11px]" style={{ color: 'var(--text-light)' }}>
                                  المهندس: <strong style={{ color: 'var(--text)' }}>{v.engineerName}</strong>
                                </div>
                              )}
                              {v.summary && <p className="text-xs">{v.summary}</p>}
                              {v.photos && v.photos.length > 0 && (
                                <div className="flex gap-1.5 flex-wrap pt-1">
                                  {v.photos.map((url, idx) => (
                                    <img
                                      key={`${url}-${idx}`}
                                      src={getCloudinaryThumbUrl(url, 80)}
                                      alt=""
                                      onClick={() =>
                                        setLightboxState({
                                          photos: v.photos || [],
                                          title: `زيارة ${contract.companyName} (${v.date})`,
                                        })
                                      }
                                      className="w-11 h-11 rounded-lg object-cover border cursor-pointer hover:scale-105 transition"
                                      style={{ borderColor: 'var(--border)' }}
                                    />
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Linked Devices List */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs sm:text-sm font-extrabold">
                          🔬 الأجهزة المرتبطة بهذا العقد ({linkedIndexedDevices.length})
                        </h4>
                        <button
                          type="button"
                          onClick={() => setAssigningContract(contract)}
                          className="text-xs font-bold underline cursor-pointer"
                          style={{ color: 'var(--primary)' }}
                        >
                          تعديل قائمة الأجهزة
                        </button>
                      </div>

                      {linkedIndexedDevices.length === 0 ? (
                        <p className="text-xs" style={{ color: 'var(--text-light)' }}>
                          لا توجد أجهزة مرتبطة بشركة "{contract.companyName}" بعد. اضغط "الأجهزة" لاختيار الأجهزة وربطها تلقائياً.
                        </p>
                      ) : (
                        <div className="overflow-x-auto rounded-xl border" style={{ borderColor: 'var(--border)', background: 'var(--card)' }}>
                          <table className="w-full text-right text-xs border-collapse">
                            <thead>
                              <tr style={{ background: 'rgba(var(--primary-rgb), 0.1)' }}>
                                <th className="px-3 py-2">#</th>
                                <th className="px-3 py-2">{fieldNames.department}</th>
                                <th className="px-3 py-2">{fieldNames.deviceName}</th>
                                <th className="px-3 py-2">{fieldNames.brand} / {fieldNames.model}</th>
                                <th className="px-3 py-2">{fieldNames.serialNumber}</th>
                                <th className="px-3 py-2">{fieldNames.condition}</th>
                                <th className="px-3 py-2">سجل الصيانة</th>
                              </tr>
                            </thead>
                            <tbody>
                              {linkedIndexedDevices.map(({ device: d, absIndex }, i) => (
                                <tr key={absIndex} className="border-t" style={{ borderColor: 'var(--border)' }}>
                                  <td className="px-3 py-2 font-num">{i + 1}</td>
                                  <td className="px-3 py-2">{d.department}</td>
                                  <td className="px-3 py-2 font-bold">{d.deviceName}</td>
                                  <td className="px-3 py-2">{[d.brand, d.model].filter(Boolean).join(' / ') || '-'}</td>
                                  <td className="px-3 py-2 font-mono">{d.serialNumber || '-'}</td>
                                  <td className="px-3 py-2">{d.condition}</td>
                                  <td className="px-3 py-2">
                                    <button
                                      type="button"
                                      onClick={() => setMaintenanceDeviceIndex(absIndex)}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 cursor-pointer"
                                    >
                                      <Wrench size={12} />
                                      <span>الصيانة ({(d.maintenanceLogs || []).length})</span>
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Assign Devices Modal */}
      {assigningContract && (
        <AssignDevicesModal
          contract={assigningContract}
          onClose={() => setAssigningContract(null)}
          onSave={(indices) => {
            assignDevicesToContract(assigningContract.companyName, indices);
            toast.success(`تم تحديث الأجهزة المرتبطة بشركة ${assigningContract.companyName}`);
            setAssigningContract(null);
          }}
        />
      )}

      {lightboxState && (
        <PhotoLightboxModal
          photos={lightboxState.photos}
          title={lightboxState.title}
          onClose={() => setLightboxState(null)}
        />
      )}
    </div>
  );
}

function AssignDevicesModal({
  contract,
  onClose,
  onSave,
}: {
  contract: MaintenanceContractRecord;
  onClose: () => void;
  onSave: (indices: number[]) => void;
}) {
  const devices = useAppStore((s) => s.devices);
  const [search, setSearch] = useState('');
  const [dept, setDept] = useState('');
  const [selected, setSelected] = useState<Set<number>>(() => {
    const init = new Set<number>();
    devices.forEach((d, idx) => {
      if (
        (d.maintenanceContract || '').trim().toLowerCase() ===
        contract.companyName.trim().toLowerCase()
      ) {
        init.add(idx);
      }
    });
    return init;
  });

  const departments = useMemo(
    () =>
      [...new Set(devices.map((d) => d.department).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, 'ar')
      ),
    [devices]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return devices
      .map((d, idx) => ({ device: d, absIndex: idx }))
      .filter(({ device: d }) => {
        if (dept && d.department !== dept) return false;
        if (!q) return true;
        return [d.deviceName, d.department, d.brand, d.model, d.serialNumber]
          .join(' ')
          .toLowerCase()
          .includes(q);
      });
  }, [devices, search, dept]);

  const toggle = (idx: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
      >
        <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
          <h3 className="text-sm sm:text-base font-extrabold flex items-center gap-2">
            <CheckSquare size={18} className="text-[var(--primary)]" weight="duotone" />
            <span>ربط أجهزة بعقد: {contract.companyName}</span>
          </h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <div className="p-4 border-b flex flex-wrap gap-2.5" style={{ borderColor: 'var(--border)' }}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث باسم الجهاز أو القسم أو السيريال..."
            className="flex-1 min-w-[180px] px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
          />
          <select
            value={dept}
            onChange={(e) => setDept(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
          >
            <option value="">كل الأقسام</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="p-4 overflow-y-auto space-y-1.5 flex-1">
          {visible.length === 0 ? (
            <p className="text-center text-xs py-6" style={{ color: 'var(--text-light)' }}>
              لا توجد أجهزة مطابقة
            </p>
          ) : (
            visible.map(({ device: d, absIndex }) => {
              const checked = selected.has(absIndex);
              return (
                <label
                  key={absIndex}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl border cursor-pointer transition"
                  style={{
                    borderColor: checked ? 'var(--primary)' : 'var(--border)',
                    background: checked ? 'rgba(var(--primary-rgb), 0.1)' : 'var(--bg)',
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(absIndex)}
                      style={{ accentColor: 'var(--primary)' }}
                      className="w-4 h-4 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{d.deviceName}</div>
                      <div className="text-[11px] truncate" style={{ color: 'var(--text-light)' }}>
                        {d.department} {d.brand ? `• ${d.brand}` : ''} {d.serialNumber ? `• SN: ${d.serialNumber}` : ''}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 shrink-0">
                    {d.maintenanceContract || 'لا يوجد'}
                  </span>
                </label>
              );
            })
          )}
        </div>

        <div className="px-5 py-3 border-t flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
          <span className="text-xs font-bold" style={{ color: 'var(--text-light)' }}>
            المحدد: <strong className="font-num">{selected.size}</strong> جهاز
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer"
              style={{ borderColor: 'var(--border)', color: 'var(--text-light)' }}
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={() => onSave(Array.from(selected))}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
              style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
            >
              حفظ وربط الأجهزة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatMiniCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="theme-card rounded-2xl p-3.5 text-center border-t-3" style={{ borderTopColor: color }}>
      <div className="text-2xl font-black font-num" style={{ color }}>
        {value}
      </div>
      <div className="text-[11px] font-bold mt-1" style={{ color: 'var(--text-light)' }}>
        {label}
      </div>
    </div>
  );
}
