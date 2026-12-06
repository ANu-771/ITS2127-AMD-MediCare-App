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
import { Badge, type BadgeVariant } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import {
  formatAppointmentDate,
  formatAppointmentTime,
} from '@/services/appointmentService';
import type { Appointment, AppointmentStatus } from '@/types/appointment';

interface AppointmentDetailModalProps {
  visible: boolean;
  appointment: Appointment | null;
  isSubmitting: boolean;
  onClose: () => void;
  onEdit: (appointment: Appointment) => void;
  onDelete: (appointment: Appointment) => void;
  onUpdateStatus: (appointment: Appointment, status: AppointmentStatus) => void;
}

function getStatusVariant(status: AppointmentStatus): BadgeVariant {
  if (status === 'Upcoming') return 'success';
  if (status === 'Completed') return 'neutral';
  return 'error';
}

export const AppointmentDetailModal: React.FC<AppointmentDetailModalProps> = ({
  visible,
  appointment,
  isSubmitting,
  onClose,
  onEdit,
  onDelete,
  onUpdateStatus,
}) => {
  if (!appointment) return null;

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
          <Text style={styles.headerTitle}>Appointment Details</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Card variant="elevated" style={styles.heroCard}>
            <View style={styles.heroTop}>
              <View style={styles.iconCircle}>
                <Ionicons name="medkit-outline" size={22} color={Colors.primaryDark} />
              </View>
              <Badge
                label={appointment.status}
                variant={getStatusVariant(appointment.status)}
              />
            </View>

            <Text style={styles.doctorName}>{appointment.doctorName}</Text>
            {appointment.specialty ? (
              <Text style={styles.specialty}>{appointment.specialty}</Text>
            ) : null}
            <Text style={styles.dateText}>
              {formatAppointmentDate(appointment.appointmentDate)} at{' '}
              {formatAppointmentTime(appointment.appointmentTime)}
            </Text>
          </Card>

          <Card variant="outlined" style={styles.detailCard}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Hospital / Clinic</Text>
              <Text style={styles.detailValue}>{appointment.hospitalOrClinic}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Reason for Visit</Text>
              <Text style={styles.detailValue}>{appointment.reason}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Local Reminder</Text>
              <Text style={styles.detailValue}>
                {appointment.status !== 'Upcoming'
                  ? `Off (${appointment.status})`
                  : appointment.reminderEnabled
                    ? 'On (24 hours before, or earlier if < 24h away)'
                    : 'Off'}
              </Text>
            </View>

            <View style={[styles.detailRow, styles.lastRow]}>
              <Text style={styles.detailLabel}>Notes</Text>
              <Text style={styles.detailValue}>
                {appointment.notes ? appointment.notes : 'No additional notes'}
              </Text>
            </View>
          </Card>

          {appointment.status === 'Upcoming' && (
            <View style={styles.quickStatusRow}>
              <Button
                title="Mark Completed"
                onPress={() => onUpdateStatus(appointment, 'Completed')}
                variant="outline"
                style={styles.actionBtn}
                disabled={isSubmitting}
              />
              <Button
                title="Cancel Visit"
                onPress={() => onUpdateStatus(appointment, 'Cancelled')}
                variant="ghost"
                style={styles.actionBtn}
                disabled={isSubmitting}
              />
            </View>
          )}

          <View style={styles.actions}>
            <Button
              title="Edit Appointment"
              onPress={() => onEdit(appointment)}
              variant="primary"
              style={styles.actionBtn}
              disabled={isSubmitting}
              icon={<Ionicons name="create-outline" size={16} color={Colors.text.inverse} />}
            />
            <Button
              title="Delete"
              onPress={() => onDelete(appointment)}
              variant="danger"
              style={styles.actionBtn}
              disabled={isSubmitting}
              icon={<Ionicons name="trash-outline" size={16} color={Colors.text.inverse} />}
            />
          </View>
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
  headerSpacer: {
    width: 32,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  heroCard: {
    marginBottom: Spacing.md,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryUltraLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doctorName: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  specialty: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.primaryDark,
    marginTop: 2,
  },
  dateText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text.secondary,
    marginTop: Spacing.xs,
  },
  detailCard: {
    marginBottom: Spacing.md,
  },
  detailRow: {
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.light,
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  detailLabel: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.primary,
  },
  quickStatusRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionBtn: {
    flex: 1,
  },
});

export default AppointmentDetailModal;
