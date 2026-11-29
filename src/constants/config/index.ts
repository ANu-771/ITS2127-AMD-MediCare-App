/**
 * Application-wide configuration and defaults
 */

export const AppConfig = {
  name: 'MediCare+',
  tagline: 'Your Health, Your Care.',
  version: '1.0.0',
  supportEmail: 'support@medicareplus.app',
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
