/**
 * Firebase Client SDK Initialization for MediCare+
 * Configures singleton App, React Native AsyncStorage Auth Persistence,
 * Cloud Firestore, and Firebase Storage.
 */

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import type { Auth, Persistence } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { FirebaseStorage, getStorage } from 'firebase/storage';

// 1. Read Firebase configuration from environment variables
export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '',
};

// 2. Validate configuration variables
export interface ValidationResult {
  isValid: boolean;
  missingKeys: string[];
}

export function validateFirebaseConfig(): ValidationResult {
  const missingKeys: string[] = [];

  if (!firebaseConfig.apiKey) missingKeys.push('EXPO_PUBLIC_FIREBASE_API_KEY');
  if (!firebaseConfig.authDomain) missingKeys.push('EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN');
  if (!firebaseConfig.projectId) missingKeys.push('EXPO_PUBLIC_FIREBASE_PROJECT_ID');
  if (!firebaseConfig.storageBucket) missingKeys.push('EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET');
  if (!firebaseConfig.messagingSenderId) missingKeys.push('EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID');
  if (!firebaseConfig.appId) missingKeys.push('EXPO_PUBLIC_FIREBASE_APP_ID');

  return {
    isValid: missingKeys.length === 0,
    missingKeys,
  };
}

// 3. Safe Firebase App Singleton Initialization
// Prevents duplicate Firebase app initialization errors during Fast Refresh or re-renders
const validation = validateFirebaseConfig();
if (!validation.isValid) {
  const errorMessage =
    `[MediCare+ Firebase Configuration Error] Missing required Firebase environment variables in .env:\n` +
    validation.missingKeys.map((k) => ` - ${k}`).join('\n') +
    `\nPlease verify your .env file matches .env.example. Fake fallback credentials are not permitted.`;
  console.error(errorMessage);
  throw new Error(errorMessage);
}

let firebaseAppInstance: FirebaseApp;
try {
  if (getApps().length === 0) {
    firebaseAppInstance = initializeApp(firebaseConfig);
  } else {
    firebaseAppInstance = getApp();
  }
} catch (error: unknown) {
  console.error('[MediCare+ Firebase Init Error]: Failed to initialize Firebase App singleton:', error);
  throw error;
}

/**
 * Initialize Firebase Auth safely with platform-appropriate session persistence.
 * - On iOS / Android: uses AsyncStorage via getReactNativePersistence so sessions survive app restarts.
 * - On Web: uses Firebase Auth browser persistence (IndexedDB / localStorage) via getAuth.
 * - Handles auth/already-initialized safely across Fast Refresh reloads.
 */
function initializeFirebaseAuth(firebaseApp: FirebaseApp): Auth {
  if (Platform.OS === 'web') {
    return FirebaseAuth.getAuth(firebaseApp);
  }

  try {
    const authModule = FirebaseAuth as typeof FirebaseAuth & {
      getReactNativePersistence?: (storage: typeof AsyncStorage) => Persistence;
    };

    if (typeof authModule.getReactNativePersistence === 'function') {
      return FirebaseAuth.initializeAuth(firebaseApp, {
        persistence: authModule.getReactNativePersistence(AsyncStorage),
      });
    }

    return FirebaseAuth.getAuth(firebaseApp);
  } catch (error: unknown) {
    const firebaseError = error as { code?: string };
    if (firebaseError?.code === 'auth/already-initialized') {
      return FirebaseAuth.getAuth(firebaseApp);
    }
    console.warn('[MediCare+ Firebase Auth Init Warning]: Falling back to getAuth():', error);
    return FirebaseAuth.getAuth(firebaseApp);
  }
}

// 4. Initialize required Firebase BaaS services
export const app: FirebaseApp = firebaseAppInstance;
export const auth: Auth = initializeFirebaseAuth(app);
export const db: Firestore = getFirestore(app);
export const storage: FirebaseStorage = getStorage(app);

/**
 * Diagnostic helper to verify Firebase service readiness
 */
export function getFirebaseDiagnostics(): {
  isConfigured: boolean;
  projectId: string;
  authDomain: string;
  storageBucket: string;
  appName: string;
} {
  return {
    isConfigured: validation.isValid,
    projectId: firebaseConfig.projectId,
    authDomain: firebaseConfig.authDomain,
    storageBucket: firebaseConfig.storageBucket,
    appName: app.name,
  };
}

export default {
  app,
  auth,
  db,
  storage,
  firebaseConfig,
  validateFirebaseConfig,
  getFirebaseDiagnostics,
};
