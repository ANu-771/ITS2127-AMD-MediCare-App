/**
 * Doctor Appointments Type Definitions
 */

export type DoctorSpecialty =
  | 'General Physician'
  | 'Cardiologist'
  | 'Endocrinologist'
  | 'Dermatologist'
  | 'Neurologist'
  | 'Orthopedic'
  | 'Pediatrician'
  | 'Psychiatrist'
  | 'ENT Specialist'
  | 'Ophthalmologist'
  | 'Other';

export type AppointmentStatus = 'upcoming' | 'completed' | 'cancelled';

export interface Appointment {
  id: string;
  userId: string;
  doctorName: string;
  specialty: DoctorSpecialty;
  hospitalClinic: string;
  appointmentDate: string; // YYYY-MM-DD
  appointmentTime: string; // HH:mm
  status: AppointmentStatus;
  reason: string;
  notes?: string;
  consultationFeeLkr?: number;
  roomNumber?: string;
  reminderMinutesBefore: number;
  createdAt?: string;
  updatedAt?: string;
}
