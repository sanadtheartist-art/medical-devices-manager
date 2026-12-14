import { useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import {
  DEFAULT_CONTRACTS,
  DEFAULT_COUNTRIES,
  DEVICE_CONDITION_OPTIONS,
} from '../utils/devices.ts';
import { MEDICAL_DEVICE_MANUFACTURERS } from '../utils/manufacturers.ts';
import { getUniqueFieldValues } from '../utils/suggestions';

export function DeviceDatalists() {
  const devices = useAppStore((s) => s.devices);
  const snapshotDevices = useAppStore((s) => s.snapshotDevices);
  const contractRecords = useAppStore((s) => s.contracts);

  const departments = useMemo(
    () => getUniqueFieldValues(devices, snapshotDevices, 'department'),
    [devices, snapshotDevices]
  );
  const deviceNames = useMemo(
    () => getUniqueFieldValues(devices, snapshotDevices, 'deviceName'),
    [devices, snapshotDevices]
  );
  const brands = useMemo(
    () =>
      getUniqueFieldValues(
        devices,
        snapshotDevices,
        'brand',
        MEDICAL_DEVICE_MANUFACTURERS.map((manufacturer) => manufacturer.name)
      ),
    [devices, snapshotDevices]
  );
  const models = useMemo(
    () => getUniqueFieldValues(devices, snapshotDevices, 'model'),
    [devices, snapshotDevices]
  );
  const countries = useMemo(
    () => getUniqueFieldValues(devices, snapshotDevices, 'originCountry', DEFAULT_COUNTRIES),
    [devices, snapshotDevices]
  );
  const contracts = useMemo(
    () =>
      getUniqueFieldValues(devices, snapshotDevices, 'maintenanceContract', [
        ...DEFAULT_CONTRACTS,
        ...(contractRecords || []).map((c) => c.companyName).filter(Boolean),
      ]),
    [devices, snapshotDevices, contractRecords]
  );
  const conditions = DEVICE_CONDITION_OPTIONS;

  return (
    <>
      <datalist id="dept-list">
        {departments.map((d) => (
          <option key={d} value={d} />
        ))}
      </datalist>
      <datalist id="device-name-list">
        {deviceNames.map((d) => (
          <option key={d} value={d} />
        ))}
      </datalist>
      <datalist id="brand-list">
        {brands.map((b) => (
          <option key={b} value={b} />
        ))}
      </datalist>
      <datalist id="model-list">
        {models.map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>
      <datalist id="country-list">
        {countries.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <datalist id="contract-list">
        {contracts.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <datalist id="condition-list">
        {conditions.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
    </>
  );
}
