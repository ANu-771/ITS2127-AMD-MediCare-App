/**
 * Authentication and Patient Profile Zustand Store
 * Manages Firebase session restoration, current Firebase user, Firestore patient profile,
 * loading/error states, and full state cleanup on logout for strict account isolation.
 */

import { create } from 'zustand';
import type { User } from 'firebase/auth';
import {
  authService,
  mapFirebaseAuthError,
  toAuthUserSummary,
} from '@/services/authService';
import { profileService } from '@/services/profileService';
import { useMedicationStore } from '@/stores/medicationStore';
import { useHealthStore } from '@/stores/healthStore';
import { useAppointmentStore } from '@/stores/appointmentStore';
import type {
  AuthUserSummary,
  PatientProfile,
  RegisterData,
  UpdateProfileData,
} from '@/types/auth';

interface AuthState {
  firebaseUser: AuthUserSummary | null;
  profile: PatientProfile | null;
  /** Convenience alias matching profile for backward compatibility across tab screens */
  user: PatientProfile | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  initializeAuthListener: () => () => void;
  register: (data: RegisterData) => Promise<boolean>;
  login: (email: string, password: string) => Promise<boolean>;
  loginWithGoogle: (idToken: string) => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  resendVerificationEmail: () => Promise<boolean>;
  refreshVerificationStatus: () => Promise<boolean>;
  updatePatientProfile: (updates: UpdateProfileData) => Promise<boolean>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
  setError: (error: string | null) => void;
}

function clearAllUserDomainStores() {
  useMedicationStore.getState().reset();
  useHealthStore.getState().reset();
  useAppointmentStore.getState().reset();
}

export const useAuthStore = create<AuthState>((set, get) => ({
  firebaseUser: null,
  profile: null,
  user: null,
  isAuthenticated: false,
  isInitialized: false,
  isLoading: false,
  error: null,

  initializeAuthListener: () => {
    const unsubscribe = authService.subscribeToAuthState(async (fbUser: User | null) => {
      if (!fbUser) {
        clearAllUserDomainStores();
        set({
          firebaseUser: null,
          profile: null,
          user: null,
          isAuthenticated: false,
          isInitialized: true,
          isLoading: false,
        });
        return;
      }

      const summary = toAuthUserSummary(fbUser);

      // Clear previous user's profile if UID changed before loading the new UID's profile
      const currentProfile = get().profile;
      if (currentProfile && currentProfile.uid !== fbUser.uid) {
        clearAllUserDomainStores();
        set({ profile: null, user: null });
      }

      try {
        // Load existing profile; do not overwrite existing data
        const profile = await profileService.ensureProfileExists(fbUser);
        set({
          firebaseUser: summary,
          profile,
          user: profile,
          isAuthenticated: true,
          isInitialized: true,
          isLoading: false,
          error: null,
        });
      } catch (err) {
        // Even if profile fetch fails (e.g. offline or pending rules), keep authenticated session state accurate
        set({
          firebaseUser: summary,
          profile: currentProfile?.uid === fbUser.uid ? currentProfile : null,
          user: currentProfile?.uid === fbUser.uid ? currentProfile : null,
          isAuthenticated: true,
          isInitialized: true,
          isLoading: false,
          error: mapFirebaseAuthError(err),
        });
      }
    });

    return unsubscribe;
  },

  register: async (data: RegisterData) => {
    if (get().isLoading) return false;
    set({ isLoading: true, error: null });

    try {
      const { user, profile } = await authService.registerWithEmail(data);
      set({
        firebaseUser: toAuthUserSummary(user),
        profile,
        user: profile,
        isAuthenticated: true,
        isInitialized: true,
        isLoading: false,
        error: null,
      });
      return true;
    } catch (err) {
      set({
        isLoading: false,
        error: mapFirebaseAuthError(err),
      });
      return false;
    }
  },

  login: async (email: string, password: string) => {
    if (get().isLoading) return false;
    set({ isLoading: true, error: null });

    try {
      const { user, profile } = await authService.loginWithEmail(email, password);
      set({
        firebaseUser: toAuthUserSummary(user),
        profile,
        user: profile,
        isAuthenticated: true,
        isInitialized: true,
        isLoading: false,
        error: null,
      });
      return true;
    } catch (err) {
      set({
        isLoading: false,
        error: mapFirebaseAuthError(err),
      });
      return false;
    }
  },

  loginWithGoogle: async (idToken: string) => {
    if (get().isLoading) return false;
    set({ isLoading: true, error: null });

    try {
      const { user, profile } = await authService.signInWithGoogleIdToken(idToken);
      set({
        firebaseUser: toAuthUserSummary(user),
        profile,
        user: profile,
        isAuthenticated: true,
        isInitialized: true,
        isLoading: false,
        error: null,
      });
      return true;
    } catch (err) {
      set({
        isLoading: false,
        error: mapFirebaseAuthError(err),
      });
      return false;
    }
  },

  sendPasswordReset: async (email: string) => {
    if (get().isLoading) return false;
    set({ isLoading: true, error: null });

    try {
      await authService.sendPasswordReset(email);
      set({ isLoading: false, error: null });
      return true;
    } catch (err) {
      set({
        isLoading: false,
        error: mapFirebaseAuthError(err),
      });
      return false;
    }
  },

  resendVerificationEmail: async () => {
    if (get().isLoading) return false;
    set({ isLoading: true, error: null });

    try {
      await authService.resendVerificationEmail();
      set({ isLoading: false, error: null });
      return true;
    } catch (err) {
      set({
        isLoading: false,
        error: mapFirebaseAuthError(err),
      });
      return false;
    }
  },

  refreshVerificationStatus: async () => {
    set({ isLoading: true, error: null });
    try {
      const refreshedUser = await authService.reloadCurrentUser();
      if (!refreshedUser) {
        set({ isLoading: false });
        return false;
      }
      set({
        firebaseUser: toAuthUserSummary(refreshedUser),
        isLoading: false,
      });
      return refreshedUser.emailVerified;
    } catch (err) {
      set({
        isLoading: false,
        error: mapFirebaseAuthError(err),
      });
      return false;
    }
  },

  updatePatientProfile: async (updates: UpdateProfileData) => {
    const uid = get().firebaseUser?.uid || get().profile?.uid;
    if (!uid) {
      set({ error: 'You must be signed in to update your profile.' });
      return false;
    }

    if (get().isLoading) return false;
    set({ isLoading: true, error: null });

    try {
      const updatedProfile = await profileService.updateProfile(uid, updates);
      set({
        profile: updatedProfile,
        user: updatedProfile,
        isLoading: false,
        error: null,
      });
      return true;
    } catch (err) {
      set({
        isLoading: false,
        error: mapFirebaseAuthError(err),
      });
      return false;
    }
  },

  refreshProfile: async () => {
    const uid = get().firebaseUser?.uid;
    if (!uid) return;
    try {
      const profile = await profileService.getProfile(uid);
      if (profile) {
        set({ profile, user: profile });
      }
    } catch (err) {
      set({ error: mapFirebaseAuthError(err) });
    }
  },

  logout: async () => {
    set({ isLoading: true, error: null });
    try {
      await authService.logout();
    } finally {
      clearAllUserDomainStores();
      set({
        firebaseUser: null,
        profile: null,
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
    }
  },

  clearError: () => set({ error: null }),
  setError: (error) => set({ error, isLoading: false }),
}));

export default useAuthStore;
