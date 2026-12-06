import { create } from 'zustand';
import { healthService } from '@/services/healthService';
import { filterHealthRecords } from '@/services/healthAnalyticsService';
import type {
  CreateHealthRecordInput,
  HealthRangeFilter,
  HealthRecord,
  HealthRecordType,
  UpdateHealthRecordInput,
} from '@/types/health';

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object') {
    const code = (err as { code?: string }).code;
    if (code === 'permission-denied') {
      return 'Permission denied while accessing your health records.';
    }
    if (code === 'unavailable') {
      return 'Network unavailable. Please check your connection and try again.';
    }
    const msg = (err as { message?: string }).message;
    if (msg) return msg;
  }
  return fallback;
}

interface HealthState {
  records: HealthRecord[];
  activeUserId: string | null;
  selectedCategory: HealthRecordType;
  historyCategoryFilter: HealthRecordType | 'all';
  chartRange: HealthRangeFilter;
  historyRange: HealthRangeFilter;
  isLoading: boolean;
  isSubmitting: boolean;
  error: string | null;

  loadHealthRecords: (userId: string) => Promise<void>;
  refreshHealthRecords: (userId: string) => Promise<void>;
  addHealthRecord: (
    userId: string,
    input: CreateHealthRecordInput
  ) => Promise<HealthRecord | null>;
  updateHealthRecord: (
    userId: string,
    recordId: string,
    updates: UpdateHealthRecordInput
  ) => Promise<HealthRecord | null>;
  deleteHealthRecord: (userId: string, recordId: string) => Promise<boolean>;
  getFilteredRecords: (options?: {
    type?: HealthRecordType | 'all';
    range?: HealthRangeFilter;
    dateFilter?: string;
    searchQuery?: string;
  }) => HealthRecord[];
  setSelectedCategory: (category: HealthRecordType) => void;
  setHistoryCategoryFilter: (category: HealthRecordType | 'all') => void;
  setChartRange: (range: HealthRangeFilter) => void;
  setHistoryRange: (range: HealthRangeFilter) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  records: [] as HealthRecord[],
  activeUserId: null as string | null,
  selectedCategory: 'blood_pressure' as HealthRecordType,
  historyCategoryFilter: 'all' as HealthRecordType | 'all',
  chartRange: '30d' as HealthRangeFilter,
  historyRange: 'all' as HealthRangeFilter,
  isLoading: false,
  isSubmitting: false,
  error: null as string | null,
};

export const useHealthStore = create<HealthState>((set, get) => ({
  ...initialState,

  // Load all health records for the signed-in patient
  loadHealthRecords: async (userId: string) => {
    if (!userId) return;

    const isAccountSwitch =
      get().activeUserId !== null && get().activeUserId !== userId;

    set({
      isLoading: true,
      error: null,
      activeUserId: userId,
      ...(isAccountSwitch ? { records: [] } : {}),
    });

    try {
      const records = await healthService.getHealthRecords(userId);
      if (get().activeUserId !== userId) return;
      set({ records, isLoading: false, error: null });
    } catch (err) {
      if (get().activeUserId !== userId) return;
      set({
        isLoading: false,
        error: extractErrorMessage(err, 'Failed to load health records.'),
      });
    }
  },

  refreshHealthRecords: async (userId: string) => {
    await get().loadHealthRecords(userId);
  },

  // Create and prepend/sort a new health record
  addHealthRecord: async (userId: string, input: CreateHealthRecordInput) => {
    if (!userId || get().isSubmitting) return null;
    set({ isSubmitting: true, error: null });

    try {
      const created = await healthService.addHealthRecord(userId, input);
      set((state) => ({
        records: [created, ...state.records].sort(
          (a, b) => Date.parse(b.recordedAt) - Date.parse(a.recordedAt)
        ),
        isSubmitting: false,
        error: null,
      }));
      return created;
    } catch (err) {
      set({
        isSubmitting: false,
        error: extractErrorMessage(err, 'Failed to save health record.'),
      });
      return null;
    }
  },

  // Update an existing health record and keep records sorted by measurement date
  updateHealthRecord: async (
    userId: string,
    recordId: string,
    updates: UpdateHealthRecordInput
  ) => {
    if (!userId || !recordId || get().isSubmitting) return null;
    set({ isSubmitting: true, error: null });

    try {
      const updated = await healthService.updateHealthRecord(
        userId,
        recordId,
        updates
      );
      set((state) => ({
        records: state.records
          .map((rec) => (rec.recordId === recordId ? updated : rec))
          .sort((a, b) => Date.parse(b.recordedAt) - Date.parse(a.recordedAt)),
        isSubmitting: false,
        error: null,
      }));
      return updated;
    } catch (err) {
      set({
        isSubmitting: false,
        error: extractErrorMessage(err, 'Failed to update health record.'),
      });
      return null;
    }
  },

  // Remove a health record from Firestore and local state
  deleteHealthRecord: async (userId: string, recordId: string) => {
    if (!userId || !recordId || get().isSubmitting) return false;
    set({ isSubmitting: true, error: null });

    try {
      await healthService.deleteHealthRecord(userId, recordId);
      set((state) => ({
        records: state.records.filter((rec) => rec.recordId !== recordId),
        isSubmitting: false,
        error: null,
      }));
      return true;
    } catch (err) {
      set({
        isSubmitting: false,
        error: extractErrorMessage(err, 'Failed to delete health record.'),
      });
      return false;
    }
  },

  getFilteredRecords: (options) => {
    const state = get();
    return filterHealthRecords(state.records, {
      type: options?.type ?? state.historyCategoryFilter,
      range: options?.range ?? state.historyRange,
      dateFilter: options?.dateFilter,
      searchQuery: options?.searchQuery,
    });
  },

  setSelectedCategory: (selectedCategory) => set({ selectedCategory }),
  setHistoryCategoryFilter: (historyCategoryFilter) => set({ historyCategoryFilter }),
  setChartRange: (chartRange) => set({ chartRange }),
  setHistoryRange: (historyRange) => set({ historyRange }),
  clearError: () => set({ error: null }),
  reset: () => set({ ...initialState }),
}));

export default useHealthStore;
