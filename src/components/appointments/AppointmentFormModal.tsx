import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme/colors';
import { Typography } from '@/constants/theme/typography';
import { Spacing } from '@/constants/theme/spacing';
import { BorderRadius } from '@/constants/theme/borderRadius';
import { Input } from '@/components/common/Input';
import { Button } from '@/components/common/Button';
import {
  DOCTOR_SPECIALTIES,
  type Appointment,
  type AppointmentStatus,
  type CreateAppointmentInput,
} from '@/types/appointment';
import {
  addDaysToDateString,
  getLocalTodayDateString,
  validateAppointmentInput,
} from '@/services/appointmentService';

interface AppointmentFormModalProps {
  visible: boolean;
  initialAppointment?: Appointment | null;
  defaultDate?: string | null;
  isSubmitting: boolean;
  serverError?: string | null;
  onClose: () => void;
  onSubmit: (data: CreateAppointmentInput) => Promise<void>;
}

const STATUS_OPTIONS: AppointmentStatus[] = ['Upcoming', 'Completed', 'Cancelled'];
const QUICK_TIMES = ['09:00', '11:30', '14:30', '17:00'];

export const AppointmentFormModal: React.FC<AppointmentFormModalProps> = ({
  visible,
  initialAppointment,
  defaultDate,
  isSubmitting,
  serverError,
  onClose,
  onSubmit,
}) => {
  const isEditing = Boolean(initialAppointment);
  const todayStr = getLocalTodayDateString();
  const tomorrowStr = addDaysToDateString(todayStr, 1);
  const nextWeekStr = addDaysToDateString(todayStr, 7);

  const [doctorName, setDoctorName] = useState(
    initialAppointment?.doctorName || ''
  );
  const [specialty, setSpecialty] = useState(
    initialAppointment?.specialty || ''
  );
  const [hospitalOrClinic, setHospitalOrClinic] = useState(
    initialAppointment?.hospitalOrClinic || ''
  );
  const [appointmentDate, setAppointmentDate] = useState(
    initialAppointment?.appointmentDate || defaultDate || tomorrowStr
  );
  const [appointmentTime, setAppointmentTime] = useState(
    initialAppointment?.appointmentTime || '09:00'
  );
  const [reason, setReason] = useState(initialAppointment?.reason || '');
  const [notes, setNotes] = useState(initialAppointment?.notes || '');
  const [status, setStatus] = useState<AppointmentStatus>(
    initialAppointment?.status || 'Upcoming'
  );
  const [reminderEnabled, setReminderEnabled] = useState<boolean>(
    initialAppointment?.reminderEnabled ?? true
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSave = async () => {
    const payload: CreateAppointmentInput = {
      doctorName: doctorName.trim(),
      specialty: specialty.trim(),
      hospitalOrClinic: hospitalOrClinic.trim(),
      appointmentDate: appointmentDate.trim(),
      appointmentTime: appointmentTime.trim(),
      reason: reason.trim(),
      notes: notes.trim(),
      status,
      reminderEnabled: status === 'Upcoming' ? reminderEnabled : false,
    };

    const err = validateAppointmentInput(payload);
    if (err) {
      setValidationError(err);
      return;
    }

    setValidationError(null);
    await onSubmit(payload);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={Colors.text.primary} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>
              {isEditing ? 'Edit Appointment' : 'New Appointment'}
            </Text>
            <View style={styles.headerSpacer} />
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {(validationError || serverError) && (
              <View style={styles.errorBanner}>
                <Ionicons
                  name="alert-circle"
                  size={18}
                  color={Colors.status.error}
                />
                <Text style={styles.errorBannerText}>
                  {validationError || serverError}
                </Text>
              </View>
            )}

            <Input
              label="Doctor Name *"
              placeholder="e.g. Dr. K. L. Wickramasinghe"
              value={doctorName}
              onChangeText={setDoctorName}
            />

            <Input
              label="Hospital or Clinic *"
              placeholder="e.g. Asiri Central Hospital, Colombo"
              value={hospitalOrClinic}
              onChangeText={setHospitalOrClinic}
            />

            <Text style={styles.sectionLabel}>Specialty (Optional)</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {DOCTOR_SPECIALTIES.map((item) => {
                const selected = specialty === item;
                return (
                  <TouchableOpacity
                    key={item}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => setSpecialty(selected ? '' : item)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selected && styles.chipTextSelected,
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Input
              label="Custom Specialty (Optional)"
              placeholder="Or type specialty here"
              value={specialty}
              onChangeText={setSpecialty}
            />

            <View style={styles.rowHeader}>
              <Text style={styles.sectionLabel}>Quick Dates</Text>
              <View style={styles.quickBtnRow}>
                {[
                  { label: 'Today', value: todayStr },
                  { label: 'Tomorrow', value: tomorrowStr },
                  { label: '+1 Week', value: nextWeekStr },
                ].map((preset) => (
                  <TouchableOpacity
                    key={preset.label}
                    style={[
                      styles.miniChip,
                      appointmentDate === preset.value && styles.miniChipActive,
                    ]}
                    onPress={() => setAppointmentDate(preset.value)}
                  >
                    <Text
                      style={[
                        styles.miniChipText,
                        appointmentDate === preset.value &&
                          styles.miniChipTextActive,
                      ]}
                    >
                      {preset.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.twoColRow}>
              <View style={styles.col}>
                <Input
                  label="Date (YYYY-MM-DD) *"
                  placeholder="2026-12-15"
                  value={appointmentDate}
                  onChangeText={setAppointmentDate}
                  autoCapitalize="none"
                />
              </View>
              <View style={styles.col}>
                <Input
                  label="Time (HH:mm) *"
                  placeholder="09:00"
                  value={appointmentTime}
                  onChangeText={setAppointmentTime}
                  autoCapitalize="none"
                />
              </View>
            </View>

            <View style={styles.quickTimesWrap}>
              {QUICK_TIMES.map((timeVal) => (
                <TouchableOpacity
                  key={timeVal}
                  style={[
                    styles.miniChip,
                    appointmentTime === timeVal && styles.miniChipActive,
                  ]}
                  onPress={() => setAppointmentTime(timeVal)}
                >
                  <Text
                    style={[
                      styles.miniChipText,
                      appointmentTime === timeVal && styles.miniChipTextActive,
                    ]}
                  >
                    {timeVal}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Input
              label="Reason for Appointment *"
              placeholder="e.g. Monthly checkup & blood test review"
              value={reason}
              onChangeText={setReason}
            />

            {isEditing && (
              <>
                <Text style={styles.sectionLabel}>Appointment Status</Text>
                <View style={styles.statusRow}>
                  {STATUS_OPTIONS.map((item) => {
                    const selected = status === item;
                    return (
                      <TouchableOpacity
                        key={item}
                        style={[
                          styles.statusChip,
                          selected && styles.statusChipSelected,
                        ]}
                        onPress={() => setStatus(item)}
                      >
                        <Text
                          style={[
                            styles.statusChipText,
                            selected && styles.statusChipTextSelected,
                          ]}
                        >
                          {item}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            <View style={styles.switchCard}>
              <View style={styles.switchTextWrap}>
                <Text style={styles.switchTitle}>Appointment Reminder</Text>
                <Text style={styles.switchSub}>
                  {status !== 'Upcoming'
                    ? `Reminders are turned off for ${status.toLowerCase()} appointments.`
                    : 'Notifies you 24 hours before (or earlier if less than 24h away).'}
                </Text>
              </View>
              <Switch
                value={status === 'Upcoming' ? reminderEnabled : false}
                onValueChange={setReminderEnabled}
                disabled={status !== 'Upcoming'}
                trackColor={{
                  false: Colors.border.dark,
                  true: Colors.primaryMuted,
                }}
                thumbColor={
                  reminderEnabled && status === 'Upcoming'
                    ? Colors.primary
                    : Colors.surfaceSubtle
                }
              />
            </View>

            <Input
              label="Additional Notes (Optional)"
              placeholder="e.g. Bring previous lab reports"
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
              style={styles.notesInput}
            />

            <View style={styles.actions}>
              <Button
                title="Cancel"
                onPress={onClose}
                variant="outline"
                style={styles.actionBtn}
                disabled={isSubmitting}
              />
              <Button
                title={isEditing ? 'Save Changes' : 'Save Appointment'}
                onPress={handleSave}
                variant="primary"
                style={styles.actionBtn}
                loading={isSubmitting}
                disabled={isSubmitting}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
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
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.status.errorBg,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  errorBannerText: {
    flex: 1,
    fontSize: Typography.fontSizes.xs,
    color: Colors.status.errorText,
  },
  sectionLabel: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.text.secondary,
    marginBottom: Spacing.xs,
  },
  chipRow: {
    gap: Spacing.xs,
    paddingBottom: Spacing.md,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  chipSelected: {
    backgroundColor: Colors.primaryUltraLight,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.text.secondary,
  },
  chipTextSelected: {
    color: Colors.primaryDark,
    fontWeight: Typography.fontWeights.semiBold,
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  quickBtnRow: {
    flexDirection: 'row',
    gap: 6,
  },
  quickTimesWrap: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: Spacing.md,
    marginTop: -Spacing.xs,
  },
  miniChip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  miniChipActive: {
    backgroundColor: Colors.primaryUltraLight,
    borderColor: Colors.primary,
  },
  miniChipText: {
    fontSize: 11,
    color: Colors.text.secondary,
    fontWeight: Typography.fontWeights.medium,
  },
  miniChipTextActive: {
    color: Colors.primaryDark,
    fontWeight: Typography.fontWeights.semiBold,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  col: {
    flex: 1,
  },
  statusRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  statusChip: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  statusChipSelected: {
    backgroundColor: Colors.primaryUltraLight,
    borderColor: Colors.primary,
  },
  statusChipText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.text.secondary,
  },
  statusChipTextSelected: {
    color: Colors.primaryDark,
    fontWeight: Typography.fontWeights.bold,
  },
  switchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: Colors.border.default,
    marginBottom: Spacing.md,
  },
  switchTextWrap: {
    flex: 1,
  },
  switchTitle: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.primary,
  },
  switchSub: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  notesInput: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  actionBtn: {
    flex: 1,
  },
});

export default AppointmentFormModal;
