export type AppointmentStatus = 'Upcoming' | 'Completed' | 'Cancelled';

export type AppointmentFilterStatus = 'all' | AppointmentStatus;

export const DOCTOR_SPECIALTIES = [
  'General Physician',
  'Cardiologist',
  'Endocrinologist',
  'Dermatologist',
  'Neurologist',
  'Orthopedic',
  'Pediatrician',
  'Psychiatrist',
  'ENT Specialist',
  'Ophthalmologist',
  'Other',
] as const;

export interface Appointment {
  appointmentId: string;
  userId: string;
  doctorName: string;
  specialty: string;
  hospitalOrClinic: string;
  appointmentDate: string; // YYYY-MM-DD
  appointmentTime: string; // HH:mm
  reason: string;
  notes: string;
  status: AppointmentStatus;
  reminderEnabled: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface CreateAppointmentInput {
  doctorName: string;
  specialty?: string;
  hospitalOrClinic: string;
  appointmentDate: string;
  appointmentTime: string;
  reason: string;
  notes?: string;
  status?: AppointmentStatus;
  reminderEnabled: boolean;
}

export type UpdateAppointmentInput = Partial<CreateAppointmentInput>;
