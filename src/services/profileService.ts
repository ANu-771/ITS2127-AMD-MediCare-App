/**
 * Patient Profile Service (Cloud Firestore)
 * Manages CRUD operations for patient profiles at users/{uid}.
 * Never stores passwords and always preserves createdAt on updates.
 */

import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  Timestamp,
  DocumentData,
} from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import type {
  CreateProfileInput,
  PatientProfile,
  UpdateProfileData,
} from '@/types/auth';

const USERS_COLLECTION = 'users';

/**
 * Safely converts a Firestore Timestamp, Date, or string into an ISO string.
 */
function serializeTimestamp(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return null;
}

/**
 * Maps a raw Firestore document into a strictly typed PatientProfile.
 */
function mapDocToProfile(uid: string, data: DocumentData): PatientProfile {
  return {
    uid: typeof data.uid === 'string' && data.uid ? data.uid : uid,
    fullName: typeof data.fullName === 'string' ? data.fullName : '',
    email: typeof data.email === 'string' ? data.email : '',
    phoneNumber: typeof data.phoneNumber === 'string' ? data.phoneNumber : '',
    profileImage: typeof data.profileImage === 'string' ? data.profileImage : null,
    dateOfBirth: typeof data.dateOfBirth === 'string' ? data.dateOfBirth : null,
    gender: data.gender ?? null,
    bloodGroup: data.bloodGroup ?? null,
    allergies: Array.isArray(data.allergies) ? data.allergies : [],
    chronicConditions: Array.isArray(data.chronicConditions) ? data.chronicConditions : [],
    city: typeof data.city === 'string' ? data.city : undefined,
    district: typeof data.district === 'string' ? data.district : undefined,
    province: typeof data.province === 'string' ? data.province : undefined,
    emergencyContact: data.emergencyContact ?? null,
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

export const profileService = {
  /**
   * Fetch a patient's Firestore profile by UID (users/{uid}).
   * Returns null if the profile document does not exist yet.
   */
  async getProfile(uid: string): Promise<PatientProfile | null> {
    if (!uid) {
      throw new Error('User UID is required to load profile.');
    }

    const docRef = doc(db, USERS_COLLECTION, uid);
    const snapshot = await getDoc(docRef);

    if (!snapshot.exists()) {
      return null;
    }

    return mapDocToProfile(uid, snapshot.data());
  },

  /**
   * Create a new patient profile document at users/{uid}.
   * If a document already exists, returns it without overwriting existing data.
   */
  async createProfile(input: CreateProfileInput): Promise<PatientProfile> {
    const docRef = doc(db, USERS_COLLECTION, input.uid);
    const existingSnap = await getDoc(docRef);

    if (existingSnap.exists()) {
      return mapDocToProfile(input.uid, existingSnap.data());
    }

    const payload = {
      uid: input.uid,
      fullName: input.fullName.trim(),
      email: input.email.trim(),
      phoneNumber: (input.phoneNumber ?? '').trim(),
      profileImage: input.profileImage ?? null,
      dateOfBirth: input.dateOfBirth ?? null,
      gender: input.gender ?? null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(docRef, payload);

    const createdSnap = await getDoc(docRef);
    if (createdSnap.exists()) {
      return mapDocToProfile(input.uid, createdSnap.data());
    }

    const nowIso = new Date().toISOString();
    return {
      uid: payload.uid,
      fullName: payload.fullName,
      email: payload.email,
      phoneNumber: payload.phoneNumber,
      profileImage: payload.profileImage,
      dateOfBirth: payload.dateOfBirth,
      gender: payload.gender,
      allergies: [],
      chronicConditions: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  },

  /**
   * Ensures a Firestore profile exists for an authenticated Firebase user.
   * Used during login and Google Sign-In so existing profiles are NEVER overwritten.
   */
  async ensureProfileExists(
    firebaseUser: User,
    extra?: { fullName?: string; phoneNumber?: string }
  ): Promise<PatientProfile> {
    const existing = await this.getProfile(firebaseUser.uid);
    if (existing) {
      return existing;
    }

    return this.createProfile({
      uid: firebaseUser.uid,
      fullName:
        extra?.fullName?.trim() ||
        firebaseUser.displayName?.trim() ||
        firebaseUser.email?.split('@')[0] ||
        'MediCare+ Patient',
      email: firebaseUser.email || '',
      phoneNumber: extra?.phoneNumber?.trim() || firebaseUser.phoneNumber || '',
      profileImage: firebaseUser.photoURL ?? null,
      dateOfBirth: null,
      gender: null,
    });
  },

  /**
   * Update editable fields of the authenticated patient's profile.
   * Explicitly preserves uid, email, and createdAt while updating updatedAt.
   */
  async updateProfile(uid: string, updates: UpdateProfileData): Promise<PatientProfile> {
    if (!uid) {
      throw new Error('User UID is required to update profile.');
    }

    const docRef = doc(db, USERS_COLLECTION, uid);

    // Whitelist only editable profile fields (never allow uid, email, createdAt, or password writes)
    const sanitizedUpdates: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };

    if (updates.fullName !== undefined) {
      const trimmedName = updates.fullName.trim();
      if (!trimmedName) {
        throw new Error('Full name cannot be empty.');
      }
      sanitizedUpdates.fullName = trimmedName;
    }
    if (updates.phoneNumber !== undefined) {
      sanitizedUpdates.phoneNumber = updates.phoneNumber.trim();
    }
    if (updates.profileImage !== undefined) {
      sanitizedUpdates.profileImage = updates.profileImage;
    }
    if (updates.dateOfBirth !== undefined) {
      sanitizedUpdates.dateOfBirth = updates.dateOfBirth ? updates.dateOfBirth.trim() : null;
    }
    if (updates.gender !== undefined) {
      sanitizedUpdates.gender = updates.gender;
    }
    if (updates.bloodGroup !== undefined) {
      sanitizedUpdates.bloodGroup = updates.bloodGroup;
    }
    if (updates.allergies !== undefined) {
      sanitizedUpdates.allergies = [...updates.allergies];
    }
    if (updates.chronicConditions !== undefined) {
      sanitizedUpdates.chronicConditions = [...updates.chronicConditions];
    }
    if (updates.city !== undefined) {
      sanitizedUpdates.city = updates.city.trim();
    }
    if (updates.district !== undefined) {
      sanitizedUpdates.district = updates.district.trim();
    }
    if (updates.province !== undefined) {
      sanitizedUpdates.province = updates.province.trim();
    }
    if (updates.emergencyContact !== undefined) {
      sanitizedUpdates.emergencyContact = updates.emergencyContact;
    }

    await updateDoc(docRef, sanitizedUpdates);

    const updatedSnap = await getDoc(docRef);
    if (!updatedSnap.exists()) {
      throw new Error('Patient profile not found after update.');
    }

    return mapDocToProfile(uid, updatedSnap.data());
  },
};

export default profileService;
