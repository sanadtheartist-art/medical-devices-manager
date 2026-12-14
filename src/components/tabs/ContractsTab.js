import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { Buildings, CalendarPlus, CheckSquare, FileText, FloppyDisk, LinkSimple, MagnifyingGlass, PencilSimple, Phone, PlusCircle, Printer, Trash, User, Wrench, X, } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { getCloudinaryThumbUrl } from '../../services/cloudinary';
import { useAppStore } from '../../store/useAppStore';
import { DEFAULT_CONTRACT_TYPES, getContractStatus } from '../../utils/devices';
import { printContractReport } from '../../utils/export';
import { DevicePhotosField } from '../DevicePhotosField';
import { PageIntro } from '../PageIntro';
import { PhotoLightboxModal } from '../PhotoLightboxModal';
const EMPTY_CONTRACT_FORM = {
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
    const [form, setForm] = useState(EMPTY_CONTRACT_FORM);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [expandedId, setExpandedId] = useState(null);
    const [assigningContract, setAssigningContract] = useState(null);
    const [visitFormContractId, setVisitFormContractId] = useState(null);
    const [lightboxState, setLightboxState] = useState(null);
    // Visit form state
    const [vDate, setVDate] = useState(() => new Date().toISOString().slice(0, 10));
    const [vType, setVType] = useState('زيارة صيانة وقائية');
    const [vEngineer, setVEngineer] = useState('');
    const [vSummary, setVSummary] = useState('');
    const [vPhotos, setVPhotos] = useState([]);
    // Companies already used in devices.maintenanceContract without a contract record yet
    const unlinkedCompanies = useMemo(() => {
        const existingNames = new Set(contracts.map((c) => c.companyName.trim().toLowerCase()));
        const counts = new Map();
        for (const d of devices) {
            const name = (d.maintenanceContract || '').trim();
            if (!name || name === 'لا يوجد')
                continue;
            if (existingNames.has(name.toLowerCase()))
                continue;
            const cur = counts.get(name.toLowerCase());
            if (cur)
                cur.count++;
            else
                counts.set(name.toLowerCase(), { name, count: 1 });
        }
        return Array.from(counts.values()).sort((a, b) => b.count - a.count);
    }, [devices, contracts]);
    const analytics = useMemo(() => {
        let active = 0;
        let expiring = 0;
        let expired = 0;
        let totalVisits = 0;
        const contractCompanySet = new Set();
        for (const c of contracts) {
            contractCompanySet.add(c.companyName.trim().toLowerCase());
            const st = getContractStatus(c.startDate, c.endDate).status;
            if (st === 'active')
                active++;
            else if (st === 'expiring')
                expiring++;
            else if (st === 'expired')
                expired++;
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
            if (statusFilter !== 'all' && st !== statusFilter)
                return false;
            if (!q)
                return true;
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
    const openEditContractForm = (c) => {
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
    const handleSaveContract = (e) => {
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
        }
        else {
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
    const handleSaveVisit = (e, contractId) => {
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
    return (_jsxs("div", { className: "space-y-5", children: [_jsx(PageIntro, { title: "\u0639\u0642\u0648\u062F \u0627\u0644\u0635\u064A\u0627\u0646\u0629", text: "\u0627\u0644\u0639\u0642\u062F \u0627\u062A\u0641\u0627\u0642 \u0645\u0639 \u0634\u0631\u0643\u0629 \u062A\u0635\u0648\u0646 \u0627\u0644\u0623\u062C\u0647\u0632\u0629. \u0623\u0636\u0641 \u0627\u0644\u0639\u0642\u062F\u060C \u062B\u0645 \u0627\u0631\u0628\u0637\u0647 \u0628\u0627\u0644\u0623\u062C\u0647\u0632\u0629 \u0627\u0644\u062A\u064A \u062A\u063A\u0637\u064A\u0647\u0627." }), _jsxs("div", { className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3", children: [_jsx(StatMiniCard, { label: "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0639\u0642\u0648\u062F", value: analytics.totalContracts, color: "var(--primary)" }), _jsx(StatMiniCard, { label: "\u0639\u0642\u0648\u062F \u0633\u0627\u0631\u064A\u0629", value: analytics.active, color: "#10b981" }), _jsx(StatMiniCard, { label: "\u062A\u0646\u062A\u0647\u064A \u0642\u0631\u064A\u0628\u0627\u064B (\u226430 \u064A\u0648\u0645)", value: analytics.expiring, color: "#f59e0b" }), _jsx(StatMiniCard, { label: "\u0639\u0642\u0648\u062F \u0645\u0646\u062A\u0647\u064A\u0629", value: analytics.expired, color: "#f43f5e" }), _jsx(StatMiniCard, { label: "\u0623\u062C\u0647\u0632\u0629 \u0645\u063A\u0637\u0627\u0629 \u0628\u0639\u0642\u0648\u062F", value: analytics.coveredDevices, color: "#38bdf8" }), _jsx(StatMiniCard, { label: "\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0632\u064A\u0627\u0631\u0627\u062A", value: analytics.totalVisits, color: "#a855f7" })] }), unlinkedCompanies.length > 0 && (_jsxs("div", { className: "rounded-2xl p-4 border space-y-2", style: {
                    background: 'rgba(var(--primary-rgb), 0.08)',
                    borderColor: 'rgba(var(--primary-rgb), 0.25)',
                }, children: [_jsx("div", { className: "text-xs font-extrabold", style: { color: 'var(--primary)' }, children: "\uD83C\uDFE2 \u0634\u0631\u0643\u0627\u062A \u0645\u0633\u062C\u0644\u0629 \u0641\u064A \u0627\u0644\u0623\u062C\u0647\u0632\u0629 \u0628\u062F\u0648\u0646 \u0645\u0644\u0641 \u0639\u0642\u062F \u0645\u0641\u0635\u0644 \u0628\u0639\u062F (\u0627\u0636\u063A\u0637 \u0644\u0625\u0646\u0634\u0627\u0621 \u0645\u0644\u0641 \u0639\u0642\u062F):" }), _jsx("div", { className: "flex flex-wrap gap-2", children: unlinkedCompanies.map((item) => (_jsxs("button", { type: "button", onClick: () => openNewContractForm(item.name), className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border cursor-pointer transition hover:border-[var(--primary)]", style: { background: 'var(--card)', borderColor: 'var(--border)' }, children: [_jsx(PlusCircle, { size: 14, className: "text-[var(--primary)]" }), _jsx("span", { children: item.name }), _jsxs("span", { className: "text-[10px] opacity-75 font-num", children: ["(", item.count, " \u062C\u0647\u0627\u0632)"] })] }, item.name))) })] })), _jsxs("div", { className: "theme-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3", children: [_jsxs("div", { className: "flex flex-wrap items-center gap-2.5 flex-1", children: [_jsxs("div", { className: "relative flex-1 min-w-[200px]", children: [_jsx(MagnifyingGlass, { size: 15, className: "absolute right-3 top-1/2 -translate-y-1/2", style: { color: 'var(--text-light)' } }), _jsx("input", { type: "text", value: search, onChange: (e) => setSearch(e.target.value), placeholder: "\u0628\u062D\u062B \u0628\u0627\u0633\u0645 \u0627\u0644\u0634\u0631\u0643\u0629 \u0623\u0648 \u0631\u0642\u0645 \u0627\u0644\u0639\u0642\u062F \u0623\u0648 \u0627\u0644\u0645\u0647\u0646\u062F\u0633...", className: "w-full pr-9 pl-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("select", { value: statusFilter, onChange: (e) => setStatusFilter(e.target.value), className: "px-3 py-2 rounded-xl text-xs sm:text-sm theme-input", children: [_jsx("option", { value: "all", children: "\u0643\u0644 \u0627\u0644\u062D\u0627\u0644\u0627\u062A" }), _jsx("option", { value: "active", children: "\u0633\u0627\u0631\u064A" }), _jsx("option", { value: "expiring", children: "\u064A\u0646\u062A\u0647\u064A \u0642\u0631\u064A\u0628\u0627\u064B" }), _jsx("option", { value: "expired", children: "\u0645\u0646\u062A\u0647\u064A" })] })] }), _jsxs("button", { type: "button", onClick: () => openNewContractForm(''), className: "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(PlusCircle, { size: 17, weight: "bold" }), _jsx("span", { children: "\u0625\u0636\u0627\u0641\u0629 \u0639\u0642\u062F \u0635\u064A\u0627\u0646\u0629 \u062C\u062F\u064A\u062F" })] })] }), formOpen && (_jsxs("form", { onSubmit: handleSaveContract, className: "theme-card rounded-2xl p-5 space-y-4 border-2", style: { borderColor: 'var(--primary)' }, children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("h3", { className: "text-base font-extrabold flex items-center gap-2", children: [_jsx(FileText, { size: 19, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("span", { children: form.id ? 'تعديل عقد الصيانة' : 'إضافة عقد صيانة جديد' })] }), _jsx("button", { type: "button", onClick: () => setFormOpen(false), className: "w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 cursor-pointer", children: _jsx(X, { size: 18 }) })] }), _jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0627\u0633\u0645 \u0627\u0644\u0634\u0631\u0643\u0629 / \u0627\u0644\u0645\u0648\u0631\u062F *" }), _jsx("input", { value: form.companyName, onChange: (e) => setForm((p) => ({ ...p, companyName: e.target.value })), placeholder: "\u0645\u062B\u0627\u0644: \u0643\u064A\u0645\u064A\u062A / \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629 \u0627\u0644\u0645\u0635\u0631\u064A\u0629", required: true, className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0631\u0642\u0645 / \u0645\u0633\u0645\u0649 \u0627\u0644\u0639\u0642\u062F" }), _jsx("input", { value: form.contractTitle, onChange: (e) => setForm((p) => ({ ...p, contractTitle: e.target.value })), placeholder: "\u0645\u062B\u0627\u0644: \u0639\u0642\u062F \u0635\u064A\u0627\u0646\u0629 2026 - \u0631\u0642\u0645 14", className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0646\u0648\u0639 \u0627\u0644\u0639\u0642\u062F" }), _jsx("input", { list: "contract-type-list", value: form.contractType, onChange: (e) => setForm((p) => ({ ...p, contractType: e.target.value })), className: "w-full px-3 py-2 rounded-xl text-sm theme-input" }), _jsx("datalist", { id: "contract-type-list", children: DEFAULT_CONTRACT_TYPES.map((t) => (_jsx("option", { value: t }, t))) })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u062A\u0627\u0631\u064A\u062E \u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u0639\u0642\u062F" }), _jsx("input", { type: "date", value: form.startDate, onChange: (e) => setForm((p) => ({ ...p, startDate: e.target.value })), className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u062A\u0627\u0631\u064A\u062E \u0627\u0646\u062A\u0647\u0627\u0621 \u0627\u0644\u0639\u0642\u062F" }), _jsx("input", { type: "date", value: form.endDate, onChange: (e) => setForm((p) => ({ ...p, endDate: e.target.value })), className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0639\u062F\u062F \u0627\u0644\u0632\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u0645\u062E\u0637\u0637\u0629" }), _jsx("input", { type: "number", min: 0, max: 100, value: form.plannedVisits, onChange: (e) => setForm((p) => ({ ...p, plannedVisits: Number(e.target.value) || 0 })), className: "w-full px-3 py-2 rounded-xl text-sm theme-input font-num" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0627\u0644\u0645\u0647\u0646\u062F\u0633 / \u0645\u0633\u0624\u0648\u0644 \u0627\u0644\u062A\u0648\u0627\u0635\u0644" }), _jsx("input", { value: form.contactPerson, onChange: (e) => setForm((p) => ({ ...p, contactPerson: e.target.value })), placeholder: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0647\u0646\u062F\u0633 \u0627\u0644\u0645\u0633\u0624\u0648\u0644", className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0631\u0642\u0645 \u0627\u0644\u0647\u0627\u062A\u0641" }), _jsx("input", { value: form.phone, onChange: (e) => setForm((p) => ({ ...p, phone: e.target.value })), placeholder: "01xxxxxxxxx", dir: "ltr", className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0642\u064A\u0645\u0629 \u0627\u0644\u0639\u0642\u062F (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)" }), _jsx("input", { value: form.cost, onChange: (e) => setForm((p) => ({ ...p, cost: e.target.value })), placeholder: "\u0645\u062B\u0627\u0644: 120,000 \u062C.\u0645 / \u0633\u0646\u0629", className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] }), _jsxs("div", { className: "sm:col-span-2 lg:col-span-3", children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0628\u0646\u0648\u062F \u0648\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0639\u0642\u062F" }), _jsx("textarea", { rows: 2, value: form.notes, onChange: (e) => setForm((p) => ({ ...p, notes: e.target.value })), placeholder: "\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u062A\u063A\u0637\u064A\u0629\u060C \u0632\u0645\u0646 \u0627\u0644\u0627\u0633\u062A\u062C\u0627\u0628\u0629\u060C \u0627\u0644\u0634\u0631\u0648\u0637...", className: "w-full px-3 py-2 rounded-xl text-sm theme-input" })] })] }), _jsx(DevicePhotosField, { photos: form.photos, onChange: (photos) => setForm((p) => ({ ...p, photos })), title: `عقد ${form.companyName}`, label: "\u0635\u0648\u0631 \u0645\u0633\u062A\u0646\u062F\u0627\u062A \u0627\u0644\u0639\u0642\u062F (Cloudinary)", hint: "\u0627\u0631\u0641\u0639 \u0623\u0648 \u0627\u0644\u062A\u0642\u0637 \u0635\u0648\u0631 \u0623\u0648\u0631\u0627\u0642 \u0627\u0644\u0639\u0642\u062F \u0627\u0644\u0645\u0648\u0642\u0639\u0629 \u0644\u062D\u0641\u0638\u0647\u0627 \u0645\u0639 \u0633\u062C\u0644 \u0627\u0644\u0634\u0631\u0643\u0629." }), _jsxs("div", { className: "flex items-center justify-end gap-2.5", children: [_jsx("button", { type: "button", onClick: () => setFormOpen(false), className: "px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer", style: { borderColor: 'var(--border)', color: 'var(--text-light)' }, children: "\u0625\u0644\u063A\u0627\u0621" }), _jsxs("button", { type: "submit", className: "inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(FloppyDisk, { size: 16, weight: "bold" }), _jsx("span", { children: form.id ? 'حفظ التعديلات' : 'حفظ العقد' })] })] })] })), filteredContracts.length === 0 ? (_jsxs("div", { className: "theme-card rounded-2xl p-10 text-center space-y-2", children: [_jsx(Buildings, { size: 36, className: "mx-auto opacity-50 text-[var(--primary)]", weight: "duotone" }), _jsx("p", { className: "text-sm font-bold", children: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0639\u0642\u0648\u062F \u0635\u064A\u0627\u0646\u0629 \u0645\u0633\u062C\u0644\u0629 \u0645\u0637\u0627\u0628\u0642\u0629" }), _jsx("p", { className: "text-xs", style: { color: 'var(--text-light)' }, children: "\u0623\u0636\u0641 \u0639\u0642\u062F \u0635\u064A\u0627\u0646\u0629 \u062C\u062F\u064A\u062F\u0627\u064B \u0644\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0634\u0631\u0643\u0627\u062A \u0648\u0627\u0644\u0632\u064A\u0627\u0631\u0627\u062A \u0648\u0627\u0644\u0623\u062C\u0647\u0632\u0629 \u0627\u0644\u0645\u0631\u062A\u0628\u0637\u0629 \u0628\u0647\u0627 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B." })] })) : (_jsx("div", { className: "space-y-4", children: filteredContracts.map((contract) => {
                    const st = getContractStatus(contract.startDate, contract.endDate);
                    const stCls = st.status === 'active'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : st.status === 'expiring'
                            ? 'bg-amber-500/15 text-amber-400'
                            : st.status === 'expired'
                                ? 'bg-rose-500/15 text-rose-400'
                                : 'bg-slate-500/15 text-slate-400';
                    const linkedIndexedDevices = devices
                        .map((d, idx) => ({ device: d, absIndex: idx }))
                        .filter(({ device }) => (device.maintenanceContract || '').trim().toLowerCase() ===
                        contract.companyName.trim().toLowerCase());
                    const isExpanded = expandedId === contract.id;
                    const visits = contract.visits || [];
                    return (_jsxs("div", { className: "theme-card rounded-2xl overflow-hidden", children: [_jsxs("div", { className: "p-4 sm:p-5 space-y-3", children: [_jsxs("div", { className: "flex items-start justify-between gap-3 flex-wrap", children: [_jsxs("div", { className: "space-y-1", children: [_jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsx(Buildings, { size: 20, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("h3", { className: "text-base font-black", children: contract.companyName }), contract.contractTitle && (_jsx("span", { className: "text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/10", children: contract.contractTitle })), _jsx("span", { className: `px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${stCls}`, children: st.label })] }), _jsxs("div", { className: "flex items-center gap-4 flex-wrap text-xs", style: { color: 'var(--text-light)' }, children: [_jsxs("span", { children: ["\u0646\u0648\u0639 \u0627\u0644\u0639\u0642\u062F: ", _jsx("strong", { style: { color: 'var(--text)' }, children: contract.contractType })] }), (contract.startDate || contract.endDate) && (_jsxs("span", { className: "font-num", children: ["\u0627\u0644\u0641\u062A\u0631\u0629: ", contract.startDate || '—', " \u2190 ", contract.endDate || '—'] })), contract.contactPerson && (_jsxs("span", { className: "inline-flex items-center gap-1", children: [_jsx(User, { size: 13 }), " ", contract.contactPerson] })), contract.phone && (_jsxs("span", { className: "inline-flex items-center gap-1 font-num", dir: "ltr", children: [_jsx(Phone, { size: 13 }), " ", contract.phone] })), contract.cost && _jsxs("span", { children: ["\u0627\u0644\u0642\u064A\u0645\u0629: ", _jsx("strong", { children: contract.cost })] })] })] }), _jsxs("div", { className: "flex items-center gap-1.5 flex-wrap", children: [_jsxs("button", { type: "button", onClick: () => setAssigningContract(contract), className: "inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-500/15 text-sky-400 hover:bg-sky-500/25 cursor-pointer", children: [_jsx(LinkSimple, { size: 14, weight: "bold" }), _jsxs("span", { children: ["\u0627\u0644\u0623\u062C\u0647\u0632\u0629 (", linkedIndexedDevices.length, ")"] })] }), _jsxs("button", { type: "button", onClick: () => {
                                                            setExpandedId(contract.id);
                                                            setVisitFormContractId(visitFormContractId === contract.id ? null : contract.id);
                                                        }, className: "inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 cursor-pointer", children: [_jsx(CalendarPlus, { size: 14, weight: "bold" }), _jsx("span", { children: "\u0625\u0636\u0627\u0641\u0629 \u0632\u064A\u0627\u0631\u0629" })] }), _jsx("button", { type: "button", onClick: () => {
                                                            const ok = printContractReport(contract, linkedIndexedDevices.map((x) => x.device), fieldNames, printSettings, facilityName);
                                                            if (!ok)
                                                                toast.error('يرجى السماح بالنوافذ المنبثقة');
                                                        }, title: "\u0637\u0628\u0627\u0639\u0629 \u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0639\u0642\u062F", className: "p-2 rounded-xl bg-indigo-500/15 text-indigo-400 hover:bg-indigo-500/25 cursor-pointer", children: _jsx(Printer, { size: 15, weight: "bold" }) }), _jsx("button", { type: "button", onClick: () => openEditContractForm(contract), title: "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0639\u0642\u062F", className: "p-2 rounded-xl bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 cursor-pointer", children: _jsx(PencilSimple, { size: 15, weight: "bold" }) }), _jsx("button", { type: "button", onClick: () => {
                                                            if (window.confirm(`حذف عقد شركة "${contract.companyName}"؟`)) {
                                                                deleteContract(contract.id);
                                                                toast.success('تم حذف العقد');
                                                            }
                                                        }, title: "\u062D\u0630\u0641 \u0627\u0644\u0639\u0642\u062F", className: "p-2 rounded-xl bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer", children: _jsx(Trash, { size: 15, weight: "bold" }) })] })] }), _jsxs("div", { className: "flex items-center justify-between gap-3 flex-wrap pt-2 border-t text-xs", style: { borderColor: 'var(--border)' }, children: [_jsxs("div", { className: "flex items-center gap-4 flex-wrap", children: [_jsxs("span", { children: ["\u0627\u0644\u0632\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u0645\u0646\u0641\u0630\u0629:", ' ', _jsxs("strong", { className: "font-num", children: [visits.length, " / ", contract.plannedVisits || '∞'] })] }), _jsxs("span", { children: ["\u0627\u0644\u0623\u062C\u0647\u0632\u0629 \u0627\u0644\u0645\u0634\u0645\u0648\u0644\u0629:", ' ', _jsxs("strong", { className: "font-num", children: [linkedIndexedDevices.length, " \u062C\u0647\u0627\u0632"] })] }), contract.photos && contract.photos.length > 0 && (_jsxs("button", { type: "button", onClick: () => setLightboxState({
                                                            photos: contract.photos || [],
                                                            title: `مستندات عقد ${contract.companyName}`,
                                                        }), className: "underline font-bold cursor-pointer", style: { color: 'var(--primary)' }, children: ["\uD83D\uDCF7 \u0639\u0631\u0636 \u0635\u0648\u0631 \u0627\u0644\u0639\u0642\u062F (", contract.photos.length, ")"] }))] }), _jsx("button", { type: "button", onClick: () => setExpandedId(isExpanded ? null : contract.id), className: "text-xs font-extrabold px-3 py-1 rounded-lg border cursor-pointer", style: { borderColor: 'var(--primary)', color: 'var(--primary)' }, children: isExpanded ? 'إخفاء التفاصيل ▲' : 'عرض الأجهزة والزيارات ▼' })] })] }), isExpanded && (_jsxs("div", { className: "p-4 sm:p-5 border-t space-y-5", style: { borderColor: 'var(--border)', background: 'rgba(var(--primary-rgb), 0.03)' }, children: [contract.notes && (_jsxs("div", { className: "text-xs p-3 rounded-xl border", style: { borderColor: 'var(--border)', background: 'var(--card)' }, children: [_jsx("strong", { children: "\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0639\u0642\u062F:" }), " ", contract.notes] })), visitFormContractId === contract.id && (_jsxs("form", { onSubmit: (e) => handleSaveVisit(e, contract.id), className: "theme-card rounded-xl p-4 space-y-3 border", style: { borderColor: 'var(--primary)' }, children: [_jsx("h4", { className: "text-xs sm:text-sm font-extrabold", children: "\uD83D\uDCC5 \u062A\u0633\u062C\u064A\u0644 \u0632\u064A\u0627\u0631\u0629 \u0635\u064A\u0627\u0646\u0629 \u062C\u062F\u064A\u062F\u0629 \u0644\u0644\u0639\u0642\u062F" }), _jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-3", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0632\u064A\u0627\u0631\u0629 *" }), _jsx("input", { type: "date", value: vDate, onChange: (e) => setVDate(e.target.value), required: true, className: "w-full px-3 py-2 rounded-xl text-xs theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0646\u0648\u0639 \u0627\u0644\u0632\u064A\u0627\u0631\u0629" }), _jsx("input", { value: vType, onChange: (e) => setVType(e.target.value), placeholder: "\u0648\u0642\u0627\u0626\u064A\u0629 / \u0625\u0635\u0644\u0627\u062D / \u0645\u0639\u0627\u064A\u0631\u0629...", className: "w-full px-3 py-2 rounded-xl text-xs theme-input" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0647\u0646\u062F\u0633" }), _jsx("input", { value: vEngineer, onChange: (e) => setVEngineer(e.target.value), placeholder: contract.contactPerson || 'اسم مهندس الشركة', className: "w-full px-3 py-2 rounded-xl text-xs theme-input" })] }), _jsxs("div", { className: "sm:col-span-3", children: [_jsx("label", { className: "block text-xs font-bold mb-1", children: "\u0645\u0644\u062E\u0635 \u0627\u0644\u0632\u064A\u0627\u0631\u0629 \u0648\u0627\u0644\u0623\u062C\u0647\u0632\u0629 \u0627\u0644\u0645\u0641\u062D\u0648\u0635\u0629" }), _jsx("textarea", { rows: 2, value: vSummary, onChange: (e) => setVSummary(e.target.value), placeholder: "\u062A\u0641\u0627\u0635\u064A\u0644 \u0645\u0627 \u062A\u0645 \u0641\u064A \u0627\u0644\u0632\u064A\u0627\u0631\u0629...", className: "w-full px-3 py-2 rounded-xl text-xs theme-input" })] })] }), _jsx(DevicePhotosField, { photos: vPhotos, onChange: setVPhotos, title: `زيارة ${contract.companyName}`, label: "\u0635\u0648\u0631 \u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0632\u064A\u0627\u0631\u0629 (Cloudinary)", hint: "\u0627\u0631\u0641\u0639 \u0623\u0648 \u0627\u0644\u062A\u0642\u0637 \u0635\u0648\u0631\u0629 \u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0632\u064A\u0627\u0631\u0629 \u0623\u0648 \u062A\u0648\u0642\u064A\u0639 \u0627\u0644\u0645\u0647\u0646\u062F\u0633." }), _jsxs("div", { className: "flex justify-end gap-2", children: [_jsx("button", { type: "button", onClick: () => setVisitFormContractId(null), className: "px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer", style: { borderColor: 'var(--border)', color: 'var(--text-light)' }, children: "\u0625\u0644\u063A\u0627\u0621" }), _jsxs("button", { type: "submit", className: "inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold text-white cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(FloppyDisk, { size: 14, weight: "bold" }), _jsx("span", { children: "\u062D\u0641\u0638 \u0627\u0644\u0632\u064A\u0627\u0631\u0629" })] })] })] })), _jsxs("div", { className: "space-y-2", children: [_jsxs("h4", { className: "text-xs sm:text-sm font-extrabold", children: ["\uD83D\uDCC5 \u0633\u062C\u0644 \u0627\u0644\u0632\u064A\u0627\u0631\u0627\u062A \u062E\u0644\u0627\u0644 \u0627\u0644\u0639\u0642\u062F (", visits.length, ")"] }), visits.length === 0 ? (_jsx("p", { className: "text-xs", style: { color: 'var(--text-light)' }, children: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0632\u064A\u0627\u0631\u0627\u062A \u0645\u0633\u062C\u0644\u0629 \u0644\u0647\u0630\u0627 \u0627\u0644\u0639\u0642\u062F \u0628\u0639\u062F." })) : (_jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-2.5", children: visits.map((v) => (_jsxs("div", { className: "p-3 rounded-xl border space-y-1.5", style: { background: 'var(--card)', borderColor: 'var(--border)' }, children: [_jsxs("div", { className: "flex items-center justify-between gap-2", children: [_jsxs("div", { className: "flex items-center gap-2 text-xs", children: [_jsx("span", { className: "font-extrabold text-[var(--primary)]", children: v.visitType }), _jsx("span", { className: "font-num", style: { color: 'var(--text-light)' }, children: v.date })] }), _jsx("button", { type: "button", onClick: () => {
                                                                        if (window.confirm('حذف هذه الزيارة؟')) {
                                                                            deleteContractVisit(contract.id, v.id);
                                                                        }
                                                                    }, className: "p-1 rounded text-rose-400 hover:bg-rose-500/15 cursor-pointer", children: _jsx(Trash, { size: 13 }) })] }), v.engineerName && (_jsxs("div", { className: "text-[11px]", style: { color: 'var(--text-light)' }, children: ["\u0627\u0644\u0645\u0647\u0646\u062F\u0633: ", _jsx("strong", { style: { color: 'var(--text)' }, children: v.engineerName })] })), v.summary && _jsx("p", { className: "text-xs", children: v.summary }), v.photos && v.photos.length > 0 && (_jsx("div", { className: "flex gap-1.5 flex-wrap pt-1", children: v.photos.map((url, idx) => (_jsx("img", { src: getCloudinaryThumbUrl(url, 80), alt: "", onClick: () => setLightboxState({
                                                                    photos: v.photos || [],
                                                                    title: `زيارة ${contract.companyName} (${v.date})`,
                                                                }), className: "w-11 h-11 rounded-lg object-cover border cursor-pointer hover:scale-105 transition", style: { borderColor: 'var(--border)' } }, `${url}-${idx}`))) }))] }, v.id))) }))] }), _jsxs("div", { className: "space-y-2", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("h4", { className: "text-xs sm:text-sm font-extrabold", children: ["\uD83D\uDD2C \u0627\u0644\u0623\u062C\u0647\u0632\u0629 \u0627\u0644\u0645\u0631\u062A\u0628\u0637\u0629 \u0628\u0647\u0630\u0627 \u0627\u0644\u0639\u0642\u062F (", linkedIndexedDevices.length, ")"] }), _jsx("button", { type: "button", onClick: () => setAssigningContract(contract), className: "text-xs font-bold underline cursor-pointer", style: { color: 'var(--primary)' }, children: "\u062A\u0639\u062F\u064A\u0644 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0623\u062C\u0647\u0632\u0629" })] }), linkedIndexedDevices.length === 0 ? (_jsxs("p", { className: "text-xs", style: { color: 'var(--text-light)' }, children: ["\u0644\u0627 \u062A\u0648\u062C\u062F \u0623\u062C\u0647\u0632\u0629 \u0645\u0631\u062A\u0628\u0637\u0629 \u0628\u0634\u0631\u0643\u0629 \"", contract.companyName, "\" \u0628\u0639\u062F. \u0627\u0636\u063A\u0637 \"\u0627\u0644\u0623\u062C\u0647\u0632\u0629\" \u0644\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u0623\u062C\u0647\u0632\u0629 \u0648\u0631\u0628\u0637\u0647\u0627 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B."] })) : (_jsx("div", { className: "overflow-x-auto rounded-xl border", style: { borderColor: 'var(--border)', background: 'var(--card)' }, children: _jsxs("table", { className: "w-full text-right text-xs border-collapse", children: [_jsx("thead", { children: _jsxs("tr", { style: { background: 'rgba(var(--primary-rgb), 0.1)' }, children: [_jsx("th", { className: "px-3 py-2", children: "#" }), _jsx("th", { className: "px-3 py-2", children: fieldNames.department }), _jsx("th", { className: "px-3 py-2", children: fieldNames.deviceName }), _jsxs("th", { className: "px-3 py-2", children: [fieldNames.brand, " / ", fieldNames.model] }), _jsx("th", { className: "px-3 py-2", children: fieldNames.serialNumber }), _jsx("th", { className: "px-3 py-2", children: fieldNames.condition }), _jsx("th", { className: "px-3 py-2", children: "\u0633\u062C\u0644 \u0627\u0644\u0635\u064A\u0627\u0646\u0629" })] }) }), _jsx("tbody", { children: linkedIndexedDevices.map(({ device: d, absIndex }, i) => (_jsxs("tr", { className: "border-t", style: { borderColor: 'var(--border)' }, children: [_jsx("td", { className: "px-3 py-2 font-num", children: i + 1 }), _jsx("td", { className: "px-3 py-2", children: d.department }), _jsx("td", { className: "px-3 py-2 font-bold", children: d.deviceName }), _jsx("td", { className: "px-3 py-2", children: [d.brand, d.model].filter(Boolean).join(' / ') || '-' }), _jsx("td", { className: "px-3 py-2 font-mono", children: d.serialNumber || '-' }), _jsx("td", { className: "px-3 py-2", children: d.condition }), _jsx("td", { className: "px-3 py-2", children: _jsxs("button", { type: "button", onClick: () => setMaintenanceDeviceIndex(absIndex), className: "inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 cursor-pointer", children: [_jsx(Wrench, { size: 12 }), _jsxs("span", { children: ["\u0627\u0644\u0635\u064A\u0627\u0646\u0629 (", (d.maintenanceLogs || []).length, ")"] })] }) })] }, absIndex))) })] }) }))] })] }))] }, contract.id));
                }) })), assigningContract && (_jsx(AssignDevicesModal, { contract: assigningContract, onClose: () => setAssigningContract(null), onSave: (indices) => {
                    assignDevicesToContract(assigningContract.companyName, indices);
                    toast.success(`تم تحديث الأجهزة المرتبطة بشركة ${assigningContract.companyName}`);
                    setAssigningContract(null);
                } })), lightboxState && (_jsx(PhotoLightboxModal, { photos: lightboxState.photos, title: lightboxState.title, onClose: () => setLightboxState(null) }))] }));
}
function AssignDevicesModal({ contract, onClose, onSave, }) {
    const devices = useAppStore((s) => s.devices);
    const [search, setSearch] = useState('');
    const [dept, setDept] = useState('');
    const [selected, setSelected] = useState(() => {
        const init = new Set();
        devices.forEach((d, idx) => {
            if ((d.maintenanceContract || '').trim().toLowerCase() ===
                contract.companyName.trim().toLowerCase()) {
                init.add(idx);
            }
        });
        return init;
    });
    const departments = useMemo(() => [...new Set(devices.map((d) => d.department).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar')), [devices]);
    const visible = useMemo(() => {
        const q = search.trim().toLowerCase();
        return devices
            .map((d, idx) => ({ device: d, absIndex: idx }))
            .filter(({ device: d }) => {
            if (dept && d.department !== dept)
                return false;
            if (!q)
                return true;
            return [d.deviceName, d.department, d.brand, d.model, d.serialNumber]
                .join(' ')
                .toLowerCase()
                .includes(q);
        });
    }, [devices, search, dept]);
    const toggle = (idx) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(idx))
                next.delete(idx);
            else
                next.add(idx);
            return next;
        });
    };
    return (_jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm", onClick: (e) => {
            if (e.target === e.currentTarget)
                onClose();
        }, children: _jsxs("div", { className: "w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden max-h-[90vh] flex flex-col", style: { background: 'var(--card)', borderColor: 'var(--border)' }, children: [_jsxs("div", { className: "px-5 py-4 border-b flex items-center justify-between", style: { borderColor: 'var(--border)' }, children: [_jsxs("h3", { className: "text-sm sm:text-base font-extrabold flex items-center gap-2", children: [_jsx(CheckSquare, { size: 18, className: "text-[var(--primary)]", weight: "duotone" }), _jsxs("span", { children: ["\u0631\u0628\u0637 \u0623\u062C\u0647\u0632\u0629 \u0628\u0639\u0642\u062F: ", contract.companyName] })] }), _jsx("button", { type: "button", onClick: onClose, className: "p-1.5 rounded-lg hover:bg-white/10 cursor-pointer", children: _jsx(X, { size: 18 }) })] }), _jsxs("div", { className: "p-4 border-b flex flex-wrap gap-2.5", style: { borderColor: 'var(--border)' }, children: [_jsx("input", { type: "text", value: search, onChange: (e) => setSearch(e.target.value), placeholder: "\u0628\u062D\u062B \u0628\u0627\u0633\u0645 \u0627\u0644\u062C\u0647\u0627\u0632 \u0623\u0648 \u0627\u0644\u0642\u0633\u0645 \u0623\u0648 \u0627\u0644\u0633\u064A\u0631\u064A\u0627\u0644...", className: "flex-1 min-w-[180px] px-3 py-2 rounded-xl text-xs sm:text-sm theme-input" }), _jsxs("select", { value: dept, onChange: (e) => setDept(e.target.value), className: "px-3 py-2 rounded-xl text-xs sm:text-sm theme-input", children: [_jsx("option", { value: "", children: "\u0643\u0644 \u0627\u0644\u0623\u0642\u0633\u0627\u0645" }), departments.map((d) => (_jsx("option", { value: d, children: d }, d)))] })] }), _jsx("div", { className: "p-4 overflow-y-auto space-y-1.5 flex-1", children: visible.length === 0 ? (_jsx("p", { className: "text-center text-xs py-6", style: { color: 'var(--text-light)' }, children: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0623\u062C\u0647\u0632\u0629 \u0645\u0637\u0627\u0628\u0642\u0629" })) : (visible.map(({ device: d, absIndex }) => {
                        const checked = selected.has(absIndex);
                        return (_jsxs("label", { className: "flex items-center justify-between gap-3 p-2.5 rounded-xl border cursor-pointer transition", style: {
                                borderColor: checked ? 'var(--primary)' : 'var(--border)',
                                background: checked ? 'rgba(var(--primary-rgb), 0.1)' : 'var(--bg)',
                            }, children: [_jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [_jsx("input", { type: "checkbox", checked: checked, onChange: () => toggle(absIndex), style: { accentColor: 'var(--primary)' }, className: "w-4 h-4 shrink-0" }), _jsxs("div", { className: "min-w-0", children: [_jsx("div", { className: "text-xs font-extrabold truncate", children: d.deviceName }), _jsxs("div", { className: "text-[11px] truncate", style: { color: 'var(--text-light)' }, children: [d.department, " ", d.brand ? `• ${d.brand}` : '', " ", d.serialNumber ? `• SN: ${d.serialNumber}` : ''] })] })] }), _jsx("span", { className: "text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 shrink-0", children: d.maintenanceContract || 'لا يوجد' })] }, absIndex));
                    })) }), _jsxs("div", { className: "px-5 py-3 border-t flex items-center justify-between", style: { borderColor: 'var(--border)' }, children: [_jsxs("span", { className: "text-xs font-bold", style: { color: 'var(--text-light)' }, children: ["\u0627\u0644\u0645\u062D\u062F\u062F: ", _jsx("strong", { className: "font-num", children: selected.size }), " \u062C\u0647\u0627\u0632"] }), _jsxs("div", { className: "flex gap-2", children: [_jsx("button", { type: "button", onClick: onClose, className: "px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer", style: { borderColor: 'var(--border)', color: 'var(--text-light)' }, children: "\u0625\u0644\u063A\u0627\u0621" }), _jsx("button", { type: "button", onClick: () => onSave(Array.from(selected)), className: "px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: "\u062D\u0641\u0638 \u0648\u0631\u0628\u0637 \u0627\u0644\u0623\u062C\u0647\u0632\u0629" })] })] })] }) }));
}
function StatMiniCard({ label, value, color }) {
    return (_jsxs("div", { className: "theme-card rounded-2xl p-3.5 text-center border-t-3", style: { borderTopColor: color }, children: [_jsx("div", { className: "text-2xl font-black font-num", style: { color }, children: value }), _jsx("div", { className: "text-[11px] font-bold mt-1", style: { color: 'var(--text-light)' }, children: label })] }));
}
