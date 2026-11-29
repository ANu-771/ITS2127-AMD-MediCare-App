/**
 * Dose Log Service (Cloud Firestore)
 * Reusable client service for tracking daily dose compliance and adherence.
 */

import { DoseLog, DoseStatus, DailyAdherence } from '@/types/medication';

export const doseLogService = {
  /**
   * Fetch dose logs for a specific date
   */
  async getDoseLogsByDate(userId: string, date: string): Promise<DoseLog[]> {
    return [];
  },

  /**
   * Log dose status (taken, skipped, missed)
   */
  async logDoseStatus(
    userId: string,
    medicineId: string,
    status: DoseStatus,
    scheduledDate: string,
    scheduledTime: string,
    notes?: string
  ): Promise<string> {
    return 'log-id';
  },

  /**
   * Calculate monthly adherence percentage
   */
  async getMonthlyAdherence(userId: string, year: number, month: number): Promise<DailyAdherence[]> {
    return [];
  },
};

export default doseLogService;
