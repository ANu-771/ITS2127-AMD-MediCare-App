/**
 * Health Vitals and Biometric Records Zustand Store
 */

import { create } from 'zustand';
import { HealthRecord, VitalSummary } from '@/types/health';

interface HealthState {
  records: HealthRecord[];
  summaries: VitalSummary[];
  isLoading: boolean;
  error: string | null;

  // Actions
  setRecords: (records: HealthRecord[]) => void;
  setSummaries: (summaries: VitalSummary[]) => void;
  addRecord: (record: HealthRecord) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

export const useHealthStore = create<HealthState>((set) => ({
  records: [],
  summaries: [],
  isLoading: false,
  error: null,

  setRecords: (records) => set({ records, error: null }),
  setSummaries: (summaries) => set({ summaries, error: null }),
  addRecord: (record) => set((state) => ({ records: [record, ...state.records] })),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error, isLoading: false }),
  reset: () => set({ records: [], summaries: [], isLoading: false, error: null }),
}));

export default useHealthStore;
