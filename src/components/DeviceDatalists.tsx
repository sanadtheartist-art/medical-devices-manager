import { useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { DEFAULT_CONDITIONS, DEFAULT_CONTRACTS, DEFAULT_COUNTRIES } from '../utils/devices';

export function DeviceDatalists() {
  const devices = useAppStore((s) => s.devices);

  const departments = useMemo(
    () =>
      [...new Set(devices.map((d) => d.department).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, 'ar')
      ),
    [devices]
  );

  const conditions = useMemo(() => {
    const dynamic = devices.map((d) => d.condition).filter(Boolean);
    return [...new Set([...DEFAULT_CONDITIONS, ...dynamic])].sort((a, b) =>
      a.localeCompare(b, 'ar')
    );
  }, [devices]);

  const contracts = useMemo(() => {
    const dynamic = devices.map((d) => d.maintenanceContract).filter(Boolean);
    return [...new Set([...DEFAULT_CONTRACTS, ...dynamic])];
  }, [devices]);

  return (
    <>
      <datalist id="dept-list">
        {departments.map((d) => (
          <option key={d} value={d} />
        ))}
      </datalist>
      <datalist id="country-list">
        {DEFAULT_COUNTRIES.map((c) => (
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
