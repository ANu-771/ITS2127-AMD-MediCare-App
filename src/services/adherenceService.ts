import {
  addDaysToDateKey,
  formatLocalDateKey,
  formatLocalDateTimeKey,
  generateScheduledSlotsInRange,
  getScheduledTimesForDate,
  isPrnMedicine,
} from '@/services/scheduleService';
import type {
  AdherenceRating,
  DailyAdherence,
  DoseLog,
  DoseStatus,
  Medicine,
} from '@/types/medication';

export { addDaysToDateKey, formatLocalDateKey, formatLocalDateTimeKey };

export const MISSED_DOSE_GRACE_MINUTES = 15;

export interface OverdueDoseSlot {
  medicineId: string;
  medicineName: string;
  dosage: string;
  scheduledDateTime: string;
}

// Check if a scheduled (non-PRN) medicine has due doses on the given local date
export function isMedicineScheduledOnDate(med: Medicine, dateKey: string): boolean {
  return getScheduledTimesForDate(med, dateKey).length > 0;
}

// Find past scheduled doses outside the 15-minute grace window with no Taken, Skipped, or Missed log
export function findOverdueScheduledDoses(
  medicines: Medicine[],
  existingLogs: DoseLog[],
  now: Date = new Date(),
  lookbackDays: number = 30
): OverdueDoseSlot[] {
  const nowDateKey = formatLocalDateKey(now);
  const graceCutoff = new Date(now.getTime() - MISSED_DOSE_GRACE_MINUTES * 60 * 1000);
  const cutoffDateTimeKey = formatLocalDateTimeKey(graceCutoff);
  const windowStart = addDaysToDateKey(nowDateKey, -lookbackDays);

  const recordedKeys = new Set(
    existingLogs.map((log) => `${log.medicineId}__${log.scheduledDateTime}`)
  );

  const overdue: OverdueDoseSlot[] = [];

  for (const med of medicines) {
    if (!med.isActive || isPrnMedicine(med)) continue;

    const slots = generateScheduledSlotsInRange(med, windowStart, nowDateKey);
    for (const slot of slots) {
      if (slot.scheduledDateTime >= cutoffDateTimeKey) continue;

      const key = `${med.medicineId}__${slot.scheduledDateTime}`;
      if (!recordedKeys.has(key)) {
        recordedKeys.add(key);
        overdue.push({
          medicineId: med.medicineId,
          medicineName: med.medicineName,
          dosage: med.dosage,
          scheduledDateTime: slot.scheduledDateTime,
        });
      }
    }
  }

  return overdue;
}

export function getAdherenceRating(percentage: number | null): AdherenceRating {
  if (percentage === null) return 'none';
  if (percentage >= 80) return 'good';
  if (percentage >= 50) return 'partial';
  return 'poor';
}

// Calculate daily adherence from scheduled due doses and recorded logs (excluding future & PRN)
export function calculateDailyAdherence(
  dateKey: string,
  medicines: Medicine[],
  doseLogs: DoseLog[],
  now: Date = new Date()
): DailyAdherence {
  const nowDateKey = formatLocalDateKey(now);
  const nowDateTimeKey = formatLocalDateTimeKey(now);
  const graceCutoff = new Date(now.getTime() - MISSED_DOSE_GRACE_MINUTES * 60 * 1000);
  const cutoffDateTimeKey = formatLocalDateTimeKey(graceCutoff);

  if (dateKey > nowDateKey) {
    return {
      date: dateKey,
      totalDoses: 0,
      takenDoses: 0,
      skippedDoses: 0,
      missedDoses: 0,
      percentage: null,
      rating: 'none',
      logs: [],
    };
  }

  const prnMedicineIds = new Set(
    medicines.filter((m) => isPrnMedicine(m)).map((m) => m.medicineId)
  );

  // Deduplicate recorded non-PRN logs for this day up to now
  const slotStatusMap = new Map<string, DoseStatus>();
  const dayLogsMap = new Map<string, DoseLog>();

  for (const log of doseLogs) {
    if (!log.scheduledDateTime.startsWith(`${dateKey}T`)) continue;
    if (prnMedicineIds.has(log.medicineId)) continue;
    if (log.scheduledDateTime > nowDateTimeKey) continue;

    const slotKey = `${log.medicineId}__${log.scheduledDateTime}`;
    if (!slotStatusMap.has(slotKey)) {
      slotStatusMap.set(slotKey, log.status);
      dayLogsMap.set(slotKey, log);
    }
  }

  // Include due scheduled slots past the 15-minute grace window even if not yet synced
  for (const med of medicines) {
    const dayTimes = getScheduledTimesForDate(med, dateKey);
    for (const timeSlot of dayTimes) {
      const scheduledDateTime = `${dateKey}T${timeSlot}`;
      if (scheduledDateTime >= cutoffDateTimeKey) continue;

      const slotKey = `${med.medicineId}__${scheduledDateTime}`;
      if (!slotStatusMap.has(slotKey)) {
        slotStatusMap.set(slotKey, 'missed');
      }
    }
  }

  let takenDoses = 0;
  let skippedDoses = 0;
  let missedDoses = 0;

  for (const status of slotStatusMap.values()) {
    if (status === 'taken') takenDoses++;
    else if (status === 'skipped') skippedDoses++;
    else if (status === 'missed') missedDoses++;
  }

  const totalDoses = takenDoses + skippedDoses + missedDoses;
  const percentage =
    totalDoses === 0 ? null : Math.round((takenDoses / totalDoses) * 100);

  return {
    date: dateKey,
    totalDoses,
    takenDoses,
    skippedDoses,
    missedDoses,
    percentage,
    rating: getAdherenceRating(percentage),
    logs: Array.from(dayLogsMap.values()).sort((a, b) =>
      a.scheduledDateTime.localeCompare(b.scheduledDateTime)
    ),
  };
}

// Calculate adherence summaries for every day of a given month (month is 0-indexed)
export function calculateMonthlyAdherence(
  year: number,
  month: number,
  medicines: Medicine[],
  doseLogs: DoseLog[],
  now: Date = new Date()
): Record<string, DailyAdherence> {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const result: Record<string, DailyAdherence> = {};

  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    result[dateKey] = calculateDailyAdherence(dateKey, medicines, doseLogs, now);
  }

  return result;
}
