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
  sortAppointments,
  validateAppointmentInput,
} from '@/services/appointmentUtils';
import type {
  Appointment,
  AppointmentStatus,
  CreateAppointmentInput,
  UpdateAppointmentInput,
} from '@/types/appointment';

export {
  addDaysToDateString,
  filterAppointments,
  formatAppointmentDate,
  formatAppointmentTime,
  getAppointmentSortKey,
  getLocalTodayDateString,
  parseAppointmentDateTime,
  sortAppointments,
  validateAppointmentInput,
} from '@/services/appointmentUtils';

const APPOINTMENTS_COLLECTION = 'appointments';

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

function mapDocToAppointment(docId: string, data: DocumentData): Appointment {
  const status: AppointmentStatus =
    data.status === 'Completed' || data.status === 'Cancelled'
      ? data.status
      : 'Upcoming';

  return {
    appointmentId:
      typeof data.appointmentId === 'string' && data.appointmentId
        ? data.appointmentId
        : docId,
    userId: typeof data.userId === 'string' ? data.userId : '',
    doctorName: typeof data.doctorName === 'string' ? data.doctorName : '',
    specialty: typeof data.specialty === 'string' ? data.specialty : '',
    hospitalOrClinic:
      typeof data.hospitalOrClinic === 'string' ? data.hospitalOrClinic : '',
    appointmentDate:
      typeof data.appointmentDate === 'string' ? data.appointmentDate : '',
    appointmentTime:
      typeof data.appointmentTime === 'string' ? data.appointmentTime : '',
    reason: typeof data.reason === 'string' ? data.reason : '',
    notes: typeof data.notes === 'string' ? data.notes : '',
    status,
    reminderEnabled:
      typeof data.reminderEnabled === 'boolean' ? data.reminderEnabled : true,
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

export const appointmentService = {
  // Get all appointments belonging to the signed-in patient
  async getAppointments(userId: string): Promise<Appointment[]> {
    if (!userId) return [];

    const apptsRef = collection(db, APPOINTMENTS_COLLECTION);
    const q = query(apptsRef, where('userId', '==', userId));
    const snapshot = await getDocs(q);

    const items = snapshot.docs.map((docSnap) =>
      mapDocToAppointment(docSnap.id, docSnap.data())
    );
    return sortAppointments(items);
  },

  // Create a new appointment in Firestore
  async addAppointment(
    userId: string,
    input: CreateAppointmentInput
  ): Promise<Appointment> {
    if (!userId) {
      throw new Error('You must be signed in to add an appointment.');
    }

    const cleanInput: CreateAppointmentInput = {
      doctorName: input.doctorName.trim(),
      specialty: (input.specialty || '').trim(),
      hospitalOrClinic: input.hospitalOrClinic.trim(),
      appointmentDate: input.appointmentDate.trim(),
      appointmentTime: input.appointmentTime.trim(),
      reason: input.reason.trim(),
      notes: (input.notes || '').trim(),
      status: input.status || 'Upcoming',
      reminderEnabled: Boolean(input.reminderEnabled),
    };

    const validationError = validateAppointmentInput(cleanInput);
    if (validationError) {
      throw new Error(validationError);
    }

    const apptRef = doc(collection(db, APPOINTMENTS_COLLECTION));
    const appointmentId = apptRef.id;

    const payload = {
      appointmentId,
      userId,
      doctorName: cleanInput.doctorName,
      specialty: cleanInput.specialty,
      hospitalOrClinic: cleanInput.hospitalOrClinic,
      appointmentDate: cleanInput.appointmentDate,
      appointmentTime: cleanInput.appointmentTime,
      reason: cleanInput.reason,
      notes: cleanInput.notes,
      status: cleanInput.status,
      reminderEnabled: cleanInput.reminderEnabled,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(apptRef, payload);

    const saved = await getDoc(apptRef);
    if (saved.exists()) {
      return mapDocToAppointment(saved.id, saved.data());
    }

    return {
      appointmentId,
      userId,
      doctorName: cleanInput.doctorName,
      specialty: cleanInput.specialty || '',
      hospitalOrClinic: cleanInput.hospitalOrClinic,
      appointmentDate: cleanInput.appointmentDate,
      appointmentTime: cleanInput.appointmentTime,
      reason: cleanInput.reason,
      notes: cleanInput.notes || '',
      status: cleanInput.status || 'Upcoming',
      reminderEnabled: cleanInput.reminderEnabled,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  // Update an appointment after verifying ownership and fields
  async updateAppointment(
    userId: string,
    appointmentId: string,
    updates: UpdateAppointmentInput
  ): Promise<Appointment> {
    if (!userId || !appointmentId) {
      throw new Error('Missing appointment identifier for update.');
    }

    const apptRef = doc(db, APPOINTMENTS_COLLECTION, appointmentId);
    const existingSnap = await getDoc(apptRef);
    if (!existingSnap.exists()) {
      throw new Error('Appointment not found.');
    }

    const current = mapDocToAppointment(existingSnap.id, existingSnap.data());
    if (current.userId !== userId) {
      throw new Error('Permission denied: you can only edit your own appointments.');
    }

    const merged: CreateAppointmentInput = {
      doctorName: (updates.doctorName ?? current.doctorName).trim(),
      specialty: (updates.specialty !== undefined ? updates.specialty : current.specialty).trim(),
      hospitalOrClinic: (updates.hospitalOrClinic ?? current.hospitalOrClinic).trim(),
      appointmentDate: (updates.appointmentDate ?? current.appointmentDate).trim(),
      appointmentTime: (updates.appointmentTime ?? current.appointmentTime).trim(),
      reason: (updates.reason ?? current.reason).trim(),
      notes: (updates.notes !== undefined ? updates.notes : current.notes).trim(),
      status: updates.status ?? current.status,
      reminderEnabled:
        updates.reminderEnabled !== undefined
          ? updates.reminderEnabled
          : current.reminderEnabled,
    };

    const validationError = validateAppointmentInput(merged);
    if (validationError) {
      throw new Error(validationError);
    }

    await updateDoc(apptRef, {
      doctorName: merged.doctorName,
      specialty: merged.specialty,
      hospitalOrClinic: merged.hospitalOrClinic,
      appointmentDate: merged.appointmentDate,
      appointmentTime: merged.appointmentTime,
      reason: merged.reason,
      notes: merged.notes,
      status: merged.status,
      reminderEnabled: merged.reminderEnabled,
      updatedAt: serverTimestamp(),
    });

    const refreshed = await getDoc(apptRef);
    if (refreshed.exists()) {
      return mapDocToAppointment(refreshed.id, refreshed.data());
    }

    return {
      ...current,
      doctorName: merged.doctorName,
      specialty: merged.specialty || '',
      hospitalOrClinic: merged.hospitalOrClinic,
      appointmentDate: merged.appointmentDate,
      appointmentTime: merged.appointmentTime,
      reason: merged.reason,
      notes: merged.notes || '',
      status: merged.status || 'Upcoming',
      reminderEnabled: merged.reminderEnabled,
      updatedAt: new Date().toISOString(),
    };
  },

  // Delete an appointment belonging to the signed-in patient
  async deleteAppointment(userId: string, appointmentId: string): Promise<void> {
    if (!userId || !appointmentId) {
      throw new Error('Missing appointment identifier for deletion.');
    }

    const apptRef = doc(db, APPOINTMENTS_COLLECTION, appointmentId);
    const existingSnap = await getDoc(apptRef);
    if (!existingSnap.exists()) {
      throw new Error('Appointment not found.');
    }

    if (existingSnap.data().userId !== userId) {
      throw new Error('Permission denied: you can only delete your own appointments.');
    }

    await deleteDoc(apptRef);
  },
};

export default appointmentService;
