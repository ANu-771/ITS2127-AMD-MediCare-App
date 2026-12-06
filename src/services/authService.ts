import {
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithCredential,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile as updateFirebaseAuthProfile,
  reload,
  signOut,
  onAuthStateChanged,
  Unsubscribe,
} from 'firebase/auth';
import { auth } from '@/services/firebase/config';
import { profileService } from '@/services/profileService';
import type { AuthUserSummary, PatientProfile, RegisterData } from '@/types/auth';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function toAuthUserSummary(user: User): AuthUserSummary {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    emailVerified: user.emailVerified,
    providerIds: user.providerData.map((p) => p.providerId),
  };
}

// Convert Firebase error codes into readable messages for the UI
export function mapFirebaseAuthError(error: unknown): string {
  if (!error || typeof error !== 'object') {
    return 'An unexpected authentication error occurred. Please try again.';
  }

  const err = error as { code?: string; message?: string };
  const code = err.code || '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists. Please sign in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Your password is too weak. Please use at least 8 characters including letters and numbers.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please verify your details and try again.';
    case 'auth/user-disabled':
      return 'This patient account has been disabled. Please contact MediCare+ support.';
    case 'auth/too-many-requests':
      return 'Too many attempts detected. Please wait a few minutes before trying again.';
    case 'auth/network-request-failed':
      return 'Network connection unavailable. Please check your internet connection and try again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is currently not enabled in Firebase Authentication.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with the same email using a different sign-in method.';
    case 'auth/requires-recent-login':
      return 'For your security, please sign in again before completing this action.';
    case 'permission-denied':
      return 'Permission denied while accessing patient profile data. Please check Firestore Security Rules.';
    default:
      return err.message || 'Authentication failed. Please try again.';
  }
}

export const authValidation = {
  validateFullName(fullName: string): string | null {
    const trimmed = fullName.trim();
    if (!trimmed) return 'Full name is required.';
    if (trimmed.length < 2) return 'Full name must be at least 2 characters.';
    return null;
  },

  validateEmail(email: string): string | null {
    const trimmed = email.trim();
    if (!trimmed) return 'Email address is required.';
    if (!EMAIL_REGEX.test(trimmed)) return 'Please enter a valid email address.';
    return null;
  },

  validatePassword(password: string): string | null {
    if (!password) return 'Password is required.';
    if (password.length < 8) return 'Password must be at least 8 characters.';
    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      return 'Password must contain at least one letter and one number.';
    }
    return null;
  },

  validateConfirmPassword(password: string, confirmPassword: string): string | null {
    if (!confirmPassword) return 'Please confirm your password.';
    if (password !== confirmPassword) return 'Passwords do not match.';
    return null;
  },

  validatePhoneNumber(phoneNumber: string): string | null {
    const cleaned = phoneNumber.replace(/[\s()-]/g, '');
    if (!cleaned) return 'Phone number is required.';
    // Accept Sri Lankan (+94 / 07...) and standard 9-15 digit numbers
    if (!/^\+?[0-9]{9,15}$/.test(cleaned)) {
      return 'Enter a valid Sri Lankan phone number (e.g. +94 77 123 4567).';
    }
    return null;
  },
};

export interface AuthResult {
  user: User;
  profile: PatientProfile;
  verificationEmailSent?: boolean;
}

export const authService = {
  // Register user, send verification email, and create users/{uid} profile
  async registerWithEmail(data: RegisterData): Promise<AuthResult> {
    const credential = await createUserWithEmailAndPassword(
      auth,
      data.email.trim(),
      data.password
    );

    const user = credential.user;

    await updateFirebaseAuthProfile(user, {
      displayName: data.fullName.trim(),
    });

    // Send verification email without blocking registration if throttled
    let verificationEmailSent = false;
    try {
      await sendEmailVerification(user);
      verificationEmailSent = true;
    } catch (verifyError) {
      console.warn('[MediCare+ Auth] Verification email could not be sent immediately:', verifyError);
    }

    // Save patient profile in Firestore (no password stored)
    const profile = await profileService.createProfile({
      uid: user.uid,
      fullName: data.fullName.trim(),
      email: user.email || data.email.trim(),
      phoneNumber: data.phoneNumber.trim(),
      profileImage: user.photoURL ?? null,
      dateOfBirth: null,
      gender: null,
    });

    return { user, profile, verificationEmailSent };
  },

  async loginWithEmail(email: string, password: string): Promise<AuthResult> {
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    const profile = await profileService.ensureProfileExists(credential.user);
    return { user: credential.user, profile };
  },

  // Sign in with Google ID token and create profile only for new users
  async signInWithGoogleIdToken(idToken: string): Promise<AuthResult> {
    if (!idToken) {
      throw new Error('Google sign-in did not return an ID token.');
    }

    const credential = GoogleAuthProvider.credential(idToken);
    const result = await signInWithCredential(auth, credential);
    const profile = await profileService.ensureProfileExists(result.user);
    return { user: result.user, profile };
  },

  async sendPasswordReset(email: string): Promise<void> {
    await sendPasswordResetEmail(auth, email.trim());
  },

  async resendVerificationEmail(): Promise<void> {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('No authenticated user found.');
    }
    await sendEmailVerification(currentUser);
  },

  async reloadCurrentUser(): Promise<User | null> {
    const currentUser = auth.currentUser;
    if (!currentUser) return null;
    await reload(currentUser);
    return auth.currentUser;
  },

  async logout(): Promise<void> {
    await signOut(auth);
  },

  subscribeToAuthState(callback: (user: User | null) => void): Unsubscribe {
    return onAuthStateChanged(auth, callback);
  },
};

export default authService;
