/**
 * Authentication and Patient Profile Type Definitions
 */

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
export type Gender = 'male' | 'female' | 'other' | 'prefer_not_to_say';

export interface EmergencyContact {
  name: string;
  relationship: string;
  phoneNumber: string;
}

/**
 * Firestore Patient Profile stored at users/{uid}
 */
export interface PatientProfile {
  uid: string; // Firebase Auth UID (matches document ID)
  fullName: string;
  email: string;
  phoneNumber: string;
  profileImage: string | null;
  dateOfBirth: string | null; // DD/MM/YYYY
  gender: Gender | null;
  bloodGroup?: BloodGroup | null;
  allergies?: string[] | readonly string[];
  chronicConditions?: string[] | readonly string[];
  city?: string;
  district?: string;
  province?: string;
  emergencyContact?: EmergencyContact | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface AuthUserSummary {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  providerIds: string[];
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface RegisterData extends AuthCredentials {
  fullName: string;
  phoneNumber: string;
}

export interface CreateProfileInput {
  uid: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  profileImage?: string | null;
  dateOfBirth?: string | null;
  gender?: Gender | null;
}

export type UpdateProfileData = Partial<
  Omit<PatientProfile, 'uid' | 'email' | 'createdAt' | 'updatedAt'>
>;
