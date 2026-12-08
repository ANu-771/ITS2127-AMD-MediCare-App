import type { Medicine } from '@/types/medication';

export interface ScheduledDoseOccurrence {
  dateKey: string;
  time: string;
  scheduledDateTime: string;
  triggerDate: Date;
}

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatLocalTimeKey(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatLocalDateTimeKey(date: Date): string {
  return `${formatLocalDateKey(date)}T${formatLocalTimeKey(date)}`;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const parsed = parseLocalDateKey(dateKey);
  if (!parsed) return dateKey;
  const dt = new Date(parsed.year, parsed.month - 1, parsed.day + days);
  return formatLocalDateKey(dt);
}

export function parseLocalDateKey(
  dateKey: string
): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateKey || '').trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const dt = new Date(year, month - 1, day, 0, 0, 0, 0);
  if (
    dt.getFullYear() !== year ||
    dt.getMonth() !== month - 1 ||
    dt.getDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

// Parse H:mm or HH:mm and normalize to zero-padded HH:mm (returns null if invalid)
export function normalizeTimeString(value: string): string | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec((value || '').trim());
  if (!match) return null;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;

  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function parseTimeSlot(
  timeSlot: string
): { hour: number; minute: number } | null {
  const normalized = normalizeTimeString(timeSlot);
  if (!normalized) return null;
  const [hStr, mStr] = normalized.split(':');
  return { hour: Number(hStr), minute: Number(mStr) };
}

export function formatTime12Hour(hhmm: string): string {
  const parsed = parseTimeSlot(hhmm);
  if (!parsed) return hhmm;
  const suffix = parsed.hour >= 12 ? 'PM' : 'AM';
  const hour12 = parsed.hour % 12 === 0 ? 12 : parsed.hour % 12;
  return `${String(hour12).padStart(2, '0')}:${String(parsed.minute).padStart(2, '0')} ${suffix}`;
}

// Deduplicate, validate, and sort daily time strings chronologically
export function normalizeAndSortTimes(times: string[]): string[] {
  const unique = new Set<string>();
  for (const raw of times) {
    const normalized = normalizeTimeString(raw);
    if (normalized) {
      unique.add(normalized);
    }
  }
  return Array.from(unique).sort((a, b) => a.localeCompare(b));
}

export function isPrnMedicine(med: Medicine): boolean {
  if (med.frequency === 'As Needed') return true;
  if (med.frequency === 'Custom Interval') return false;
  return med.scheduledTimes.length === 0;
}

// Generate all scheduled doses for a medicine inside [rangeStartDate, rangeEndDate] (local time)
export function generateScheduledSlotsInRange(
  med: Medicine,
  rangeStartDate: string,
  rangeEndDate: string
): ScheduledDoseOccurrence[] {
  if (!med.isActive || isPrnMedicine(med)) return [];
  if (!parseLocalDateKey(rangeStartDate) || !parseLocalDateKey(rangeEndDate)) {
    return [];
  }

  const effectiveStart =
    med.startDate && med.startDate > rangeStartDate ? med.startDate : rangeStartDate;
  const effectiveEnd =
    med.endDate && med.endDate < rangeEndDate ? med.endDate : rangeEndDate;

  if (effectiveStart > effectiveEnd) return [];

  if (med.frequency === 'Custom Interval') {
    const intervalHours = med.intervalHours;
    if (
      typeof intervalHours !== 'number' ||
      !Number.isInteger(intervalHours) ||
      intervalHours < 1 ||
      intervalHours > 24
    ) {
      return [];
    }

    const startDateParts = parseLocalDateKey(med.startDate || effectiveStart);
    const firstTimeParts = parseTimeSlot(med.firstDoseTime || med.scheduledTimes[0] || '');
    const winStartParts = parseLocalDateKey(effectiveStart);
    const winEndParts = parseLocalDateKey(effectiveEnd);
    if (!startDateParts || !firstTimeParts || !winStartParts || !winEndParts) {
      return [];
    }

    const anchorDate = new Date(
      startDateParts.year,
      startDateParts.month - 1,
      startDateParts.day,
      firstTimeParts.hour,
      firstTimeParts.minute,
      0,
      0
    );
    const winStartMs = new Date(
      winStartParts.year,
      winStartParts.month - 1,
      winStartParts.day,
      0,
      0,
      0,
      0
    ).getTime();
    const winEndMs = new Date(
      winEndParts.year,
      winEndParts.month - 1,
      winEndParts.day,
      23,
      59,
      59,
      999
    ).getTime();

    const anchorMs = anchorDate.getTime();
    if (anchorMs > winEndMs) return [];

    const intervalMs = intervalHours * 60 * 60 * 1000;
    const minValidMs = Math.max(anchorMs, winStartMs);
    let step = Math.max(0, Math.ceil((minValidMs - anchorMs) / intervalMs));

    const seen = new Set<string>();
    const results: ScheduledDoseOccurrence[] = [];

    // Advance continuously across midnight using fixed interval steps from anchorMs
    for (; ; step++) {
      const slotMs = anchorMs + step * intervalMs;
      if (slotMs > winEndMs) break;

      const triggerDate = new Date(slotMs);
      const dateKey = formatLocalDateKey(triggerDate);
      const time = formatLocalTimeKey(triggerDate);
      const scheduledDateTime = `${dateKey}T${time}`;

      if (!seen.has(scheduledDateTime)) {
        seen.add(scheduledDateTime);
        results.push({ dateKey, time, scheduledDateTime, triggerDate });
      }
    }

    return results;
  }

  // Fixed daily frequencies & Specific Times
  const dailyTimes = normalizeAndSortTimes(med.scheduledTimes);
  if (dailyTimes.length === 0) return [];

  const results: ScheduledDoseOccurrence[] = [];
  let cursor = effectiveStart;
  while (cursor <= effectiveEnd) {
    const dateParts = parseLocalDateKey(cursor);
    if (!dateParts) break;

    for (const time of dailyTimes) {
      const timeParts = parseTimeSlot(time);
      if (!timeParts) continue;

      const triggerDate = new Date(
        dateParts.year,
        dateParts.month - 1,
        dateParts.day,
        timeParts.hour,
        timeParts.minute,
        0,
        0
      );
      results.push({
        dateKey: cursor,
        time,
        scheduledDateTime: `${cursor}T${time}`,
        triggerDate,
      });
    }

    cursor = addDaysToDateKey(cursor, 1);
  }

  return results;
}

// Get ordered dose time strings (HH:mm) scheduled on one specific local date
export function getScheduledTimesForDate(med: Medicine, dateKey: string): string[] {
  return generateScheduledSlotsInRange(med, dateKey, dateKey).map(
    (slot) => slot.time
  );
}

// Preview the next doses starting from firstDoseTime for Custom Interval form feedback
export function buildIntervalPreview(
  firstDoseTime: string,
  intervalHours: number,
  count: number = 4
): { time: string; nextDay: boolean }[] {
  const timeParts = parseTimeSlot(firstDoseTime);
  if (
    !timeParts ||
    !Number.isInteger(intervalHours) ||
    intervalHours < 1 ||
    intervalHours > 24
  ) {
    return [];
  }

  const baseDate = new Date(2026, 0, 1, timeParts.hour, timeParts.minute, 0, 0);
  const preview: { time: string; nextDay: boolean }[] = [];

  for (let i = 0; i < count; i++) {
    const dt = new Date(baseDate.getTime() + i * intervalHours * 60 * 60 * 1000);
    preview.push({
      time: formatTime12Hour(formatLocalTimeKey(dt)),
      nextDay: dt.getDate() !== baseDate.getDate(),
    });
  }

  return preview;
}

export function formatMedicineScheduleSummary(med: Medicine): string {
  if (med.frequency === 'As Needed') {
    return 'As Needed (PRN)';
  }
  if (med.frequency === 'Custom Interval' && med.intervalHours) {
    const first = med.firstDoseTime ? formatTime12Hour(med.firstDoseTime) : '';
    return first
      ? `Every ${med.intervalHours} hr${med.intervalHours === 1 ? '' : 's'} (from ${first})`
      : `Every ${med.intervalHours} hr${med.intervalHours === 1 ? '' : 's'}`;
  }
  if (med.scheduledTimes.length > 0) {
    return normalizeAndSortTimes(med.scheduledTimes).map(formatTime12Hour).join(', ');
  }
  return 'Not set';
}
