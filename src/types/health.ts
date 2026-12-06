export type HealthRecordType =
  | 'blood_pressure'
  | 'blood_glucose'
  | 'weight'
  | 'heart_rate'
  | 'temperature';

export type HealthRangeFilter = '7d' | '30d' | 'all';

export interface HealthRecord {
  recordId: string;
  userId: string;
  recordType: HealthRecordType;
  value: number;
  secondaryValue: number | null;
  unit: string;
  recordedAt: string; // ISO timestamp representing patient's recorded local time
  notes: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface CreateHealthRecordInput {
  recordType: HealthRecordType;
  value: number;
  secondaryValue?: number | null;
  unit: string;
  recordedAt: string;
  notes?: string;
}

export type UpdateHealthRecordInput = Partial<CreateHealthRecordInput>;

export interface HealthCategoryMeta {
  type: HealthRecordType;
  label: string;
  shortLabel: string;
  defaultUnit: string;
  allowedUnits: string[];
  icon: string;
  accentColor: string;
  tintBg: string;
}

export const HEALTH_RECORD_CATEGORIES: HealthCategoryMeta[] = [
  {
    type: 'blood_pressure',
    label: 'Blood Pressure',
    shortLabel: 'BP',
    defaultUnit: 'mmHg',
    allowedUnits: ['mmHg'],
    icon: 'pulse',
    accentColor: '#EF4444',
    tintBg: '#FEE2E2',
  },
  {
    type: 'blood_glucose',
    label: 'Blood Glucose',
    shortLabel: 'Glucose',
    defaultUnit: 'mg/dL',
    allowedUnits: ['mg/dL', 'mmol/L'],
    icon: 'water',
    accentColor: '#0284C7',
    tintBg: '#E0F2FE',
  },
  {
    type: 'weight',
    label: 'Weight',
    shortLabel: 'Weight',
    defaultUnit: 'kg',
    allowedUnits: ['kg'],
    icon: 'fitness',
    accentColor: '#10B981',
    tintBg: '#ECFDF5',
  },
  {
    type: 'heart_rate',
    label: 'Heart Rate',
    shortLabel: 'Heart Rate',
    defaultUnit: 'BPM',
    allowedUnits: ['BPM'],
    icon: 'heart',
    accentColor: '#F59E0B',
    tintBg: '#FEF3C7',
  },
  {
    type: 'temperature',
    label: 'Body Temperature',
    shortLabel: 'Temp',
    defaultUnit: '°C',
    allowedUnits: ['°C', '°F'],
    icon: 'thermometer',
    accentColor: '#8B5CF6',
    tintBg: '#F3E8FF',
  },
];

export interface HealthChartPoint {
  recordId: string;
  label: string;
  fullDateLabel: string;
  recordedAt: string;
  primaryValue: number;
  secondaryValue: number | null;
  originalDisplay: string;
}

export interface HealthChartSeries {
  recordType: HealthRecordType;
  displayUnit: string;
  hasMixedUnits: boolean;
  points: HealthChartPoint[];
  minValue: number;
  maxValue: number;
  latestPoint: HealthChartPoint | null;
}
