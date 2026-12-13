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
  count: number;
}

export function getUniqueFieldValues(
  devices: Device[],
  field: keyof Device,
  defaults: string[] = []
): string[] {
  const counts = new Map<string, number>();

  for (const d of devices) {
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
  devices: Device[],
  query: { deviceName?: string; brand?: string; model?: string; department?: string },
  limit = 6
): DeviceTemplateSuggestion[] {
  const qName = (query.deviceName || '').trim().toLowerCase();
  const qBrand = (query.brand || '').trim().toLowerCase();
  const qModel = (query.model || '').trim().toLowerCase();

  if (!qName && !qBrand && !qModel) return [];

  const map = new Map<string, DeviceTemplateSuggestion>();

  for (const d of devices) {
    const dName = (d.deviceName || '').trim();
    const dBrand = (d.brand || '').trim();
    const dModel = (d.model || '').trim();
    if (!dName && !dBrand && !dModel) continue;

    if (qName && !dName.toLowerCase().includes(qName)) continue;
    if (qBrand && !dBrand.toLowerCase().includes(qBrand)) continue;
    if (qModel && !dModel.toLowerCase().includes(qModel)) continue;

    const key = [
      dName.toLowerCase(),
      dBrand.toLowerCase(),
      dModel.toLowerCase(),
      (d.originCountry || '').trim().toLowerCase(),
      (d.maintenanceContract || '').trim().toLowerCase(),
    ].join('|');

    const existing = map.get(key);
    if (existing) {
      existing.count++;
    } else {
      map.set(key, {
        key,
        deviceName: dName,
        brand: dBrand,
        model: dModel,
        originCountry: (d.originCountry || '').trim(),
        maintenanceContract: (d.maintenanceContract || 'لا يوجد').trim() || 'لا يوجد',
        condition: (d.condition || '').trim(),
        department: (d.department || '').trim(),
        count: 1,
      });
    }
  }

  return Array.from(map.values())
    .sort((a, b) => {
      const aStarts = qName && a.deviceName.toLowerCase().startsWith(qName) ? 1 : 0;
      const bStarts = qName && b.deviceName.toLowerCase().startsWith(qName) ? 1 : 0;
      if (aStarts !== bStarts) return bStarts - aStarts;
      return b.count - a.count || a.deviceName.localeCompare(b.deviceName, 'ar');
    })
    .slice(0, limit);
}

export function getFieldAutocompleteSuggestions(
  devices: Device[],
  field: keyof Device,
  currentValue: string,
  context?: { deviceName?: string; brand?: string }
): string[] {
  const q = currentValue.trim().toLowerCase();
  const cName = (context?.deviceName || '').trim().toLowerCase();
  const cBrand = (context?.brand || '').trim().toLowerCase();

  const scoreMap = new Map<string, number>();

  for (const d of devices) {
    const val = (d[field] || '').toString().trim();
    if (!val || val === '-') continue;
    if (q && !val.toLowerCase().includes(q)) continue;

    let weight = 1;
    if (cName && (d.deviceName || '').trim().toLowerCase() === cName) weight += 5;
    if (cBrand && (d.brand || '').trim().toLowerCase() === cBrand) weight += 3;
    if (q && val.toLowerCase().startsWith(q)) weight += 2;

    scoreMap.set(val, (scoreMap.get(val) || 0) + weight);
  }

  return Array.from(scoreMap.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ar'))
    .slice(0, 12)
    .map(([val]) => val);
}
