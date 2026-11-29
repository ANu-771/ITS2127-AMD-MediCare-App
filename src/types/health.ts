/**
 * Health Vitals and Biometric Records Type Definitions
 */

export type VitalType =
  | 'blood_pressure'
  | 'blood_glucose'
  | 'heart_rate'
  | 'weight'
  | 'temperature'
  | 'spo2';

export type GlucoseContext = 'fasting' | 'post_meal' | 'random' | 'before_bed';

export type MetricStatus = 'normal' | 'warning' | 'critical';

export interface HealthRecord {
  id: string;
  userId: string;
  type: VitalType;
  numericValue?: number | null; // Single number for glucose, heart rate, weight, etc.
  systolic?: number | null; // For blood pressure
  diastolic?: number | null; // For blood pressure
  unit: string; // 'mmHg', 'mg/dL', 'bpm', 'kg', '°C', '%'
  glucoseContext?: GlucoseContext | null;
  recordedDate: string; // YYYY-MM-DD
  recordedTime: string; // HH:mm
  statusTag: MetricStatus;
  notes?: string;
  createdAt?: string;
}

export interface VitalSummary {
  type: VitalType;
  latestValue: string;
  unit: string;
  statusTag: MetricStatus;
  recordedDate: string;
  trend: 'up' | 'down' | 'stable';
}
