import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef } from 'react';
import { Toaster } from 'sonner';
import { AuthGate } from './components/AuthGate';
import { DeviceDatalists } from './components/DeviceDatalists';
import { DeviceMaintenanceModal } from './components/DeviceMaintenanceModal';
import { EditDeviceModal } from './components/EditDeviceModal';
import { Header } from './components/Header';
import { HowToBanner } from './components/HowToBanner';
import { MobileBottomNav, TabsNav } from './components/TabsNav';
import { ContractsTab } from './components/tabs/ContractsTab';
import { ExportTab } from './components/tabs/ExportTab';
import { HistoryTab } from './components/tabs/HistoryTab';
import { InputTab } from './components/tabs/InputTab';
import { LabelsTab } from './components/tabs/LabelsTab';
import { MaintenanceTab } from './components/tabs/MaintenanceTab';
import { SettingsTab } from './components/tabs/SettingsTab';
import { StatsTab } from './components/tabs/StatsTab';
import { ViewTab } from './components/tabs/ViewTab';
import { subscribeAuthState, subscribeGlobalState } from './services/firebase';
import { getIsSyncingLocal, useAppStore } from './store/useAppStore';
const TAB_ORDER = ['input', 'view', 'contracts', 'maintenance', 'stats', 'export', 'labels', 'history', 'settings'];
export function App() {
    const activeTab = useAppStore((s) => s.activeTab);
    const setActiveTab = useAppStore((s) => s.setActiveTab);
    const setAuthState = useAppStore((s) => s.setAuthState);
    const setSyncStatus = useAppStore((s) => s.setSyncStatus);
    const applyRemotePayload = useAppStore((s) => s.applyRemotePayload);
    const touchStartRef = useRef(null);
    useEffect(() => {
        let unsubFirestore = null;
        const unsubAuth = subscribeAuthState((user) => {
            if (unsubFirestore) {
                unsubFirestore();
                unsubFirestore = null;
            }
            if (user) {
                setAuthState(user.email || 'user', false);
                setSyncStatus('جاري الاتصال بقاعدة البيانات...', 'warning');
                void useAppStore.getState().loadCloudSnapshots();
                unsubFirestore = subscribeGlobalState((data) => {
                    setSyncStatus('متصل بقاعدة البيانات', 'active');
                    if (getIsSyncingLocal())
                        return;
                    applyRemotePayload(data);
                }, (err) => {
                    console.error('Firebase realtime sync error:', err);
                    setSyncStatus(err.code === 'permission-denied'
                        ? 'قواعد Firestore تمنع الوصول'
                        : 'فشل الاتصال بقاعدة البيانات', 'error');
                });
            }
            else {
                setAuthState(null, false);
                const localMode = useAppStore.getState().isLocalMode;
                setSyncStatus(localMode ? 'وضع محلي (بدون سحابة)' : 'يلزم تسجيل الدخول', 'warning');
            }
        }, (err) => {
            console.error('Firebase auth state error:', err);
            setAuthState(null, false);
            setSyncStatus('تعذر التحقق من تسجيل الدخول', 'error');
        });
        return () => {
            if (unsubFirestore)
                unsubFirestore();
            unsubAuth();
        };
    }, [setAuthState, setSyncStatus, applyRemotePayload]);
    const handleTouchStart = (e) => {
        const touch = e.touches[0];
        if (touch) {
            touchStartRef.current = { x: touch.clientX, y: touch.clientY };
        }
    };
    const handleTouchEnd = (e) => {
        const start = touchStartRef.current;
        touchStartRef.current = null;
        if (!start)
            return;
        const target = e.target;
        if (target?.closest('table'))
            return;
        const touch = e.changedTouches[0];
        if (!touch)
            return;
        const diffX = start.x - touch.clientX;
        const diffY = Math.abs(start.y - touch.clientY);
        if (Math.abs(diffX) > 85 && diffY < 60) {
            const idx = TAB_ORDER.indexOf(activeTab);
            const nextIdx = diffX > 0 ? Math.min(idx + 1, TAB_ORDER.length - 1) : Math.max(idx - 1, 0);
            if (nextIdx !== idx) {
                setActiveTab(TAB_ORDER[nextIdx]);
            }
        }
    };
    return (_jsxs("div", { className: "min-h-screen pb-24 md:pb-8", onTouchStart: handleTouchStart, onTouchEnd: handleTouchEnd, children: [_jsx(Toaster, { dir: "rtl", position: "top-center", richColors: true, closeButton: true }), _jsx(AuthGate, {}), _jsx(DeviceDatalists, {}), _jsxs("div", { className: "no-print sticky top-0 z-30", children: [_jsx(Header, {}), _jsx(TabsNav, {})] }), _jsxs("main", { className: "max-w-7xl mx-auto px-3 sm:px-5 py-5 sm:py-7", children: [_jsx(HowToBanner, {}), activeTab === 'input' && _jsx(InputTab, {}), activeTab === 'view' && _jsx(ViewTab, {}), activeTab === 'contracts' && _jsx(ContractsTab, {}), activeTab === 'maintenance' && _jsx(MaintenanceTab, {}), activeTab === 'stats' && _jsx(StatsTab, {}), activeTab === 'export' && _jsx(ExportTab, {}), activeTab === 'labels' && _jsx(LabelsTab, {}), activeTab === 'history' && _jsx(HistoryTab, {}), activeTab === 'settings' && _jsx(SettingsTab, {})] }), _jsx(EditDeviceModal, {}), _jsx(DeviceMaintenanceModal, {}), _jsx(MobileBottomNav, {})] }));
}
export default App;
