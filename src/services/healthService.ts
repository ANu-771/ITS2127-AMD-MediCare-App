import { HealthRecord, VitalType } from '@/types/health';

export const healthService = {
  async getHealthRecords(userId: string, type?: VitalType): Promise<HealthRecord[]> {
    return [];
  },

  async addHealthRecord(record: Omit<HealthRecord, 'id'>): Promise<string> {
    return 'record-id';
  },

  async deleteHealthRecord(id: string): Promise<void> {
    // Scaffold ready for Firestore deleteDoc in Phase 5
  },
};

export default healthService;
