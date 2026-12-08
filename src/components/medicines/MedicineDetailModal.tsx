import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme/colors';
import { Typography } from '@/constants/theme/typography';
import { Spacing } from '@/constants/theme/spacing';
import { BorderRadius } from '@/constants/theme/borderRadius';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import {
  formatLocalDateKey,
  formatMedicineScheduleSummary,
  formatTime12Hour,
  getScheduledTimesForDate,
  isPrnMedicine,
} from '@/services/scheduleService';
import type { DoseLog, Medicine } from '@/types/medication';

interface MedicineDetailModalProps {
  visible: boolean;
  medicine: Medicine | null;
  doseLogs: DoseLog[];
  onClose: () => void;
  onEdit: (medicine: Medicine) => void;
  onDelete: (medicine: Medicine) => void;
}

function formatDateDisplay(isoOrDate: string | null | undefined): string {
  if (!isoOrDate) return 'Ongoing';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoOrDate);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  const d = String(parsed.getDate()).padStart(2, '0');
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const y = parsed.getFullYear();
  return `${d}/${m}/${y}`;
}

function formatScheduledDateTime(dt: string): string {
  if (!dt) return 'Unknown';
  const [datePart, timePart] = dt.split('T');
  const dateFormatted = formatDateDisplay(datePart);
  if (!timePart) return dateFormatted;
  return `${dateFormatted} • ${timePart}`;
}

export const MedicineDetailModal: React.FC<MedicineDetailModalProps> = ({
  visible,
  medicine,
  doseLogs,
  onClose,
  onEdit,
  onDelete,
}) => {
  if (!medicine) return null;

  const medicineLogs = doseLogs.filter((d) => d.medicineId === medicine.medicineId);
  const todayTimes = getScheduledTimesForDate(
    medicine,
    formatLocalDateKey(new Date())
  );
  const scheduleSummary = formatMedicineScheduleSummary(medicine);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={Colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Medicine Details</Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          <Card variant="elevated" style={styles.summaryCard}>
            <View style={styles.topRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="medkit" size={28} color={Colors.primary} />
              </View>
              <View style={styles.titleWrap}>
                <Text style={styles.medName}>{medicine.medicineName}</Text>
                <Text style={styles.medSub}>
                  {medicine.medicineType} • {medicine.dosage}
                </Text>
              </View>
              <Badge
                label={medicine.isActive ? 'Active' : 'Inactive'}
                variant={medicine.isActive ? 'success' : 'neutral'}
              />
            </View>
          </Card>

          <Card variant="outlined" style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Frequency</Text>
              <Text style={styles.detailValue}>{medicine.frequency}</Text>
            </View>
            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Schedule</Text>
              <Text style={styles.detailValue}>{scheduleSummary}</Text>
            </View>
            {medicine.frequency === 'Custom Interval' && (
              <>
                <View style={styles.divider} />
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Today&apos;s Scheduled Doses</Text>
                  <Text style={styles.detailValue}>
                    {todayTimes.length > 0
                      ? todayTimes.map(formatTime12Hour).join(', ')
                      : 'No doses due today'}
                  </Text>
                </View>
              </>
            )}
            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Instructions</Text>
              <Text style={styles.detailValue}>
                {medicine.instructions || 'No special instructions'}
              </Text>
            </View>
            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Treatment Period</Text>
              <Text style={styles.detailValue}>
                {formatDateDisplay(medicine.startDate)} → {formatDateDisplay(medicine.endDate)}
              </Text>
            </View>
            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Local Reminders</Text>
              <Text style={styles.detailValue}>
                {!medicine.isActive
                  ? 'Off (Medicine Inactive)'
                  : isPrnMedicine(medicine)
                    ? 'Off (As Needed)'
                    : medicine.remindersEnabled
                      ? 'Enabled'
                      : 'Disabled'}
              </Text>
            </View>
            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Notes</Text>
              <Text style={styles.detailValue}>
                {medicine.notes || 'None'}
              </Text>
            </View>
          </Card>

          <View style={styles.actionRow}>
            <Button
              title="Edit Medicine"
              onPress={() => onEdit(medicine)}
              variant="secondary"
              size="md"
              icon={<Ionicons name="create-outline" size={18} color={Colors.primaryDark} />}
              style={{ flex: 1 }}
            />
            <Button
              title="Delete"
              onPress={() => onDelete(medicine)}
              variant="outline"
              size="md"
              icon={<Ionicons name="trash-outline" size={18} color={Colors.status.error} />}
              textStyle={{ color: Colors.status.error }}
              style={{ flex: 1, borderColor: Colors.status.error }}
            />
          </View>

          <Text style={styles.sectionTitle}>
            Recorded Dose History ({medicineLogs.length})
          </Text>

          {medicineLogs.length === 0 ? (
            <Card variant="flat" style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                No doses have been recorded for {medicine.medicineName} yet.
              </Text>
            </Card>
          ) : (
            medicineLogs.map((log) => (
              <Card key={log.doseId} variant="outlined" style={styles.logCard}>
                <View style={styles.logRow}>
                  <View style={styles.logInfo}>
                    <Text style={styles.logTime}>
                      {formatScheduledDateTime(log.scheduledDateTime)}
                    </Text>
                    {log.notes ? <Text style={styles.logNotes}>{log.notes}</Text> : null}
                  </View>
                  <Badge
                    label={
                      log.status === 'taken'
                        ? 'Taken'
                        : log.status === 'skipped'
                          ? 'Skipped'
                          : 'Missed'
                    }
                    variant={
                      log.status === 'taken'
                        ? 'success'
                        : log.status === 'skipped'
                          ? 'warning'
                          : 'error'
                    }
                  />
                </View>
              </Card>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.backgroundSecondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.light,
  },
  closeBtn: {
    padding: Spacing.xs,
  },
  headerTitle: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  body: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  summaryCard: {
    marginBottom: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryUltraLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    flex: 1,
  },
  medName: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  medSub: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  detailsCard: {
    marginBottom: Spacing.lg,
  },
  detailRow: {
    paddingVertical: Spacing.xs,
  },
  detailLabel: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
  },
  detailValue: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.text.primary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border.light,
    marginVertical: Spacing.sm,
  },
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
    marginBottom: Spacing.sm,
  },
  emptyCard: {
    alignItems: 'center',
    padding: Spacing.lg,
  },
  emptyText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text.secondary,
    textAlign: 'center',
  },
  logCard: {
    marginBottom: Spacing.sm,
    padding: Spacing.md,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  logInfo: {
    flex: 1,
  },
  logTime: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.primary,
  },
  logNotes: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
});

export default MedicineDetailModal;
