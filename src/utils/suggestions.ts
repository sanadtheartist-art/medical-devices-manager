import type { Device } from '../types';

export interface DeviceTemplateSuggestion {
  key: string;
  deviceName: string;
  brand: string;
  model: string;
  originCountry: string;
  maintenanceContract: string;
  condition: string;
  department: string;
  activeCount: number;
  snapshotCount: number;
  source: 'active' | 'snapshot' | 'both';
}

export type SuggestionSourceFilter = 'all' | 'snapshots' | 'active';

export function getUniqueFieldValues(
  activeDevices: Device[],
  snapshotDevices: Device[],
  field: keyof Device,
  defaults: string[] = []
): string[] {
  const counts = new Map<string, number>();

  for (const d of activeDevices) {
    const val = (d[field] || '').toString().trim();
    if (!val || val === '-') continue;
    counts.set(val, (counts.get(val) || 0) + 2);
  }

  for (const d of snapshotDevices) {
    const val = (d[field] || '').toString().trim();
    if (!val || val === '-') continue;
    counts.set(val, (counts.get(val) || 0) + 1);
  }

  for (const def of defaults) {
    const val = def.trim();
    if (val && !counts.has(val)) {
      counts.set(val, 0);
    }
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ar'))
    .map(([val]) => val);
}

export function getDeviceSuggestions(
  activeDevices: Device[],
  snapshotDevices: Device[],
  query: { deviceName?: string; brand?: string; model?: string; department?: string },
  options: { limit?: number; sourceFilter?: SuggestionSourceFilter; includeWhenEmpty?: boolean } = {}
): DeviceTemplateSuggestion[] {
  const limit = options.limit ?? 10;
  const sourceFilter = options.sourceFilter ?? 'all';
  const includeWhenEmpty = options.includeWhenEmpty ?? false;

  const qDept = (query.department || '').trim().toLowerCase();
  const qName = (query.deviceName || '').trim().toLowerCase();
  const qBrand = (query.brand || '').trim().toLowerCase();
  const qModel = (query.model || '').trim().toLowerCase();

  if (!includeWhenEmpty && !qDept && !qName && !qBrand && !qModel) return [];

  const map = new Map<string, DeviceTemplateSuggestion>();

  const addRecord = (d: Device, isSnapshot: boolean) => {
    const dDept = (d.department || '').trim();
    const dName = (d.deviceName || '').trim();
    const dBrand = (d.brand || '').trim();
    const dModel = (d.model || '').trim();
    if (!dName && !dBrand && !dModel) return;

    if (qDept && !dDept.toLowerCase().includes(qDept)) return;
    if (qName && !dName.toLowerCase().includes(qName)) return;
    if (qBrand && !dBrand.toLowerCase().includes(qBrand)) return;
    if (qModel && !dModel.toLowerCase().includes(qModel)) return;

    const key = [
      dName.toLowerCase(),
      dBrand.toLowerCase(),
      dModel.toLowerCase(),
      (d.originCountry || '').trim().toLowerCase(),
      (d.maintenanceContract || '').trim().toLowerCase(),
    ].join('|');

    const existing = map.get(key);
    if (existing) {
      if (isSnapshot) {
        existing.snapshotCount++;
        existing.source = existing.activeCount > 0 ? 'both' : 'snapshot';
      } else {
        existing.activeCount++;
        existing.source = existing.snapshotCount > 0 ? 'both' : 'active';
      }
    } else {
      map.set(key, {
        key,
        deviceName: dName,
        brand: dBrand,
        model: dModel,
        originCountry: (d.originCountry || '').trim(),
        maintenanceContract: (d.maintenanceContract || 'لا يوجد').trim() || 'لا يوجد',
        condition: (d.condition || '').trim(),
        department: dDept,
        activeCount: isSnapshot ? 0 : 1,
        snapshotCount: isSnapshot ? 1 : 0,
        source: isSnapshot ? 'snapshot' : 'active',
      });
    }
  };

  if (sourceFilter !== 'snapshots') {
    for (const d of activeDevices) addRecord(d, false);
  }
  if (sourceFilter !== 'active') {
    for (const d of snapshotDevices) addRecord(d, true);
  }

  return Array.from(map.values())
    .sort((a, b) => {
      const aStarts = qName && a.deviceName.toLowerCase().startsWith(qName) ? 1 : 0;
      const bStarts = qName && b.deviceName.toLowerCase().startsWith(qName) ? 1 : 0;
      if (aStarts !== bStarts) return bStarts - aStarts;
      const aScore = a.activeCount * 2 + a.snapshotCount;
      const bScore = b.activeCount * 2 + b.snapshotCount;
      return bScore - aScore || a.deviceName.localeCompare(b.deviceName, 'ar');
    })
    .slice(0, limit);
}
