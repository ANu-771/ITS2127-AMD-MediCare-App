/**
 * Medication and Dose Log Zustand Store
 */

import { create } from 'zustand';
import { Medicine, DoseLog } from '@/types/medication';

interface MedicationState {
  medicines: Medicine[];
  todayDoses: DoseLog[];
  isLoading: boolean;
  error: string | null;

  // Actions
  setMedicines: (medicines: Medicine[]) => void;
  setTodayDoses: (doses: DoseLog[]) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  updateDoseStatus: (doseId: string, status: DoseLog['status']) => void;
  reset: () => void;
}

export const useMedicationStore = create<MedicationState>((set) => ({
  medicines: [],
  todayDoses: [],
  isLoading: false,
  error: null,

  setMedicines: (medicines) => set({ medicines, error: null }),
  setTodayDoses: (todayDoses) => set({ todayDoses, error: null }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error, isLoading: false }),
  updateDoseStatus: (doseId, status) =>
    set((state) => ({
      todayDoses: state.todayDoses.map((dose) =>
        dose.id === doseId ? { ...dose, status } : dose
      ),
    })),
  reset: () => set({ medicines: [], todayDoses: [], isLoading: false, error: null }),
}));

export default useMedicationStore;
