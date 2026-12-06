import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import {
  getCategoryMeta,
  validateHealthRecordInput,
} from '@/services/healthAnalyticsService';
import type {
  CreateHealthRecordInput,
  HealthRecord,
  HealthRecordType,
  UpdateHealthRecordInput,
} from '@/types/health';

const HEALTH_RECORDS_COLLECTION = 'healthRecords';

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

function mapDocToHealthRecord(docId: string, data: DocumentData): HealthRecord {
  const recordType = (data.recordType as HealthRecordType) || 'blood_pressure';
  const meta = getCategoryMeta(recordType);
  const value = typeof data.value === 'number' ? data.value : Number(data.value || 0);
  const secondaryValue =
    typeof data.secondaryValue === 'number'
      ? data.secondaryValue
      : data.secondaryValue !== null && data.secondaryValue !== undefined
        ? Number(data.secondaryValue)
        : null;

  return {
    recordId: typeof data.recordId === 'string' && data.recordId ? data.recordId : docId,
    userId: typeof data.userId === 'string' ? data.userId : '',
    recordType,
    value: Number.isFinite(value) ? value : 0,
    secondaryValue:
      secondaryValue !== null && Number.isFinite(secondaryValue) ? secondaryValue : null,
    unit: typeof data.unit === 'string' && data.unit ? data.unit : meta.defaultUnit,
    recordedAt: serializeTimestamp(data.recordedAt) || new Date().toISOString(),
    notes: typeof data.notes === 'string' ? data.notes : '',
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

export const healthService = {
  // Get all health records for the authenticated patient, sorted newest first
  async getHealthRecords(userId: string): Promise<HealthRecord[]> {
    if (!userId) return [];

    const recordsRef = collection(db, HEALTH_RECORDS_COLLECTION);
    const q = query(recordsRef, where('userId', '==', userId));
    const snapshot = await getDocs(q);

    const items = snapshot.docs.map((docSnap) =>
      mapDocToHealthRecord(docSnap.id, docSnap.data())
    );

    return items.sort(
      (a, b) => Date.parse(b.recordedAt) - Date.parse(a.recordedAt)
    );
  },

  // Save a new health record in Firestore
  async addHealthRecord(
    userId: string,
    input: CreateHealthRecordInput
  ): Promise<HealthRecord> {
    if (!userId) {
      throw new Error('You must be signed in to add a health record.');
    }

    const validationError = validateHealthRecordInput(input);
    if (validationError) {
      throw new Error(validationError);
    }

    const recordRef = doc(collection(db, HEALTH_RECORDS_COLLECTION));
    const recordId = recordRef.id;

    const payload = {
      recordId,
      userId,
      recordType: input.recordType,
      value: input.value,
      secondaryValue:
        input.recordType === 'blood_pressure' ? input.secondaryValue ?? null : null,
      unit: input.unit,
      recordedAt: input.recordedAt,
      notes: (input.notes || '').trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(recordRef, payload);

    const saved = await getDoc(recordRef);
    if (saved.exists()) {
      return mapDocToHealthRecord(saved.id, saved.data());
    }

    return {
      recordId,
      userId,
      recordType: input.recordType,
      value: input.value,
      secondaryValue: payload.secondaryValue,
      unit: input.unit,
      recordedAt: input.recordedAt,
      notes: payload.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  // Update an existing health record after checking ownership and field validity
  async updateHealthRecord(
    userId: string,
    recordId: string,
    updates: UpdateHealthRecordInput
  ): Promise<HealthRecord> {
    if (!userId || !recordId) {
      throw new Error('Missing record identifier for update.');
    }

    const recordRef = doc(db, HEALTH_RECORDS_COLLECTION, recordId);
    const existingSnap = await getDoc(recordRef);
    if (!existingSnap.exists()) {
      throw new Error('Health record not found.');
    }

    const current = mapDocToHealthRecord(existingSnap.id, existingSnap.data());
    if (current.userId !== userId) {
      throw new Error('Permission denied: you can only edit your own health records.');
    }

    const merged: CreateHealthRecordInput = {
      recordType: updates.recordType ?? current.recordType,
      value: updates.value ?? current.value,
      secondaryValue:
        updates.recordType && updates.recordType !== 'blood_pressure'
          ? null
          : updates.secondaryValue !== undefined
            ? updates.secondaryValue
            : current.secondaryValue,
      unit: updates.unit ?? current.unit,
      recordedAt: updates.recordedAt ?? current.recordedAt,
      notes: updates.notes !== undefined ? updates.notes : current.notes,
    };

    const validationError = validateHealthRecordInput(merged);
    if (validationError) {
      throw new Error(validationError);
    }

    await updateDoc(recordRef, {
      recordType: merged.recordType,
      value: merged.value,
      secondaryValue:
        merged.recordType === 'blood_pressure' ? merged.secondaryValue ?? null : null,
      unit: merged.unit,
      recordedAt: merged.recordedAt,
      notes: (merged.notes || '').trim(),
      updatedAt: serverTimestamp(),
    });

    const refreshed = await getDoc(recordRef);
    if (refreshed.exists()) {
      return mapDocToHealthRecord(refreshed.id, refreshed.data());
    }

    return {
      ...current,
      ...merged,
      secondaryValue:
        merged.recordType === 'blood_pressure' ? merged.secondaryValue ?? null : null,
      notes: (merged.notes || '').trim(),
      updatedAt: new Date().toISOString(),
    };
  },

  // Delete a health record belonging to the current patient
  async deleteHealthRecord(userId: string, recordId: string): Promise<void> {
    if (!userId || !recordId) {
      throw new Error('Missing record identifier for deletion.');
    }

    const recordRef = doc(db, HEALTH_RECORDS_COLLECTION, recordId);
    const existingSnap = await getDoc(recordRef);
    if (!existingSnap.exists()) {
      throw new Error('Health record not found.');
    }

    if (existingSnap.data().userId !== userId) {
      throw new Error('Permission denied: you can only delete your own health records.');
    }

    await deleteDoc(recordRef);
  },
};

export default healthService;
