import {
  calculateDailyAdherence,
  formatLocalDateKey,
  isMedicineScheduledOnDate,
} from '@/services/adherenceService';
import {
  parseAppointmentDateTime,
  sortAppointments,
} from '@/services/appointmentUtils';
import { formatHealthValue } from '@/services/healthAnalyticsService';
import type { Appointment } from '@/types/appointment';
import type { HealthRecord, HealthRecordType } from '@/types/health';
import type { DailyAdherence, DoseLog, Medicine } from '@/types/medication';

export interface MedicineSummary {
  totalActive: number;
  scheduledToday: number;
  takenToday: number;
  skippedToday: number;
  missedToday: number;
  totalDueToday: number;
}

export interface DashboardSummary {
  todayKey: string;
  medicineSummary: MedicineSummary;
  dailyAdherence: DailyAdherence;
  upcomingAppointments: Appointment[];
  recentHealthRecords: HealthRecord[];
}

export const PDF_COMING_SOON_ALERT = {
  title: 'Health Reports Coming Soon',
  message:
    "We're working on a better way to help you keep and share your health records. PDF health reports will be available in a future update.",
  buttonText: 'Got it',
} as const;

export function getTimeOfDayGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good Morning,';
  if (hour < 17) return 'Good Afternoon,';
  return 'Good Evening,';
}

export function formatDashboardDate(now: Date = new Date()): string {
  const days = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const dayName = days[now.getDay()];
  const dayNum = String(now.getDate()).padStart(2, '0');
  const monthName = months[now.getMonth()];
  return `${dayName}, ${dayNum} ${monthName} ${now.getFullYear()}`;
}

// Pick up to `limit` future upcoming appointments sorted soonest-first
export function getUpcomingDashboardAppointments(
  appointments: Appointment[],
  now: Date = new Date(),
  limit: number = 3
): Appointment[] {
  const upcoming = appointments.filter((appt) => {
    if (appt.status !== 'Upcoming') return false;
    const dt = parseAppointmentDateTime(appt.appointmentDate, appt.appointmentTime);
    if (!dt) return false;
    return dt.getTime() >= now.getTime();
  });

  return sortAppointments(upcoming).slice(0, limit);
}

// Pick the latest health measurement per recorded category (sorted newest-first)
export function getRecentDashboardHealthRecords(
  records: HealthRecord[],
  limit: number = 4
): HealthRecord[] {
  const sorted = [...records].sort(
    (a, b) => Date.parse(b.recordedAt) - Date.parse(a.recordedAt)
  );
  const seenTypes = new Set<HealthRecordType>();
  const latestPerType: HealthRecord[] = [];

  for (const rec of sorted) {
    if (!seenTypes.has(rec.recordType)) {
      seenTypes.add(rec.recordType);
      latestPerType.push(rec);
    }
    if (latestPerType.length >= limit) break;
  }

  return latestPerType;
}

export function formatDashboardHealthReading(record: HealthRecord): string {
  return formatHealthValue(record);
}

// Build complete Home Dashboard summary from Phase 4-7 stores
export function buildDashboardSummary(
  params: {
    medicines: Medicine[];
    doseLogs: DoseLog[];
    appointments: Appointment[];
    healthRecords: HealthRecord[];
  },
  now: Date = new Date()
): DashboardSummary {
  const todayKey = formatLocalDateKey(now);
  const dailyAdherence = calculateDailyAdherence(
    todayKey,
    params.medicines,
    params.doseLogs,
    now
  );

  const totalActive = params.medicines.filter((m) => m.isActive).length;
  const scheduledToday = params.medicines.filter((m) =>
    isMedicineScheduledOnDate(m, todayKey)
  ).length;

  return {
    todayKey,
    medicineSummary: {
      totalActive,
      scheduledToday,
      takenToday: dailyAdherence.takenDoses,
      skippedToday: dailyAdherence.skippedDoses,
      missedToday: dailyAdherence.missedDoses,
      totalDueToday: dailyAdherence.totalDoses,
    },
    dailyAdherence,
    upcomingAppointments: getUpcomingDashboardAppointments(params.appointments, now, 3),
    recentHealthRecords: getRecentDashboardHealthRecords(params.healthRecords, 4),
  };
}
