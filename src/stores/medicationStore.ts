import { create } from 'zustand';
import { medicationService } from '@/services/medicationService';
import { doseLogService } from '@/services/doseLogService';
import type {
  CreateMedicineInput,
  DoseLog,
  Medicine,
  RecordDoseInput,
  UpdateMedicineInput,
} from '@/types/medication';

function mapFirestoreError(error: unknown): string {
  if (!error || typeof error !== 'object') {
    return 'An unexpected error occurred while syncing medication data.';
  }
  const err = error as { code?: string; message?: string };
  if (err.code === 'permission-denied') {
    return 'Permission denied. Please sign in again or verify Firestore security rules.';
  }
  if (err.code === 'unavailable') {
    return 'Network unavailable. Please check your internet connection and try again.';
  }
  return err.message || 'Unable to complete medication operation.';
}

interface MedicationState {
  medicines: Medicine[];
  doseLogs: DoseLog[];
  isLoading: boolean;
  isSubmitting: boolean;
  recordingDoseKey: string | null;
  error: string | null;
  loadMedicationData: (userId: string) => Promise<void>;
  addMedicine: (userId: string, input: CreateMedicineInput) => Promise<Medicine | null>;
  updateMedicine: (
    userId: string,
    medicineId: string,
    updates: UpdateMedicineInput
  ) => Promise<Medicine | null>;
  deleteMedicine: (userId: string, medicineId: string) => Promise<boolean>;
  recordDose: (
    userId: string,
    input: RecordDoseInput,
    slotKey: string
  ) => Promise<{ ok: boolean; errorMessage?: string }>;
  clearError: () => void;
  // Clear medication data when the user logs out
  reset: () => void;
}

export const useMedicationStore = create<MedicationState>((set, get) => ({
  medicines: [],
  doseLogs: [],
  isLoading: false,
  isSubmitting: false,
  recordingDoseKey: null,
  error: null,

  loadMedicationData: async (userId: string) => {
    if (!userId) return;
    set({ isLoading: true, error: null });
    try {
      const [medicines, doseLogs] = await Promise.all([
        medicationService.getMedicines(userId),
        doseLogService.getDoseHistory(userId),
      ]);
      set({
        medicines,
        doseLogs,
        isLoading: false,
        error: null,
      });
    } catch (err) {
      set({
        isLoading: false,
        error: mapFirestoreError(err),
      });
    }
  },

  addMedicine: async (userId: string, input: CreateMedicineInput) => {
    if (get().isSubmitting) return null;
    set({ isSubmitting: true, error: null });
    try {
      const created = await medicationService.addMedicine(userId, input);
      set((state) => ({
        medicines: [created, ...state.medicines],
        isSubmitting: false,
        error: null,
      }));
      return created;
    } catch (err) {
      set({
        isSubmitting: false,
        error: mapFirestoreError(err),
      });
      return null;
    }
  },

  updateMedicine: async (
    userId: string,
    medicineId: string,
    updates: UpdateMedicineInput
  ) => {
    if (get().isSubmitting) return null;
    set({ isSubmitting: true, error: null });
    try {
      const updated = await medicationService.updateMedicine(userId, medicineId, updates);
      set((state) => ({
        medicines: state.medicines.map((m) =>
          m.medicineId === medicineId ? updated : m
        ),
        isSubmitting: false,
        error: null,
      }));
      return updated;
    } catch (err) {
      set({
        isSubmitting: false,
        error: mapFirestoreError(err),
      });
      return null;
    }
  },

  deleteMedicine: async (userId: string, medicineId: string) => {
    if (get().isSubmitting) return false;
    set({ isSubmitting: true, error: null });
    try {
      await medicationService.deleteMedicine(userId, medicineId);
      set((state) => ({
        medicines: state.medicines.filter((m) => m.medicineId !== medicineId),
        doseLogs: state.doseLogs.filter((d) => d.medicineId !== medicineId),
        isSubmitting: false,
        error: null,
      }));
      return true;
    } catch (err) {
      set({
        isSubmitting: false,
        error: mapFirestoreError(err),
      });
      return false;
    }
  },

  recordDose: async (userId: string, input: RecordDoseInput, slotKey: string) => {
    if (get().recordingDoseKey) {
      return { ok: false, errorMessage: 'Another dose is currently being recorded.' };
    }
    set({ recordingDoseKey: slotKey, error: null });
    try {
      const createdLog = await doseLogService.recordDose(userId, input);
      set((state) => ({
        doseLogs: [createdLog, ...state.doseLogs],
        recordingDoseKey: null,
        error: null,
      }));
      return { ok: true };
    } catch (err) {
      const message = mapFirestoreError(err);
      set({
        recordingDoseKey: null,
        error: message,
      });
      return { ok: false, errorMessage: message };
    }
  },

  clearError: () => set({ error: null }),

  // Clear medication data when the user logs out
  reset: () =>
    set({
      medicines: [],
      doseLogs: [],
      isLoading: false,
      isSubmitting: false,
      recordingDoseKey: null,
      error: null,
    }),
}));

export default useMedicationStore;
