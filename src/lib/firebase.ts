import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'dharani123dharu@gmail.com';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createFirestore(): Firestore {
  if (typeof window === 'undefined') {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
  try {
    // Long-polling prevents buffering proxies, firewalls, and preview iframes from
    // stalling Firestore's streaming WebChannel until the 10-second offline timeout.
    return initializeFirestore(
      app,
      { experimentalForceLongPolling: true },
      firebaseConfig.firestoreDatabaseId,
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestore();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isFirestoreOfflineError(error: unknown): boolean {
  const raw = (error instanceof Error ? error.message : String(error)).toLowerCase();
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code).toLowerCase()
      : '';
  return (
    code === 'unavailable' ||
    raw.includes('the client is offline') ||
    raw.includes('could not reach cloud firestore') ||
    raw.includes('backend didn\'t respond') ||
    raw.includes('failed to fetch') ||
    raw.includes('network-request-failed')
  );
}

export function formatFirestoreUserMessage(error: unknown, lang: 'en' | 'ta'): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('Quota exceeded')) {
    return lang === 'ta'
      ? 'தரவுத்தள தினசரி வரம்பு முடிந்தது. நாளை (பசிபிக் நள்ளிரவு) மீட்டமைக்கப்படும்.'
      : 'Firestore daily quota exceeded. Free-tier quota resets daily at midnight Pacific.';
  }
  if (raw.includes('Missing or insufficient permissions') || raw.includes('permission-denied')) {
    return lang === 'ta'
      ? 'இந்த செயலைச் செய்ய அனுமதி இல்லை. சரிபார்க்கப்பட்ட கணக்கில் உள்நுழைந்துள்ளீர்களா என்பதை உறுதிப்படுத்தவும்.'
      : 'Missing or insufficient permissions for this action. Please sign in with a verified account.';
  }
  if (isFirestoreOfflineError(error)) {
    return lang === 'ta'
      ? 'இப்போது தரவுத்தளத்தை அணுக முடியவில்லை. இணையம் அல்லது ஃபயர்வால்/VPN அமைப்பைச் சரிபார்க்கவும்.'
      : 'Unable to reach Firestore right now. Please check your internet connection, VPN, or firewall.';
  }
  return lang === 'ta'
    ? 'தரவைச் சேமிப்பதில் அல்லது ஏற்றுவதில் பிழை ஏற்பட்டது.'
    : 'Something went wrong while communicating with the database.';
}

async function testConnection() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline') &&
      (typeof navigator === 'undefined' || navigator.onLine !== false)
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
