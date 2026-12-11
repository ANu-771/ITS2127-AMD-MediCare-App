import { db } from '@/services/firebase/config';
import { findOverdueScheduledDoses } from '@/services/adherenceService';
import type { DoseLog, DoseStatus, Medicine, RecordDoseInput } from '@/types/medication';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
  type DocumentData,
} from 'firebase/firestore';

const DOSE_LOGS_COLLECTION = 'doseLogs';
const MEDICINES_COLLECTION = 'medicines';

// Coalesce concurrent missed-dose runs per user so overlapping loads share one pass
const activeReconcileByUser = new Map<string, Promise<DoseLog[]>>();

function isAlreadyExistsError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = (error as { code?: string }).code;
  return code === 'already-exists';
}

export class DuplicateDoseError extends Error {
  public readonly existingStatus: string;

  constructor(scheduledDateTime: string, existingStatus: string) {
    super(`This dose (${scheduledDateTime}) has already been recorded as ${existingStatus}.`);
    this.name = 'DuplicateDoseError';
    this.existingStatus = existingStatus;
  }
}

function serializeTimestamp(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return null;
}

// Build a unique dose ID per user, medicine, and scheduled slot
export function buildDeterministicDoseId(
  userId: string,
  medicineId: string,
  scheduledDateTime: string
): string {
  const safeSlot = scheduledDateTime.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${userId}__${medicineId}__${safeSlot}`;
}

function mapDocToDoseLog(docId: string, data: DocumentData): DoseLog {
  return {
    doseId: typeof data.doseId === 'string' && data.doseId ? data.doseId : docId,
    userId: typeof data.userId === 'string' ? data.userId : '',
    medicineId: typeof data.medicineId === 'string' ? data.medicineId : '',
    medicineName: typeof data.medicineName === 'string' ? data.medicineName : '',
    dosage: typeof data.dosage === 'string' ? data.dosage : '',
    status: (data.status as DoseStatus) || 'taken',
    scheduledDateTime: typeof data.scheduledDateTime === 'string' ? data.scheduledDateTime : '',
    recordedAt: serializeTimestamp(data.recordedAt),
    notes: typeof data.notes === 'string' ? data.notes : undefined,
  };
}

export const doseLogService = {
  // Get all dose history for the current user
  async getDoseHistory(userId: string): Promise<DoseLog[]> {
    if (!userId) {
      throw new Error('Authenticated user ID is required to load dose history.');
    }

    const q = query(
      collection(db, DOSE_LOGS_COLLECTION),
      where('userId', '==', userId)
    );
    const snapshot = await getDocs(q);

    const logs = snapshot.docs.map((docSnap) =>
      mapDocToDoseLog(docSnap.id, docSnap.data())
    );

    return logs.sort((a, b) => {
      const timeA = a.recordedAt
        ? new Date(a.recordedAt).getTime()
        : new Date(a.scheduledDateTime).getTime() || 0;
      const timeB = b.recordedAt
        ? new Date(b.recordedAt).getTime()
        : new Date(b.scheduledDateTime).getTime() || 0;
      return timeB - timeA;
    });
  },

  async getDoseHistoryByMedicine(userId: string, medicineId: string): Promise<DoseLog[]> {
    const allLogs = await this.getDoseHistory(userId);
    return allLogs.filter((log) => log.medicineId === medicineId);
  },

  // Record a taken or skipped dose inside a transaction to prevent duplicates
  async recordDose(userId: string, input: RecordDoseInput): Promise<DoseLog> {
    if (!userId) {
      throw new Error('You must be signed in to record a dose.');
    }
    if (!input.medicineId || !input.scheduledDateTime.trim()) {
      throw new Error('Medicine ID and scheduled date/time are required.');
    }

    const scheduledDateTime = input.scheduledDateTime.trim();
    const doseId = buildDeterministicDoseId(userId, input.medicineId, scheduledDateTime);
    const doseRef = doc(db, DOSE_LOGS_COLLECTION, doseId);
    const medRef = doc(db, MEDICINES_COLLECTION, input.medicineId);

    const trimmedNotes = input.notes?.trim();

    await runTransaction(db, async (transaction) => {
      let isRecoveringMissed = false;

      const medSnap = await transaction.get(medRef);
      if (!medSnap.exists()) {
        throw new Error('Cannot record dose: medicine not found.');
      }
      if (medSnap.data().userId !== userId) {
        throw new Error('Permission denied: you cannot record doses for another patient.');
      }

      const existingDoseSnap = await transaction.get(doseRef);
      if (existingDoseSnap.exists()) {
        const existingStatus = existingDoseSnap.data().status || 'recorded';
        // Allow updating an auto-missed record when the patient marks Taken or Skipped
        const canUpdateMissed =
          existingStatus === 'missed' &&
          (input.status === 'taken' || input.status === 'skipped');

        if (!canUpdateMissed) {
          throw new DuplicateDoseError(scheduledDateTime, existingStatus);
        }
        isRecoveringMissed = true;
      }

      if (isRecoveringMissed) {
        const updatePayload: Record<string, unknown> = {
          status: input.status,
          recordedAt: serverTimestamp(),
        };
        if (trimmedNotes) {
          updatePayload.notes = trimmedNotes;
        }
        transaction.update(doseRef, updatePayload);
        return;
      }

      const payload: Record<string, unknown> = {
        doseId,
        userId,
        medicineId: input.medicineId,
        medicineName: input.medicineName.trim() || medSnap.data().medicineName,
        dosage: input.dosage.trim() || medSnap.data().dosage,
        status: input.status,
        scheduledDateTime,
        recordedAt: serverTimestamp(),
      };

      if (trimmedNotes) {
        payload.notes = trimmedNotes;
      }

      transaction.set(doseRef, payload);
    });

    const savedSnap = await getDoc(doseRef);
    if (savedSnap.exists()) {
      return mapDocToDoseLog(doseId, savedSnap.data());
    }

    return {
      doseId,
      userId,
      medicineId: input.medicineId,
      medicineName: input.medicineName.trim(),
      dosage: input.dosage.trim(),
      status: input.status,
      scheduledDateTime,
      recordedAt: new Date().toISOString(),
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
    };
  },

  // Record a missed dose only if no dose log already exists (atomic reads before write)
  async recordMissedDoseIfAbsent(
    userId: string,
    input: {
      medicineId: string;
      medicineName: string;
      dosage: string;
      scheduledDateTime: string;
    }
  ): Promise<DoseLog | null> {
    if (!userId || !input.medicineId || !input.scheduledDateTime.trim()) {
      return null;
    }

    const scheduledDateTime = input.scheduledDateTime.trim();
    const doseId = buildDeterministicDoseId(userId, input.medicineId, scheduledDateTime);
    const doseRef = doc(db, DOSE_LOGS_COLLECTION, doseId);
    const medRef = doc(db, MEDICINES_COLLECTION, input.medicineId);

    let createdInTx = false;

    try {
      await runTransaction(db, async (transaction) => {
        createdInTx = false;
        // Perform all reads before any write inside the transaction
        const [medSnap, existingDoseSnap] = await Promise.all([
          transaction.get(medRef),
          transaction.get(doseRef),
        ]);

        if (!medSnap.exists() || medSnap.data().userId !== userId) {
          return;
        }
        if (existingDoseSnap.exists()) {
          return;
        }

        createdInTx = true;
        transaction.set(doseRef, {
          doseId,
          userId,
          medicineId: input.medicineId,
          medicineName: input.medicineName.trim() || medSnap.data().medicineName,
          dosage: input.dosage.trim() || medSnap.data().dosage,
          status: 'missed',
          scheduledDateTime,
          recordedAt: serverTimestamp(),
        });
      });
    } catch (err) {
      // Treat already-exists or duplicate errors as already processed without failing
      if (err instanceof DuplicateDoseError || isAlreadyExistsError(err)) {
        return null;
      }
      throw err;
    }

    if (!createdInTx) {
      return null;
    }

    const savedSnap = await getDoc(doseRef);
    if (savedSnap.exists()) {
      return mapDocToDoseLog(doseId, savedSnap.data());
    }

    return {
      doseId,
      userId,
      medicineId: input.medicineId,
      medicineName: input.medicineName.trim(),
      dosage: input.dosage.trim(),
      status: 'missed',
      scheduledDateTime,
      recordedAt: new Date().toISOString(),
    };
  },

  // Create missed records for overdue scheduled doses without overwriting Taken or Skipped
  async reconcileMissedDoses(
    userId: string,
    medicines: Medicine[],
    existingLogs: DoseLog[],
    now: Date = new Date()
  ): Promise<DoseLog[]> {
    if (!userId || medicines.length === 0) return [];

    const existingPromise = activeReconcileByUser.get(userId);
    if (existingPromise) {
      return existingPromise;
    }

    const runPromise = (async () => {
      const overdueSlots = findOverdueScheduledDoses(medicines, existingLogs, now);
      if (overdueSlots.length === 0) return [];

      // Check fresh server/query logs so stale caller state never triggers duplicate writes
      const freshLogs = await this.getDoseHistory(userId);
      const existingKeys = new Set(
        freshLogs.map((log) => `${log.medicineId}__${log.scheduledDateTime}`)
      );

      const newlyRecorded: DoseLog[] = [];

      for (const slot of overdueSlots) {
        const slotKey = `${slot.medicineId}__${slot.scheduledDateTime}`;
        if (existingKeys.has(slotKey)) continue;

        const created = await this.recordMissedDoseIfAbsent(userId, {
          medicineId: slot.medicineId,
          medicineName: slot.medicineName,
          dosage: slot.dosage,
          scheduledDateTime: slot.scheduledDateTime,
        });
        if (created) {
          existingKeys.add(slotKey);
          newlyRecorded.push(created);
        }
      }

      return newlyRecorded;
    })();

    activeReconcileByUser.set(userId, runPromise);
    try {
      return await runPromise;
    } finally {
      if (activeReconcileByUser.get(userId) === runPromise) {
        activeReconcileByUser.delete(userId);
      }
    }
  },
};

export default doseLogService;
