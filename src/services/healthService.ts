/**
 * Health Records Service (Cloud Firestore)
 * Reusable client service for recording and retrieving vitals and biometric logs.
 */

import { HealthRecord, VitalType } from '@/types/health';

export const healthService = {
  /**
   * Fetch health records by user and optional metric type
   */
  async getHealthRecords(userId: string, type?: VitalType): Promise<HealthRecord[]> {
    return [];
  },

  /**
   * Add a new vital metric measurement
   */
  async addHealthRecord(record: Omit<HealthRecord, 'id'>): Promise<string> {
    return 'record-id';
  },

  /**
   * Delete a health record
   */
  async deleteHealthRecord(id: string): Promise<void> {
    // Scaffold ready for Firestore deleteDoc in Phase 5
  },
};

export default healthService;
