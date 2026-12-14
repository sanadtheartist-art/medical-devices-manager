export type ThemeName = 'light' | 'dark-blue' | 'dark-emerald' | 'dark-ruby' | 'dark-gold';

export type TabId = 'input' | 'view' | 'stats' | 'export' | 'labels' | 'history' | 'settings';

export type SyncStatusType = 'active' | 'warning' | 'error';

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
}

export interface CloudinarySettings {
  cloudName: string;
  uploadPreset: string;
  folder: string;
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
  photos?: string[];
}

export interface CloudinarySettings {
  cloudName: string;
  uploadPreset: string;
  folder: string;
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
  primaryColor: string;
  pageSize: 'A4' | 'Letter';
}

export interface PersistedPayload {
  devices: Device[];
  history: HistoryEntry[];
  facilityName: string;
  logoUrl: string;
  fieldNames: FieldNames;
  printSettings: PrintSettings;
  cloudinarySettings?: CloudinarySettings;
}

export interface CloudSnapshot {
  id: string;
  name: string;
  date: string;
  deviceCount: number;
  data: PersistedPayload;
}
