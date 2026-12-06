import type {
  AdherenceRating,
  DailyAdherence,
  DoseLog,
  DoseStatus,
  Medicine,
} from '@/types/medication';

export interface OverdueDoseSlot {
  medicineId: string;
  medicineName: string;
  dosage: string;
  scheduledDateTime: string;
}

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatLocalDateTimeKey(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${formatLocalDateKey(date)}T${hh}:${mm}`;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateKey;
  const dt = new Date(parts[0], parts[1] - 1, parts[2] + days);
  return formatLocalDateKey(dt);
}

// Check if a scheduled (non-PRN) medicine is active on the given local date
export function isMedicineScheduledOnDate(med: Medicine, dateKey: string): boolean {
  if (!med.isActive) return false;
  if (med.frequency === 'As Needed' || med.scheduledTimes.length === 0) return false;
  if (med.startDate && dateKey < med.startDate) return false;
  if (med.endDate && dateKey > med.endDate) return false;
  return true;
}

// Find past scheduled doses that do not yet have a Taken, Skipped, or Missed log
export function findOverdueScheduledDoses(
  medicines: Medicine[],
  existingLogs: DoseLog[],
  now: Date = new Date(),
  lookbackDays: number = 30
): OverdueDoseSlot[] {
  const nowDateKey = formatLocalDateKey(now);
  const nowDateTimeKey = formatLocalDateTimeKey(now);
  const windowStart = addDaysToDateKey(nowDateKey, -lookbackDays);

  const recordedKeys = new Set(
    existingLogs.map((log) => `${log.medicineId}__${log.scheduledDateTime}`)
  );

  const overdue: OverdueDoseSlot[] = [];

  for (const med of medicines) {
    if (!med.isActive || med.frequency === 'As Needed' || med.scheduledTimes.length === 0) {
      continue;
    }

    const effectiveStart =
      med.startDate && med.startDate > windowStart ? med.startDate : windowStart;
    const effectiveEnd =
      med.endDate && med.endDate < nowDateKey ? med.endDate : nowDateKey;

    if (effectiveStart > effectiveEnd) continue;

    const uniqueTimes = Array.from(new Set(med.scheduledTimes));
    let cursor = effectiveStart;
    while (cursor <= effectiveEnd) {
      for (const timeSlot of uniqueTimes) {
        const scheduledDateTime = `${cursor}T${timeSlot}`;
        // Skip current or future slots
        if (scheduledDateTime >= nowDateTimeKey) continue;

        const key = `${med.medicineId}__${scheduledDateTime}`;
        if (!recordedKeys.has(key)) {
          recordedKeys.add(key);
          overdue.push({
            medicineId: med.medicineId,
            medicineName: med.medicineName,
            dosage: med.dosage,
            scheduledDateTime,
          });
        }
      }
      cursor = addDaysToDateKey(cursor, 1);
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
    medicines
      .filter((m) => m.frequency === 'As Needed' || m.scheduledTimes.length === 0)
      .map((m) => m.medicineId)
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

  // Include due scheduled slots from active medicines that are past due even if not yet synced
  for (const med of medicines) {
    if (!isMedicineScheduledOnDate(med, dateKey)) continue;
    for (const timeSlot of Array.from(new Set(med.scheduledTimes))) {
      const scheduledDateTime = `${dateKey}T${timeSlot}`;
      if (scheduledDateTime >= nowDateTimeKey) continue;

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
