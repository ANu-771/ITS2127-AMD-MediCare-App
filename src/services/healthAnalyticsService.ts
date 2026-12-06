import {
  HEALTH_RECORD_CATEGORIES,
  type CreateHealthRecordInput,
  type HealthCategoryMeta,
  type HealthChartPoint,
  type HealthChartSeries,
  type HealthRangeFilter,
  type HealthRecord,
  type HealthRecordType,
} from '@/types/health';

export function getCategoryMeta(type: HealthRecordType): HealthCategoryMeta {
  return (
    HEALTH_RECORD_CATEGORIES.find((c) => c.type === type) ||
    HEALTH_RECORD_CATEGORIES[0]
  );
}

export function getLocalTodayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalCurrentTimeKey(now: Date = new Date()): string {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

// Build an ISO timestamp from local YYYY-MM-DD and HH:mm strings
export function buildLocalRecordedAtIso(
  dateKey: string,
  timeKey: string
): string | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(timeKey.trim());
  if (!dateMatch || !timeMatch) return null;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;

  const localDate = new Date(year, month - 1, day, hour, minute, 0, 0);
  // Check for calendar overflow like 2026-02-31
  if (
    localDate.getFullYear() !== year ||
    localDate.getMonth() !== month - 1 ||
    localDate.getDate() !== day
  ) {
    return null;
  }

  return localDate.toISOString();
}

export function extractLocalDateAndTime(isoString: string): {
  dateKey: string;
  timeKey: string;
} {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return {
      dateKey: getLocalTodayDateKey(),
      timeKey: getLocalCurrentTimeKey(),
    };
  }
  return {
    dateKey: getLocalTodayDateKey(parsed),
    timeKey: getLocalCurrentTimeKey(parsed),
  };
}

export function formatDisplayTime(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  if (Number.isNaN(h) || !mStr) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, '0')}:${mStr} ${suffix}`;
}

export function formatLocalDateTime(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  const d = String(parsed.getDate()).padStart(2, '0');
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const y = parsed.getFullYear();
  const hh = String(parsed.getHours()).padStart(2, '0');
  const mm = String(parsed.getMinutes()).padStart(2, '0');
  return `${d}/${m}/${y} • ${formatDisplayTime(`${hh}:${mm}`)}`;
}

export function formatShortLocalDate(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return '';
  const d = String(parsed.getDate()).padStart(2, '0');
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  return `${d}/${m}`;
}

export function formatHealthValue(record: {
  recordType: HealthRecordType;
  value: number;
  secondaryValue: number | null;
  unit: string;
}): string {
  if (record.recordType === 'blood_pressure') {
    const sys = Math.round(record.value);
    const dia = record.secondaryValue !== null ? Math.round(record.secondaryValue) : '-';
    return `${sys}/${dia} ${record.unit}`;
  }
  return `${record.value} ${record.unit}`;
}

export function validateHealthRecordInput(
  input: CreateHealthRecordInput
): string | null {
  const meta = getCategoryMeta(input.recordType);

  if (!meta.allowedUnits.includes(input.unit)) {
    return `Invalid unit "${input.unit}" for ${meta.label}.`;
  }

  if (typeof input.value !== 'number' || !Number.isFinite(input.value) || input.value <= 0) {
    return input.recordType === 'blood_pressure'
      ? 'Please enter a valid positive systolic number.'
      : `Please enter a valid positive ${meta.label.toLowerCase()} value.`;
  }

  if (input.recordType === 'blood_pressure') {
    if (
      typeof input.secondaryValue !== 'number' ||
      !Number.isFinite(input.secondaryValue) ||
      input.secondaryValue <= 0
    ) {
      return 'Please enter a valid positive diastolic number.';
    }
    if (input.value < 40 || input.value > 300) {
      return 'Systolic pressure must be between 40 and 300 mmHg.';
    }
    if (input.secondaryValue < 20 || input.secondaryValue > 200) {
      return 'Diastolic pressure must be between 20 and 200 mmHg.';
    }
    if (input.value <= input.secondaryValue) {
      return 'Systolic value must be higher than diastolic value.';
    }
  } else if (input.recordType === 'blood_glucose') {
    if (input.unit === 'mg/dL' && (input.value < 10 || input.value > 1000)) {
      return 'Blood glucose in mg/dL must be between 10 and 1000.';
    }
    if (input.unit === 'mmol/L' && (input.value < 0.5 || input.value > 55.5)) {
      return 'Blood glucose in mmol/L must be between 0.5 and 55.5.';
    }
  } else if (input.recordType === 'weight') {
    if (input.value < 1 || input.value > 500) {
      return 'Weight must be between 1 and 500 kg.';
    }
  } else if (input.recordType === 'heart_rate') {
    if (input.value < 20 || input.value > 300) {
      return 'Heart rate must be between 20 and 300 BPM.';
    }
  } else if (input.recordType === 'temperature') {
    if (input.unit === '°C' && (input.value < 25 || input.value > 45)) {
      return 'Body temperature in °C must be between 25 and 45.';
    }
    if (input.unit === '°F' && (input.value < 77 || input.value > 113)) {
      return 'Body temperature in °F must be between 77 and 113.';
    }
  }

  const parsedTime = Date.parse(input.recordedAt);
  if (!input.recordedAt || Number.isNaN(parsedTime)) {
    return 'Please provide a valid measurement date and time.';
  }

  return null;
}

function getRangeCutoffTime(range: HealthRangeFilter, now: Date): number | null {
  if (range === 'all') return null;
  const days = range === '7d' ? 7 : 30;
  return now.getTime() - days * 24 * 60 * 60 * 1000;
}

// Filter records by type, rolling date range, optional date string, and sort newest-first
export function filterHealthRecords(
  records: HealthRecord[],
  options: {
    type?: HealthRecordType | 'all';
    range?: HealthRangeFilter;
    dateFilter?: string;
    searchQuery?: string;
    now?: Date;
  } = {}
): HealthRecord[] {
  const {
    type = 'all',
    range = 'all',
    dateFilter = '',
    searchQuery = '',
    now = new Date(),
  } = options;

  const cutoffMs = getRangeCutoffTime(range, now);
  const queryLower = searchQuery.trim().toLowerCase();
  const cleanDateFilter = dateFilter.trim();

  return records
    .filter((rec) => {
      if (type !== 'all' && rec.recordType !== type) return false;

      const recMs = Date.parse(rec.recordedAt);
      if (cutoffMs !== null && !Number.isNaN(recMs) && recMs < cutoffMs) {
        return false;
      }

      if (cleanDateFilter) {
        const localDate = extractLocalDateAndTime(rec.recordedAt).dateKey;
        const displayDate = formatLocalDateTime(rec.recordedAt);
        if (
          !localDate.includes(cleanDateFilter) &&
          !displayDate.includes(cleanDateFilter)
        ) {
          return false;
        }
      }

      if (queryLower) {
        const meta = getCategoryMeta(rec.recordType);
        const valueStr = formatHealthValue(rec).toLowerCase();
        const notesLower = (rec.notes || '').toLowerCase();
        const labelLower = meta.label.toLowerCase();
        const dateLower = formatLocalDateTime(rec.recordedAt).toLowerCase();
        if (
          !labelLower.includes(queryLower) &&
          !valueStr.includes(queryLower) &&
          !notesLower.includes(queryLower) &&
          !dateLower.includes(queryLower)
        ) {
          return false;
        }
      }

      return true;
    })
    .sort((a, b) => Date.parse(b.recordedAt) - Date.parse(a.recordedAt));
}

// Convert between supported display units when plotting mixed-unit history
export function convertValueForDisplay(
  recordType: HealthRecordType,
  value: number,
  fromUnit: string,
  toUnit: string
): number {
  if (fromUnit === toUnit) return value;

  if (recordType === 'blood_glucose') {
    if (fromUnit === 'mmol/L' && toUnit === 'mg/dL') {
      return Math.round(value * 18.0182);
    }
    if (fromUnit === 'mg/dL' && toUnit === 'mmol/L') {
      return Math.round((value / 18.0182) * 10) / 10;
    }
  }

  if (recordType === 'temperature') {
    if (fromUnit === '°C' && toUnit === '°F') {
      return Math.round(((value * 9) / 5 + 32) * 10) / 10;
    }
    if (fromUnit === '°F' && toUnit === '°C') {
      return Math.round((((value - 32) * 5) / 9) * 10) / 10;
    }
  }

  return value;
}

// Build chronological chart points and axis range for one measurement type
export function buildChartSeries(
  records: HealthRecord[],
  recordType: HealthRecordType,
  range: HealthRangeFilter,
  preferredUnit?: string,
  now: Date = new Date()
): HealthChartSeries {
  const meta = getCategoryMeta(recordType);
  const cutoffMs = getRangeCutoffTime(range, now);

  const matching = records
    .filter((rec) => {
      if (rec.recordType !== recordType) return false;
      if (!Number.isFinite(rec.value)) return false;
      if (recordType === 'blood_pressure' && !Number.isFinite(rec.secondaryValue)) {
        return false;
      }
      const ms = Date.parse(rec.recordedAt);
      if (Number.isNaN(ms)) return false;
      if (cutoffMs !== null && ms < cutoffMs) return false;
      return true;
    })
    .sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt));

  const uniqueUnits = Array.from(new Set(matching.map((r) => r.unit)));
  const hasMixedUnits = uniqueUnits.length > 1;
  const fallbackUnit =
    matching.length > 0 ? matching[matching.length - 1].unit : meta.defaultUnit;
  const displayUnit =
    preferredUnit && meta.allowedUnits.includes(preferredUnit)
      ? preferredUnit
      : fallbackUnit;

  const points: HealthChartPoint[] = matching.map((rec) => {
    const convertedPrimary = convertValueForDisplay(
      recordType,
      rec.value,
      rec.unit,
      displayUnit
    );
    const convertedSecondary =
      rec.secondaryValue !== null
        ? convertValueForDisplay(recordType, rec.secondaryValue, rec.unit, displayUnit)
        : null;

    return {
      recordId: rec.recordId,
      label: formatShortLocalDate(rec.recordedAt),
      fullDateLabel: formatLocalDateTime(rec.recordedAt),
      recordedAt: rec.recordedAt,
      primaryValue: convertedPrimary,
      secondaryValue: convertedSecondary,
      originalDisplay: formatHealthValue(rec),
    };
  });

  if (points.length === 0) {
    return {
      recordType,
      displayUnit,
      hasMixedUnits,
      points: [],
      minValue: 0,
      maxValue: 100,
      latestPoint: null,
    };
  }

  const allValues: number[] = [];
  for (const pt of points) {
    allValues.push(pt.primaryValue);
    if (pt.secondaryValue !== null) {
      allValues.push(pt.secondaryValue);
    }
  }

  let rawMin = Math.min(...allValues);
  let rawMax = Math.max(...allValues);

  // Add breathing room around single-value or flat datasets
  if (rawMin === rawMax) {
    const pad = Math.max(Math.abs(rawMin) * 0.1, 2);
    rawMin = Math.max(0, Math.floor((rawMin - pad) * 10) / 10);
    rawMax = Math.ceil((rawMax + pad) * 10) / 10;
  } else {
    const span = rawMax - rawMin;
    rawMin = Math.max(0, Math.floor((rawMin - span * 0.12) * 10) / 10);
    rawMax = Math.ceil((rawMax + span * 0.12) * 10) / 10;
  }

  return {
    recordType,
    displayUnit,
    hasMixedUnits,
    points,
    minValue: rawMin,
    maxValue: rawMax,
    latestPoint: points[points.length - 1],
  };
}
