/**
 * Application-wide configuration and defaults
 * Configured with Sri Lankan Healthcare localization (DD/MM/YYYY, LKR, +94, Asia/Colombo)
 */

import { LocaleConfig } from '../localization';

export const AppConfig = {
  name: 'MediCare+',
  tagline: 'Your Health, Your Care.',
  version: '1.0.0',
  supportEmail: 'support@medicareplus.lk',
  locale: LocaleConfig,
  defaultRefillThreshold: 5,
  defaultNotificationLeadTimeMinutes: 120, // 2 hours
  maxPrescriptionUploadSizeBytes: 5 * 1024 * 1024, // 5MB
  clinicalReferenceRanges: {
    bloodPressure: {
      systolicNormalMax: 120,
      systolicElevatedMax: 129,
      diastolicNormalMax: 80,
    },
    glucose: {
      fastingNormalMax: 100,
      fastingPreDiabetesMax: 125,
      postMealNormalMax: 140,
    },
    heartRate: {
      restingNormalMin: 60,
      restingNormalMax: 100,
    },
    oxygenSaturation: {
      normalMin: 95,
    },
  },
} as const;

export * from '../localization';
