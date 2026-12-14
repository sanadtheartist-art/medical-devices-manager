import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import type { CloudSnapshot, PersistedPayload } from '../types';

const firebaseConfig = {
  apiKey: 'AIzaSyDt5l-TtDaOVlUSWUGYGpWDpbGj--I5Sh4',
  authDomain: 'medical-app-2026-1dcc7.firebaseapp.com',
  projectId: 'medical-app-2026-1dcc7',
  storageBucket: 'medical-app-2026-1dcc7.firebasestorage.app',
  messagingSenderId: '17780691030',
  appId: '1:17780691030:web:6deb0fd485df31ddde6bf7',
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

function ensureFirebase() {
  if (!app) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  }
  return { app, auth: auth!, db: db! };
}

export function subscribeAuthState(
  onUser: (user: User | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const { auth } = ensureFirebase();
  return onAuthStateChanged(auth, onUser, onError);
}

export async function signInFirebase(email: string, password: string) {
  const { auth } = ensureFirebase();
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function signOutFirebase() {
  const { auth } = ensureFirebase();
  return signOut(auth);
}

export function getAuthErrorMessage(code?: string): string {
  const messages: Record<string, string> = {
    'auth/invalid-email': 'صيغة البريد الإلكتروني غير صحيحة.',
    'auth/invalid-credential': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    'auth/user-disabled': 'هذا الحساب معطّل. تواصل مع مسؤول النظام.',
    'auth/too-many-requests': 'محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.',
    'auth/network-request-failed': 'تعذر الاتصال. تحقق من الإنترنت وحاول مجدداً.',
    'auth/operation-not-allowed': 'لم يتم تفعيل تسجيل الدخول بالبريد وكلمة المرور في Firebase.',
  };
  return (code && messages[code]) || 'فشل تسجيل الدخول. تحقق من الحساب وإعدادات Firebase.';
}

export function subscribeGlobalState(
  onData: (data: Partial<PersistedPayload>) => void,
  onError: (err: { code?: string; message?: string }) => void
): Unsubscribe {
  const { db } = ensureFirebase();
  const ref = doc(db, 'medicalApp', 'globalState');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as Partial<PersistedPayload>);
      }
    },
    (err) => onError(err)
  );
}

export async function pushGlobalState(payload: PersistedPayload): Promise<void> {
  const { db } = ensureFirebase();
  const ref = doc(db, 'medicalApp', 'globalState');
  await setDoc(ref, {
    ...payload,
    lastUpdated: serverTimestamp(),
  });
}

export async function createCloudSnapshot(name: string, payload: PersistedPayload): Promise<void> {
  const { db } = ensureFirebase();
  const now = new Date();
  const snapshotName =
    name.trim() ||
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

function parseSnapshotDoc(id: string, raw: Record<string, unknown>): CloudSnapshot {
  let parsedData: Partial<PersistedPayload> = {};
  if (typeof raw.data === 'string') {
    try {
      parsedData = JSON.parse(raw.data) as Partial<PersistedPayload>;
    } catch {
      parsedData = {};
    }
  } else if (raw.data && typeof raw.data === 'object') {
    parsedData = raw.data as Partial<PersistedPayload>;
  }

  const devices = Array.isArray(parsedData.devices)
    ? parsedData.devices
    : Array.isArray(raw.devices)
    ? (raw.devices as PersistedPayload['devices'])
    : [];

  return {
    id,
    name: (raw.name as string) || 'نسخة بدون اسم',
    date: (raw.date as string) || 'تاريخ غير معروف',
    deviceCount: (raw.deviceCount as number) || devices.length,
    data: {
      devices,
      history: parsedData.history || [],
      contracts: Array.isArray(parsedData.contracts) ? parsedData.contracts : [],
      facilityName: parsedData.facilityName || '',
      logoUrl: parsedData.logoUrl || '',
      fieldNames: parsedData.fieldNames as PersistedPayload['fieldNames'],
      printSettings: parsedData.printSettings as PersistedPayload['printSettings'],
      labelSettings: parsedData.labelSettings as PersistedPayload['labelSettings'],
    },
  };
}

export async function fetchCloudSnapshots(): Promise<CloudSnapshot[]> {
  const { db } = ensureFirebase();
  try {
    const q = query(collection(db, 'medicalAppBackups'), orderBy('timestamp', 'desc'), limit(50));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs.map((d) => parseSnapshotDoc(d.id, d.data() as Record<string, unknown>));
    }
  } catch (err) {
    console.warn('Ordered snapshot query failed, falling back to full collection read:', err);
  }
  const fallbackSnap = await getDocs(collection(db, 'medicalAppBackups'));
  return fallbackSnap.docs.map((d) => parseSnapshotDoc(d.id, d.data() as Record<string, unknown>));
}

export async function getCloudSnapshotById(id: string): Promise<PersistedPayload> {
  const { db } = ensureFirebase();
  const snap = await getDoc(doc(db, 'medicalAppBackups', id));
  if (!snap.exists()) throw new Error('اللقطة غير موجودة');
  const raw = snap.data();
  if (!raw?.data) throw new Error('بيانات اللقطة تالفة');
  return raw.data as PersistedPayload;
}

export async function deleteCloudSnapshot(id: string): Promise<void> {
  const { db } = ensureFirebase();
  await deleteDoc(doc(db, 'medicalAppBackups', id));
}
