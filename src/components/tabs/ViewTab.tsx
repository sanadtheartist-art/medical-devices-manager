import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  CaretDown,
  CaretLeft,
  CaretRight,
  CaretUp,
  Copy,
  FilePdf,
  FileXls,
  ListDashes,
  MagnifyingGlass,
  PencilSimple,
  Trash,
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
import { useAppStore } from '../../store/useAppStore';
import type { Device } from '../../types';
import { isBadCondition, isGoodCondition, isMaintenanceCondition } from '../../utils/devices';
import {
  copyDevicesAsTSV,
  exportToExcel,
  exportToPDF,
  parseExcelFile,
} from '../../utils/export';

interface IndexedDevice extends Device {
  __absIndex: number;
}

const columnHelper = legacyCreateColumnHelper<IndexedDevice>();

export function ViewTab() {
  const devices = useAppStore((s) => s.devices);
  const fieldNames = useAppStore((s) => s.fieldNames);
  const printSettings = useAppStore((s) => s.printSettings);
  const facilityName = useAppStore((s) => s.facilityName);
  const setEditingDeviceIndex = useAppStore((s) => s.setEditingDeviceIndex);
  const deleteDevice = useAppStore((s) => s.deleteDevice);
  const clearAllDevices = useAppStore((s) => s.clearAllDevices);
  const importDevices = useAppStore((s) => s.importDevices);

  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterCond, setFilterCond] = useState('');
  const [filterContract, setFilterContract] = useState('');
  const [filterCountry, setFilterCountry] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 25 });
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

  const columns = useMemo<LegacyColumnDef<IndexedDevice, any>[]>(
    () => [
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
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-400 whitespace-nowrap">
            {info.getValue() || '-'}
          </span>
        ),
      }),
      columnHelper.accessor('deviceName', {
        header: fieldNames.deviceName,
        cell: (info) => <span className="font-bold">{info.getValue() || '-'}</span>,
      }),
      columnHelper.accessor('brand', {
        header: fieldNames.brand,
        cell: (info) => info.getValue() || '-',
      }),
      columnHelper.accessor('model', {
        header: fieldNames.model,
        cell: (info) => info.getValue() || '-',
      }),
      columnHelper.accessor('serialNumber', {
        header: fieldNames.serialNumber,
        cell: (info) => (
          <span className="text-[11px] font-mono" style={{ color: 'var(--text-light)' }}>
            {info.getValue() || '-'}
          </span>
        ),
      }),
      columnHelper.accessor('originCountry', {
        header: fieldNames.originCountry,
        cell: (info) => info.getValue() || '-',
      }),
      columnHelper.accessor('supplyDate', {
        header: fieldNames.supplyDate,
        cell: (info) => <span className="font-num">{info.getValue() || '-'}</span>,
      }),
      columnHelper.accessor('maintenanceContract', {
        header: fieldNames.maintenanceContract,
        cell: (info) => {
          const val = info.getValue() || 'لا يوجد';
          const isNone = val === 'لا يوجد';
          return (
            <span
              className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${
                isNone
                  ? 'bg-slate-500/15 text-slate-400'
                  : 'bg-indigo-500/15 text-indigo-400'
              }`}
            >
              {val}
            </span>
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
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${cls}`}>
              {val}
            </span>
          );
        },
      }),
      columnHelper.accessor('notes', {
        header: fieldNames.notes,
        cell: (info) => (
          <span className="block max-w-[160px] truncate text-xs" title={info.getValue()}>
            {info.getValue() || '-'}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'actions',
        header: 'إجراءات',
        cell: (info) => {
          const absIdx = info.row.original.__absIndex;
          return (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEditingDeviceIndex(absIdx)}
                title="تعديل"
                className="p-1.5 rounded-lg bg-sky-500/15 text-sky-400 hover:bg-sky-500/25 transition cursor-pointer"
              >
                <PencilSimple size={15} weight="bold" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('هل تريد حذف هذا الجهاز؟')) {
                    deleteDevice(absIdx);
                    toast.success('تم حذف الجهاز');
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
    [fieldNames, pagination.pageIndex, pagination.pageSize, setEditingDeviceIndex, deleteDevice]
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

  const handleExportCurrent = (fmt: 'excel' | 'pdf') => {
    if (!filteredData.length) {
      toast.error('لا توجد بيانات للتصدير');
      return;
    }
    if (fmt === 'excel') {
      exportToExcel(filteredData, 'filtered_export', fieldNames);
      toast.success('تم تصدير البيانات إلى Excel بنجاح');
    } else {
      const ok = exportToPDF(filteredData, 'الأجهزة المفلترة', fieldNames, printSettings, facilityName);
      if (ok) toast.success('تم فتح نافذة الطباعة');
      else toast.error('يرجى السماح بالنوافذ المنبثقة للطباعة');
    }
  };

  const pageIndex = table.getState().pagination.pageIndex;
  const pageSize = table.getState().pagination.pageSize;
  const pageCount = table.getPageCount();
  const totalRows = filteredData.length;
  const startItem = totalRows === 0 ? 0 : pageIndex * pageSize + 1;
  const endItem = Math.min((pageIndex + 1) * pageSize, totalRows);

  return (
    <div className="space-y-4">
      {/* Filters & Actions Card */}
      <div className="theme-card rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-center">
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
              placeholder="بحث في جميع البيانات..."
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

          <div className="flex items-center gap-2">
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
            <span
              className="px-2.5 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap"
              style={{ background: 'rgba(var(--primary-rgb), 0.14)', color: 'var(--primary)' }}
            >
              {totalRows} جهاز
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => handleExportCurrent('excel')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 transition cursor-pointer"
          >
            <FileXls size={15} weight="bold" />
            <span>تصدير المعروض Excel</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportCurrent('pdf')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 transition cursor-pointer"
          >
            <FilePdf size={15} weight="bold" />
            <span>تصدير المعروض PDF</span>
          </button>
          <button
            type="button"
            onClick={handleCopyCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-600 text-white hover:bg-sky-500 transition cursor-pointer"
          >
            <Copy size={15} weight="bold" />
            <span>نسخ كـ CSV</span>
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
        </div>
      </div>

      {/* Table Card */}
      <div className="theme-card rounded-2xl overflow-hidden">
        <div
          className="px-5 py-3.5 border-b flex items-center justify-between gap-2 flex-wrap"
          style={{ borderColor: 'var(--border)' }}
        >
          <h3 className="text-base font-extrabold flex items-center gap-2">
            <ListDashes size={20} className="text-[var(--primary)]" weight="duotone" />
            <span>قائمة الأجهزة الطبية</span>
          </h3>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('هل تريد حذف جميع البيانات؟ لا يمكن التراجع!')) {
                clearAllDevices();
                table.setPageIndex(0);
                toast.success('تم مسح جميع البيانات');
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 transition cursor-pointer"
          >
            <Trash size={14} weight="bold" />
            <span>مسح الكل</span>
          </button>
        </div>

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
                  <td colSpan={12} className="py-10 text-center text-sm" style={{ color: 'var(--text-light)' }}>
                    لا توجد بيانات مطابقة
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => {
                  const cond = row.original.condition;
                  const rowTint = isGoodCondition(cond)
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
                        <td key={cell.id} className="px-3 py-2.5 align-middle">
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
    </div>
  );
}
