/**
 * Medication, Dose Logging, and Adherence Type Definitions
 */

export type MedicineCategory =
  | 'tablet'
  | 'capsule'
  | 'syrup'
  | 'injection'
  | 'drops'
  | 'inhaler'
  | 'topical'
  | 'other';

export type DosageUnit = 'mg' | 'ml' | 'pills' | 'drops' | 'puffs' | 'units' | 'mcg';

export type IntakeFrequency =
  | 'once_daily'
  | 'twice_daily'
  | 'thrice_daily'
  | 'four_times_daily'
  | 'as_needed'
  | 'custom';

export type FoodInstruction = 'before_meal' | 'after_meal' | 'with_meal' | 'anytime';

export type DoseStatus = 'taken' | 'skipped' | 'missed' | 'pending';

export interface Medicine {
  id: string;
  userId: string;
  name: string;
  genericName?: string;
  category: MedicineCategory;
  dosage: string;
  unit: DosageUnit;
  frequency: IntakeFrequency;
  scheduledTimes: string[]; // ['08:00', '20:00']
  foodInstruction: FoodInstruction;
  startDate: string; // YYYY-MM-DD
  endDate?: string | null; // YYYY-MM-DD or null for continuous
  totalQuantity: number;
  currentStock: number;
  refillThreshold: number;
  refillReminderEnabled: boolean;
  prescriptionImageUrl?: string | null;
  prescribedBy?: string;
  instructions?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface DoseLog {
  id: string;
  userId: string;
  medicineId: string;
  medicineName: string;
  dosage: string;
  unit: DosageUnit;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  status: DoseStatus;
  takenAt?: string | null;
  notes?: string;
  createdAt?: string;
}

export interface DailyAdherence {
  date: string; // YYYY-MM-DD
  totalDoses: number;
  takenDoses: number;
  skippedDoses: number;
  missedDoses: number;
  percentage: number;
}
