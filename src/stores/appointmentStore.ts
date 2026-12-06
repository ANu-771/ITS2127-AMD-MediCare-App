import { create } from 'zustand';
import {
  appointmentService,
  filterAppointments,
  sortAppointments,
} from '@/services/appointmentService';
import { notificationService } from '@/services/notificationService';
import type {
  Appointment,
  AppointmentFilterStatus,
  CreateAppointmentInput,
  UpdateAppointmentInput,
} from '@/types/appointment';

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object') {
    const code = (err as { code?: string }).code;
    if (code === 'permission-denied') {
      return 'Permission denied while accessing your appointments.';
    }
    if (code === 'unavailable') {
      return 'Network unavailable. Please check your connection and try again.';
    }
    const msg = (err as { message?: string }).message;
    if (msg) return msg;
  }
  return fallback;
}

interface AppointmentState {
  appointments: Appointment[];
  activeUserId: string | null;
  statusFilter: AppointmentFilterStatus;
  searchQuery: string;
  selectedDate: string | null;
  isLoading: boolean;
  isSubmitting: boolean;
  reminderPermissionGranted: boolean | null;
  pendingNotificationAppointmentId: string | null;
  error: string | null;

  loadAppointments: (userId: string) => Promise<void>;
  refreshAppointments: (userId: string) => Promise<void>;
  syncOnForeground: (userId: string) => Promise<void>;
  addAppointment: (
    userId: string,
    input: CreateAppointmentInput
  ) => Promise<Appointment | null>;
  updateAppointment: (
    userId: string,
    appointmentId: string,
    updates: UpdateAppointmentInput
  ) => Promise<Appointment | null>;
  deleteAppointment: (userId: string, appointmentId: string) => Promise<boolean>;
  requestNotificationPermission: () => Promise<boolean>;
  getFilteredAppointments: (options?: {
    status?: AppointmentFilterStatus;
    searchQuery?: string;
    selectedDate?: string | null;
  }) => Appointment[];
  setStatusFilter: (status: AppointmentFilterStatus) => void;
  setSearchQuery: (query: string) => void;
  setSelectedDate: (date: string | null) => void;
  setPendingNotificationAppointmentId: (appointmentId: string | null) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  appointments: [] as Appointment[],
  activeUserId: null as string | null,
  statusFilter: 'all' as AppointmentFilterStatus,
  searchQuery: '',
  selectedDate: null as string | null,
  isLoading: false,
  isSubmitting: false,
  reminderPermissionGranted: null as boolean | null,
  pendingNotificationAppointmentId: null as string | null,
  error: null as string | null,
};

export const useAppointmentStore = create<AppointmentState>((set, get) => ({
  ...initialState,

  // Load appointments for the signed-in patient and sync local reminders
  loadAppointments: async (userId: string) => {
    if (!userId) return;

    const isAccountSwitch =
      get().activeUserId !== null && get().activeUserId !== userId;

    set({
      isLoading: true,
      error: null,
      activeUserId: userId,
      ...(isAccountSwitch ? { appointments: [] } : {}),
    });

    try {
      const appointments = await appointmentService.getAppointments(userId);
      if (get().activeUserId !== userId) return;

      const syncRes = await notificationService.syncAllAppointmentReminders(
        appointments,
        false
      );
      if (get().activeUserId !== userId) return;

      set({
        appointments,
        isLoading: false,
        reminderPermissionGranted: syncRes.permissionGranted,
        error: null,
      });
    } catch (err) {
      if (get().activeUserId !== userId) return;
      set({
        isLoading: false,
        error: extractErrorMessage(err, 'Failed to load appointments.'),
      });
    }
  },

  refreshAppointments: async (userId: string) => {
    await get().loadAppointments(userId);
  },

  syncOnForeground: async (userId: string) => {
    if (!userId || get().activeUserId !== userId) return;
    const syncRes = await notificationService.syncAllAppointmentReminders(
      get().appointments,
      false
    );
    if (get().activeUserId !== userId) return;
    set({ reminderPermissionGranted: syncRes.permissionGranted });
  },

  // Create appointment and schedule reminder if upcoming & enabled
  addAppointment: async (userId: string, input: CreateAppointmentInput) => {
    if (!userId || get().isSubmitting) return null;
    set({ isSubmitting: true, error: null });

    try {
      const created = await appointmentService.addAppointment(userId, input);
      const nextList = sortAppointments([created, ...get().appointments]);

      let permissionGranted = get().reminderPermissionGranted;
      if (created.reminderEnabled && created.status === 'Upcoming') {
        const res = await notificationService.scheduleAppointmentReminder(created, true);
        permissionGranted = res.permissionGranted;
      }

      set({
        appointments: nextList,
        isSubmitting: false,
        reminderPermissionGranted: permissionGranted,
        error: null,
      });
      return created;
    } catch (err) {
      set({
        isSubmitting: false,
        error: extractErrorMessage(err, 'Failed to save appointment.'),
      });
      return null;
    }
  },

  // Update appointment and reschedule or cancel reminder cleanly
  updateAppointment: async (
    userId: string,
    appointmentId: string,
    updates: UpdateAppointmentInput
  ) => {
    if (!userId || !appointmentId || get().isSubmitting) return null;
    set({ isSubmitting: true, error: null });

    try {
      const updated = await appointmentService.updateAppointment(
        userId,
        appointmentId,
        updates
      );
      const nextList = sortAppointments(
        get().appointments.map((appt) =>
          appt.appointmentId === appointmentId ? updated : appt
        )
      );

      let permissionGranted = get().reminderPermissionGranted;
      if (updated.status === 'Upcoming' && updated.reminderEnabled) {
        const res = await notificationService.scheduleAppointmentReminder(updated, true);
        permissionGranted = res.permissionGranted;
      } else {
        await notificationService.cancelAppointmentReminder(appointmentId);
      }

      set({
        appointments: nextList,
        isSubmitting: false,
        reminderPermissionGranted: permissionGranted,
        error: null,
      });
      return updated;
    } catch (err) {
      set({
        isSubmitting: false,
        error: extractErrorMessage(err, 'Failed to update appointment.'),
      });
      return null;
    }
  },

  // Delete Firestore appointment and cancel its local notification
  deleteAppointment: async (userId: string, appointmentId: string) => {
    if (!userId || !appointmentId || get().isSubmitting) return false;
    set({ isSubmitting: true, error: null });

    try {
      await appointmentService.deleteAppointment(userId, appointmentId);
      await notificationService.cancelAppointmentReminder(appointmentId);

      set((state) => ({
        appointments: state.appointments.filter(
          (appt) => appt.appointmentId !== appointmentId
        ),
        isSubmitting: false,
        error: null,
      }));
      return true;
    } catch (err) {
      set({
        isSubmitting: false,
        error: extractErrorMessage(err, 'Failed to delete appointment.'),
      });
      return false;
    }
  },

  requestNotificationPermission: async () => {
    const granted = await notificationService.ensureAppointmentPermissions(true);
    set({ reminderPermissionGranted: granted });
    if (granted) {
      await notificationService.syncAllAppointmentReminders(get().appointments, false);
    }
    return granted;
  },

  getFilteredAppointments: (options) => {
    const state = get();
    return filterAppointments(state.appointments, {
      status: options?.status ?? state.statusFilter,
      searchQuery: options?.searchQuery ?? state.searchQuery,
      selectedDate:
        options?.selectedDate !== undefined ? options.selectedDate : state.selectedDate,
    });
  },

  setStatusFilter: (statusFilter) => set({ statusFilter }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSelectedDate: (selectedDate) => set({ selectedDate }),
  setPendingNotificationAppointmentId: (pendingNotificationAppointmentId) =>
    set({ pendingNotificationAppointmentId }),
  clearError: () => set({ error: null }),

  reset: () => {
    notificationService.cancelAllAppointmentReminders().catch(() => {});
    set({ ...initialState });
  },
}));

export default useAppointmentStore;
