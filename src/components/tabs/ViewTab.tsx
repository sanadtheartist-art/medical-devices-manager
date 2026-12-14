import { useCallback, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowCounterClockwise,
  Camera,
  CaretDown,
  CaretLeft,
  CaretRight,
  CaretUp,
  Checks,
  Copy,
  CopySimple,
  FilePdf,
  FileXls,
  Lightning,
  ListDashes,
  MagnifyingGlass,
  PencilSimple,
  Trash,
  Wrench,
  X,
} from '@phosphor-icons/react';
import { flexRender, type SortingState } from '@tanstack/react-table';
import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  legacyCreateColumnHelper,
  useLegacyTable,
  type LegacyColumnDef,
} from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { getCloudinaryThumbUrl } from '../../services/cloudinary';
import { useAppStore } from '../../store/useAppStore';
import type { Device, FieldNames } from '../../types';
import {
  isBadCondition,
  isGoodCondition,
  isMaintenanceCondition,
} from '../../utils/devices.ts';
import { getManufacturerCountry } from '../../utils/manufacturers.ts';
import {
  copyDevicesAsTSV,
  exportToExcel,
  exportToPDF,
  parseExcelFile,
} from '../../utils/export';
import { DeviceConditionSelect } from '../DeviceConditionSelect.tsx';
import { BulkEditModal } from '../BulkEditModal.tsx';
import { PageIntro } from '../PageIntro';
import { PhotoLightboxModal } from '../PhotoLightboxModal';

interface IndexedDevice extends Device {
  __absIndex: number;
}

type DeviceDisplayMode = 'auto' | 'table' | 'cards';

const columnHelper = legacyCreateColumnHelper<IndexedDevice>();
const DEVICE_CARD_FIELDS: (keyof FieldNames)[] = [
  'department',
  'brand',
  'model',
  'serialNumber',
  'originCountry',
  'supplyDate',
  'maintenanceContract',
  'notes',
];

export function ViewTab() {
  const devices = useAppStore((s) => s.devices);
  const fieldNames = useAppStore((s) => s.fieldNames);
  const printSettings = useAppStore((s) => s.printSettings);
  const facilityName = useAppStore((s) => s.facilityName);
  const undoStack = useAppStore((s) => s.undoStack);
  const includePhotoLinksInExcel = useAppStore((s) => s.includePhotoLinksInExcel);
  const setIncludePhotoLinksInExcel = useAppStore((s) => s.setIncludePhotoLinksInExcel);
  const setEditingDeviceIndex = useAppStore((s) => s.setEditingDeviceIndex);
  const setDuplicateSourceIndex = useAppStore((s) => s.setDuplicateSourceIndex);
  const setMaintenanceDeviceIndex = useAppStore((s) => s.setMaintenanceDeviceIndex);
  const patchDeviceField = useAppStore((s) => s.patchDeviceField);
  const bulkDeleteDevices = useAppStore((s) => s.bulkDeleteDevices);
  const deleteDevice = useAppStore((s) => s.deleteDevice);
  const undoLastDeviceChange = useAppStore((s) => s.undoLastDeviceChange);
  const clearAllDevices = useAppStore((s) => s.clearAllDevices);
  const importDevices = useAppStore((s) => s.importDevices);
  const setActiveTab = useAppStore((s) => s.setActiveTab);

  const [search, setSearch] = useState('');
  const [showMoreTools, setShowMoreTools] = useState(false);
  const [filterDept, setFilterDept] = useState('');
  const [filterCond, setFilterCond] = useState('');
  const [filterContract, setFilterContract] = useState('');
  const [filterCountry, setFilterCountry] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 25 });
  const [displayMode, setDisplayMode] = useState<DeviceDisplayMode>('auto');

  const [quickEditMode, setQuickEditMode] = useState(false);
  const [activeCell, setActiveCell] = useState<{ absIndex: number; field: keyof Device } | null>(null);
  const [selectedSet, setSelectedSet] = useState<Set<number>>(() => new Set());
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [lightboxState, setLightboxState] = useState<{ photos: string[]; title: string } | null>(null);

  const importRef = useRef<HTMLInputElement>(null);

  const filterOptions = useMemo(() => {
    const uniq = (arr: string[]) =>
      [...new Set(arr.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar'));
    return {
      depts: uniq(devices.map((d) => d.department)),
      conds: uniq(devices.map((d) => d.condition)),
      contracts: uniq(devices.map((d) => d.maintenanceContract)),
      countries: uniq(devices.map((d) => d.originCountry)),
    };
  }, [devices]);

  const hasActiveFilters = Boolean(
    search.trim() || filterDept || filterCond || filterContract || filterCountry
  );

  const clearFilters = () => {
    setSearch('');
    setFilterDept('');
    setFilterCond('');
    setFilterContract('');
    setFilterCountry('');
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  const filteredData = useMemo<IndexedDevice[]>(() => {
    const q = search.trim().toLowerCase();
    return devices
      .map((d, idx) => ({ ...d, __absIndex: idx }))
      .filter((d) => {
        if (filterDept && d.department !== filterDept) return false;
        if (filterCond && d.condition !== filterCond) return false;
        if (filterContract && d.maintenanceContract !== filterContract) return false;
        if (filterCountry && d.originCountry !== filterCountry) return false;
        if (!q) return true;
        return [
          d.department,
          d.deviceName,
          d.brand,
          d.model,
          d.serialNumber,
          d.originCountry,
          d.supplyDate,
          d.maintenanceContract,
          d.condition,
          d.notes,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q);
      });
  }, [devices, search, filterDept, filterCond, filterContract, filterCountry]);

  const validSelectedIndices = useMemo(
    () => Array.from(selectedSet).filter((idx) => idx >= 0 && idx < devices.length),
    [selectedSet, devices.length]
  );

  const selectedDevices = useMemo(
    () => validSelectedIndices.map((idx) => devices[idx]).filter(Boolean),
    [validSelectedIndices, devices]
  );

  const handleUndo = () => {
    const label = undoLastDeviceChange();
    if (label) {
      setSelectedSet(new Set());
      toast.info(`تم التراجع عن: ${label}`);
    }
  };

  const commitInlineEdit = useCallback(
    (absIndex: number, field: keyof Device, value: string) => {
      patchDeviceField(absIndex, field, value);
      if (field === 'brand') {
        const country = getManufacturerCountry(value);
        if (country) patchDeviceField(absIndex, 'originCountry', country);
      }
      setActiveCell(null);
    },
    [patchDeviceField]
  );

  const cancelInlineEdit = useCallback(() => {
    setActiveCell(null);
  }, []);

  const toggleRowSelection = (absIdx: number) => {
    setSelectedSet((prev) => {
      const next = new Set(prev);
      if (next.has(absIdx)) next.delete(absIdx);
      else next.add(absIdx);
      return next;
    });
  };

  const columns = useMemo<LegacyColumnDef<IndexedDevice, any>[]>(
    () => [
      columnHelper.display({
        id: 'select',
        header: ({ table }) => {
          const pageRows = table.getRowModel().rows;
          const allPageSelected =
            pageRows.length > 0 && pageRows.every((r) => selectedSet.has(r.original.__absIndex));
          return (
            <input
              type="checkbox"
              checked={allPageSelected}
              title="تحديد كل أجهزة الصفحة الحالية"
              onChange={(e) => {
                const checked = e.target.checked;
                setSelectedSet((prev) => {
                  const next = new Set(prev);
                  for (const r of pageRows) {
                    if (checked) next.add(r.original.__absIndex);
                    else next.delete(r.original.__absIndex);
                  }
                  return next;
                });
              }}
              style={{ accentColor: 'var(--primary)' }}
              className="cursor-pointer w-4 h-4"
            />
          );
        },
        cell: (info) => {
          const absIdx = info.row.original.__absIndex;
          return (
            <input
              type="checkbox"
              checked={selectedSet.has(absIdx)}
              onChange={() => toggleRowSelection(absIdx)}
              style={{ accentColor: 'var(--primary)' }}
              className="cursor-pointer w-4 h-4"
            />
          );
        },
      }),
      columnHelper.display({
        id: 'rowNum',
        header: '#',
        cell: (info) => {
          const posInPage = info.table.getRowModel().rows.indexOf(info.row);
          const displayNum =
            pagination.pageIndex * pagination.pageSize + (posInPage >= 0 ? posInPage : 0) + 1;
          return (
            <span className="font-bold text-xs font-num" style={{ color: 'var(--text-light)' }}>
              {displayNum}
            </span>
          );
        },
      }),
      columnHelper.accessor('department', {
        header: fieldNames.department,
        cell: (info) => (
          <InlineCell
            row={info.row.original}
            field="department"
            listId="dept-list"
            quickEditMode={quickEditMode}
            activeCell={activeCell}
            onStart={setActiveCell}
            onCommit={commitInlineEdit}
            onCancel={cancelInlineEdit}
          >
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-400 whitespace-nowrap">
              {info.getValue() || '-'}
            </span>
          </InlineCell>
        ),
      }),
      columnHelper.accessor('deviceName', {
        header: fieldNames.deviceName,
        cell: (info) => (
          <InlineCell
            row={info.row.original}
            field="deviceName"
            listId="device-name-list"
            quickEditMode={quickEditMode}
            activeCell={activeCell}
            onStart={setActiveCell}
            onCommit={commitInlineEdit}
            onCancel={cancelInlineEdit}
          >
            <span className="font-bold">{info.getValue() || '-'}</span>
          </InlineCell>
        ),
      }),
      columnHelper.accessor('brand', {
        header: fieldNames.brand,
        cell: (info) => (
          <InlineCell
            row={info.row.original}
            field="brand"
            listId="brand-list"
            quickEditMode={quickEditMode}
            activeCell={activeCell}
            onStart={setActiveCell}
            onCommit={commitInlineEdit}
            onCancel={cancelInlineEdit}
          >
            {info.getValue() || '-'}
          </InlineCell>
        ),
      }),
      columnHelper.accessor('model', {
        header: fieldNames.model,
        cell: (info) => (
          <InlineCell
            row={info.row.original}
            field="model"
            listId="model-list"
            quickEditMode={quickEditMode}
            activeCell={activeCell}
            onStart={setActiveCell}
            onCommit={commitInlineEdit}
            onCancel={cancelInlineEdit}
          >
            {info.getValue() || '-'}
          </InlineCell>
        ),
      }),
      columnHelper.accessor('serialNumber', {
        header: fieldNames.serialNumber,
        cell: (info) => (
          <InlineCell
            row={info.row.original}
            field="serialNumber"
            quickEditMode={quickEditMode}
            activeCell={activeCell}
            onStart={setActiveCell}
            onCommit={commitInlineEdit}
            onCancel={cancelInlineEdit}
          >
            <span className="text-[11px] font-mono" style={{ color: 'var(--text-light)' }}>
              {info.getValue() || '-'}
            </span>
          </InlineCell>
        ),
      }),
      columnHelper.accessor('originCountry', {
        header: fieldNames.originCountry,
        cell: (info) => (
          <InlineCell
            row={info.row.original}
            field="originCountry"
            listId="country-list"
            quickEditMode={quickEditMode}
            activeCell={activeCell}
            onStart={setActiveCell}
            onCommit={commitInlineEdit}
            onCancel={cancelInlineEdit}
          >
            {info.getValue() || '-'}
          </InlineCell>
        ),
      }),
      columnHelper.accessor('supplyDate', {
        header: fieldNames.supplyDate,
        cell: (info) => (
          <InlineCell
            row={info.row.original}
            field="supplyDate"
            type="number"
            quickEditMode={quickEditMode}
            activeCell={activeCell}
            onStart={setActiveCell}
            onCommit={commitInlineEdit}
            onCancel={cancelInlineEdit}
          >
            <span className="font-num">{info.getValue() || '-'}</span>
          </InlineCell>
        ),
      }),
      columnHelper.accessor('maintenanceContract', {
        header: fieldNames.maintenanceContract,
        cell: (info) => {
          const val = info.getValue() || 'لا يوجد';
          const isNone = val === 'لا يوجد';
          return (
            <InlineCell
              row={info.row.original}
              field="maintenanceContract"
              listId="contract-list"
              quickEditMode={quickEditMode}
              activeCell={activeCell}
              onStart={setActiveCell}
              onCommit={commitInlineEdit}
              onCancel={cancelInlineEdit}
            >
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${
                  isNone ? 'bg-slate-500/15 text-slate-400' : 'bg-indigo-500/15 text-indigo-400'
                }`}
              >
                {val}
              </span>
            </InlineCell>
          );
        },
      }),
      columnHelper.accessor('condition', {
        header: fieldNames.condition,
        cell: (info) => {
          const val = info.getValue() || 'غير محدد';
          const cls = isGoodCondition(val)
            ? 'bg-emerald-500/15 text-emerald-400'
            : isBadCondition(val)
            ? 'bg-rose-500/15 text-rose-400'
            : isMaintenanceCondition(val)
            ? 'bg-amber-500/15 text-amber-400'
            : 'bg-slate-500/15 text-slate-400';
          return (
            <InlineCell
              row={info.row.original}
              field="condition"
              listId="condition-list"
              quickEditMode={quickEditMode}
              activeCell={activeCell}
              onStart={setActiveCell}
              onCommit={commitInlineEdit}
              onCancel={cancelInlineEdit}
            >
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${cls}`}>
                {val}
              </span>
            </InlineCell>
          );
        },
      }),
      columnHelper.accessor('notes', {
        header: fieldNames.notes,
        cell: (info) => (
          <InlineCell
            row={info.row.original}
            field="notes"
            quickEditMode={quickEditMode}
            activeCell={activeCell}
            onStart={setActiveCell}
            onCommit={commitInlineEdit}
            onCancel={cancelInlineEdit}
          >
            <span className="block max-w-[160px] truncate text-xs" title={info.getValue()}>
              {info.getValue() || '-'}
            </span>
          </InlineCell>
        ),
      }),
      columnHelper.display({
        id: 'photos',
        header: 'الصور',
        cell: (info) => {
          const photos = info.row.original.photos || [];
          if (!photos.length) {
            return (
              <button
                type="button"
                onClick={() => {
                  const orderedRefs = info.table
                    .getSortedRowModel()
                    .rows.map((r) => devices[r.original.__absIndex])
                    .filter(Boolean);
                  setEditingDeviceIndex(info.row.original.__absIndex, orderedRefs);
                }}
                title="إضافة صور للجهاز"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] opacity-60 hover:opacity-100 border border-dashed cursor-pointer"
                style={{ borderColor: 'var(--border)' }}
              >
                <Camera size={13} />
              </button>
            );
          }
          return (
            <button
              type="button"
              onClick={() =>
                setLightboxState({
                  photos,
                  title: `${info.row.original.deviceName} — ${info.row.original.department}`,
                })
              }
              title={`عرض الصور (${photos.length})`}
              className="inline-flex items-center gap-1.5 cursor-pointer group"
            >
              <img
                src={getCloudinaryThumbUrl(photos[0], 80)}
                alt={info.row.original.deviceName}
                className="w-8 h-8 rounded-lg object-cover border group-hover:scale-105 transition"
                style={{ borderColor: 'var(--border)' }}
              />
              {photos.length > 1 && (
                <span
                  className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold font-num"
                  style={{ background: 'rgba(var(--primary-rgb), 0.16)', color: 'var(--primary)' }}
                >
                  +{photos.length - 1}
                </span>
              )}
            </button>
          );
        },
      }),
      columnHelper.display({
        id: 'actions',
        header: 'إجراءات',
        cell: (info) => {
          const absIdx = info.row.original.__absIndex;
          const maintCount = (info.row.original.maintenanceLogs || []).length;
          return (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const orderedRefs = info.table
                    .getSortedRowModel()
                    .rows.map((r) => devices[r.original.__absIndex])
                    .filter(Boolean);
                  setEditingDeviceIndex(absIdx, orderedRefs);
                }}
                title="تعديل كامل"
                className="p-1.5 rounded-lg bg-sky-500/15 text-sky-400 hover:bg-sky-500/25 transition cursor-pointer"
              >
                <PencilSimple size={15} weight="bold" />
              </button>
              <button
                type="button"
                onClick={() => setMaintenanceDeviceIndex(absIdx)}
                title="سجل الصيانة والتقرير"
                className="relative p-1.5 rounded-lg bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 transition cursor-pointer"
              >
                <Wrench size={15} weight="bold" />
                {maintCount > 0 && (
                  <span className="absolute -top-1 -left-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-amber-500 text-black text-[9px] font-extrabold flex items-center justify-center leading-none">
                    {maintCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setDuplicateSourceIndex(absIdx)}
                title="تكرار الجهاز وإضافة وحدة جديدة"
                className="p-1.5 rounded-lg bg-indigo-500/15 text-indigo-400 hover:bg-indigo-500/25 transition cursor-pointer"
              >
                <CopySimple size={15} weight="bold" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('هل تريد حذف هذا الجهاز؟')) {
                    deleteDevice(absIdx);
                    setSelectedSet((prev) => {
                      const next = new Set(prev);
                      next.delete(absIdx);
                      return next;
                    });
                    toast.success('تم حذف الجهاز', {
                      action: {
                        label: 'تراجع',
                        onClick: () => {
                          undoLastDeviceChange();
                        },
                      },
                    });
                  }
                }}
                title="حذف"
                className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 transition cursor-pointer"
              >
                <Trash size={15} weight="bold" />
              </button>
            </div>
          );
        },
      }),
    ],
    [
      devices,
      fieldNames,
      pagination.pageIndex,
      pagination.pageSize,
      selectedSet,
      quickEditMode,
      activeCell,
      commitInlineEdit,
      cancelInlineEdit,
      setEditingDeviceIndex,
      setDuplicateSourceIndex,
      setMaintenanceDeviceIndex,
      deleteDevice,
      undoLastDeviceChange,
    ]
  );

  const table = useLegacyTable({
    data: filteredData,
    columns,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { devices: imported, sheetName } = await parseExcelFile(file);
      importDevices(imported);
      toast.success(`تم استيراد ${imported.length} جهاز بنجاح (${sheetName})`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطأ في قراءة الملف';
      toast.error('خطأ: ' + msg);
    } finally {
      e.target.value = '';
    }
  };

  const handleCopyCSV = async () => {
    if (!filteredData.length) {
      toast.error('لا توجد بيانات');
      return;
    }
    try {
      await copyDevicesAsTSV(filteredData, fieldNames);
      toast.success('تم نسخ البيانات للحافظة');
    } catch {
      toast.error('تعذر النسخ إلى الحافظة — تحقق من أذونات المتصفح');
    }
  };

  const handleExportCurrent = (fmt: 'excel' | 'pdf', sourceList: Device[] = filteredData, label = 'الأجهزة المفلترة') => {
    if (!sourceList.length) {
      toast.error('لا توجد بيانات للتصدير');
      return;
    }
    if (fmt === 'excel') {
      exportToExcel(sourceList, 'devices_export', fieldNames, {
        includePhotoLinks: includePhotoLinksInExcel,
      });
      toast.success('تم تصدير البيانات إلى Excel بنجاح');
    } else {
      const ok = exportToPDF(sourceList, label, fieldNames, printSettings, facilityName);
      if (ok) toast.success('تم فتح نافذة الطباعة');
      else toast.error('يرجى السماح بالنوافذ المنبثقة للطباعة');
    }
  };

  const handleBulkDelete = () => {
    if (!validSelectedIndices.length) return;
    if (!window.confirm(`هل تريد حذف ${validSelectedIndices.length} جهاز محدد؟`)) return;
    const count = validSelectedIndices.length;
    bulkDeleteDevices(validSelectedIndices);
    setSelectedSet(new Set());
    toast.success(`تم حذف ${count} جهاز`, {
      action: {
        label: 'تراجع',
        onClick: () => {
          undoLastDeviceChange();
        },
      },
    });
  };

  const pageIndex = table.getState().pagination.pageIndex;
  const pageSize = table.getState().pagination.pageSize;
  const pageCount = table.getPageCount();
  const totalRows = filteredData.length;
  const startItem = totalRows === 0 ? 0 : pageIndex * pageSize + 1;
  const endItem = Math.min((pageIndex + 1) * pageSize, totalRows);

  if (devices.length === 0) {
    return (
      <div className="space-y-4">
        <PageIntro
          title="الأجهزة"
          text="هذه الصفحة تعرض كل الأجهزة المسجّلة. ابدأ بإضافة أول جهاز، ثم ارجع إلى هنا للبحث والتعديل."
        />
        <DisplayModeSwitch
          mode={displayMode}
          onChange={(mode) => {
            setDisplayMode(mode);
            setActiveCell(null);
          }}
        />
        <div className="theme-card rounded-2xl empty-hero">
          <h2>لا توجد أجهزة بعد</h2>
          <p>ستحتاج اسم القسم، اسم الجهاز، وهل يعمل. باقي التفاصيل يمكن إضافتها لاحقاً.</p>
          <button
            type="button"
            onClick={() => setActiveTab('input')}
            className="inline-flex items-center gap-2 mt-5 px-5 py-2.5 rounded-xl text-sm font-bold text-white cursor-pointer"
            style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
          >
            إضافة أول جهاز
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageIntro
        title="الأجهزة"
        text="ابحث أو اختر فلترًا، ثم افتح الجهاز للتعديل من زر القلم."
      />
      <DisplayModeSwitch
        mode={displayMode}
        onChange={(mode) => {
          setDisplayMode(mode);
          setActiveCell(null);
        }}
      />
      {/* Filters & Actions Card */}
      <div className="theme-card rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-center">
          <div className="lg:col-span-2 relative">
            <MagnifyingGlass
              size={16}
              className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-light)' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                table.setPageIndex(0);
              }}
              placeholder="ابحث باسم الجهاز أو القسم أو الرقم..."
              className="w-full pr-9 pl-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
            />
          </div>

          <select
            value={filterDept}
            onChange={(e) => {
              setFilterDept(e.target.value);
              table.setPageIndex(0);
            }}
            className="px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
          >
            <option value="">-- كل الأقسام --</option>
            {filterOptions.depts.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>

          <select
            value={filterCond}
            onChange={(e) => {
              setFilterCond(e.target.value);
              table.setPageIndex(0);
            }}
            className="px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
          >
            <option value="">-- كل الحالات --</option>
            {filterOptions.conds.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <span
              className="px-2.5 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap"
              style={{ background: 'rgba(var(--primary-rgb), 0.14)', color: 'var(--primary)' }}
            >
              {totalRows} جهاز
            </span>
            <button
              type="button"
              onClick={() => setShowMoreTools((open) => !open)}
              className="px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer"
              style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              {showMoreTools ? 'إخفاء الأدوات' : 'بحث أدق وتنزيل'}
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer"
                style={{ borderColor: 'var(--border)', color: 'var(--text-light)' }}
              >
                مسح البحث
              </button>
            )}
          </div>
        </div>

        {showMoreTools && (
        <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <select
            value={filterContract}
            onChange={(e) => {
              setFilterContract(e.target.value);
              table.setPageIndex(0);
            }}
            className="px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
          >
            <option value="">-- كل العقود --</option>
            {filterOptions.contracts.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
          <select
            value={filterCountry}
            onChange={(e) => {
              setFilterCountry(e.target.value);
              table.setPageIndex(0);
            }}
            className="w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input"
          >
            <option value="">-- كل البلدان --</option>
            {filterOptions.countries.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => handleExportCurrent('excel')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 transition cursor-pointer"
            >
              <FileXls size={15} weight="bold" />
              <span>تصدير Excel</span>
            </button>
            <label
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer select-none"
              style={{ borderColor: 'var(--border)', color: 'var(--text-light)' }}
              title="يضيف عموداً فيه روابط صور الجهاز داخل ملف الإكسل"
            >
              <input
                type="checkbox"
                checked={includePhotoLinksInExcel}
                onChange={(e) => setIncludePhotoLinksInExcel(e.target.checked)}
                style={{ accentColor: 'var(--primary)' }}
              />
              <span>روابط الصور داخل الإكسل</span>
            </label>
            <button
              type="button"
              onClick={() => handleExportCurrent('pdf')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 transition cursor-pointer"
            >
              <FilePdf size={15} weight="bold" />
              <span>تصدير PDF</span>
            </button>
            <button
              type="button"
              onClick={handleCopyCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-600 text-white hover:bg-sky-500 transition cursor-pointer"
            >
              <Copy size={15} weight="bold" />
              <span>نسخ CSV</span>
            </button>
            <input ref={importRef} type="file" accept=".xlsx,.xls" onChange={handleImport} className="hidden" />
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 transition cursor-pointer"
            >
              <FileXls size={15} weight="bold" />
              <span>استيراد Excel</span>
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border transition hover:opacity-80 cursor-pointer"
                style={{ borderColor: 'var(--border)', color: 'var(--text-light)' }}
              >
                <X size={14} />
                <span>مسح الفلاتر</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setQuickEditMode((v) => !v);
                setActiveCell(null);
              }}
              title="بعد التفعيل، ضغطة واحدة على أي خانة تفتحها للتعديل"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer"
              style={
                quickEditMode
                  ? {
                      background: 'rgba(var(--primary-rgb), 0.18)',
                      borderColor: 'var(--primary)',
                      color: 'var(--primary)',
                    }
                  : {
                      borderColor: 'var(--border)',
                      color: 'var(--text-light)',
                    }
              }
            >
              <Lightning size={15} weight={quickEditMode ? 'fill' : 'regular'} />
              <span>تعديل بضغطة: {quickEditMode ? 'يعمل' : 'متوقف'}</span>
            </button>

            {undoStack.length > 0 && (
              <button
                type="button"
                onClick={handleUndo}
                title={`تراجع عن: ${undoStack[undoStack.length - 1].label}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition hover:opacity-85 cursor-pointer"
                style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
              >
                <ArrowCounterClockwise size={15} weight="bold" />
                <span>تراجع ({undoStack.length})</span>
              </button>
            )}
          </div>
        </div>
        </div>
        )}
      </div>

      {/* Bulk Actions Bar when devices are selected */}
      {validSelectedIndices.length > 0 && (
        <div
          className="rounded-2xl px-4 py-3 border-2 flex items-center justify-between gap-3 flex-wrap shadow-md"
          style={{
            background: 'rgba(var(--primary-rgb), 0.1)',
            borderColor: 'var(--primary)',
          }}
        >
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-xs sm:text-sm font-extrabold" style={{ color: 'var(--primary)' }}>
              ✓ تم تحديد {validSelectedIndices.length} جهاز
            </span>
            {validSelectedIndices.length < filteredData.length && (
              <button
                type="button"
                onClick={() => setSelectedSet(new Set(filteredData.map((d) => d.__absIndex)))}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer"
                style={{ borderColor: 'var(--primary)', color: 'var(--primary)', background: 'var(--card)' }}
              >
                تحديد كل النتائج ({filteredData.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedSet(new Set())}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer"
              style={{ borderColor: 'var(--border)', color: 'var(--text-light)', background: 'var(--card)' }}
            >
              إلغاء التحديد
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setBulkModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white cursor-pointer"
              style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }}
            >
              <Checks size={15} weight="bold" />
              <span>تعديل جماعي</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportCurrent('excel', selectedDevices)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
            >
              <FileXls size={15} weight="bold" />
              <span>تصدير Excel</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportCurrent('pdf', selectedDevices, 'الأجهزة المحددة')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-600 text-white hover:bg-sky-500 cursor-pointer"
            >
              <FilePdf size={15} weight="bold" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={handleBulkDelete}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 cursor-pointer"
            >
              <Trash size={15} weight="bold" />
              <span>حذف المحدد</span>
            </button>
          </div>
        </div>
      )}

      {/* Table Card */}
      <div className="theme-card rounded-2xl overflow-hidden">
        <div
          className="px-5 py-3.5 border-b flex items-center justify-between gap-2 flex-wrap"
          style={{ borderColor: 'var(--border)' }}
        >
          <div>
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <ListDashes size={20} className="text-[var(--primary)]" weight="duotone" />
              <span>قائمة الأجهزة</span>
            </h3>
            <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-light)' }}>
              {quickEditMode
                ? 'التعديل السريع مفعل في عرض الصفوف؛ استخدم زر القلم للتعديل من البطاقات.'
                : 'افتح زر القلم لأي جهاز لتعديل بياناته كاملة.'}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                if (window.confirm('هل تريد حذف جميع البيانات؟ لا يمكن التراجع!')) {
                  clearAllDevices();
                  table.setPageIndex(0);
                  setSelectedSet(new Set());
                  toast.success('تم مسح جميع البيانات', {
                    action: {
                      label: 'تراجع',
                      onClick: () => {
                        undoLastDeviceChange();
                      },
                    },
                  });
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 transition cursor-pointer"
            >
              <Trash size={14} weight="bold" />
              <span>مسح الكل</span>
            </button>
          </div>
        </div>

        <div className={displayMode === 'cards' ? 'hidden' : displayMode === 'table' ? 'block' : 'hidden 2xl:block'}>
          <div className="overflow-x-auto">
          <table className="w-full text-right text-xs sm:text-sm border-collapse">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} style={{ background: 'var(--header-gradient)' }} className="text-white">
                  {hg.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    const sorted = header.column.getIsSorted();
                    return (
                      <th
                        key={header.id}
                        onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                        className={`px-3 py-3 font-bold whitespace-nowrap select-none ${
                          canSort ? 'cursor-pointer hover:bg-white/10' : ''
                        }`}
                      >
                        <div className="flex items-center gap-1">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sorted === 'asc' && <CaretUp size={12} weight="bold" />}
                          {sorted === 'desc' && <CaretDown size={12} weight="bold" />}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={14} className="py-10 text-center text-sm" style={{ color: 'var(--text-light)' }}>
                    لا توجد بيانات مطابقة
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => {
                  const cond = row.original.condition;
                  const isSelected = selectedSet.has(row.original.__absIndex);
                  const rowTint = isSelected
                    ? 'bg-[var(--primary)]/10'
                    : isGoodCondition(cond)
                    ? 'bg-emerald-500/[0.04]'
                    : isBadCondition(cond)
                    ? 'bg-rose-500/[0.05]'
                    : '';
                  return (
                    <tr
                      key={row.id}
                      className={`border-b transition hover:bg-white/[0.04] ${rowTint}`}
                      style={{ borderColor: 'var(--border)' }}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-3 py-2 align-middle">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
          </div>
        </div>

        <div
          className={`p-3 gap-3 ${
            displayMode === 'table' ? 'hidden' : displayMode === 'cards' ? 'grid' : 'grid 2xl:hidden'
          }`}
        >
          {table.getRowModel().rows.length === 0 ? (
            <div className="py-10 text-center text-sm" style={{ color: 'var(--text-light)' }}>
              لا توجد بيانات مطابقة
            </div>
          ) : (
            table.getRowModel().rows.map((row, rowIndex) => {
              const renderActionCell = (columnId: string) => {
                const cell = row.getAllCells().find((candidate) => candidate.column.id === columnId);
                return cell ? flexRender(cell.column.columnDef.cell, cell.getContext()) : null;
              };
              const condition = row.original.condition || 'غير محدد';
              const conditionClass = isGoodCondition(condition)
                ? 'bg-emerald-500/15 text-emerald-400'
                : isBadCondition(condition)
                ? 'bg-rose-500/15 text-rose-400'
                : isMaintenanceCondition(condition)
                ? 'bg-amber-500/15 text-amber-400'
                : 'bg-slate-500/15 text-slate-400';

              return (
                <article
                  key={`card-${row.id}`}
                  className="min-w-0 rounded-xl border p-3 space-y-2"
                  style={{
                    background: selectedSet.has(row.original.__absIndex)
                      ? 'rgba(var(--primary-rgb), 0.08)'
                      : 'var(--card)',
                    borderColor: selectedSet.has(row.original.__absIndex)
                      ? 'var(--primary)'
                      : 'var(--border)',
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="checkbox"
                        checked={selectedSet.has(row.original.__absIndex)}
                        onChange={() => toggleRowSelection(row.original.__absIndex)}
                        aria-label={`تحديد ${row.original.deviceName}`}
                        style={{ accentColor: 'var(--primary)' }}
                        className="cursor-pointer w-4 h-4"
                      />
                      <span className="font-bold text-xs font-num" style={{ color: 'var(--text-light)' }}>
                        {pageIndex * pageSize + rowIndex + 1}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap">
                      <div className="font-extrabold text-sm break-words">{row.original.deviceName || '-'}</div>
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${conditionClass}`}>
                        {condition}
                      </span>
                    </div>
                    <div className="shrink-0">{renderActionCell('photos')}</div>
                  </div>

                  <dl
                    className="grid grid-cols-2 xl:grid-cols-3 gap-x-3 gap-y-1.5 border-t pt-2"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    {DEVICE_CARD_FIELDS.map((field) => (
                      <div
                        key={field}
                        className={`min-w-0 flex items-baseline gap-1 border-b border-dotted pb-1 ${
                          field === 'notes' ? 'col-span-full' : ''
                        }`}
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <dt
                          className="shrink-0 whitespace-nowrap text-[10px] font-bold"
                          style={{ color: 'var(--text-light)' }}
                        >
                          {fieldNames[field]}:
                        </dt>
                        <dd className="min-w-0 flex-1 break-words text-xs font-semibold leading-4" dir="auto">
                          <span className={field === 'notes' ? 'whitespace-pre-wrap break-words' : ''}>
                            {field === 'maintenanceContract'
                              ? row.original[field] || 'لا يوجد'
                              : row.original[field] || '-'}
                          </span>
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div className="flex items-center justify-end border-t pt-2" style={{ borderColor: 'var(--border)' }}>
                    {renderActionCell('actions')}
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Pagination */}
        {totalRows > 0 && (
          <div
            className="px-4 py-3 border-t flex items-center justify-between gap-3 flex-wrap"
            style={{ borderColor: 'var(--border)' }}
          >
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                disabled={!table.getCanPreviousPage()}
                onClick={() => table.previousPage()}
                className="w-8 h-8 rounded-lg border flex items-center justify-center disabled:opacity-40 cursor-pointer"
                style={{ borderColor: 'var(--border)' }}
              >
                <CaretRight size={15} />
              </button>

              {Array.from({ length: pageCount }, (_, p) => p)
                .filter((p) => p === 0 || p === pageCount - 1 || Math.abs(p - pageIndex) <= 2)
                .map((p, idx, arr) => {
                  const prev = arr[idx - 1];
                  const showEllipsis = prev !== undefined && p - prev > 1;
                  return (
                    <span key={p} className="inline-flex items-center gap-1">
                      {showEllipsis && (
                        <span className="px-1 text-xs" style={{ color: 'var(--text-light)' }}>
                          …
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => table.setPageIndex(p)}
                        className="min-w-8 h-8 px-2 rounded-lg text-xs font-bold border transition cursor-pointer"
                        style={
                          p === pageIndex
                            ? {
                                background: 'var(--primary)',
                                borderColor: 'var(--primary)',
                                color: '#fff',
                              }
                            : {
                                borderColor: 'var(--border)',
                                color: 'var(--text)',
                              }
                        }
                      >
                        {p + 1}
                      </button>
                    </span>
                  );
                })}

              <button
                type="button"
                disabled={!table.getCanNextPage()}
                onClick={() => table.nextPage()}
                className="w-8 h-8 rounded-lg border flex items-center justify-center disabled:opacity-40 cursor-pointer"
                style={{ borderColor: 'var(--border)' }}
              >
                <CaretLeft size={15} />
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-light)' }}>
              <select
                value={pageSize}
                onChange={(e) => table.setPageSize(Number(e.target.value))}
                className="px-2 py-1 rounded-lg text-xs theme-input"
              >
                {[10, 25, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {size} / صفحة
                  </option>
                ))}
              </select>
              <span className="font-num font-semibold">
                {startItem}–{endItem} من {totalRows}
              </span>
            </div>
          </div>
        )}
      </div>

      {bulkModalOpen && validSelectedIndices.length > 0 && (
        <BulkEditModal
          selectedIndices={validSelectedIndices}
          onClose={() => setBulkModalOpen(false)}
          onSuccess={() => setSelectedSet(new Set())}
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

function DisplayModeSwitch({
  mode,
  onChange,
}: {
  mode: DeviceDisplayMode;
  onChange: (mode: DeviceDisplayMode) => void;
}) {
  return (
    <div className="theme-card rounded-2xl px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
      <div>
        <p className="text-sm font-extrabold">طريقة عرض قائمة الأجهزة</p>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-light)' }}>
          تلقائي يعرض البطاقات على الشاشات الأصغر
        </p>
      </div>
      <div role="group" aria-label="طريقة عرض قائمة الأجهزة" className="inline-flex items-center rounded-xl border p-1 gap-1">
        {([
          ['auto', 'تلقائي'],
          ['table', 'صفوف'],
          ['cards', 'بطاقات'],
        ] as const).map(([option, label]) => (
          <button
            key={option}
            type="button"
            aria-pressed={mode === option}
            onClick={() => onChange(option)}
            className="px-3 py-2 rounded-lg text-xs sm:text-sm font-bold cursor-pointer"
            style={
              mode === option
                ? { background: 'var(--primary)', color: '#fff' }
                : { color: 'var(--text-light)' }
            }
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function InlineCell({
  row,
  field,
  listId,
  type = 'text',
  quickEditMode,
  activeCell,
  onStart,
  onCommit,
  onCancel,
  children,
}: {
  row: IndexedDevice;
  field: keyof Device;
  listId?: string;
  type?: 'text' | 'number';
  quickEditMode: boolean;
  activeCell: { absIndex: number; field: keyof Device } | null;
  onStart: (cell: { absIndex: number; field: keyof Device }) => void;
  onCommit: (absIndex: number, field: keyof Device, value: string) => void;
  onCancel: () => void;
  children: React.ReactNode;
}) {
  const isEditing = activeCell?.absIndex === row.__absIndex && activeCell?.field === field;
  const rawVal = (row[field] || '').toString();

  if (isEditing) {
    if (field === 'condition') {
      return (
        <DeviceConditionSelect
          value={rawVal}
          onChange={(value) => {
            if (value) onCommit(row.__absIndex, field, value);
          }}
          className="w-full min-w-[96px] px-2 py-1 rounded-lg text-xs theme-input"
          ariaLabel="حالة الجهاز"
        />
      );
    }

    return (
      <InlineCellInput
        key={`${row.__absIndex}-${field}`}
        initialValue={rawVal === '-' ? '' : rawVal}
        listId={listId}
        type={type}
        onCommit={(val) => onCommit(row.__absIndex, field, val)}
        onCancel={onCancel}
      />
    );
  }

  return (
    <div
      onClick={quickEditMode ? () => onStart({ absIndex: row.__absIndex, field }) : undefined}
      onDoubleClick={() => onStart({ absIndex: row.__absIndex, field })}
      title={quickEditMode ? 'اضغط للتعديل السريع' : 'اضغط مرتين للتعديل السريع'}
      className={`rounded-lg px-1 py-0.5 transition ${
        quickEditMode
          ? 'cursor-text ring-1 ring-dashed ring-[var(--primary)]/40 hover:ring-[var(--primary)]'
          : 'cursor-pointer hover:bg-white/[0.04]'
      }`}
    >
      {children}
    </div>
  );
}

function InlineCellInput({
  initialValue,
  listId,
  type,
  onCommit,
  onCancel,
}: {
  initialValue: string;
  listId?: string;
  type: 'text' | 'number';
  onCommit: (value: string) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(initialValue);

  return (
    <input
      autoFocus
      type={type}
      list={listId}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => onCommit(draft)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          onCommit(draft);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          onCancel();
        }
      }}
      className="w-full min-w-[96px] px-2 py-1 rounded-lg text-xs theme-input"
    />
  );
}
