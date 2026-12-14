import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useMemo, useRef, useState } from 'react';
import { ArrowCounterClockwise, Camera, CaretDown, CaretLeft, CaretRight, CaretUp, Checks, Copy, CopySimple, FilePdf, FileXls, Lightning, ListDashes, MagnifyingGlass, PencilSimple, Trash, Wrench, X, } from '@phosphor-icons/react';
import { flexRender } from '@tanstack/react-table';
import { getCoreRowModel, getPaginationRowModel, getSortedRowModel, legacyCreateColumnHelper, useLegacyTable, } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { getCloudinaryThumbUrl } from '../../services/cloudinary';
import { useAppStore } from '../../store/useAppStore';
import { isBadCondition, isGoodCondition, isMaintenanceCondition } from '../../utils/devices';
import { copyDevicesAsTSV, exportToExcel, exportToPDF, parseExcelFile, } from '../../utils/export';
import { BulkEditModal } from '../BulkEditModal';
import { PageIntro } from '../PageIntro';
import { PhotoLightboxModal } from '../PhotoLightboxModal';
const columnHelper = legacyCreateColumnHelper();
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
    const [sorting, setSorting] = useState([]);
    const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 25 });
    const [quickEditMode, setQuickEditMode] = useState(false);
    const [activeCell, setActiveCell] = useState(null);
    const [selectedSet, setSelectedSet] = useState(() => new Set());
    const [bulkModalOpen, setBulkModalOpen] = useState(false);
    const [lightboxState, setLightboxState] = useState(null);
    const importRef = useRef(null);
    const filterOptions = useMemo(() => {
        const uniq = (arr) => [...new Set(arr.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar'));
        return {
            depts: uniq(devices.map((d) => d.department)),
            conds: uniq(devices.map((d) => d.condition)),
            contracts: uniq(devices.map((d) => d.maintenanceContract)),
            countries: uniq(devices.map((d) => d.originCountry)),
        };
    }, [devices]);
    const hasActiveFilters = Boolean(search.trim() || filterDept || filterCond || filterContract || filterCountry);
    const clearFilters = () => {
        setSearch('');
        setFilterDept('');
        setFilterCond('');
        setFilterContract('');
        setFilterCountry('');
        setPagination((p) => ({ ...p, pageIndex: 0 }));
    };
    const filteredData = useMemo(() => {
        const q = search.trim().toLowerCase();
        return devices
            .map((d, idx) => ({ ...d, __absIndex: idx }))
            .filter((d) => {
            if (filterDept && d.department !== filterDept)
                return false;
            if (filterCond && d.condition !== filterCond)
                return false;
            if (filterContract && d.maintenanceContract !== filterContract)
                return false;
            if (filterCountry && d.originCountry !== filterCountry)
                return false;
            if (!q)
                return true;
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
    const validSelectedIndices = useMemo(() => Array.from(selectedSet).filter((idx) => idx >= 0 && idx < devices.length), [selectedSet, devices.length]);
    const selectedDevices = useMemo(() => validSelectedIndices.map((idx) => devices[idx]).filter(Boolean), [validSelectedIndices, devices]);
    const handleUndo = () => {
        const label = undoLastDeviceChange();
        if (label) {
            setSelectedSet(new Set());
            toast.info(`تم التراجع عن: ${label}`);
        }
    };
    const commitInlineEdit = useCallback((absIndex, field, value) => {
        patchDeviceField(absIndex, field, value);
        setActiveCell(null);
    }, [patchDeviceField]);
    const cancelInlineEdit = useCallback(() => {
        setActiveCell(null);
    }, []);
    const toggleRowSelection = (absIdx) => {
        setSelectedSet((prev) => {
            const next = new Set(prev);
            if (next.has(absIdx))
                next.delete(absIdx);
            else
                next.add(absIdx);
            return next;
        });
    };
    const columns = useMemo(() => [
        columnHelper.display({
            id: 'select',
            header: ({ table }) => {
                const pageRows = table.getRowModel().rows;
                const allPageSelected = pageRows.length > 0 && pageRows.every((r) => selectedSet.has(r.original.__absIndex));
                return (_jsx("input", { type: "checkbox", checked: allPageSelected, title: "\u062A\u062D\u062F\u064A\u062F \u0643\u0644 \u0623\u062C\u0647\u0632\u0629 \u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629", onChange: (e) => {
                        const checked = e.target.checked;
                        setSelectedSet((prev) => {
                            const next = new Set(prev);
                            for (const r of pageRows) {
                                if (checked)
                                    next.add(r.original.__absIndex);
                                else
                                    next.delete(r.original.__absIndex);
                            }
                            return next;
                        });
                    }, style: { accentColor: 'var(--primary)' }, className: "cursor-pointer w-4 h-4" }));
            },
            cell: (info) => {
                const absIdx = info.row.original.__absIndex;
                return (_jsx("input", { type: "checkbox", checked: selectedSet.has(absIdx), onChange: () => toggleRowSelection(absIdx), style: { accentColor: 'var(--primary)' }, className: "cursor-pointer w-4 h-4" }));
            },
        }),
        columnHelper.display({
            id: 'rowNum',
            header: '#',
            cell: (info) => {
                const posInPage = info.table.getRowModel().rows.indexOf(info.row);
                const displayNum = pagination.pageIndex * pagination.pageSize + (posInPage >= 0 ? posInPage : 0) + 1;
                return (_jsx("span", { className: "font-bold text-xs font-num", style: { color: 'var(--text-light)' }, children: displayNum }));
            },
        }),
        columnHelper.accessor('department', {
            header: fieldNames.department,
            cell: (info) => (_jsx(InlineCell, { row: info.row.original, field: "department", listId: "dept-list", quickEditMode: quickEditMode, activeCell: activeCell, onStart: setActiveCell, onCommit: commitInlineEdit, onCancel: cancelInlineEdit, children: _jsx("span", { className: "inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-400 whitespace-nowrap", children: info.getValue() || '-' }) })),
        }),
        columnHelper.accessor('deviceName', {
            header: fieldNames.deviceName,
            cell: (info) => (_jsx(InlineCell, { row: info.row.original, field: "deviceName", listId: "device-name-list", quickEditMode: quickEditMode, activeCell: activeCell, onStart: setActiveCell, onCommit: commitInlineEdit, onCancel: cancelInlineEdit, children: _jsx("span", { className: "font-bold", children: info.getValue() || '-' }) })),
        }),
        columnHelper.accessor('brand', {
            header: fieldNames.brand,
            cell: (info) => (_jsx(InlineCell, { row: info.row.original, field: "brand", listId: "brand-list", quickEditMode: quickEditMode, activeCell: activeCell, onStart: setActiveCell, onCommit: commitInlineEdit, onCancel: cancelInlineEdit, children: info.getValue() || '-' })),
        }),
        columnHelper.accessor('model', {
            header: fieldNames.model,
            cell: (info) => (_jsx(InlineCell, { row: info.row.original, field: "model", listId: "model-list", quickEditMode: quickEditMode, activeCell: activeCell, onStart: setActiveCell, onCommit: commitInlineEdit, onCancel: cancelInlineEdit, children: info.getValue() || '-' })),
        }),
        columnHelper.accessor('serialNumber', {
            header: fieldNames.serialNumber,
            cell: (info) => (_jsx(InlineCell, { row: info.row.original, field: "serialNumber", quickEditMode: quickEditMode, activeCell: activeCell, onStart: setActiveCell, onCommit: commitInlineEdit, onCancel: cancelInlineEdit, children: _jsx("span", { className: "text-[11px] font-mono", style: { color: 'var(--text-light)' }, children: info.getValue() || '-' }) })),
        }),
        columnHelper.accessor('originCountry', {
            header: fieldNames.originCountry,
            cell: (info) => (_jsx(InlineCell, { row: info.row.original, field: "originCountry", listId: "country-list", quickEditMode: quickEditMode, activeCell: activeCell, onStart: setActiveCell, onCommit: commitInlineEdit, onCancel: cancelInlineEdit, children: info.getValue() || '-' })),
        }),
        columnHelper.accessor('supplyDate', {
            header: fieldNames.supplyDate,
            cell: (info) => (_jsx(InlineCell, { row: info.row.original, field: "supplyDate", type: "number", quickEditMode: quickEditMode, activeCell: activeCell, onStart: setActiveCell, onCommit: commitInlineEdit, onCancel: cancelInlineEdit, children: _jsx("span", { className: "font-num", children: info.getValue() || '-' }) })),
        }),
        columnHelper.accessor('maintenanceContract', {
            header: fieldNames.maintenanceContract,
            cell: (info) => {
                const val = info.getValue() || 'لا يوجد';
                const isNone = val === 'لا يوجد';
                return (_jsx(InlineCell, { row: info.row.original, field: "maintenanceContract", listId: "contract-list", quickEditMode: quickEditMode, activeCell: activeCell, onStart: setActiveCell, onCommit: commitInlineEdit, onCancel: cancelInlineEdit, children: _jsx("span", { className: `inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${isNone ? 'bg-slate-500/15 text-slate-400' : 'bg-indigo-500/15 text-indigo-400'}`, children: val }) }));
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
                return (_jsx(InlineCell, { row: info.row.original, field: "condition", listId: "condition-list", quickEditMode: quickEditMode, activeCell: activeCell, onStart: setActiveCell, onCommit: commitInlineEdit, onCancel: cancelInlineEdit, children: _jsx("span", { className: `inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${cls}`, children: val }) }));
            },
        }),
        columnHelper.accessor('notes', {
            header: fieldNames.notes,
            cell: (info) => (_jsx(InlineCell, { row: info.row.original, field: "notes", quickEditMode: quickEditMode, activeCell: activeCell, onStart: setActiveCell, onCommit: commitInlineEdit, onCancel: cancelInlineEdit, children: _jsx("span", { className: "block max-w-[160px] truncate text-xs", title: info.getValue(), children: info.getValue() || '-' }) })),
        }),
        columnHelper.display({
            id: 'photos',
            header: 'الصور',
            cell: (info) => {
                const photos = info.row.original.photos || [];
                if (!photos.length) {
                    return (_jsx("button", { type: "button", onClick: () => {
                            const orderedRefs = info.table
                                .getSortedRowModel()
                                .rows.map((r) => devices[r.original.__absIndex])
                                .filter(Boolean);
                            setEditingDeviceIndex(info.row.original.__absIndex, orderedRefs);
                        }, title: "\u0625\u0636\u0627\u0641\u0629 \u0635\u0648\u0631 \u0644\u0644\u062C\u0647\u0627\u0632", className: "inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] opacity-60 hover:opacity-100 border border-dashed cursor-pointer", style: { borderColor: 'var(--border)' }, children: _jsx(Camera, { size: 13 }) }));
                }
                return (_jsxs("button", { type: "button", onClick: () => setLightboxState({
                        photos,
                        title: `${info.row.original.deviceName} — ${info.row.original.department}`,
                    }), title: `عرض الصور (${photos.length})`, className: "inline-flex items-center gap-1.5 cursor-pointer group", children: [_jsx("img", { src: getCloudinaryThumbUrl(photos[0], 80), alt: info.row.original.deviceName, className: "w-8 h-8 rounded-lg object-cover border group-hover:scale-105 transition", style: { borderColor: 'var(--border)' } }), photos.length > 1 && (_jsxs("span", { className: "px-1.5 py-0.5 rounded-full text-[10px] font-extrabold font-num", style: { background: 'rgba(var(--primary-rgb), 0.16)', color: 'var(--primary)' }, children: ["+", photos.length - 1] }))] }));
            },
        }),
        columnHelper.display({
            id: 'actions',
            header: 'إجراءات',
            cell: (info) => {
                const absIdx = info.row.original.__absIndex;
                const maintCount = (info.row.original.maintenanceLogs || []).length;
                return (_jsxs("div", { className: "flex items-center gap-1", children: [_jsx("button", { type: "button", onClick: () => {
                                const orderedRefs = info.table
                                    .getSortedRowModel()
                                    .rows.map((r) => devices[r.original.__absIndex])
                                    .filter(Boolean);
                                setEditingDeviceIndex(absIdx, orderedRefs);
                            }, title: "\u062A\u0639\u062F\u064A\u0644 \u0643\u0627\u0645\u0644", className: "p-1.5 rounded-lg bg-sky-500/15 text-sky-400 hover:bg-sky-500/25 transition cursor-pointer", children: _jsx(PencilSimple, { size: 15, weight: "bold" }) }), _jsxs("button", { type: "button", onClick: () => setMaintenanceDeviceIndex(absIdx), title: "\u0633\u062C\u0644 \u0627\u0644\u0635\u064A\u0627\u0646\u0629 \u0648\u0627\u0644\u062A\u0642\u0631\u064A\u0631", className: "relative p-1.5 rounded-lg bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 transition cursor-pointer", children: [_jsx(Wrench, { size: 15, weight: "bold" }), maintCount > 0 && (_jsx("span", { className: "absolute -top-1 -left-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-amber-500 text-black text-[9px] font-extrabold flex items-center justify-center leading-none", children: maintCount }))] }), _jsx("button", { type: "button", onClick: () => setDuplicateSourceIndex(absIdx), title: "\u062A\u0643\u0631\u0627\u0631 \u0627\u0644\u062C\u0647\u0627\u0632 \u0648\u0625\u0636\u0627\u0641\u0629 \u0648\u062D\u062F\u0629 \u062C\u062F\u064A\u062F\u0629", className: "p-1.5 rounded-lg bg-indigo-500/15 text-indigo-400 hover:bg-indigo-500/25 transition cursor-pointer", children: _jsx(CopySimple, { size: 15, weight: "bold" }) }), _jsx("button", { type: "button", onClick: () => {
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
                            }, title: "\u062D\u0630\u0641", className: "p-1.5 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 transition cursor-pointer", children: _jsx(Trash, { size: 15, weight: "bold" }) })] }));
            },
        }),
    ], [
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
    ]);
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
    const handleImport = async (e) => {
        const file = e.target.files?.[0];
        if (!file)
            return;
        try {
            const { devices: imported, sheetName } = await parseExcelFile(file);
            importDevices(imported);
            toast.success(`تم استيراد ${imported.length} جهاز بنجاح (${sheetName})`);
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'خطأ في قراءة الملف';
            toast.error('خطأ: ' + msg);
        }
        finally {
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
        }
        catch {
            toast.error('تعذر النسخ إلى الحافظة — تحقق من أذونات المتصفح');
        }
    };
    const handleExportCurrent = (fmt, sourceList = filteredData, label = 'الأجهزة المفلترة') => {
        if (!sourceList.length) {
            toast.error('لا توجد بيانات للتصدير');
            return;
        }
        if (fmt === 'excel') {
            exportToExcel(sourceList, 'devices_export', fieldNames, {
                includePhotoLinks: includePhotoLinksInExcel,
            });
            toast.success('تم تصدير البيانات إلى Excel بنجاح');
        }
        else {
            const ok = exportToPDF(sourceList, label, fieldNames, printSettings, facilityName);
            if (ok)
                toast.success('تم فتح نافذة الطباعة');
            else
                toast.error('يرجى السماح بالنوافذ المنبثقة للطباعة');
        }
    };
    const handleBulkDelete = () => {
        if (!validSelectedIndices.length)
            return;
        if (!window.confirm(`هل تريد حذف ${validSelectedIndices.length} جهاز محدد؟`))
            return;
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
        return (_jsxs("div", { className: "space-y-4", children: [_jsx(PageIntro, { title: "\u0627\u0644\u0623\u062C\u0647\u0632\u0629", text: "\u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062D\u0629 \u062A\u0639\u0631\u0636 \u0643\u0644 \u0627\u0644\u0623\u062C\u0647\u0632\u0629 \u0627\u0644\u0645\u0633\u062C\u0651\u0644\u0629. \u0627\u0628\u062F\u0623 \u0628\u0625\u0636\u0627\u0641\u0629 \u0623\u0648\u0644 \u062C\u0647\u0627\u0632\u060C \u062B\u0645 \u0627\u0631\u062C\u0639 \u0625\u0644\u0649 \u0647\u0646\u0627 \u0644\u0644\u0628\u062D\u062B \u0648\u0627\u0644\u062A\u0639\u062F\u064A\u0644." }), _jsxs("div", { className: "theme-card rounded-2xl empty-hero", children: [_jsx("h2", { children: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0623\u062C\u0647\u0632\u0629 \u0628\u0639\u062F" }), _jsx("p", { children: "\u0633\u062A\u062D\u062A\u0627\u062C \u0627\u0633\u0645 \u0627\u0644\u0642\u0633\u0645\u060C \u0627\u0633\u0645 \u0627\u0644\u062C\u0647\u0627\u0632\u060C \u0648\u0647\u0644 \u064A\u0639\u0645\u0644. \u0628\u0627\u0642\u064A \u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644 \u064A\u0645\u0643\u0646 \u0625\u0636\u0627\u0641\u062A\u0647\u0627 \u0644\u0627\u062D\u0642\u0627\u064B." }), _jsx("button", { type: "button", onClick: () => setActiveTab('input'), className: "inline-flex items-center gap-2 mt-5 px-5 py-2.5 rounded-xl text-sm font-bold text-white cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: "\u0625\u0636\u0627\u0641\u0629 \u0623\u0648\u0644 \u062C\u0647\u0627\u0632" })] })] }));
    }
    return (_jsxs("div", { className: "space-y-4", children: [_jsx(PageIntro, { title: "\u0627\u0644\u0623\u062C\u0647\u0632\u0629", text: "\u0627\u0628\u062D\u062B \u0628\u0627\u0644\u0627\u0633\u0645 \u0623\u0648 \u0627\u0644\u0642\u0633\u0645. \u0644\u062A\u0639\u062F\u064A\u0644 \u062E\u0627\u0646\u0629 \u0627\u0636\u063A\u0637 \u0639\u0644\u064A\u0647\u0627 \u0645\u0631\u062A\u064A\u0646. \u0644\u062A\u062D\u062F\u064A\u062F \u0639\u062F\u0629 \u0623\u062C\u0647\u0632\u0629\u060C \u0639\u0644\u0651\u0645 \u0627\u0644\u0645\u0631\u0628\u0639 \u0628\u062C\u0627\u0646\u0628 \u0643\u0644 \u0635\u0641." }), _jsxs("div", { className: "theme-card rounded-2xl p-4 space-y-3", children: [_jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-center", children: [_jsxs("div", { className: "lg:col-span-2 relative", children: [_jsx(MagnifyingGlass, { size: 16, className: "absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none", style: { color: 'var(--text-light)' } }), _jsx("input", { type: "text", value: search, onChange: (e) => {
                                            setSearch(e.target.value);
                                            table.setPageIndex(0);
                                        }, placeholder: "\u0627\u0628\u062D\u062B \u0628\u0627\u0633\u0645 \u0627\u0644\u062C\u0647\u0627\u0632 \u0623\u0648 \u0627\u0644\u0642\u0633\u0645 \u0623\u0648 \u0627\u0644\u0631\u0642\u0645...", className: "w-full pr-9 pl-3 py-2 rounded-xl text-xs sm:text-sm theme-input" })] }), _jsxs("select", { value: filterDept, onChange: (e) => {
                                    setFilterDept(e.target.value);
                                    table.setPageIndex(0);
                                }, className: "px-3 py-2 rounded-xl text-xs sm:text-sm theme-input", children: [_jsx("option", { value: "", children: "-- \u0643\u0644 \u0627\u0644\u0623\u0642\u0633\u0627\u0645 --" }), filterOptions.depts.map((v) => (_jsx("option", { value: v, children: v }, v)))] }), _jsxs("select", { value: filterCond, onChange: (e) => {
                                    setFilterCond(e.target.value);
                                    table.setPageIndex(0);
                                }, className: "px-3 py-2 rounded-xl text-xs sm:text-sm theme-input", children: [_jsx("option", { value: "", children: "-- \u0643\u0644 \u0627\u0644\u062D\u0627\u0644\u0627\u062A --" }), filterOptions.conds.map((v) => (_jsx("option", { value: v, children: v }, v)))] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsxs("span", { className: "px-2.5 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap", style: { background: 'rgba(var(--primary-rgb), 0.14)', color: 'var(--primary)' }, children: [totalRows, " \u062C\u0647\u0627\u0632"] }), _jsx("button", { type: "button", onClick: () => setShowMoreTools((open) => !open), className: "px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer", style: { borderColor: 'var(--border)', color: 'var(--text)' }, children: showMoreTools ? 'إخفاء الأدوات' : 'بحث أدق وتنزيل' }), hasActiveFilters && (_jsx("button", { type: "button", onClick: clearFilters, className: "px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer", style: { borderColor: 'var(--border)', color: 'var(--text-light)' }, children: "\u0645\u0633\u062D \u0627\u0644\u0628\u062D\u062B" }))] })] }), showMoreTools && (_jsxs("div", { className: "space-y-3", children: [_jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5", children: [_jsxs("select", { value: filterContract, onChange: (e) => {
                                            setFilterContract(e.target.value);
                                            table.setPageIndex(0);
                                        }, className: "px-3 py-2 rounded-xl text-xs sm:text-sm theme-input", children: [_jsx("option", { value: "", children: "-- \u0643\u0644 \u0627\u0644\u0639\u0642\u0648\u062F --" }), filterOptions.contracts.map((v) => (_jsx("option", { value: v, children: v }, v)))] }), _jsxs("select", { value: filterCountry, onChange: (e) => {
                                            setFilterCountry(e.target.value);
                                            table.setPageIndex(0);
                                        }, className: "w-full px-3 py-2 rounded-xl text-xs sm:text-sm theme-input", children: [_jsx("option", { value: "", children: "-- \u0643\u0644 \u0627\u0644\u0628\u0644\u062F\u0627\u0646 --" }), filterOptions.countries.map((v) => (_jsx("option", { value: v, children: v }, v)))] })] }), _jsxs("div", { className: "flex items-center justify-between gap-2 flex-wrap", children: [_jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsxs("button", { type: "button", onClick: () => handleExportCurrent('excel'), className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 transition cursor-pointer", children: [_jsx(FileXls, { size: 15, weight: "bold" }), _jsx("span", { children: "\u062A\u0635\u062F\u064A\u0631 Excel" })] }), _jsxs("label", { className: "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer select-none", style: { borderColor: 'var(--border)', color: 'var(--text-light)' }, title: "\u064A\u0636\u064A\u0641 \u0639\u0645\u0648\u062F\u0627\u064B \u0641\u064A\u0647 \u0631\u0648\u0627\u0628\u0637 \u0635\u0648\u0631 \u0627\u0644\u062C\u0647\u0627\u0632 \u062F\u0627\u062E\u0644 \u0645\u0644\u0641 \u0627\u0644\u0625\u0643\u0633\u0644", children: [_jsx("input", { type: "checkbox", checked: includePhotoLinksInExcel, onChange: (e) => setIncludePhotoLinksInExcel(e.target.checked), style: { accentColor: 'var(--primary)' } }), _jsx("span", { children: "\u0631\u0648\u0627\u0628\u0637 \u0627\u0644\u0635\u0648\u0631 \u062F\u0627\u062E\u0644 \u0627\u0644\u0625\u0643\u0633\u0644" })] }), _jsxs("button", { type: "button", onClick: () => handleExportCurrent('pdf'), className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 transition cursor-pointer", children: [_jsx(FilePdf, { size: 15, weight: "bold" }), _jsx("span", { children: "\u062A\u0635\u062F\u064A\u0631 PDF" })] }), _jsxs("button", { type: "button", onClick: handleCopyCSV, className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-600 text-white hover:bg-sky-500 transition cursor-pointer", children: [_jsx(Copy, { size: 15, weight: "bold" }), _jsx("span", { children: "\u0646\u0633\u062E CSV" })] }), _jsx("input", { ref: importRef, type: "file", accept: ".xlsx,.xls", onChange: handleImport, className: "hidden" }), _jsxs("button", { type: "button", onClick: () => importRef.current?.click(), className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 transition cursor-pointer", children: [_jsx(FileXls, { size: 15, weight: "bold" }), _jsx("span", { children: "\u0627\u0633\u062A\u064A\u0631\u0627\u062F Excel" })] }), hasActiveFilters && (_jsxs("button", { type: "button", onClick: clearFilters, className: "inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border transition hover:opacity-80 cursor-pointer", style: { borderColor: 'var(--border)', color: 'var(--text-light)' }, children: [_jsx(X, { size: 14 }), _jsx("span", { children: "\u0645\u0633\u062D \u0627\u0644\u0641\u0644\u0627\u062A\u0631" })] }))] }), _jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsxs("button", { type: "button", onClick: () => {
                                                    setQuickEditMode((v) => !v);
                                                    setActiveCell(null);
                                                }, title: "\u0628\u0639\u062F \u0627\u0644\u062A\u0641\u0639\u064A\u0644\u060C \u0636\u063A\u0637\u0629 \u0648\u0627\u062D\u062F\u0629 \u0639\u0644\u0649 \u0623\u064A \u062E\u0627\u0646\u0629 \u062A\u0641\u062A\u062D\u0647\u0627 \u0644\u0644\u062A\u0639\u062F\u064A\u0644", className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer", style: quickEditMode
                                                    ? {
                                                        background: 'rgba(var(--primary-rgb), 0.18)',
                                                        borderColor: 'var(--primary)',
                                                        color: 'var(--primary)',
                                                    }
                                                    : {
                                                        borderColor: 'var(--border)',
                                                        color: 'var(--text-light)',
                                                    }, children: [_jsx(Lightning, { size: 15, weight: quickEditMode ? 'fill' : 'regular' }), _jsxs("span", { children: ["\u062A\u0639\u062F\u064A\u0644 \u0628\u0636\u063A\u0637\u0629: ", quickEditMode ? 'يعمل' : 'متوقف'] })] }), undoStack.length > 0 && (_jsxs("button", { type: "button", onClick: handleUndo, title: `تراجع عن: ${undoStack[undoStack.length - 1].label}`, className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition hover:opacity-85 cursor-pointer", style: { borderColor: 'var(--primary)', color: 'var(--primary)' }, children: [_jsx(ArrowCounterClockwise, { size: 15, weight: "bold" }), _jsxs("span", { children: ["\u062A\u0631\u0627\u062C\u0639 (", undoStack.length, ")"] })] }))] })] })] }))] }), validSelectedIndices.length > 0 && (_jsxs("div", { className: "rounded-2xl px-4 py-3 border-2 flex items-center justify-between gap-3 flex-wrap shadow-md", style: {
                    background: 'rgba(var(--primary-rgb), 0.1)',
                    borderColor: 'var(--primary)',
                }, children: [_jsxs("div", { className: "flex items-center gap-2.5 flex-wrap", children: [_jsxs("span", { className: "text-xs sm:text-sm font-extrabold", style: { color: 'var(--primary)' }, children: ["\u2713 \u062A\u0645 \u062A\u062D\u062F\u064A\u062F ", validSelectedIndices.length, " \u062C\u0647\u0627\u0632"] }), validSelectedIndices.length < filteredData.length && (_jsxs("button", { type: "button", onClick: () => setSelectedSet(new Set(filteredData.map((d) => d.__absIndex))), className: "px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer", style: { borderColor: 'var(--primary)', color: 'var(--primary)', background: 'var(--card)' }, children: ["\u062A\u062D\u062F\u064A\u062F \u0643\u0644 \u0627\u0644\u0646\u062A\u0627\u0626\u062C (", filteredData.length, ")"] })), _jsx("button", { type: "button", onClick: () => setSelectedSet(new Set()), className: "px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer", style: { borderColor: 'var(--border)', color: 'var(--text-light)', background: 'var(--card)' }, children: "\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u062A\u062D\u062F\u064A\u062F" })] }), _jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsxs("button", { type: "button", onClick: () => setBulkModalOpen(true), className: "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white cursor-pointer", style: { background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))' }, children: [_jsx(Checks, { size: 15, weight: "bold" }), _jsx("span", { children: "\u062A\u0639\u062F\u064A\u0644 \u062C\u0645\u0627\u0639\u064A" })] }), _jsxs("button", { type: "button", onClick: () => handleExportCurrent('excel', selectedDevices), className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer", children: [_jsx(FileXls, { size: 15, weight: "bold" }), _jsx("span", { children: "\u062A\u0635\u062F\u064A\u0631 Excel" })] }), _jsxs("button", { type: "button", onClick: () => handleExportCurrent('pdf', selectedDevices, 'الأجهزة المحددة'), className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-600 text-white hover:bg-sky-500 cursor-pointer", children: [_jsx(FilePdf, { size: 15, weight: "bold" }), _jsx("span", { children: "PDF" })] }), _jsxs("button", { type: "button", onClick: handleBulkDelete, className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 cursor-pointer", children: [_jsx(Trash, { size: 15, weight: "bold" }), _jsx("span", { children: "\u062D\u0630\u0641 \u0627\u0644\u0645\u062D\u062F\u062F" })] })] })] })), _jsxs("div", { className: "theme-card rounded-2xl overflow-hidden", children: [_jsxs("div", { className: "px-5 py-3.5 border-b flex items-center justify-between gap-2 flex-wrap", style: { borderColor: 'var(--border)' }, children: [_jsxs("div", { children: [_jsxs("h3", { className: "text-base font-extrabold flex items-center gap-2", children: [_jsx(ListDashes, { size: 20, className: "text-[var(--primary)]", weight: "duotone" }), _jsx("span", { children: "\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0623\u062C\u0647\u0632\u0629" })] }), _jsx("p", { className: "text-xs mt-0.5 leading-relaxed", style: { color: 'var(--text-light)' }, children: quickEditMode
                                            ? 'التعديل بضغطة يعمل: اضغط الخانة، ثم Enter للحفظ أو Esc للإلغاء.'
                                            : 'اضغط مرتين على أي خانة لتعديلها. القلم يفتح كل بيانات الجهاز.' })] }), _jsxs("button", { type: "button", onClick: () => {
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
                                }, className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 transition cursor-pointer", children: [_jsx(Trash, { size: 14, weight: "bold" }), _jsx("span", { children: "\u0645\u0633\u062D \u0627\u0644\u0643\u0644" })] })] }), _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-right text-xs sm:text-sm border-collapse", children: [_jsx("thead", { children: table.getHeaderGroups().map((hg) => (_jsx("tr", { style: { background: 'var(--header-gradient)' }, className: "text-white", children: hg.headers.map((header) => {
                                            const canSort = header.column.getCanSort();
                                            const sorted = header.column.getIsSorted();
                                            return (_jsx("th", { onClick: canSort ? header.column.getToggleSortingHandler() : undefined, className: `px-3 py-3 font-bold whitespace-nowrap select-none ${canSort ? 'cursor-pointer hover:bg-white/10' : ''}`, children: _jsxs("div", { className: "flex items-center gap-1", children: [flexRender(header.column.columnDef.header, header.getContext()), sorted === 'asc' && _jsx(CaretUp, { size: 12, weight: "bold" }), sorted === 'desc' && _jsx(CaretDown, { size: 12, weight: "bold" })] }) }, header.id));
                                        }) }, hg.id))) }), _jsx("tbody", { children: table.getRowModel().rows.length === 0 ? (_jsx("tr", { children: _jsx("td", { colSpan: 14, className: "py-10 text-center text-sm", style: { color: 'var(--text-light)' }, children: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0628\u064A\u0627\u0646\u0627\u062A \u0645\u0637\u0627\u0628\u0642\u0629" }) })) : (table.getRowModel().rows.map((row) => {
                                        const cond = row.original.condition;
                                        const isSelected = selectedSet.has(row.original.__absIndex);
                                        const rowTint = isSelected
                                            ? 'bg-[var(--primary)]/10'
                                            : isGoodCondition(cond)
                                                ? 'bg-emerald-500/[0.04]'
                                                : isBadCondition(cond)
                                                    ? 'bg-rose-500/[0.05]'
                                                    : '';
                                        return (_jsx("tr", { className: `border-b transition hover:bg-white/[0.04] ${rowTint}`, style: { borderColor: 'var(--border)' }, children: row.getVisibleCells().map((cell) => (_jsx("td", { className: "px-3 py-2 align-middle", children: flexRender(cell.column.columnDef.cell, cell.getContext()) }, cell.id))) }, row.id));
                                    })) })] }) }), totalRows > 0 && (_jsxs("div", { className: "px-4 py-3 border-t flex items-center justify-between gap-3 flex-wrap", style: { borderColor: 'var(--border)' }, children: [_jsxs("div", { className: "flex items-center gap-1.5 flex-wrap", children: [_jsx("button", { type: "button", disabled: !table.getCanPreviousPage(), onClick: () => table.previousPage(), className: "w-8 h-8 rounded-lg border flex items-center justify-center disabled:opacity-40 cursor-pointer", style: { borderColor: 'var(--border)' }, children: _jsx(CaretRight, { size: 15 }) }), Array.from({ length: pageCount }, (_, p) => p)
                                        .filter((p) => p === 0 || p === pageCount - 1 || Math.abs(p - pageIndex) <= 2)
                                        .map((p, idx, arr) => {
                                        const prev = arr[idx - 1];
                                        const showEllipsis = prev !== undefined && p - prev > 1;
                                        return (_jsxs("span", { className: "inline-flex items-center gap-1", children: [showEllipsis && (_jsx("span", { className: "px-1 text-xs", style: { color: 'var(--text-light)' }, children: "\u2026" })), _jsx("button", { type: "button", onClick: () => table.setPageIndex(p), className: "min-w-8 h-8 px-2 rounded-lg text-xs font-bold border transition cursor-pointer", style: p === pageIndex
                                                        ? {
                                                            background: 'var(--primary)',
                                                            borderColor: 'var(--primary)',
                                                            color: '#fff',
                                                        }
                                                        : {
                                                            borderColor: 'var(--border)',
                                                            color: 'var(--text)',
                                                        }, children: p + 1 })] }, p));
                                    }), _jsx("button", { type: "button", disabled: !table.getCanNextPage(), onClick: () => table.nextPage(), className: "w-8 h-8 rounded-lg border flex items-center justify-center disabled:opacity-40 cursor-pointer", style: { borderColor: 'var(--border)' }, children: _jsx(CaretLeft, { size: 15 }) })] }), _jsxs("div", { className: "flex items-center gap-3 text-xs", style: { color: 'var(--text-light)' }, children: [_jsx("select", { value: pageSize, onChange: (e) => table.setPageSize(Number(e.target.value)), className: "px-2 py-1 rounded-lg text-xs theme-input", children: [10, 25, 50, 100].map((size) => (_jsxs("option", { value: size, children: [size, " / \u0635\u0641\u062D\u0629"] }, size))) }), _jsxs("span", { className: "font-num font-semibold", children: [startItem, "\u2013", endItem, " \u0645\u0646 ", totalRows] })] })] }))] }), bulkModalOpen && validSelectedIndices.length > 0 && (_jsx(BulkEditModal, { selectedIndices: validSelectedIndices, onClose: () => setBulkModalOpen(false), onSuccess: () => setSelectedSet(new Set()) })), lightboxState && (_jsx(PhotoLightboxModal, { photos: lightboxState.photos, title: lightboxState.title, onClose: () => setLightboxState(null) }))] }));
}
function InlineCell({ row, field, listId, type = 'text', quickEditMode, activeCell, onStart, onCommit, onCancel, children, }) {
    const isEditing = activeCell?.absIndex === row.__absIndex && activeCell?.field === field;
    const rawVal = (row[field] || '').toString();
    if (isEditing) {
        return (_jsx(InlineCellInput, { initialValue: rawVal === '-' ? '' : rawVal, listId: listId, type: type, onCommit: (val) => onCommit(row.__absIndex, field, val), onCancel: onCancel }, `${row.__absIndex}-${field}`));
    }
    return (_jsx("div", { onClick: quickEditMode ? () => onStart({ absIndex: row.__absIndex, field }) : undefined, onDoubleClick: () => onStart({ absIndex: row.__absIndex, field }), title: quickEditMode ? 'اضغط للتعديل السريع' : 'اضغط مرتين للتعديل السريع', className: `rounded-lg px-1 py-0.5 transition ${quickEditMode
            ? 'cursor-text ring-1 ring-dashed ring-[var(--primary)]/40 hover:ring-[var(--primary)]'
            : 'cursor-pointer hover:bg-white/[0.04]'}`, children: children }));
}
function InlineCellInput({ initialValue, listId, type, onCommit, onCancel, }) {
    const [draft, setDraft] = useState(initialValue);
    return (_jsx("input", { autoFocus: true, type: type, list: listId, value: draft, onChange: (e) => setDraft(e.target.value), onBlur: () => onCommit(draft), onKeyDown: (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                onCommit(draft);
            }
            else if (e.key === 'Escape') {
                e.preventDefault();
                onCancel();
            }
        }, className: "w-full min-w-[96px] px-2 py-1 rounded-lg text-xs theme-input" }));
}
