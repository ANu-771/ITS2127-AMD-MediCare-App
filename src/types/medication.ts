export type MedicineType = 'Tablet' | 'Capsule' | 'Syrup' | 'Injection' | 'Other';

export type IntakeFrequency =
  | 'Once Daily'
  | 'Twice Daily'
  | 'Three Times Daily'
  | 'Four Times Daily'
  | 'As Needed';

export type DoseStatus = 'taken' | 'skipped' | 'missed';

export type MedicineFilterStatus = 'active' | 'inactive' | 'all';

export const MEDICINE_TYPES: MedicineType[] = [
  'Tablet',
  'Capsule',
  'Syrup',
  'Injection',
  'Other',
];

export const INTAKE_FREQUENCIES: {
  value: IntakeFrequency;
  defaultTimes: string[];
  helper: string;
}[] = [
  { value: 'Once Daily', defaultTimes: ['08:00'], helper: '1 dose/day (08:00)' },
  {
    value: 'Twice Daily',
    defaultTimes: ['08:00', '20:00'],
    helper: '2 doses/day (08:00, 20:00)',
  },
  {
    value: 'Three Times Daily',
    defaultTimes: ['08:00', '14:00', '20:00'],
    helper: '3 doses/day (08:00, 14:00, 20:00)',
  },
  {
    value: 'Four Times Daily',
    defaultTimes: ['08:00', '12:00', '16:00', '20:00'],
    helper: '4 doses/day (08:00, 12:00, 16:00, 20:00)',
  },
  { value: 'As Needed', defaultTimes: [], helper: 'PRN — record when taken' },
];

export const COMMON_INSTRUCTIONS: string[] = [
  'After Meal',
  'Before Meal',
  'With Meal',
  'Before Sleep',
  'Anytime',
];

export interface Medicine {
  medicineId: string;
  userId: string;
  medicineName: string;
  medicineType: MedicineType;
  dosage: string;
  instructions: string;
  frequency: IntakeFrequency;
  scheduledTimes: string[]; // e.g. ['08:00', '20:00']
  startDate: string; // YYYY-MM-DD
  endDate: string | null; // YYYY-MM-DD or null for ongoing
  notes: string;
  isActive: boolean;
  remindersEnabled: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface CreateMedicineInput {
  medicineName: string;
  medicineType: MedicineType;
  dosage: string;
  instructions: string;
  frequency: IntakeFrequency;
  scheduledTimes?: string[];
  startDate: string;
  endDate?: string | null;
  notes?: string;
  isActive?: boolean;
  remindersEnabled?: boolean;
}

export type UpdateMedicineInput = Partial<CreateMedicineInput>;

export interface DoseLog {
  doseId: string;
  userId: string;
  medicineId: string;
  medicineName: string;
  dosage: string;
  status: DoseStatus;
  scheduledDateTime: string; // YYYY-MM-DDTHH:mm
  recordedAt: string | null;
  notes?: string;
}

export interface RecordDoseInput {
  medicineId: string;
  medicineName: string;
  dosage: string;
  status: DoseStatus;
  scheduledDateTime: string; // YYYY-MM-DDTHH:mm
  notes?: string;
}

export type AdherenceRating = 'good' | 'partial' | 'poor' | 'none';

export interface DailyAdherence {
  date: string;
  totalDoses: number;
  takenDoses: number;
  skippedDoses: number;
  missedDoses: number;
  percentage: number | null;
  rating: AdherenceRating;
  logs: DoseLog[];
}
