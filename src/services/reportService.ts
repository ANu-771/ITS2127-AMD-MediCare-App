/**
 * PDF Report Service (Expo Print & Expo Sharing)
 * Compiles clinical summary HTML templates and shares high-resolution PDF health reports.
 */

import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export interface ReportData {
  patientName: string;
  generatedDate: string;
  activeMedicinesCount: number;
  adherenceRate: number;
  latestVitalsSummary: string;
}

export const reportService = {
  /**
   * Generate formatted clinical HTML summary template
   */
  generateHtmlTemplate(data: ReportData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>MediCare+ Health Report</title>
          <style>
            body { font-family: -apple-system, Roboto, sans-serif; padding: 32px; color: #0F172A; }
            .header { border-bottom: 3px solid #10B981; padding-bottom: 16px; margin-bottom: 24px; }
            .title { font-size: 26px; color: #10B981; margin: 0; }
            .subtitle { font-size: 14px; color: #64748B; margin-top: 4px; }
            .section { margin-bottom: 24px; }
            .card { background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 8px; padding: 16px; }
            .stat { font-size: 22px; font-weight: bold; color: #059669; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1 class="title">MediCare+ Clinical Health Summary</h1>
            <p class="subtitle">Your Health, Your Care. • Sri Lanka (Asia/Colombo) • Generated on ${data.generatedDate}</p>
          </div>
          <div class="section">
            <h3>Patient Information</h3>
            <p><strong>Name:</strong> ${data.patientName}</p>
            <p><strong>Country / Region:</strong> Sri Lanka</p>
          </div>
          <div class="section card">
            <h3>Medication Adherence Overview</h3>
            <p class="stat">${data.adherenceRate}% Compliance</p>
            <p>Active Prescriptions: ${data.activeMedicinesCount}</p>
          </div>
          <div class="section">
            <h3>Recent Vitals Record</h3>
            <p>${data.latestVitalsSummary}</p>
          </div>
          <div class="section" style="border-top: 1px solid #E2E8F0; padding-top: 12px; font-size: 11px; color: #64748B;">
            <p><strong>Emergency:</strong> Dial 1990 for Suwa Seriya Pre-Hospital Ambulance Service.</p>
            <p><em>Notice: This summary is generated from patient-recorded data for clinical consultation. It does not replace formal laboratory diagnostic reports.</em></p>
          </div>
        </body>
      </html>
    `;
  },

  /**
   * Render HTML to PDF and trigger native device share dialog
   */
  async exportHealthReportPdf(data: ReportData): Promise<void> {
    const html = this.generateHtmlTemplate(data);
    const { uri } = await Print.printToFileAsync({ html });

    const isAvailable = await Sharing.isAvailableAsync();
    if (isAvailable) {
      await Sharing.shareAsync(uri, {
        UTI: '.pdf',
        mimeType: 'application/pdf',
        dialogTitle: 'Share MediCare+ Health Summary',
      });
    }
  },
};

export default reportService;
