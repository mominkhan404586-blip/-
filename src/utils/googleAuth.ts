import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  type Auth,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { GOOGLE_DRIVE_SCOPES } from './googleDriveBackup';

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedAccessToken: string | null = null;
let isSigningIn = false;

function getFirebaseAuthInstance(): Auth {
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }
  if (!cachedAuth) {
    cachedAuth = getAuth(cachedApp);
  }
  return cachedAuth;
}

function createGoogleDriveProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  for (const scope of GOOGLE_DRIVE_SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

export interface GoogleAuthSnapshot {
  user: User | null;
  accessToken: string | null;
  needsReconnect: boolean;
}

/**
 * Subscribe to Firebase Auth changes.
 * Access tokens stay strictly in memory (never saved to localStorage/sessionStorage).
 */
export function initGoogleDriveAuth(
  onChange: (snapshot: GoogleAuthSnapshot) => void
): () => void {
  const auth = getFirebaseAuthInstance();
  return onAuthStateChanged(auth, (user) => {
    if (user) {
      if (cachedAccessToken) {
        onChange({ user, accessToken: cachedAccessToken, needsReconnect: false });
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onChange({ user, accessToken: null, needsReconnect: true });
      }
    } else {
      cachedAccessToken = null;
      onChange({ user: null, accessToken: null, needsReconnect: false });
    }
  });
}

export async function signInWithGoogleForDrive(): Promise<{
  user: User;
  accessToken: string;
}> {
  const auth = getFirebaseAuthInstance();
  const provider = createGoogleDriveProvider();
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Google Drive permission token. Please try again.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getGoogleDriveAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearGoogleDriveAccessToken(): void {
  cachedAccessToken = null;
}

export async function signOutGoogleDrive(): Promise<void> {
  const auth = getFirebaseAuthInstance();
  cachedAccessToken = null;
  await auth.signOut();
}
