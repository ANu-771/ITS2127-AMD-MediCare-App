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

export interface PatientProfile {
  id: string; // Firebase Auth UID
  email: string;
  fullName: string;
  dateOfBirth?: string; // YYYY-MM-DD
  gender?: Gender;
  bloodGroup?: BloodGroup;
  phoneNumber?: string;
  allergies: string[] | readonly string[];
  chronicConditions: string[] | readonly string[];
  city?: string;
  district?: string;
  province?: string;
  emergencyContact?: EmergencyContact;
  profileImageUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface RegisterData extends AuthCredentials {
  fullName: string;
}
