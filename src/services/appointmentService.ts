import { Appointment, AppointmentStatus } from '@/types/appointment';

export const appointmentService = {
  async getAppointments(userId: string): Promise<Appointment[]> {
    return [];
  },

  async addAppointment(appointment: Omit<Appointment, 'id'>): Promise<string> {
    return 'appt-id';
  },

  async updateAppointment(id: string, updates: Partial<Appointment>): Promise<void> {
    // Scaffold ready for Firestore updateDoc in Phase 6
  },

  async deleteAppointment(id: string): Promise<void> {
    // Scaffold ready for Firestore deleteDoc in Phase 6
  },
};

export default appointmentService;
