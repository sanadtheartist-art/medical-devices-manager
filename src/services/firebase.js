import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, } from 'firebase/auth';
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, getFirestore, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, } from 'firebase/firestore';
const firebaseConfig = {
    apiKey: 'AIzaSyDt5l-TtDaOVlUSWUGYGpWDpbGj--I5Sh4',
    authDomain: 'medical-app-2026-1dcc7.firebaseapp.com',
    projectId: 'medical-app-2026-1dcc7',
    storageBucket: 'medical-app-2026-1dcc7.firebasestorage.app',
    messagingSenderId: '17780691030',
    appId: '1:17780691030:web:6deb0fd485df31ddde6bf7',
};
let app = null;
let auth = null;
let db = null;
function ensureFirebase() {
    if (!app) {
        app = initializeApp(firebaseConfig);
        auth = getAuth(app);
        db = getFirestore(app);
    }
    return { app, auth: auth, db: db };
}
export function subscribeAuthState(onUser, onError) {
    const { auth } = ensureFirebase();
    return onAuthStateChanged(auth, onUser, onError);
}
export async function signInFirebase(email, password) {
    const { auth } = ensureFirebase();
    return signInWithEmailAndPassword(auth, email.trim(), password);
}
export async function signOutFirebase() {
    const { auth } = ensureFirebase();
    return signOut(auth);
}
export function getAuthErrorMessage(code) {
    const messages = {
        'auth/invalid-email': 'صيغة البريد الإلكتروني غير صحيحة.',
        'auth/invalid-credential': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
        'auth/user-disabled': 'هذا الحساب معطّل. تواصل مع مسؤول النظام.',
        'auth/too-many-requests': 'محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.',
        'auth/network-request-failed': 'تعذر الاتصال. تحقق من الإنترنت وحاول مجدداً.',
        'auth/operation-not-allowed': 'لم يتم تفعيل تسجيل الدخول بالبريد وكلمة المرور في Firebase.',
    };
    return (code && messages[code]) || 'فشل تسجيل الدخول. تحقق من الحساب وإعدادات Firebase.';
}
export function subscribeGlobalState(onData, onError) {
    const { db } = ensureFirebase();
    const ref = doc(db, 'medicalApp', 'globalState');
    return onSnapshot(ref, (snap) => {
        if (snap.exists()) {
            onData(snap.data());
        }
    }, (err) => onError(err));
}
export async function pushGlobalState(payload) {
    const { db } = ensureFirebase();
    const ref = doc(db, 'medicalApp', 'globalState');
    await setDoc(ref, {
        ...payload,
        lastUpdated: serverTimestamp(),
    });
}
export async function createCloudSnapshot(name, payload) {
    const { db } = ensureFirebase();
    const now = new Date();
    const snapshotName = name.trim() ||
        `نسخة احتياطية (${now.toLocaleDateString('ar-EG')} ${now.toLocaleTimeString('ar-EG', {
            hour: '2-digit',
            minute: '2-digit',
        })})`;
    await addDoc(collection(db, 'medicalAppBackups'), {
        name: snapshotName,
        date: now.toLocaleString('ar-EG'),
        timestamp: serverTimestamp(),
        deviceCount: payload.devices.length,
        data: payload,
    });
}
function parseSnapshotDoc(id, raw) {
    let parsedData = {};
    if (typeof raw.data === 'string') {
        try {
            parsedData = JSON.parse(raw.data);
        }
        catch {
            parsedData = {};
        }
    }
    else if (raw.data && typeof raw.data === 'object') {
        parsedData = raw.data;
    }
    const devices = Array.isArray(parsedData.devices)
        ? parsedData.devices
        : Array.isArray(raw.devices)
            ? raw.devices
            : [];
    return {
        id,
        name: raw.name || 'نسخة بدون اسم',
        date: raw.date || 'تاريخ غير معروف',
        deviceCount: raw.deviceCount || devices.length,
        data: {
            devices,
            history: parsedData.history || [],
            contracts: Array.isArray(parsedData.contracts) ? parsedData.contracts : [],
            facilityName: parsedData.facilityName || '',
            logoUrl: parsedData.logoUrl || '',
            fieldNames: parsedData.fieldNames,
            printSettings: parsedData.printSettings,
            labelSettings: parsedData.labelSettings,
        },
    };
}
export async function fetchCloudSnapshots() {
    const { db } = ensureFirebase();
    try {
        const q = query(collection(db, 'medicalAppBackups'), orderBy('timestamp', 'desc'), limit(50));
        const snap = await getDocs(q);
        if (!snap.empty) {
            return snap.docs.map((d) => parseSnapshotDoc(d.id, d.data()));
        }
    }
    catch (err) {
        console.warn('Ordered snapshot query failed, falling back to full collection read:', err);
    }
    const fallbackSnap = await getDocs(collection(db, 'medicalAppBackups'));
    return fallbackSnap.docs.map((d) => parseSnapshotDoc(d.id, d.data()));
}
export async function getCloudSnapshotById(id) {
    const { db } = ensureFirebase();
    const snap = await getDoc(doc(db, 'medicalAppBackups', id));
    if (!snap.exists())
        throw new Error('اللقطة غير موجودة');
    const raw = snap.data();
    if (!raw?.data)
        throw new Error('بيانات اللقطة تالفة');
    return raw.data;
}
export async function deleteCloudSnapshot(id) {
    const { db } = ensureFirebase();
    await deleteDoc(doc(db, 'medicalAppBackups', id));
}
