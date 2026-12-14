import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { DEFAULT_CONDITIONS, DEFAULT_CONTRACTS, DEFAULT_COUNTRIES } from '../utils/devices';
import { getUniqueFieldValues } from '../utils/suggestions';
export function DeviceDatalists() {
    const devices = useAppStore((s) => s.devices);
    const snapshotDevices = useAppStore((s) => s.snapshotDevices);
    const contractRecords = useAppStore((s) => s.contracts);
    const departments = useMemo(() => getUniqueFieldValues(devices, snapshotDevices, 'department'), [devices, snapshotDevices]);
    const deviceNames = useMemo(() => getUniqueFieldValues(devices, snapshotDevices, 'deviceName'), [devices, snapshotDevices]);
    const brands = useMemo(() => getUniqueFieldValues(devices, snapshotDevices, 'brand'), [devices, snapshotDevices]);
    const models = useMemo(() => getUniqueFieldValues(devices, snapshotDevices, 'model'), [devices, snapshotDevices]);
    const countries = useMemo(() => getUniqueFieldValues(devices, snapshotDevices, 'originCountry', DEFAULT_COUNTRIES), [devices, snapshotDevices]);
    const contracts = useMemo(() => getUniqueFieldValues(devices, snapshotDevices, 'maintenanceContract', [
        ...DEFAULT_CONTRACTS,
        ...(contractRecords || []).map((c) => c.companyName).filter(Boolean),
    ]), [devices, snapshotDevices, contractRecords]);
    const conditions = useMemo(() => getUniqueFieldValues(devices, snapshotDevices, 'condition', DEFAULT_CONDITIONS), [devices, snapshotDevices]);
    return (_jsxs(_Fragment, { children: [_jsx("datalist", { id: "dept-list", children: departments.map((d) => (_jsx("option", { value: d }, d))) }), _jsx("datalist", { id: "device-name-list", children: deviceNames.map((d) => (_jsx("option", { value: d }, d))) }), _jsx("datalist", { id: "brand-list", children: brands.map((b) => (_jsx("option", { value: b }, b))) }), _jsx("datalist", { id: "model-list", children: models.map((m) => (_jsx("option", { value: m }, m))) }), _jsx("datalist", { id: "country-list", children: countries.map((c) => (_jsx("option", { value: c }, c))) }), _jsx("datalist", { id: "contract-list", children: contracts.map((c) => (_jsx("option", { value: c }, c))) }), _jsx("datalist", { id: "condition-list", children: conditions.map((c) => (_jsx("option", { value: c }, c))) })] }));
}
