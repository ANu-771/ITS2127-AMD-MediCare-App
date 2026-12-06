import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import {
  INTAKE_FREQUENCIES,
  type CreateMedicineInput,
  type IntakeFrequency,
  type Medicine,
  type MedicineType,
  type UpdateMedicineInput,
} from '@/types/medication';

const MEDICINES_COLLECTION = 'medicines';
const DOSE_LOGS_COLLECTION = 'doseLogs';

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

export function getDefaultTimesForFrequency(frequency: IntakeFrequency): string[] {
  const match = INTAKE_FREQUENCIES.find((item) => item.value === frequency);
  return match ? [...match.defaultTimes] : [];
}

function mapDocToMedicine(docId: string, data: DocumentData): Medicine {
  const frequency = (data.frequency as IntakeFrequency) || 'Once Daily';
  const scheduledTimes = Array.isArray(data.scheduledTimes)
    ? data.scheduledTimes.filter((t): t is string => typeof t === 'string')
    : getDefaultTimesForFrequency(frequency);

  return {
    medicineId: typeof data.medicineId === 'string' && data.medicineId ? data.medicineId : docId,
    userId: typeof data.userId === 'string' ? data.userId : '',
    medicineName: typeof data.medicineName === 'string' ? data.medicineName : '',
    medicineType: (data.medicineType as MedicineType) || 'Tablet',
    dosage: typeof data.dosage === 'string' ? data.dosage : '',
    instructions: typeof data.instructions === 'string' ? data.instructions : '',
    frequency,
    scheduledTimes,
    startDate: typeof data.startDate === 'string' ? data.startDate : '',
    endDate: typeof data.endDate === 'string' && data.endDate ? data.endDate : null,
    notes: typeof data.notes === 'string' ? data.notes : '',
    isActive: typeof data.isActive === 'boolean' ? data.isActive : true,
    remindersEnabled:
      typeof data.remindersEnabled === 'boolean' ? data.remindersEnabled : true,
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

export const medicationValidation = {
  validateMedicineForm(input: {
    medicineName: string;
    dosage: string;
    startDate: string;
    endDate?: string | null;
  }): Record<string, string> {
    const errors: Record<string, string> = {};

    if (!input.medicineName.trim()) {
      errors.medicineName = 'Medicine name is required.';
    }
    if (!input.dosage.trim()) {
      errors.dosage = 'Dosage is required (e.g. 500 mg, 5 ml).';
    }
    if (!input.startDate.trim()) {
      errors.startDate = 'Start date is required (YYYY-MM-DD).';
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(input.startDate.trim())) {
      errors.startDate = 'Use YYYY-MM-DD format (e.g. 2026-12-06).';
    }

    if (input.endDate && input.endDate.trim()) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(input.endDate.trim())) {
        errors.endDate = 'Use YYYY-MM-DD format (e.g. 2026-12-20).';
      } else if (
        /^\d{4}-\d{2}-\d{2}$/.test(input.startDate.trim()) &&
        input.endDate.trim() < input.startDate.trim()
      ) {
        errors.endDate = 'End date cannot be earlier than start date.';
      }
    }

    return errors;
  },
};

export const medicationService = {
  // Get medicines for the current user
  async getMedicines(userId: string): Promise<Medicine[]> {
    if (!userId) {
      throw new Error('Authenticated user ID is required to load medicines.');
    }

    const q = query(
      collection(db, MEDICINES_COLLECTION),
      where('userId', '==', userId)
    );
    const snapshot = await getDocs(q);

    const list = snapshot.docs.map((docSnap) =>
      mapDocToMedicine(docSnap.id, docSnap.data())
    );

    // Sort newest first in JS to avoid extra Firestore composite indexes
    return list.sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    });
  },

  async getMedicineById(userId: string, medicineId: string): Promise<Medicine | null> {
    if (!userId || !medicineId) {
      throw new Error('User ID and Medicine ID are required.');
    }

    const docRef = doc(db, MEDICINES_COLLECTION, medicineId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      return null;
    }

    const medicine = mapDocToMedicine(snap.id, snap.data());
    if (medicine.userId !== userId) {
      throw new Error('You do not have permission to access this medicine.');
    }
    return medicine;
  },

  // Save a new medicine in Firestore
  async addMedicine(userId: string, input: CreateMedicineInput): Promise<Medicine> {
    if (!userId) {
      throw new Error('You must be signed in to add a medicine.');
    }

    const docRef = doc(collection(db, MEDICINES_COLLECTION));
    const medicineId = docRef.id;
    const scheduledTimes =
      input.scheduledTimes && input.scheduledTimes.length > 0
        ? input.scheduledTimes
        : getDefaultTimesForFrequency(input.frequency);

    const payload = {
      medicineId,
      userId,
      medicineName: input.medicineName.trim(),
      medicineType: input.medicineType,
      dosage: input.dosage.trim(),
      instructions: (input.instructions || '').trim(),
      frequency: input.frequency,
      scheduledTimes,
      startDate: input.startDate.trim(),
      endDate: input.endDate && input.endDate.trim() ? input.endDate.trim() : null,
      notes: (input.notes || '').trim(),
      isActive: input.isActive !== undefined ? input.isActive : true,
      remindersEnabled:
        input.remindersEnabled !== undefined ? input.remindersEnabled : true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(docRef, payload);

    const createdSnap = await getDoc(docRef);
    if (createdSnap.exists()) {
      return mapDocToMedicine(medicineId, createdSnap.data());
    }

    const nowIso = new Date().toISOString();
    return {
      ...payload,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  },

  // Update medicine details (keeps medicineId, userId, and createdAt unchanged)
  async updateMedicine(
    userId: string,
    medicineId: string,
    updates: UpdateMedicineInput
  ): Promise<Medicine> {
    if (!userId || !medicineId) {
      throw new Error('User ID and Medicine ID are required to update.');
    }

    const docRef = doc(db, MEDICINES_COLLECTION, medicineId);
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      throw new Error('Medicine record no longer exists.');
    }
    if (existingSnap.data().userId !== userId) {
      throw new Error('Permission denied: you can only edit your own medicines.');
    }

    const sanitizedUpdates: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };

    if (updates.medicineName !== undefined) {
      sanitizedUpdates.medicineName = updates.medicineName.trim();
    }
    if (updates.medicineType !== undefined) {
      sanitizedUpdates.medicineType = updates.medicineType;
    }
    if (updates.dosage !== undefined) {
      sanitizedUpdates.dosage = updates.dosage.trim();
    }
    if (updates.instructions !== undefined) {
      sanitizedUpdates.instructions = updates.instructions.trim();
    }
    if (updates.frequency !== undefined) {
      sanitizedUpdates.frequency = updates.frequency;
      sanitizedUpdates.scheduledTimes =
        updates.scheduledTimes !== undefined
          ? updates.scheduledTimes
          : getDefaultTimesForFrequency(updates.frequency);
    } else if (updates.scheduledTimes !== undefined) {
      sanitizedUpdates.scheduledTimes = updates.scheduledTimes;
    }
    if (updates.startDate !== undefined) {
      sanitizedUpdates.startDate = updates.startDate.trim();
    }
    if (updates.endDate !== undefined) {
      sanitizedUpdates.endDate =
        updates.endDate && updates.endDate.trim() ? updates.endDate.trim() : null;
    }
    if (updates.notes !== undefined) {
      sanitizedUpdates.notes = updates.notes.trim();
    }
    if (updates.isActive !== undefined) {
      sanitizedUpdates.isActive = updates.isActive;
    }
    if (updates.remindersEnabled !== undefined) {
      sanitizedUpdates.remindersEnabled = updates.remindersEnabled;
    }

    await updateDoc(docRef, sanitizedUpdates);

    const updatedSnap = await getDoc(docRef);
    if (!updatedSnap.exists()) {
      throw new Error('Failed to load updated medicine.');
    }
    return mapDocToMedicine(medicineId, updatedSnap.data());
  },

  // Delete medicine and its dose logs together in a batch so no orphaned logs remain
  async deleteMedicine(
    userId: string,
    medicineId: string
  ): Promise<{ deletedMedicineId: string; deletedDoseCount: number }> {
    if (!userId || !medicineId) {
      throw new Error('User ID and Medicine ID are required to delete.');
    }

    const medRef = doc(db, MEDICINES_COLLECTION, medicineId);
    const medSnap = await getDoc(medRef);
    if (!medSnap.exists()) {
      throw new Error('Medicine not found.');
    }
    if (medSnap.data().userId !== userId) {
      throw new Error('Permission denied: you can only delete your own medicines.');
    }

    // Filter by medicineId in JS so no extra composite index is needed
    const doseQuery = query(
      collection(db, DOSE_LOGS_COLLECTION),
      where('userId', '==', userId)
    );
    const doseSnapshots = await getDocs(doseQuery);
    const matchingDoseRefs = doseSnapshots.docs
      .filter((d) => d.data().medicineId === medicineId)
      .map((d) => d.ref);

    // Delete in chunks under Firestore's 500-operation batch limit
    const allRefs = [...matchingDoseRefs, medRef];
    const CHUNK_SIZE = 450;
    for (let i = 0; i < allRefs.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      const chunk = allRefs.slice(i, i + CHUNK_SIZE);
      for (const ref of chunk) {
        batch.delete(ref);
      }
      await batch.commit();
    }

    return {
      deletedMedicineId: medicineId,
      deletedDoseCount: matchingDoseRefs.length,
    };
  },
};

export default medicationService;
