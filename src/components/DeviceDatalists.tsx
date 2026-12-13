import { useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { DEFAULT_CONDITIONS, DEFAULT_CONTRACTS, DEFAULT_COUNTRIES } from '../utils/devices';
import { getUniqueFieldValues } from '../utils/suggestions';

export function DeviceDatalists() {
  const devices = useAppStore((s) => s.devices);

  const departments = useMemo(() => getUniqueFieldValues(devices, 'department'), [devices]);
  const deviceNames = useMemo(() => getUniqueFieldValues(devices, 'deviceName'), [devices]);
  const brands = useMemo(() => getUniqueFieldValues(devices, 'brand'), [devices]);
  const models = useMemo(() => getUniqueFieldValues(devices, 'model'), [devices]);
  const countries = useMemo(
    () => getUniqueFieldValues(devices, 'originCountry', DEFAULT_COUNTRIES),
    [devices]
  );
  const contracts = useMemo(
    () => getUniqueFieldValues(devices, 'maintenanceContract', DEFAULT_CONTRACTS),
    [devices]
  );
  const conditions = useMemo(
    () => getUniqueFieldValues(devices, 'condition', DEFAULT_CONDITIONS),
    [devices]
  );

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
