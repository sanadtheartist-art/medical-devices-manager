import { toast } from 'sonner';
import { create } from 'zustand';
import {
  fetchCloudSnapshots,
  pushGlobalState,
} from '../services/firebase';
import type {
  CloudSnapshot,
  CloudinarySettings,
  Device,
  FieldNames,
  HistoryEntry,
  LabelSettings,
  PersistedPayload,
  PrintSettings,
  SyncStatusType,
  TabId,
  ThemeName,
} from '../types';
import {
  DEFAULT_CLOUDINARY_SETTINGS,
  DEFAULT_FIELD_NAMES,
  DEFAULT_LABEL_SETTINGS,
  DEFAULT_PRINT_SETTINGS,
  THEMES,
  normalizeDevice,
  sortDevicesList,
} from '../utils/devices';

const STORAGE_KEY = 'medicalDevicesData';
const SNAPSHOT_CACHE_KEY = 'medicalDevicesSnapshotDevices';
const THEME_KEY = 'theme';

function loadCachedSnapshotDevices(): Device[] {
  try {
    const raw = localStorage.getItem(SNAPSHOT_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<Device>[];
    return Array.isArray(parsed) ? parsed.map(normalizeDevice) : [];
  } catch {
    return [];
  }
}

function saveCachedSnapshotDevices(devices: Device[]) {
  try {
    localStorage.setItem(SNAPSHOT_CACHE_KEY, JSON.stringify(devices));
  } catch {
    // ignore cache quota errors
  }
}

function extractUniqueSnapshotDevices(snapshots: CloudSnapshot[]): Device[] {
  const seen = new Set<string>();
  const result: Device[] = [];
  for (const snap of snapshots) {
    const list = snap.data?.devices || [];
    for (const raw of list) {
      const d = normalizeDevice(raw);
      const key = [
        d.department.toLowerCase(),
        d.deviceName.toLowerCase(),
        d.brand.toLowerCase(),
        d.model.toLowerCase(),
        d.originCountry.toLowerCase(),
        d.maintenanceContract.toLowerCase(),
        d.condition.toLowerCase(),
      ].join('|');
      if (!seen.has(key)) {
        seen.add(key);
        result.push(d);
      }
    }
  }
  return result;
}

function loadInitialTheme(): ThemeName {
  try {
    const saved = localStorage.getItem(THEME_KEY) as ThemeName | null;
    if (saved && THEMES.includes(saved)) return saved;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark-blue';
    }
  } catch {
    // ignore
  }
  return 'dark-blue';
}

function resolveCloudinarySettings(incoming?: Partial<CloudinarySettings>): CloudinarySettings {
  return {
    cloudName: incoming?.cloudName?.trim() || DEFAULT_CLOUDINARY_SETTINGS.cloudName,
    uploadPreset: incoming?.uploadPreset?.trim() || DEFAULT_CLOUDINARY_SETTINGS.uploadPreset,
    folder: incoming?.folder?.trim() || DEFAULT_CLOUDINARY_SETTINGS.folder,
  };
}

function resolveLabelSettings(incoming?: Partial<LabelSettings>): LabelSettings {
  return {
    ...DEFAULT_LABEL_SETTINGS,
    ...(incoming || {}),
    visibleFields: {
      ...DEFAULT_LABEL_SETTINGS.visibleFields,
      ...(incoming?.visibleFields || {}),
    },
  };
}

function loadInitialPayload(): PersistedPayload {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw) as Partial<PersistedPayload>;
      return {
        devices: (data.devices || []).map(normalizeDevice),
        history: data.history || [],
        facilityName: data.facilityName || 'مستشفي دهب المركزي',
        logoUrl: data.logoUrl || '',
        fieldNames: { ...DEFAULT_FIELD_NAMES, ...(data.fieldNames || {}) },
        printSettings: { ...DEFAULT_PRINT_SETTINGS, ...(data.printSettings || {}) },
        cloudinarySettings: resolveCloudinarySettings(data.cloudinarySettings),
        labelSettings: resolveLabelSettings(data.labelSettings),
      };
    }
  } catch (e) {
    console.warn('Failed to load localStorage data:', e);
  }
  return {
    devices: [],
    history: [],
    facilityName: 'مستشفي دهب المركزي',
    logoUrl: '',
    fieldNames: { ...DEFAULT_FIELD_NAMES },
    printSettings: { ...DEFAULT_PRINT_SETTINGS },
    cloudinarySettings: { ...DEFAULT_CLOUDINARY_SETTINGS },
    labelSettings: { ...DEFAULT_LABEL_SETTINGS },
  };
}

let isSyncingLocal = false;

export function getIsSyncingLocal() {
  return isSyncingLocal;
}

interface UndoEntry {
  devices: Device[];
  history: HistoryEntry[];
  label: string;
}

interface AppStoreState extends PersistedPayload {
  theme: ThemeName;
  activeTab: TabId;
  editingDeviceIndex: number | null;
  editingDeviceRefs: Device[] | null;
  duplicateSourceIndex: number | null;
  undoStack: UndoEntry[];
  userEmail: string | null;
  isAuthenticated: boolean;
  isLocalMode: boolean;
  authChecking: boolean;
  syncStatusText: string;
  syncStatusType: SyncStatusType;
  cloudSnapshots: CloudSnapshot[];
  snapshotDevices: Device[];
  snapshotsLoading: boolean;
  snapshotsError: string;
  includePhotoLinksInExcel: boolean;

  setTheme: (theme: ThemeName) => void;
  cycleTheme: () => void;
  setActiveTab: (tab: TabId) => void;
  setIncludePhotoLinksInExcel: (val: boolean) => void;
  setEditingDeviceIndex: (idx: number | null, refs?: Device[] | null) => void;
  setDuplicateSourceIndex: (idx: number | null) => void;
  setAuthState: (userEmail: string | null, authChecking?: boolean) => void;
  setLocalMode: (enabled: boolean) => void;
  setSyncStatus: (text: string, type: SyncStatusType) => void;
  loadCloudSnapshots: () => Promise<{ snapshotCount: number; deviceCount: number; error?: string }>;

  addDevice: (device: Device) => void;
  updateDevice: (index: number, device: Device) => void;
  patchDeviceField: (index: number, field: keyof Device, value: string) => void;
  bulkUpdateDevices: (indices: number[], patch: Partial<Device>) => void;
  bulkDeleteDevices: (indices: number[]) => void;
  deleteDevice: (index: number) => void;
  undoLastDeviceChange: () => string | null;
  importDevices: (devices: Device[]) => void;
  clearAllDevices: () => void;
  clearHistory: () => void;

  updateFacilitySettings: (facilityName: string, logoUrl: string) => void;
  updatePrintSettings: (patch: Partial<PrintSettings>) => void;
  updateFieldNames: (fieldNames: FieldNames) => void;
  updateCloudinarySettings: (patch: Partial<CloudinarySettings>) => void;
  updateLabelSettings: (patch: Partial<LabelSettings>) => void;
  resetLabelSettings: () => void;

  applyRemotePayload: (data: Partial<PersistedPayload>) => void;
  restoreFullPayload: (payload: PersistedPayload) => Promise<boolean>;
  syncNowToFirebase: () => Promise<boolean>;
}

const initialPayload = loadInitialPayload();
const initialTheme = loadInitialTheme();
if (typeof document !== 'undefined') {
  document.documentElement.setAttribute('data-theme', initialTheme);
}

function makeHistoryEntry(
  action: HistoryEntry['action'],
  device: Pick<Device, 'deviceName' | 'department'>
): HistoryEntry {
  const icons: Record<string, string> = {
    add: '➕',
    edit: '✏️',
    delete: '🗑️',
    import: '📥',
  };
  return {
    action,
    icon: icons[action] || '📝',
    text: `${device.deviceName} - ${device.department}`,
    time: new Date().toLocaleString('ar-EG'),
    ts: Date.now(),
  };
}

function buildPayload(s: AppStoreState, overrides: Partial<PersistedPayload> = {}): PersistedPayload {
  return {
    devices: overrides.devices ?? s.devices,
    history: overrides.history ?? s.history,
    facilityName: overrides.facilityName ?? s.facilityName,
    logoUrl: overrides.logoUrl ?? s.logoUrl,
    fieldNames: overrides.fieldNames ?? s.fieldNames,
    printSettings: overrides.printSettings ?? s.printSettings,
    cloudinarySettings: overrides.cloudinarySettings ?? s.cloudinarySettings,
    labelSettings: overrides.labelSettings ?? s.labelSettings,
  };
}

function persistLocal(state: PersistedPayload) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('localStorage save error:', e);
    toast.error('مساحة التخزين المحلي ممتلئة — قد لا تُحفظ بعض الصور أو البيانات محلياً');
  }
}

export const useAppStore = create<AppStoreState>((set, get) => ({
  ...initialPayload,
  theme: initialTheme,
  activeTab: 'input',
  editingDeviceIndex: null,
  editingDeviceRefs: null,
  duplicateSourceIndex: null,
  undoStack: [],
  userEmail: null,
  isAuthenticated: false,
  isLocalMode: false,
  authChecking: true,
  syncStatusText: 'جاري التحقق من تسجيل الدخول...',
  syncStatusType: 'warning',
  cloudSnapshots: [],
  snapshotDevices: loadCachedSnapshotDevices(),
  snapshotsLoading: false,
  snapshotsError: '',
  includePhotoLinksInExcel: false,

  setTheme: (theme) => {
    const valid = THEMES.includes(theme) ? theme : 'dark-blue';
    document.documentElement.setAttribute('data-theme', valid);
    localStorage.setItem(THEME_KEY, valid);
    set({ theme: valid });
  },

  cycleTheme: () => {
    const current = get().theme;
    const next = THEMES[(THEMES.indexOf(current) + 1) % THEMES.length];
    get().setTheme(next);
  },

  setActiveTab: (tab) => set({ activeTab: tab }),
  setIncludePhotoLinksInExcel: (val) => set({ includePhotoLinksInExcel: val }),
  setEditingDeviceIndex: (idx, refs) =>
    set((s) => ({
      editingDeviceIndex: idx,
      editingDeviceRefs:
        idx === null ? null : refs !== undefined ? refs : s.editingDeviceRefs,
    })),
  setDuplicateSourceIndex: (idx) => set({ duplicateSourceIndex: idx }),

  setAuthState: (userEmail, authChecking = false) =>
    set((state) => ({
      userEmail,
      isAuthenticated: !!userEmail,
      authChecking,
      isLocalMode: userEmail ? false : state.isLocalMode,
    })),

  setLocalMode: (enabled) =>
    set({
      isLocalMode: enabled,
      syncStatusText: enabled ? 'وضع محلي (بدون سحابة)' : 'يلزم تسجيل الدخول',
      syncStatusType: 'warning',
    }),

  setSyncStatus: (syncStatusText, syncStatusType) =>
    set({ syncStatusText, syncStatusType }),

  loadCloudSnapshots: async () => {
    if (!get().isAuthenticated) {
      return { snapshotCount: 0, deviceCount: get().snapshotDevices.length, error: 'يلزم تسجيل الدخول إلى Firebase أولاً' };
    }
    set({ snapshotsLoading: true, snapshotsError: '' });
    try {
      const list = await fetchCloudSnapshots();
      const extracted = extractUniqueSnapshotDevices(list);
      saveCachedSnapshotDevices(extracted);
      set({
        cloudSnapshots: list,
        snapshotDevices: extracted,
        snapshotsLoading: false,
        snapshotsError: '',
      });
      return { snapshotCount: list.length, deviceCount: extracted.length };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف';
      const errMsg = 'فشل تحميل اللقطات: ' + msg;
      set({
        snapshotsLoading: false,
        snapshotsError: errMsg,
      });
      return { snapshotCount: 0, deviceCount: get().snapshotDevices.length, error: errMsg };
    }
  },

  addDevice: (device) => {
    const normalized = normalizeDevice(device);
    const entry = makeHistoryEntry('add', normalized);
    set((s) => {
      const devices = sortDevicesList([...s.devices, normalized]);
      const history = [entry, ...s.history].slice(0, 200);
      const next = buildPayload(s, { devices, history });
      persistLocal(next);
      return next;
    });
    void get().syncNowToFirebase();
  },

  updateDevice: (index, device) => {
    const normalized = normalizeDevice(device);
    set((s) => {
      const prev = s.devices[index] || normalized;
      const undoStack = [...s.undoStack, { devices: s.devices, history: s.history, label: `تعديل ${prev.deviceName}` }].slice(-15);
      const entry = makeHistoryEntry('edit', prev);
      const updated = [...s.devices];
      updated[index] = normalized;
      const devices = sortDevicesList(updated);
      const editingDeviceRefs = s.editingDeviceRefs
        ? s.editingDeviceRefs.map((ref) => (ref === prev ? normalized : ref))
        : null;
      const history = [entry, ...s.history].slice(0, 200);
      const next = buildPayload(s, { devices, history });
      persistLocal(next);
      return { ...next, undoStack, editingDeviceRefs };
    });
    void get().syncNowToFirebase();
  },

  patchDeviceField: (index, field, value) => {
    set((s) => {
      const current = s.devices[index];
      if (!current) return s;
      const nextValue =
        field === 'maintenanceContract'
          ? value.trim() || 'لا يوجد'
          : field === 'notes'
          ? value.trim() || '-'
          : value.trim();
      if ((current[field] || '') === nextValue) return s;

      const undoStack = [...s.undoStack, { devices: s.devices, history: s.history, label: `تعديل سريع: ${current.deviceName}` }].slice(-15);
      const updatedDevice = normalizeDevice({ ...current, [field]: nextValue });
      const devices = [...s.devices];
      devices[index] = updatedDevice;
      const entry = makeHistoryEntry('edit', updatedDevice);
      const history = [entry, ...s.history].slice(0, 200);
      const next = buildPayload(s, { devices, history });
      persistLocal(next);
      return { ...next, undoStack };
    });
    void get().syncNowToFirebase();
  },

  bulkUpdateDevices: (indices, patch) => {
    const idxSet = new Set(indices);
    if (idxSet.size === 0) return;
    set((s) => {
      const undoStack = [...s.undoStack, { devices: s.devices, history: s.history, label: `تعديل جماعي (${idxSet.size} جهاز)` }].slice(-15);
      const updated = s.devices.map((d, i) => (idxSet.has(i) ? normalizeDevice({ ...d, ...patch }) : d));
      const devices = sortDevicesList(updated);
      const entry = makeHistoryEntry('edit', {
        deviceName: `تعديل جماعي (${idxSet.size} جهاز)`,
        department: patch.department || 'أقسام متعددة',
      });
      const history = [entry, ...s.history].slice(0, 200);
      const next = buildPayload(s, { devices, history });
      persistLocal(next);
      return { ...next, undoStack };
    });
    void get().syncNowToFirebase();
  },

  bulkDeleteDevices: (indices) => {
    const idxSet = new Set(indices);
    if (idxSet.size === 0) return;
    set((s) => {
      const undoStack = [...s.undoStack, { devices: s.devices, history: s.history, label: `حذف ${idxSet.size} جهاز` }].slice(-15);
      const devices = s.devices.filter((_, i) => !idxSet.has(i));
      const entry = makeHistoryEntry('delete', {
        deviceName: `حذف جماعي (${idxSet.size} جهاز)`,
        department: 'قائمة الأجهزة',
      });
      const history = [entry, ...s.history].slice(0, 200);
      const next = buildPayload(s, { devices, history });
      persistLocal(next);
      return { ...next, undoStack };
    });
    void get().syncNowToFirebase();
  },

  deleteDevice: (index) => {
    set((s) => {
      const target = s.devices[index];
      if (!target) return s;
      const undoStack = [...s.undoStack, { devices: s.devices, history: s.history, label: `حذف ${target.deviceName}` }].slice(-15);
      const entry = makeHistoryEntry('delete', target);
      const devices = s.devices.filter((_, idx) => idx !== index);
      const history = [entry, ...s.history].slice(0, 200);
      const next = buildPayload(s, { devices, history });
      persistLocal(next);
      return { ...next, undoStack };
    });
    void get().syncNowToFirebase();
  },

  undoLastDeviceChange: () => {
    const stack = get().undoStack;
    if (stack.length === 0) return null;
    const last = stack[stack.length - 1];
    set((s) => {
      const next = buildPayload(s, { devices: last.devices, history: last.history });
      persistLocal(next);
      return {
        ...next,
        undoStack: s.undoStack.slice(0, -1),
      };
    });
    void get().syncNowToFirebase();
    return last.label;
  },

  importDevices: (imported) => {
    const normalizedList = imported.map(normalizeDevice);
    const entry = makeHistoryEntry('import', {
      deviceName: `${normalizedList.length} جهاز`,
      department: 'استيراد Excel',
    });
    set((s) => {
      const devices = sortDevicesList([...s.devices, ...normalizedList]);
      const history = [entry, ...s.history].slice(0, 200);
      const next = buildPayload(s, { devices, history });
      persistLocal(next);
      return next;
    });
    void get().syncNowToFirebase();
  },

  clearAllDevices: () => {
    set((s) => {
      const undoStack = s.devices.length
        ? [...s.undoStack, { devices: s.devices, history: s.history, label: `مسح الكل (${s.devices.length} جهاز)` }].slice(-15)
        : s.undoStack;
      const next = buildPayload(s, { devices: [] });
      persistLocal(next);
      return { ...next, undoStack };
    });
    void get().syncNowToFirebase();
  },

  clearHistory: () => {
    set((s) => {
      const next = buildPayload(s, { history: [] });
      persistLocal(next);
      return next;
    });
    void get().syncNowToFirebase();
  },

  updateFacilitySettings: (facilityName, logoUrl) => {
    set((s) => {
      const next = buildPayload(s, {
        facilityName: facilityName.trim() || 'نظام إدارة الأجهزة الطبية',
        logoUrl: logoUrl.trim(),
      });
      persistLocal(next);
      return next;
    });
    void get().syncNowToFirebase();
  },

  updatePrintSettings: (patch) => {
    set((s) => {
      const next = buildPayload(s, {
        printSettings: { ...s.printSettings, ...patch },
      });
      persistLocal(next);
      return next;
    });
    void get().syncNowToFirebase();
  },

  updateFieldNames: (fieldNames) => {
    set((s) => {
      const next = buildPayload(s, { fieldNames });
      persistLocal(next);
      return next;
    });
    void get().syncNowToFirebase();
  },

  updateCloudinarySettings: (patch) => {
    set((s) => {
      const current = s.cloudinarySettings || DEFAULT_CLOUDINARY_SETTINGS;
      const next = buildPayload(s, {
        cloudinarySettings: {
          cloudName: (patch.cloudName ?? current.cloudName).trim(),
          uploadPreset: (patch.uploadPreset ?? current.uploadPreset).trim(),
          folder: (patch.folder ?? current.folder).trim(),
        },
      });
      persistLocal(next);
      return next;
    });
    void get().syncNowToFirebase();
  },

  updateLabelSettings: (patch) => {
    set((s) => {
      const current = s.labelSettings || DEFAULT_LABEL_SETTINGS;
      const next = buildPayload(s, {
        labelSettings: {
          ...current,
          ...patch,
          visibleFields: {
            ...current.visibleFields,
            ...(patch.visibleFields || {}),
          },
        },
      });
      persistLocal(next);
      return next;
    });
    void get().syncNowToFirebase();
  },

  resetLabelSettings: () => {
    set((s) => {
      const next = buildPayload(s, { labelSettings: { ...DEFAULT_LABEL_SETTINGS } });
      persistLocal(next);
      return next;
    });
    void get().syncNowToFirebase();
  },

  applyRemotePayload: (data) => {
    set((s) => {
      const next: PersistedPayload = {
        devices: data.devices ? data.devices.map(normalizeDevice) : s.devices,
        history: data.history ?? s.history,
        facilityName: data.facilityName ?? s.facilityName,
        logoUrl: data.logoUrl ?? s.logoUrl,
        fieldNames: data.fieldNames ? { ...DEFAULT_FIELD_NAMES, ...data.fieldNames } : s.fieldNames,
        printSettings: data.printSettings
          ? { ...DEFAULT_PRINT_SETTINGS, ...data.printSettings }
          : s.printSettings,
        cloudinarySettings: data.cloudinarySettings
          ? resolveCloudinarySettings(data.cloudinarySettings)
          : s.cloudinarySettings,
        labelSettings: data.labelSettings
          ? resolveLabelSettings(data.labelSettings)
          : s.labelSettings,
      };
      persistLocal(next);
      return next;
    });
  },

  restoreFullPayload: async (payload) => {
    const normalized: PersistedPayload = {
      devices: (payload.devices || []).map(normalizeDevice),
      history: payload.history || [],
      facilityName: payload.facilityName || get().facilityName,
      logoUrl: payload.logoUrl || '',
      fieldNames: { ...DEFAULT_FIELD_NAMES, ...(payload.fieldNames || {}) },
      printSettings: { ...DEFAULT_PRINT_SETTINGS, ...(payload.printSettings || {}) },
      cloudinarySettings: resolveCloudinarySettings(
        payload.cloudinarySettings || get().cloudinarySettings
      ),
      labelSettings: resolveLabelSettings(payload.labelSettings || get().labelSettings),
    };
    persistLocal(normalized);
    set(normalized);
    return get().syncNowToFirebase();
  },

  syncNowToFirebase: async () => {
    const state = get();
    if (!state.isAuthenticated) return false;

    isSyncingLocal = true;
    set({ syncStatusText: 'جاري المزامنة...', syncStatusType: 'warning' });
    try {
      await pushGlobalState({
        devices: state.devices,
        history: state.history,
        facilityName: state.facilityName,
        logoUrl: state.logoUrl,
        fieldNames: state.fieldNames,
        printSettings: state.printSettings,
        cloudinarySettings: state.cloudinarySettings,
        labelSettings: state.labelSettings,
      });
      set({ syncStatusText: 'تمت المزامنة', syncStatusType: 'active' });
      return true;
    } catch (e) {
      console.error('Firebase sync error:', e);
      set({ syncStatusText: 'فشل المزامنة', syncStatusType: 'error' });
      return false;
    } finally {
      setTimeout(() => {
        isSyncingLocal = false;
      }, 500);
    }
  },
}));
