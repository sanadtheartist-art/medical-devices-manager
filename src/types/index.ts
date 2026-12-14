export type ThemeName = 'light' | 'dark-blue' | 'dark-emerald' | 'dark-ruby' | 'dark-gold';

export type TabId =
  | 'input'
  | 'view'
  | 'contracts'
  | 'maintenance'
  | 'stats'
  | 'export'
  | 'labels'
  | 'history'
  | 'settings';

export type SyncStatusType = 'active' | 'warning' | 'error';

export interface MaintenanceLogEntry {
  id: string;
  date: string;
  type: string;
  performedBy: string;
  partsReplaced?: string;
  cost?: string;
  statusAfter: string;
  nextDueDate?: string;
  notes: string;
  photos?: string[];
}

export interface ContractVisit {
  id: string;
  date: string;
  visitType: string;
  engineerName: string;
  summary: string;
  photos?: string[];
}

export interface MaintenanceContractRecord {
  id: string;
  companyName: string;
  contractTitle: string;
  contractType: string;
  contactPerson: string;
  phone: string;
  startDate: string;
  endDate: string;
  plannedVisits: number;
  cost?: string;
  notes: string;
  photos?: string[];
  visits: ContractVisit[];
}

export interface Device {
  id?: string;
  department: string;
  deviceName: string;
  brand: string;
  model: string;
  serialNumber: string;
  originCountry: string;
  supplyDate: string;
  maintenanceContract: string;
  condition: string;
  notes: string;
  photos?: string[];
  maintenanceLogs?: MaintenanceLogEntry[];
}

export interface CloudinarySettings {
  cloudName: string;
  uploadPreset: string;
  folder: string;
}

export type LabelPreset = 'classic' | 'modern' | 'official' | 'minimal';
export type LabelDensity = 'compact' | 'normal' | 'spacious';
export type LabelPaperSize = 'A4' | 'Letter' | 'Sticker100x50' | 'Sticker80x40';
export type LabelOrientation = 'portrait' | 'landscape';
export type LabelBorderStyle = 'solid' | 'dashed' | 'double' | 'none';
export type LabelWatermarkMode = 'none' | 'page' | 'per-label' | 'both';
export type LabelRatioPreset = 'auto' | '2:1' | '16:9' | '4:3' | '1:1' | '3:4' | 'custom';

export interface LabelVisibleFields {
  indexNumber: boolean;
  department: boolean;
  brand: boolean;
  model: boolean;
  serialNumber: boolean;
  originCountry: boolean;
  supplyDate: boolean;
  maintenanceContract: boolean;
  condition: boolean;
  notes: boolean;
}

export interface LabelSettings {
  preset: LabelPreset;
  accentColor: string;
  columns: 1 | 2 | 3 | 4;
  density: LabelDensity;
  fontSize: number;
  borderRadius: number;
  borderStyle: LabelBorderStyle;
  borderWidth: number;
  gapMm: number;
  marginMm: number;
  pageSize: LabelPaperSize;
  orientation: LabelOrientation;
  showAccentStripe: boolean;
  showPageHeader: boolean;
  showPageFooter: boolean;
  showFacilityInLabel: boolean;
  showLogoInLabel: boolean;
  highlightSerial: boolean;
  showConditionBadge: boolean;
  customBadgeText: string;
  watermarkMode: LabelWatermarkMode;
  watermarkText: string;
  watermarkOpacity: number;
  watermarkRotation: number;
  watermarkScale: number;
  labelRatio: LabelRatioPreset;
  labelMinHeightMm: number;
  labelCustomWidth: number;
  labelCustomHeight: number;
  visibleFields: LabelVisibleFields;
}

export interface HistoryEntry {
  action: 'add' | 'edit' | 'delete' | 'import' | string;
  icon: string;
  text: string;
  time: string;
  ts: number;
}

export interface FieldNames {
  department: string;
  deviceName: string;
  brand: string;
  model: string;
  serialNumber: string;
  originCountry: string;
  supplyDate: string;
  maintenanceContract: string;
  condition: string;
  notes: string;
}

export interface PrintSettings {
  headerLogo: string;
  headerText: string;
  headerSubtitle: string;
  footerText: string;
  footerLogo: string;
  watermark: string;
  watermarkOpacity: number;
  showPageNumbers: boolean;
  showDate: boolean;
  showWatermark: boolean;
  showHeader: boolean;
  showFooter: boolean;
  showHeaderLogo: boolean;
  showFooterLogo: boolean;
  showRowNumbers: boolean;
  repeatTableHeader: boolean;
  alternateRowColors: boolean;
  highlightConditions: boolean;
  printFields: Record<keyof FieldNames, boolean>;
  primaryColor: string;
  pageSize: 'A4' | 'Letter' | 'Legal';
  orientation: 'portrait' | 'landscape';
  pageMarginMm: number;
  fontSize: number;
  rowDensity: 'compact' | 'normal' | 'comfortable';
  printColors: boolean;
}

export interface PersistedPayload {
  devices: Device[];
  history: HistoryEntry[];
  facilityName: string;
  logoUrl: string;
  fieldNames: FieldNames;
  printSettings: PrintSettings;
  cloudinarySettings?: CloudinarySettings;
  labelSettings?: LabelSettings;
  contracts?: MaintenanceContractRecord[];
}

export interface CloudSnapshot {
  id: string;
  name: string;
  date: string;
  deviceCount: number;
  data: PersistedPayload;
}
