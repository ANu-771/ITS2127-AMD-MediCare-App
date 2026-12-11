import { create } from 'zustand';
import { medicationService } from '@/services/medicationService';
import { doseLogService } from '@/services/doseLogService';
import { notificationService } from '@/services/notificationService';
import type {
  CreateMedicineInput,
  DoseLog,
  Medicine,
  RecordDoseInput,
  UpdateMedicineInput,
} from '@/types/medication';

const LOAD_COOLDOWN_MS = 30000;
const FOREGROUND_COOLDOWN_MS = 15000;

// Track active async loads outside state so concurrent callers reuse one request
let activeLoadForUser: { userId: string; promise: Promise<void> } | null = null;
let lastLoadTimestamp = 0;
let lastForegroundSyncTimestamp = 0;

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

function sortDoseLogsNewestFirst(logs: DoseLog[]): DoseLog[] {
  return [...logs].sort((a, b) => {
    const timeA = a.recordedAt
      ? new Date(a.recordedAt).getTime()
      : new Date(a.scheduledDateTime).getTime() || 0;
    const timeB = b.recordedAt
      ? new Date(b.recordedAt).getTime()
      : new Date(b.scheduledDateTime).getTime() || 0;
    return timeB - timeA;
  });
}

// Keep user-recorded actions (taken/skipped) over auto-missed or older copies
function pickPreferredDoseLog(a: DoseLog, b: DoseLog): DoseLog {
  const rank = (s: DoseLog['status']) => (s === 'taken' || s === 'skipped' ? 2 : 1);
  const rankA = rank(a.status);
  const rankB = rank(b.status);
  if (rankB !== rankA) {
    return rankB > rankA ? b : a;
  }
  const timeA = a.recordedAt ? new Date(a.recordedAt).getTime() || 0 : 0;
  const timeB = b.recordedAt ? new Date(b.recordedAt).getTime() || 0 : 0;
  return timeB >= timeA ? b : a;
}

// Merge and deduplicate dose logs by doseId
function mergeDoseLogsById(baseLogs: DoseLog[], incomingLogs: DoseLog[]): DoseLog[] {
  const byId = new Map<string, DoseLog>();
  for (const log of baseLogs) {
    byId.set(log.doseId, log);
  }
  for (const log of incomingLogs) {
    const existing = byId.get(log.doseId);
    byId.set(log.doseId, existing ? pickPreferredDoseLog(existing, log) : log);
  }
  return sortDoseLogsNewestFirst(Array.from(byId.values()));
}

interface MedicationState {
  medicines: Medicine[];
  doseLogs: DoseLog[];
  activeUserId: string | null;
  isLoading: boolean;
  isSubmitting: boolean;
  isReconciling: boolean;
  recordingDoseKey: string | null;
  reminderPermissionGranted: boolean | null;
  pendingNotificationMedicineId: string | null;
  error: string | null;

  loadMedicationData: (userId: string, force?: boolean) => Promise<void>;
  syncOnForeground: (userId: string) => Promise<void>;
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
  requestNotificationPermission: () => Promise<boolean>;
  setPendingNotificationMedicineId: (medicineId: string | null) => void;
  clearError: () => void;
  // Clear medication data and scheduled reminders when the user logs out
  reset: () => void;
}

export const useMedicationStore = create<MedicationState>((set, get) => ({
  medicines: [],
  doseLogs: [],
  activeUserId: null,
  isLoading: false,
  isSubmitting: false,
  isReconciling: false,
  recordingDoseKey: null,
  reminderPermissionGranted: null,
  pendingNotificationMedicineId: null,
  error: null,

  loadMedicationData: async (userId: string, force: boolean = false) => {
    if (!userId) return;

    const isAccountSwitch =
      get().activeUserId !== null && get().activeUserId !== userId;

    // Reuse an already running load for the same user to avoid duplicate Firestore scans
    if (!isAccountSwitch && activeLoadForUser?.userId === userId) {
      return activeLoadForUser.promise;
    }

    // Skip redundant reloads right after switching tabs unless forced
    const nowMs = Date.now();
    if (
      !force &&
      !isAccountSwitch &&
      get().activeUserId === userId &&
      nowMs - lastLoadTimestamp < LOAD_COOLDOWN_MS
    ) {
      return;
    }

    set({
      isLoading: true,
      error: null,
      activeUserId: userId,
      ...(isAccountSwitch ? { medicines: [], doseLogs: [] } : {}),
    });

    const loadPromise = (async () => {
      try {
        const [medicines, initialLogs] = await Promise.all([
          medicationService.getMedicines(userId),
          doseLogService.getDoseHistory(userId),
        ]);
        if (get().activeUserId !== userId) return;

        // Check for overdue scheduled doses without overwriting existing records
        let mergedLogs = initialLogs;
        try {
          const newlyMissed = await doseLogService.reconcileMissedDoses(
            userId,
            medicines,
            initialLogs
          );
          if (get().activeUserId !== userId) return;
          if (newlyMissed.length > 0) {
            mergedLogs = sortDoseLogsNewestFirst([...newlyMissed, ...initialLogs]);
          }
        } catch {
          // Keep fetched logs if offline missed-dose sync fails
        }

        const syncResult = await notificationService.syncAllMedicineReminders(
          medicines,
          false
        );
        if (get().activeUserId !== userId) return;

        lastLoadTimestamp = Date.now();
        lastForegroundSyncTimestamp = lastLoadTimestamp;

        // Merge with latest in-store logs so concurrent Taken/Skipped actions aren't overwritten
        const validMedIds = new Set(medicines.map((m) => m.medicineId));
        set((state) => {
          const currentActiveLogs = state.doseLogs.filter((l) =>
            validMedIds.has(l.medicineId)
          );
          return {
            medicines,
            doseLogs: mergeDoseLogsById(mergedLogs, currentActiveLogs),
            reminderPermissionGranted: syncResult.permissionGranted,
            isLoading: false,
            error: null,
          };
        });
      } catch (err) {
        if (get().activeUserId !== userId) return;
        set({
          isLoading: false,
          error: mapFirestoreError(err),
        });
      }
    })();

    activeLoadForUser = { userId, promise: loadPromise };
    try {
      await loadPromise;
    } finally {
      if (activeLoadForUser?.promise === loadPromise) {
        activeLoadForUser = null;
      }
    }
  },

  // Refresh overdue missed doses and 7-day reminders when returning to foreground
  syncOnForeground: async (userId: string) => {
    if (
      !userId ||
      get().isReconciling ||
      get().isLoading ||
      activeLoadForUser?.userId === userId
    ) {
      return;
    }

    const nowMs = Date.now();
    if (
      get().activeUserId === userId &&
      nowMs - lastForegroundSyncTimestamp < FOREGROUND_COOLDOWN_MS
    ) {
      return;
    }

    set({ isReconciling: true, activeUserId: userId });
    try {
      const medicines =
        get().medicines.length > 0
          ? get().medicines
          : await medicationService.getMedicines(userId);
      if (get().activeUserId !== userId) return;
      const currentLogs =
        get().doseLogs.length > 0
          ? get().doseLogs
          : await doseLogService.getDoseHistory(userId);
      if (get().activeUserId !== userId) return;

      const newlyMissed = await doseLogService.reconcileMissedDoses(
        userId,
        medicines,
        currentLogs
      );
      if (get().activeUserId !== userId) return;

      const syncResult = await notificationService.syncAllMedicineReminders(
        medicines,
        false
      );
      if (get().activeUserId !== userId) return;

      lastForegroundSyncTimestamp = Date.now();

      set((state) => ({
        medicines,
        doseLogs:
          newlyMissed.length > 0
            ? mergeDoseLogsById(state.doseLogs, newlyMissed)
            : state.doseLogs,
        reminderPermissionGranted: syncResult.permissionGranted,
        isReconciling: false,
      }));
    } catch {
      if (get().activeUserId !== userId) return;
      set({ isReconciling: false });
    }
  },

  addMedicine: async (userId: string, input: CreateMedicineInput) => {
    if (get().isSubmitting) return null;
    set({ isSubmitting: true, error: null });
    try {
      const created = await medicationService.addMedicine(userId, input);
      const schedResult = await notificationService.scheduleMedicineReminders(
        created,
        created.remindersEnabled
      );
      set((state) => ({
        medicines: [created, ...state.medicines],
        reminderPermissionGranted: created.remindersEnabled
          ? schedResult.permissionGranted
          : state.reminderPermissionGranted,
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
      // Cancel old reminders and reschedule based on the updated medicine state
      const schedResult = await notificationService.scheduleMedicineReminders(
        updated,
        updated.isActive && updated.remindersEnabled
      );
      set((state) => ({
        medicines: state.medicines.map((m) =>
          m.medicineId === medicineId ? updated : m
        ),
        reminderPermissionGranted:
          updated.isActive && updated.remindersEnabled
            ? schedResult.permissionGranted
            : state.reminderPermissionGranted,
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
      await notificationService.cancelMedicineReminders(medicineId);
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
        doseLogs: mergeDoseLogsById(state.doseLogs, [createdLog]),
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

  requestNotificationPermission: async () => {
    const granted = await notificationService.ensurePermissions(true);
    if (granted) {
      await notificationService.syncAllMedicineReminders(get().medicines, false);
    }
    set({ reminderPermissionGranted: granted });
    return granted;
  },

  setPendingNotificationMedicineId: (medicineId: string | null) =>
    set({ pendingNotificationMedicineId: medicineId }),

  clearError: () => set({ error: null }),

  reset: () => {
    activeLoadForUser = null;
    lastLoadTimestamp = 0;
    lastForegroundSyncTimestamp = 0;
    notificationService.cancelAllReminders().catch(() => {});
    set({
      medicines: [],
      doseLogs: [],
      activeUserId: null,
      isLoading: false,
      isSubmitting: false,
      isReconciling: false,
      recordingDoseKey: null,
      reminderPermissionGranted: null,
      pendingNotificationMedicineId: null,
      error: null,
    });
  },
}));

export default useMedicationStore;
