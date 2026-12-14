import type {
  CloudinarySettings,
  Device,
  FieldNames,
  LabelSettings,
  MaintenanceLogEntry,
  PrintSettings,
  ThemeName,
} from '../types';

export const THEMES: ThemeName[] = [
  'light',
  'dark-blue',
  'dark-emerald',
  'dark-ruby',
  'dark-gold',
];

export const THEME_META: Record<ThemeName, { icon: string; label: string }> = {
  light: { icon: '☀️', label: 'الوضع الفاتح' },
  'dark-blue': { icon: '🌙', label: 'ليلي أزرق' },
  'dark-emerald': { icon: '🌲', label: 'ليلي زمردي' },
  'dark-ruby': { icon: '🔥', label: 'ليلي ياقوتي' },
  'dark-gold': { icon: '✨', label: 'ليلي ذهبي' },
};

export const DEFAULT_FIELD_NAMES: FieldNames = {
  department: 'القسم',
  deviceName: 'اسم الجهاز',
  brand: 'الماركة',
  model: 'الموديل',
  serialNumber: 'الرقم المسلسل',
  originCountry: 'بلد المنشأ',
  supplyDate: 'تاريخ التوريد',
  maintenanceContract: 'عقد الصيانة',
  condition: 'الحالة الفنية',
  notes: 'ملاحظات',
};

export const DEFAULT_PRINT_SETTINGS: PrintSettings = {
  headerLogo: '',
  headerText: '',
  headerSubtitle: '',
  footerText: 'DESIGNED BY : MAHMOUD SANAD',
  footerLogo: '',
  watermark: '',
  watermarkOpacity: 12,
  showPageNumbers: true,
  showDate: true,
  showWatermark: true,
  showHeader: true,
  showFooter: true,
  showHeaderLogo: true,
  showFooterLogo: true,
  showRowNumbers: true,
  repeatTableHeader: true,
  alternateRowColors: true,
  highlightConditions: true,
  printFields: {
    department: true,
    deviceName: true,
    brand: true,
    model: true,
    serialNumber: true,
    originCountry: true,
    supplyDate: true,
    maintenanceContract: true,
    condition: true,
    notes: true,
  },
  primaryColor: '#667eea',
  pageSize: 'A4',
  orientation: 'portrait',
  pageMarginMm: 10,
  fontSize: 11,
  rowDensity: 'normal',
  printColors: true,
};

export const DEFAULT_COUNTRIES = [
  'الصين',
  'المانيا',
  'امريكا',
  'ايطالي',
  'يابانيه',
  'كوريا',
  'تركيا',
  'هولندا',
  'مصري',
  'صينيه',
  'اندونيسي',
];

export const DEFAULT_CONTRACTS = [
  'لا يوجد',
  'المجموعه المصريه',
  'نيو فيجين',
  'المكتب العلمي للتجاره',
  'كيميت',
  'لايف كير',
];

export const DEVICE_CONDITION_OPTIONS = ['يعمل', 'معطل'] as const;
export type DeviceCondition = (typeof DEVICE_CONDITION_OPTIONS)[number];
export const DEFAULT_CONDITIONS = [...DEVICE_CONDITION_OPTIONS];

export const DEFAULT_CLOUDINARY_SETTINGS: CloudinarySettings = {
  cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'daajmgl8b',
  uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'chat_unsigned',
  folder: import.meta.env.VITE_CLOUDINARY_FOLDER || 'medical-devices',
};

export const DEFAULT_LABEL_SETTINGS: LabelSettings = {
  preset: 'classic',
  accentColor: '#667eea',
  columns: 3,
  density: 'normal',
  fontSize: 11,
  borderRadius: 10,
  borderStyle: 'solid',
  borderWidth: 2,
  gapMm: 4,
  marginMm: 8,
  pageSize: 'A4',
  orientation: 'portrait',
  showAccentStripe: true,
  showPageHeader: true,
  showPageFooter: true,
  showFacilityInLabel: false,
  showLogoInLabel: false,
  highlightSerial: false,
  showConditionBadge: false,
  customBadgeText: '',
  watermarkMode: 'per-label',
  watermarkText: '',
  watermarkOpacity: 12,
  watermarkRotation: -25,
  watermarkScale: 65,
  labelRatio: 'auto',
  labelMinHeightMm: 0,
  labelCustomWidth: 100,
  labelCustomHeight: 50,
  visibleFields: {
    indexNumber: false,
    department: true,
    brand: true,
    model: true,
    serialNumber: true,
    originCountry: true,
    supplyDate: true,
    maintenanceContract: true,
    condition: true,
    notes: true,
  },
};

export interface LabelRatioLayout {
  aspectRatioCss: string | undefined;
  numericRatio: number | undefined;
  isWide: boolean;
  isTall: boolean;
  bodyCols: 1 | 2;
  fontSizePx: number;
  titleSizePx: number;
  keyMinWidthPx: number;
  paddingCss: string;
  modernHeaderPadCss: string;
  rowGapPx: number;
}

export function getLabelAspectRatioCss(ls: LabelSettings): string | undefined {
  switch (ls.labelRatio) {
    case '2:1':
      return '2 / 1';
    case '16:9':
      return '16 / 9';
    case '4:3':
      return '4 / 3';
    case '1:1':
      return '1 / 1';
    case '3:4':
      return '3 / 4';
    case 'custom': {
      const w = Math.max(10, Number(ls.labelCustomWidth) || 100);
      const h = Math.max(10, Number(ls.labelCustomHeight) || 50);
      return `${w} / ${h}`;
    }
    default:
      return undefined;
  }
}

export function getLabelRatioLayout(ls: LabelSettings): LabelRatioLayout {
  const aspectRatioCss = getLabelAspectRatioCss(ls);
  let numericRatio: number | undefined;
  switch (ls.labelRatio) {
    case '2:1':
      numericRatio = 2;
      break;
    case '16:9':
      numericRatio = 16 / 9;
      break;
    case '4:3':
      numericRatio = 4 / 3;
      break;
    case '1:1':
      numericRatio = 1;
      break;
    case '3:4':
      numericRatio = 3 / 4;
      break;
    case 'custom': {
      const w = Math.max(10, Number(ls.labelCustomWidth) || 100);
      const h = Math.max(10, Number(ls.labelCustomHeight) || 50);
      numericRatio = w / h;
      break;
    }
    default:
      numericRatio = undefined;
  }

  const isWide = numericRatio !== undefined && numericRatio >= 1.45;
  const isTall = numericRatio !== undefined && numericRatio < 0.9;
  const bodyCols: 1 | 2 = isWide ? 2 : 1;

  const fontSizePx =
    numericRatio !== undefined && numericRatio >= 1.75
      ? Math.max(8, ls.fontSize - 1.5)
      : numericRatio !== undefined && numericRatio >= 1.45
      ? Math.max(8.5, ls.fontSize - 1)
      : ls.fontSize;

  const titleSizePx = Math.max(fontSizePx + 1.5, 10.5);
  const keyMinWidthPx = isWide ? 42 : ls.density === 'compact' ? 50 : 62;

  const paddingCss = isWide
    ? '6px 9px'
    : ls.density === 'compact'
    ? '7px 9px'
    : ls.density === 'spacious'
    ? '14px 16px'
    : '10px 12px';

  const modernHeaderPadCss = isWide ? '4px 9px' : '7px 10px';
  const rowGapPx = isWide
    ? 2
    : isTall
    ? 7
    : ls.density === 'compact'
    ? 3
    : ls.density === 'spacious'
    ? 7
    : 5;

  return {
    aspectRatioCss,
    numericRatio,
    isWide,
    isTall,
    bodyCols,
    fontSizePx,
    titleSizePx,
    keyMinWidthPx,
    paddingCss,
    modernHeaderPadCss,
    rowGapPx,
  };
}

export const DEFAULT_MAINTENANCE_TYPES = [
  'صيانة وقائية',
  'صيانة تصحيحية / إصلاح',
  'معايرة',
  'فحص دوري',
  'تغيير قطع غيار',
  'تركيب وتشغيل',
];

export const DEFAULT_CONTRACT_TYPES = [
  'شامل قطع الغيار',
  'وقائية فقط',
  'استدعاء عند العطل',
  'ضمان الوكيل',
];

export function generateUid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getContractStatus(
  startDate: string,
  endDate: string
): {
  status: 'active' | 'expiring' | 'expired' | 'upcoming' | 'unknown';
  label: string;
  daysLeft: number | null;
} {
  if (!endDate) return { status: 'unknown', label: 'غير محدد', daysLeft: null };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  if (Number.isNaN(end.getTime())) return { status: 'unknown', label: 'تاريخ غير صالح', daysLeft: null };
  end.setHours(0, 0, 0, 0);

  if (startDate) {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    if (!Number.isNaN(start.getTime()) && start > today) {
      const daysUntilStart = Math.ceil((start.getTime() - today.getTime()) / 86400000);
      return { status: 'upcoming', label: `يبدأ خلال ${daysUntilStart} يوم`, daysLeft: null };
    }
  }

  const daysLeft = Math.ceil((end.getTime() - today.getTime()) / 86400000);
  if (daysLeft < 0) return { status: 'expired', label: `منتهي منذ ${Math.abs(daysLeft)} يوم`, daysLeft };
  if (daysLeft <= 30) return { status: 'expiring', label: `ينتهي خلال ${daysLeft} يوم`, daysLeft };
  return { status: 'active', label: `ساري (${daysLeft} يوم)`, daysLeft };
}

export function normalizeDevice(d: Partial<Device>): Device {
  const photos = Array.isArray(d.photos)
    ? d.photos.map((p) => (p || '').toString().trim()).filter(Boolean)
    : [];
  const maintenanceLogs: MaintenanceLogEntry[] = Array.isArray(d.maintenanceLogs)
    ? d.maintenanceLogs
        .filter((l) => l && typeof l === 'object')
        .map((l) => {
          const entry: MaintenanceLogEntry = {
            id: (l.id || generateUid()).toString(),
            date: (l.date || '').toString().trim(),
            type: (l.type || 'صيانة').toString().trim(),
            performedBy: (l.performedBy || '').toString().trim(),
            statusAfter: (l.statusAfter || '').toString().trim(),
            notes: (l.notes || '').toString().trim(),
          };
          const parts = (l.partsReplaced || '').toString().trim();
          const cost = (l.cost || '').toString().trim();
          const nextDue = (l.nextDueDate || '').toString().trim();
          const lPhotos = Array.isArray(l.photos)
            ? l.photos.map((p) => (p || '').toString().trim()).filter(Boolean)
            : [];
          if (parts) entry.partsReplaced = parts;
          if (cost) entry.cost = cost;
          if (nextDue) entry.nextDueDate = nextDue;
          if (lPhotos.length > 0) entry.photos = lPhotos;
          return entry;
        })
    : [];
  const base: Device = {
    department: (d.department || '').toString().trim(),
    deviceName: (d.deviceName || '').toString().trim(),
    brand: (d.brand || '').toString().trim(),
    model: (d.model || '').toString().trim(),
    serialNumber: (d.serialNumber || '').toString().trim(),
    originCountry: (d.originCountry || '').toString().trim(),
    supplyDate: (d.supplyDate || '').toString().trim(),
    maintenanceContract: (d.maintenanceContract || 'لا يوجد').toString().trim() || 'لا يوجد',
    condition: (d.condition || '').toString().trim(),
    notes: (d.notes || '-').toString().trim() || '-',
  };
  if (photos.length > 0) base.photos = photos;
  if (maintenanceLogs.length > 0) base.maintenanceLogs = maintenanceLogs;
  return base;
}

export function normalizeCondition(val: unknown): string {
  if (!val) return 'غير محدد';
  const v = val.toString().trim();
  if (
    /لا يعمل|لا تعمل|not working|broken|عطل|غير صالح|معطل|معطلة|جزئ|partial|صيانة|maintenance|repair|متقاعد|retire|خارج/i.test(v)
  ) {
    return 'معطل';
  }
  if (/يعمل|تعمل|working|good|ok|سليم|صالح/i.test(v)) return 'يعمل';
  return v || 'غير محدد';
}

export function isGoodCondition(cond: string): boolean {
  const c = (cond || '').trim();
  return c === 'صالح' || c === 'تعمل' || c === 'يعمل' || c === 'سليم';
}

export function isBadCondition(cond: string): boolean {
  const c = (cond || '').trim();
  return (
    c === 'غير صالح' ||
    c === 'لا تعمل' ||
    c === 'لا يعمل' ||
    c === 'مُعطلة' ||
    c === 'معطلة' ||
    c === 'معطل'
  );
}

export function isMaintenanceCondition(cond: string): boolean {
  const c = (cond || '').trim();
  return c === 'تحت الصيانة' || c === 'تعمل جزئياً';
}

export function toDeviceCondition(value: unknown): DeviceCondition | '' {
  const condition = normalizeCondition(value);
  if (isGoodCondition(condition)) return 'يعمل';
  if (isBadCondition(condition) || isMaintenanceCondition(condition)) return 'معطل';
  return '';
}

export function sortDevicesList(devices: Device[]): Device[] {
  return [...devices].sort(
    (a, b) =>
      (a.department || '').localeCompare(b.department || '', 'ar') ||
      (a.deviceName || '').localeCompare(b.deviceName || '', 'ar') ||
      (a.condition || '').localeCompare(b.condition || '', 'ar')
  );
}

export function adjustColor(hex: string, amount: number): string {
  let c = (hex || '#667eea').replace('#', '');
  if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
  const num = parseInt(c, 16);
  if (Number.isNaN(num)) return '#4c51bf';
  const r = Math.min(255, Math.max(0, (num >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + amount));
  return '#' + (0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1);
}

export function escapeHtml(str: string): string {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
