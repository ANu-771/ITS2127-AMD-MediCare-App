import type {
  Appointment,
  AppointmentFilterStatus,
  AppointmentStatus,
  CreateAppointmentInput,
} from '@/types/appointment';

export function getLocalTodayDateString(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const dt = new Date(parts[0], parts[1] - 1, parts[2] + days);
  return getLocalTodayDateString(dt);
}

// Parse local YYYY-MM-DD and HH:mm strings into a Date object
export function parseAppointmentDateTime(
  appointmentDate: string,
  appointmentTime: string
): Date | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(appointmentDate.trim());
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(appointmentTime.trim());
  if (!dateMatch || !timeMatch) return null;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;

  const parsed = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return parsed;
}

export function formatAppointmentDate(dateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return dateStr;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatAppointmentTime(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  if (Number.isNaN(h) || !mStr) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, '0')}:${mStr} ${suffix}`;
}

export function getAppointmentSortKey(appt: {
  appointmentDate: string;
  appointmentTime: string;
}): string {
  return `${appt.appointmentDate}T${appt.appointmentTime}`;
}

export function validateAppointmentInput(
  input: CreateAppointmentInput,
  options: { now?: Date } = {}
): string | null {
  const now = options.now ?? new Date();
  const status: AppointmentStatus = input.status || 'Upcoming';

  if (!input.doctorName.trim()) {
    return 'Doctor name is required.';
  }
  if (!input.hospitalOrClinic.trim()) {
    return 'Hospital or clinic name is required.';
  }
  if (!input.appointmentDate.trim()) {
    return 'Appointment date is required.';
  }
  if (!input.appointmentTime.trim()) {
    return 'Appointment time is required.';
  }
  if (!input.reason.trim()) {
    return 'Reason for appointment is required.';
  }

  const parsedDateTime = parseAppointmentDateTime(
    input.appointmentDate,
    input.appointmentTime
  );
  if (!parsedDateTime) {
    return 'Enter a valid date (YYYY-MM-DD) and 24-hour time (HH:mm).';
  }

  // Prevent scheduling or keeping an Upcoming appointment in the past
  if (status === 'Upcoming' && parsedDateTime.getTime() <= now.getTime()) {
    return 'Upcoming appointments cannot be scheduled in the past.';
  }

  return null;
}

export function sortAppointments(items: Appointment[]): Appointment[] {
  return [...items].sort((a, b) => {
    const aUpcoming = a.status === 'Upcoming';
    const bUpcoming = b.status === 'Upcoming';
    if (aUpcoming && !bUpcoming) return -1;
    if (!aUpcoming && bUpcoming) return 1;

    const aKey = getAppointmentSortKey(a);
    const bKey = getAppointmentSortKey(b);
    // Upcoming appointments show soonest first; past/cancelled show latest first
    return aUpcoming ? aKey.localeCompare(bKey) : bKey.localeCompare(aKey);
  });
}

export function filterAppointments(
  appointments: Appointment[],
  options: {
    status?: AppointmentFilterStatus;
    searchQuery?: string;
    selectedDate?: string | null;
  } = {}
): Appointment[] {
  const { status = 'all', searchQuery = '', selectedDate = null } = options;
  const queryLower = searchQuery.trim().toLowerCase();

  return sortAppointments(
    appointments.filter((appt) => {
      if (status !== 'all' && appt.status !== status) return false;
      if (selectedDate && appt.appointmentDate !== selectedDate) return false;

      if (queryLower) {
        const matchDoctor = appt.doctorName.toLowerCase().includes(queryLower);
        const matchHospital = appt.hospitalOrClinic.toLowerCase().includes(queryLower);
        const matchSpecialty = appt.specialty.toLowerCase().includes(queryLower);
        const matchReason = appt.reason.toLowerCase().includes(queryLower);
        if (!matchDoctor && !matchHospital && !matchSpecialty && !matchReason) {
          return false;
        }
      }

      return true;
    })
  );
}
