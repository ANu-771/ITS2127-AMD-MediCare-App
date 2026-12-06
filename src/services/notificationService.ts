import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addNotificationReceivedListener,
  addNotificationResponseReceivedListener,
  AndroidImportance,
  AndroidNotificationPriority,
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  getLastNotificationResponseAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  type Notification,
  type NotificationResponse,
} from 'expo-notifications';
import { Platform } from 'react-native';
import { addDaysToDateKey, formatLocalDateKey } from '@/services/adherenceService';
import {
  formatAppointmentDate,
  formatAppointmentTime,
  parseAppointmentDateTime,
} from '@/services/appointmentUtils';
import type { Appointment } from '@/types/appointment';
import type { Medicine } from '@/types/medication';

const REMINDER_CHANNEL_ID = 'medication-reminders';
const APPOINTMENT_CHANNEL_ID = 'appointment-reminders';
const STORAGE_KEY = '@medicare/medicine_notification_ids';
const APPOINTMENT_STORAGE_KEY = '@medicare/appointment_notification_ids';
const ROLLING_WINDOW_DAYS = 7;

export interface ReminderSlot {
  medicineId: string;
  medicineName: string;
  dosage: string;
  scheduledTime: string;
  scheduledDateTime: string;
  triggerDate: Date;
}

export interface NotificationTapData {
  medicineId?: string;
  medicineName?: string;
  dosage?: string;
  scheduledTime?: string;
  scheduledDateTime?: string;
  appointmentId?: string;
  doctorName?: string;
  hospitalOrClinic?: string;
  appointmentDate?: string;
  appointmentTime?: string;
  notificationType?: 'medicine' | 'appointment';
}

export interface AppointmentReminderPlan {
  triggerDate: Date;
  leadLabel: string;
}

if (Platform.OS !== 'web') {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
      priority: AndroidNotificationPriority.HIGH,
    }),
  });
}

function parseTimeSlot(timeSlot: string): { hour: number; minute: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeSlot.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

// Compute upcoming local reminder dates for the next 7 days (skips inactive, disabled, expired, PRN, and past times)
export function buildUpcomingReminderSlots(
  medicine: Medicine,
  now: Date = new Date(),
  windowDays: number = ROLLING_WINDOW_DAYS
): ReminderSlot[] {
  if (!medicine.isActive || !medicine.remindersEnabled) return [];
  if (medicine.frequency === 'As Needed' || medicine.scheduledTimes.length === 0) {
    return [];
  }

  const todayKey = formatLocalDateKey(now);
  if (medicine.endDate && medicine.endDate < todayKey) {
    return [];
  }

  const uniqueTimes = Array.from(new Set(medicine.scheduledTimes));
  const slots: ReminderSlot[] = [];

  for (let offset = 0; offset < windowDays; offset++) {
    const dateKey = addDaysToDateKey(todayKey, offset);
    if (medicine.startDate && dateKey < medicine.startDate) continue;
    if (medicine.endDate && dateKey > medicine.endDate) continue;

    const [y, m, d] = dateKey.split('-').map(Number);

    for (const timeSlot of uniqueTimes) {
      const parsed = parseTimeSlot(timeSlot);
      if (!parsed) continue;

      const triggerDate = new Date(y, m - 1, d, parsed.hour, parsed.minute, 0, 0);
      if (triggerDate.getTime() <= now.getTime()) continue;

      slots.push({
        medicineId: medicine.medicineId,
        medicineName: medicine.medicineName,
        dosage: medicine.dosage,
        scheduledTime: timeSlot,
        scheduledDateTime: `${dateKey}T${timeSlot}`,
        triggerDate,
      });
    }
  }

  return slots;
}

// Pick the best upcoming reminder trigger (default 24h before, or earlier step if <24h away)
export function computeAppointmentReminderTrigger(
  appointment: Appointment,
  now: Date = new Date()
): AppointmentReminderPlan | null {
  if (!appointment.reminderEnabled || appointment.status !== 'Upcoming') {
    return null;
  }

  const apptDate = parseAppointmentDateTime(
    appointment.appointmentDate,
    appointment.appointmentTime
  );
  if (!apptDate) return null;

  const msUntil = apptDate.getTime() - now.getTime();
  if (msUntil <= 2 * 60 * 1000) {
    return null;
  }

  const oneMinute = 60 * 1000;
  const oneHour = 60 * oneMinute;
  const oneDay = 24 * oneHour;

  if (msUntil > oneDay) {
    return {
      triggerDate: new Date(apptDate.getTime() - oneDay),
      leadLabel: '24 hours before',
    };
  }
  if (msUntil > 2 * oneHour) {
    return {
      triggerDate: new Date(apptDate.getTime() - 2 * oneHour),
      leadLabel: '2 hours before',
    };
  }
  if (msUntil > 30 * oneMinute) {
    return {
      triggerDate: new Date(apptDate.getTime() - 30 * oneMinute),
      leadLabel: '30 minutes before',
    };
  }
  if (msUntil > 5 * oneMinute) {
    return {
      triggerDate: new Date(apptDate.getTime() - 5 * oneMinute),
      leadLabel: '5 minutes before',
    };
  }

  return {
    triggerDate: new Date(now.getTime() + oneMinute),
    leadLabel: 'shortly before your visit',
  };
}

async function readStoredAppointmentReminderMap(): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(APPOINTMENT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function writeStoredAppointmentReminderMap(
  map: Record<string, string>
): Promise<void> {
  try {
    await AsyncStorage.setItem(APPOINTMENT_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage write errors so appointment flows continue
  }
}

async function readStoredReminderMap(): Promise<Record<string, string[]>> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function writeStoredReminderMap(map: Record<string, string[]>): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage write errors so core app flows continue
  }
}

export const notificationService = {
  // Set up Android channel and request notification permission cleanly
  async ensurePermissions(requestIfNeeded: boolean = true): Promise<boolean> {
    if (Platform.OS === 'web') return false;

    try {
      if (Platform.OS === 'android') {
        await setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
          name: 'Medicine Reminders',
          importance: AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#10B981',
        });
      }

      const { status: existingStatus } = await getPermissionsAsync();
      if (existingStatus === 'granted') return true;
      if (!requestIfNeeded) return false;

      const { status } = await requestPermissionsAsync();
      return status === 'granted';
    } catch {
      return false;
    }
  },

  async hasPermission(): Promise<boolean> {
    if (Platform.OS === 'web') return false;
    try {
      const { status } = await getPermissionsAsync();
      return status === 'granted';
    } catch {
      return false;
    }
  },

  // Cancel all old scheduled notifications for a specific medicine
  async cancelMedicineReminders(medicineId: string): Promise<void> {
    if (Platform.OS === 'web' || !medicineId) return;

    const map = await readStoredReminderMap();
    const idsToCancel = new Set<string>(map[medicineId] || []);

    try {
      const scheduled = await getAllScheduledNotificationsAsync();
      for (const item of scheduled) {
        const data = item.content?.data as NotificationTapData | undefined;
        if (data?.medicineId === medicineId) {
          idsToCancel.add(item.identifier);
        }
      }
    } catch {
      // Fall back to stored IDs if listing fails
    }

    for (const id of idsToCancel) {
      try {
        await cancelScheduledNotificationAsync(id);
      } catch {
        // Ignore already-delivered or missing IDs
      }
    }

    if (map[medicineId]) {
      delete map[medicineId];
      await writeStoredReminderMap(map);
    }
  },

  // Schedule rolling 7-day reminders for one medicine after cancelling previous ones
  async scheduleMedicineReminders(
    medicine: Medicine,
    requestPermissionIfNeeded: boolean = true
  ): Promise<{ permissionGranted: boolean; scheduledCount: number }> {
    if (Platform.OS === 'web') {
      return { permissionGranted: false, scheduledCount: 0 };
    }

    // Always cancel old reminders first so schedule changes never leave duplicates
    await this.cancelMedicineReminders(medicine.medicineId);

    const slots = buildUpcomingReminderSlots(medicine);
    if (slots.length === 0) {
      return { permissionGranted: await this.hasPermission(), scheduledCount: 0 };
    }

    const granted = await this.ensurePermissions(requestPermissionIfNeeded);
    if (!granted) {
      return { permissionGranted: false, scheduledCount: 0 };
    }

    const createdIds: string[] = [];
    for (const slot of slots) {
      try {
        const id = await scheduleNotificationAsync({
          content: {
            title: 'Medicine Reminder',
            body: `Time to take ${slot.medicineName} – ${slot.dosage}.`,
            sound: true,
            data: {
              medicineId: slot.medicineId,
              medicineName: slot.medicineName,
              dosage: slot.dosage,
              scheduledTime: slot.scheduledTime,
              scheduledDateTime: slot.scheduledDateTime,
            },
          },
          trigger: {
            type: SchedulableTriggerInputTypes.DATE,
            date: slot.triggerDate,
            channelId: REMINDER_CHANNEL_ID,
          },
        });
        createdIds.push(id);
      } catch {
        // Continue scheduling remaining slots if a single trigger fails
      }
    }

    const map = await readStoredReminderMap();
    map[medicine.medicineId] = createdIds;
    await writeStoredReminderMap(map);

    return { permissionGranted: true, scheduledCount: createdIds.length };
  },

  // Refresh the rolling 7-day reminder window for all active medicines and clean stale ones
  async syncAllMedicineReminders(
    medicines: Medicine[],
    requestPermissionIfNeeded: boolean = false
  ): Promise<{ permissionGranted: boolean; totalScheduled: number }> {
    if (Platform.OS === 'web') {
      return { permissionGranted: false, totalScheduled: 0 };
    }

    const activeIds = new Set(medicines.map((m) => m.medicineId));
    const map = await readStoredReminderMap();

    // Remove reminders for medicines that no longer exist
    for (const storedMedId of Object.keys(map)) {
      if (!activeIds.has(storedMedId)) {
        await this.cancelMedicineReminders(storedMedId);
      }
    }

    try {
      const existingScheduled = await getAllScheduledNotificationsAsync();
      for (const req of existingScheduled) {
        const data = req.content?.data as NotificationTapData | undefined;
        if (data?.medicineId && !activeIds.has(data.medicineId)) {
          await cancelScheduledNotificationAsync(req.identifier).catch(() => {});
        }
      }
    } catch {
      // Ignore inspection errors
    }

    const hasAnyEligible = medicines.some(
      (m) => buildUpcomingReminderSlots(m).length > 0
    );
    if (!hasAnyEligible) {
      return { permissionGranted: await this.hasPermission(), totalScheduled: 0 };
    }

    const granted = await this.ensurePermissions(requestPermissionIfNeeded);
    if (!granted) {
      return { permissionGranted: false, totalScheduled: 0 };
    }

    let totalScheduled = 0;
    for (const med of medicines) {
      const res = await this.scheduleMedicineReminders(med, false);
      totalScheduled += res.scheduledCount;
    }

    return { permissionGranted: true, totalScheduled };
  },

  // Cancel all scheduled medicine reminders (used when the patient logs out)
  async cancelAllReminders(): Promise<void> {
    if (Platform.OS === 'web') return;

    const map = await readStoredReminderMap();
    const allIds = new Set<string>();
    for (const ids of Object.values(map)) {
      for (const id of ids) allIds.add(id);
    }

    try {
      const scheduled = await getAllScheduledNotificationsAsync();
      for (const item of scheduled) {
        const data = item.content?.data as NotificationTapData | undefined;
        if (data?.medicineId) {
          allIds.add(item.identifier);
        }
      }
    } catch {
      // Ignore inspection errors
    }

    for (const id of allIds) {
      await cancelScheduledNotificationAsync(id).catch(() => {});
    }

    await writeStoredReminderMap({});
  },

  // Set up Android channel and permissions for appointment reminders
  async ensureAppointmentPermissions(
    requestIfNeeded: boolean = true
  ): Promise<boolean> {
    if (Platform.OS === 'web') return false;

    try {
      if (Platform.OS === 'android') {
        await setNotificationChannelAsync(APPOINTMENT_CHANNEL_ID, {
          name: 'Appointment Reminders',
          importance: AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#10B981',
        });
      }

      const { status: existingStatus } = await getPermissionsAsync();
      if (existingStatus === 'granted') return true;
      if (!requestIfNeeded) return false;

      const { status } = await requestPermissionsAsync();
      return status === 'granted';
    } catch {
      return false;
    }
  },

  // Cancel scheduled notification only for one appointment without touching medicines
  async cancelAppointmentReminder(appointmentId: string): Promise<void> {
    if (Platform.OS === 'web' || !appointmentId) return;

    const map = await readStoredAppointmentReminderMap();
    const idsToCancel = new Set<string>();
    if (map[appointmentId]) {
      idsToCancel.add(map[appointmentId]);
    }

    try {
      const scheduled = await getAllScheduledNotificationsAsync();
      for (const item of scheduled) {
        const data = item.content?.data as NotificationTapData | undefined;
        if (data?.appointmentId === appointmentId) {
          idsToCancel.add(item.identifier);
        }
      }
    } catch {
      // Fall back to stored ID if listing fails
    }

    for (const id of idsToCancel) {
      await cancelScheduledNotificationAsync(id).catch(() => {});
    }

    if (map[appointmentId]) {
      delete map[appointmentId];
      await writeStoredAppointmentReminderMap(map);
    }
  },

  // Schedule or cancel reminder for a single appointment
  async scheduleAppointmentReminder(
    appointment: Appointment,
    requestPermissionIfNeeded: boolean = true
  ): Promise<{ permissionGranted: boolean; scheduled: boolean }> {
    if (Platform.OS === 'web') {
      return { permissionGranted: false, scheduled: false };
    }

    await this.cancelAppointmentReminder(appointment.appointmentId);

    const plan = computeAppointmentReminderTrigger(appointment);
    if (!plan) {
      return { permissionGranted: await this.hasPermission(), scheduled: false };
    }

    const granted = await this.ensureAppointmentPermissions(
      requestPermissionIfNeeded
    );
    if (!granted) {
      return { permissionGranted: false, scheduled: false };
    }

    const dateLabel = formatAppointmentDate(appointment.appointmentDate);
    const timeLabel = formatAppointmentTime(appointment.appointmentTime);

    try {
      const id = await scheduleNotificationAsync({
        content: {
          title: 'Doctor Appointment Reminder',
          body: `${appointment.doctorName} at ${appointment.hospitalOrClinic} on ${dateLabel} at ${timeLabel}.`,
          sound: true,
          data: {
            notificationType: 'appointment',
            appointmentId: appointment.appointmentId,
            doctorName: appointment.doctorName,
            hospitalOrClinic: appointment.hospitalOrClinic,
            appointmentDate: appointment.appointmentDate,
            appointmentTime: appointment.appointmentTime,
          },
        },
        trigger: {
          type: SchedulableTriggerInputTypes.DATE,
          date: plan.triggerDate,
          channelId: APPOINTMENT_CHANNEL_ID,
        },
      });

      const map = await readStoredAppointmentReminderMap();
      map[appointment.appointmentId] = id;
      await writeStoredAppointmentReminderMap(map);

      return { permissionGranted: true, scheduled: true };
    } catch {
      return { permissionGranted: true, scheduled: false };
    }
  },

  // Refresh reminders for all upcoming appointments cleanly
  async syncAllAppointmentReminders(
    appointments: Appointment[],
    requestPermissionIfNeeded: boolean = false
  ): Promise<{ permissionGranted: boolean; totalScheduled: number }> {
    if (Platform.OS === 'web') {
      return { permissionGranted: false, totalScheduled: 0 };
    }

    const activeIds = new Set(appointments.map((a) => a.appointmentId));
    const map = await readStoredAppointmentReminderMap();

    for (const storedApptId of Object.keys(map)) {
      if (!activeIds.has(storedApptId)) {
        await this.cancelAppointmentReminder(storedApptId);
      }
    }

    try {
      const scheduled = await getAllScheduledNotificationsAsync();
      for (const req of scheduled) {
        const data = req.content?.data as NotificationTapData | undefined;
        if (data?.appointmentId && !activeIds.has(data.appointmentId)) {
          await cancelScheduledNotificationAsync(req.identifier).catch(() => {});
        }
      }
    } catch {
      // Ignore inspection errors
    }

    const hasAnyEligible = appointments.some(
      (appt) => computeAppointmentReminderTrigger(appt) !== null
    );
    if (!hasAnyEligible) {
      return { permissionGranted: await this.hasPermission(), totalScheduled: 0 };
    }

    const granted = await this.ensureAppointmentPermissions(
      requestPermissionIfNeeded
    );
    if (!granted) {
      return { permissionGranted: false, totalScheduled: 0 };
    }

    let totalScheduled = 0;
    for (const appt of appointments) {
      const res = await this.scheduleAppointmentReminder(appt, false);
      if (res.scheduled) totalScheduled++;
    }

    return { permissionGranted: true, totalScheduled };
  },

  // Cancel only appointment notifications on logout (never affects medicine reminders)
  async cancelAllAppointmentReminders(): Promise<void> {
    if (Platform.OS === 'web') return;

    const map = await readStoredAppointmentReminderMap();
    const allIds = new Set<string>(Object.values(map));

    try {
      const scheduled = await getAllScheduledNotificationsAsync();
      for (const item of scheduled) {
        const data = item.content?.data as NotificationTapData | undefined;
        if (data?.appointmentId) {
          allIds.add(item.identifier);
        }
      }
    } catch {
      // Ignore inspection errors
    }

    for (const id of allIds) {
      await cancelScheduledNotificationAsync(id).catch(() => {});
    }

    await writeStoredAppointmentReminderMap({});
  },

  subscribeToNotifications(
    onReceiveForeground: (notification: Notification) => void,
    onTapResponse: (data: NotificationTapData, response: NotificationResponse) => void
  ): () => void {
    if (Platform.OS === 'web') return () => {};

    const receiveSub = addNotificationReceivedListener(onReceiveForeground);
    const responseSub = addNotificationResponseReceivedListener((response) => {
      const data =
        (response.notification.request.content.data as NotificationTapData) || {};
      onTapResponse(data, response);
    });

    return () => {
      receiveSub.remove();
      responseSub.remove();
    };
  },

  async getInitialNotificationData(): Promise<NotificationTapData | null> {
    if (Platform.OS === 'web') return null;
    try {
      const response = await getLastNotificationResponseAsync();
      if (!response) return null;
      return (response.notification.request.content.data as NotificationTapData) || null;
    } catch {
      return null;
    }
  },
};

export default notificationService;
