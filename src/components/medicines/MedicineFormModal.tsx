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
  COMMON_INSTRUCTIONS,
  INTAKE_FREQUENCIES,
  MEDICINE_TYPES,
  type CreateMedicineInput,
  type IntakeFrequency,
  type Medicine,
  type MedicineType,
} from '@/types/medication';
import {
  getDefaultTimesForFrequency,
  medicationValidation,
} from '@/services/medicationService';
import {
  buildIntervalPreview,
  formatTime12Hour,
  normalizeAndSortTimes,
  normalizeTimeString,
} from '@/services/scheduleService';

const INTERVAL_PRESETS = [4, 6, 8, 12, 24];
const TIME_PRESETS = ['06:00', '08:00', '12:00', '18:00', '20:00'];

interface MedicineFormModalProps {
  visible: boolean;
  initialMedicine?: Medicine | null;
  isSubmitting: boolean;
  serverError?: string | null;
  onClose: () => void;
  onSubmit: (data: CreateMedicineInput) => Promise<void>;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const MedicineFormModal: React.FC<MedicineFormModalProps> = ({
  visible,
  initialMedicine,
  isSubmitting,
  serverError,
  onClose,
  onSubmit,
}) => {
  const isEditing = Boolean(initialMedicine);

  const [medicineName, setMedicineName] = useState(initialMedicine?.medicineName ?? '');
  const [medicineType, setMedicineType] = useState<MedicineType>(
    initialMedicine?.medicineType ?? 'Tablet'
  );
  const [dosage, setDosage] = useState(initialMedicine?.dosage ?? '');
  const [frequency, setFrequency] = useState<IntakeFrequency>(
    initialMedicine?.frequency ?? 'Once Daily'
  );
  const [intervalHoursInput, setIntervalHoursInput] = useState(
    initialMedicine?.intervalHours ? String(initialMedicine.intervalHours) : '6'
  );
  const [firstDoseTime, setFirstDoseTime] = useState(
    initialMedicine?.firstDoseTime ?? '06:00'
  );
  const [customTimes, setCustomTimes] = useState<string[]>(
    initialMedicine?.frequency === 'Specific Times'
      ? normalizeAndSortTimes(initialMedicine.scheduledTimes)
      : ['08:00']
  );
  const [newTimeInput, setNewTimeInput] = useState('');
  const [timeInputError, setTimeInputError] = useState<string | null>(null);
  const [instructions, setInstructions] = useState(
    initialMedicine?.instructions ?? 'After Meal'
  );
  const [startDate, setStartDate] = useState(
    initialMedicine?.startDate ?? getTodayDateString()
  );
  const [endDate, setEndDate] = useState(initialMedicine?.endDate ?? '');
  const [notes, setNotes] = useState(initialMedicine?.notes ?? '');
  const [isActive, setIsActive] = useState(initialMedicine?.isActive ?? true);
  const [remindersEnabled, setRemindersEnabled] = useState(
    initialMedicine?.remindersEnabled ?? true
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const addSpecificTime = (rawValue: string) => {
    const normalized = normalizeTimeString(rawValue);
    if (!normalized) {
      setTimeInputError('Use 24-hour HH:mm format (e.g. 07:00 or 19:30).');
      return;
    }
    if (customTimes.includes(normalized)) {
      setTimeInputError(`${formatTime12Hour(normalized)} is already added.`);
      return;
    }
    const updated = normalizeAndSortTimes([...customTimes, normalized]);
    setCustomTimes(updated);
    setNewTimeInput('');
    setTimeInputError(null);
    if (fieldErrors.scheduledTimes) {
      setFieldErrors((prev) => ({ ...prev, scheduledTimes: '' }));
    }
  };

  const removeSpecificTime = (targetTime: string) => {
    setCustomTimes((prev) => prev.filter((t) => t !== targetTime));
  };

  const handleSave = async () => {
    if (isSubmitting) return;

    const normalizedFirst = normalizeTimeString(firstDoseTime);
    const parsedInterval = Number(intervalHoursInput.trim());
    const sortedSpecific = normalizeAndSortTimes(customTimes);

    const errors = medicationValidation.validateMedicineForm({
      medicineName,
      dosage,
      frequency,
      intervalHours: frequency === 'Custom Interval' ? intervalHoursInput : null,
      firstDoseTime: frequency === 'Custom Interval' ? firstDoseTime : null,
      scheduledTimes: frequency === 'Specific Times' ? sortedSpecific : undefined,
      startDate,
      endDate: endDate || null,
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    let scheduledTimes: string[] = [];
    let intervalHours: number | null = null;
    let savedFirstDoseTime: string | null = null;

    if (frequency === 'Custom Interval') {
      intervalHours = parsedInterval;
      savedFirstDoseTime = normalizedFirst;
      scheduledTimes = normalizedFirst ? [normalizedFirst] : [];
    } else if (frequency === 'Specific Times') {
      scheduledTimes = sortedSpecific;
    } else {
      scheduledTimes = getDefaultTimesForFrequency(frequency);
    }

    await onSubmit({
      medicineName: medicineName.trim(),
      medicineType,
      dosage: dosage.trim(),
      instructions: instructions.trim(),
      frequency,
      scheduledTimes,
      intervalHours,
      firstDoseTime: savedFirstDoseTime,
      startDate: startDate.trim(),
      endDate: endDate.trim() ? endDate.trim() : null,
      notes: notes.trim(),
      isActive,
      remindersEnabled: frequency === 'As Needed' ? false : remindersEnabled,
    });
  };

  const selectedFreqMeta = INTAKE_FREQUENCIES.find((f) => f.value === frequency);
  const parsedPreviewInterval = Number(intervalHoursInput.trim());
  const intervalPreview =
    frequency === 'Custom Interval'
      ? buildIntervalPreview(firstDoseTime, parsedPreviewInterval, 4)
      : [];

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
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} disabled={isSubmitting}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>
              {isEditing ? 'Edit Medicine' : 'Add Medicine'}
            </Text>
            <View style={{ width: 50 }} />
          </View>

          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {serverError && (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={18} color={Colors.status.error} />
                <Text style={styles.errorBannerText}>{serverError}</Text>
              </View>
            )}

            <Input
              label="Medicine Name *"
              placeholder="e.g. Metformin, Amoxicillin, Paracetamol"
              value={medicineName}
              onChangeText={(text) => {
                setMedicineName(text);
                if (fieldErrors.medicineName) {
                  setFieldErrors((prev) => ({ ...prev, medicineName: '' }));
                }
              }}
              error={fieldErrors.medicineName || undefined}
              editable={!isSubmitting}
            />

            <Text style={styles.label}>Medicine Type *</Text>
            <View style={styles.chipRow}>
              {MEDICINE_TYPES.map((typeOption) => {
                const selected = medicineType === typeOption;
                return (
                  <TouchableOpacity
                    key={typeOption}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => setMedicineType(typeOption)}
                    disabled={isSubmitting}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {typeOption}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Input
              label="Dosage *"
              placeholder="e.g. 500 mg, 5 ml, 1 tablet"
              value={dosage}
              onChangeText={(text) => {
                setDosage(text);
                if (fieldErrors.dosage) {
                  setFieldErrors((prev) => ({ ...prev, dosage: '' }));
                }
              }}
              error={fieldErrors.dosage || undefined}
              editable={!isSubmitting}
            />

            <Text style={styles.label}>Frequency *</Text>
            <View style={styles.chipRow}>
              {INTAKE_FREQUENCIES.map((freqOption) => {
                const selected = frequency === freqOption.value;
                return (
                  <TouchableOpacity
                    key={freqOption.value}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => setFrequency(freqOption.value)}
                    disabled={isSubmitting}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {freqOption.value}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {selectedFreqMeta && (
              <Text style={styles.helperText}>Schedule: {selectedFreqMeta.helper}</Text>
            )}

            {frequency === 'Custom Interval' && (
              <View style={styles.scheduleSection}>
                <Text style={styles.label}>Interval in Hours (1–24) *</Text>
                <View style={styles.chipRow}>
                  {INTERVAL_PRESETS.map((hrs) => {
                    const selected = intervalHoursInput.trim() === String(hrs);
                    return (
                      <TouchableOpacity
                        key={hrs}
                        style={[styles.chip, selected && styles.chipSelected]}
                        onPress={() => {
                          setIntervalHoursInput(String(hrs));
                          if (fieldErrors.intervalHours) {
                            setFieldErrors((prev) => ({ ...prev, intervalHours: '' }));
                          }
                        }}
                        disabled={isSubmitting}
                      >
                        <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                          Every {hrs}h
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Input
                  placeholder="Enter hours (e.g. 6)"
                  keyboardType="number-pad"
                  value={intervalHoursInput}
                  onChangeText={(text) => {
                    setIntervalHoursInput(text);
                    if (fieldErrors.intervalHours) {
                      setFieldErrors((prev) => ({ ...prev, intervalHours: '' }));
                    }
                  }}
                  error={fieldErrors.intervalHours || undefined}
                  editable={!isSubmitting}
                />

                <Text style={styles.label}>First Dose Time (HH:mm, 24-hour) *</Text>
                <View style={styles.chipRow}>
                  {TIME_PRESETS.slice(0, 4).map((t) => {
                    const selected = normalizeTimeString(firstDoseTime) === t;
                    return (
                      <TouchableOpacity
                        key={t}
                        style={[styles.chip, selected && styles.chipSelected]}
                        onPress={() => {
                          setFirstDoseTime(t);
                          if (fieldErrors.firstDoseTime) {
                            setFieldErrors((prev) => ({ ...prev, firstDoseTime: '' }));
                          }
                        }}
                        disabled={isSubmitting}
                      >
                        <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                          {formatTime12Hour(t)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Input
                  placeholder="06:00"
                  value={firstDoseTime}
                  onChangeText={(text) => {
                    setFirstDoseTime(text);
                    if (fieldErrors.firstDoseTime) {
                      setFieldErrors((prev) => ({ ...prev, firstDoseTime: '' }));
                    }
                  }}
                  error={fieldErrors.firstDoseTime || undefined}
                  autoCapitalize="none"
                  editable={!isSubmitting}
                />

                {intervalPreview.length > 0 && (
                  <View style={styles.previewBox}>
                    <Text style={styles.previewTitle}>
                      Continuous Schedule Preview (Every {parsedPreviewInterval}h):
                    </Text>
                    <Text style={styles.previewText}>
                      {intervalPreview
                        .map((p) => (p.nextDay ? `${p.time} (+1 day)` : p.time))
                        .join(' → ')}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {frequency === 'Specific Times' && (
              <View style={styles.scheduleSection}>
                <Text style={styles.label}>Selected Daily Reminder Times *</Text>
                <View style={styles.addTimeRow}>
                  <View style={styles.addTimeInputWrap}>
                    <Input
                      placeholder="e.g. 07:00 or 19:30"
                      value={newTimeInput}
                      onChangeText={(text) => {
                        setNewTimeInput(text);
                        if (timeInputError) setTimeInputError(null);
                      }}
                      autoCapitalize="none"
                      containerStyle={{ marginBottom: 0 }}
                      editable={!isSubmitting}
                    />
                  </View>
                  <Button
                    title="+ Add"
                    onPress={() => addSpecificTime(newTimeInput)}
                    variant="secondary"
                    size="sm"
                    disabled={isSubmitting}
                  />
                </View>

                {(timeInputError || fieldErrors.scheduledTimes) && (
                  <Text style={styles.inlineErrorText}>
                    {timeInputError || fieldErrors.scheduledTimes}
                  </Text>
                )}

                <View style={[styles.chipRow, { marginTop: Spacing.sm }]}>
                  {TIME_PRESETS.map((preset) => (
                    <TouchableOpacity
                      key={preset}
                      style={styles.chip}
                      onPress={() => addSpecificTime(preset)}
                      disabled={isSubmitting}
                    >
                      <Text style={styles.chipText}>+ {formatTime12Hour(preset)}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {customTimes.length === 0 ? (
                  <Text style={styles.emptyTimesText}>
                    No times selected yet. Add at least one daily time.
                  </Text>
                ) : (
                  <View style={styles.selectedTimesWrap}>
                    {customTimes.map((t) => (
                      <View key={t} style={styles.selectedTimePill}>
                        <Text style={styles.selectedTimeText}>
                          {formatTime12Hour(t)}
                        </Text>
                        <TouchableOpacity
                          onPress={() => removeSpecificTime(t)}
                          disabled={isSubmitting}
                          accessibilityLabel={`Remove ${t}`}
                        >
                          <Ionicons
                            name="close-circle"
                            size={16}
                            color={Colors.primaryDark}
                          />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}

            <Text style={styles.label}>Instructions</Text>
            <View style={styles.chipRow}>
              {COMMON_INSTRUCTIONS.map((instr) => {
                const selected = instructions === instr;
                return (
                  <TouchableOpacity
                    key={instr}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => setInstructions(instr)}
                    disabled={isSubmitting}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {instr}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Input
              placeholder="Custom instructions (e.g. Take with plenty of water)"
              value={instructions}
              onChangeText={setInstructions}
              editable={!isSubmitting}
            />

            <Input
              label="Start Date (YYYY-MM-DD) *"
              placeholder="2026-12-06"
              value={startDate}
              onChangeText={(text) => {
                setStartDate(text);
                if (fieldErrors.startDate) {
                  setFieldErrors((prev) => ({ ...prev, startDate: '' }));
                }
              }}
              error={fieldErrors.startDate || undefined}
              editable={!isSubmitting}
            />

            <Input
              label="End Date (Optional, YYYY-MM-DD)"
              placeholder="Leave empty for ongoing treatment"
              value={endDate}
              onChangeText={(text) => {
                setEndDate(text);
                if (fieldErrors.endDate) {
                  setFieldErrors((prev) => ({ ...prev, endDate: '' }));
                }
              }}
              error={fieldErrors.endDate || undefined}
              editable={!isSubmitting}
            />

            <Input
              label="Notes (Optional)"
              placeholder="Doctor instructions, clinic, or side-effect notes"
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
              style={styles.multilineInput}
              editable={!isSubmitting}
            />

            <View style={styles.statusRow}>
              <View style={styles.statusTextWrap}>
                <Text style={styles.statusLabel}>Active Prescription</Text>
                <Text style={styles.statusSub}>
                  Turn off to mark completed/paused without deleting dose history.
                </Text>
              </View>
              <Switch
                value={isActive}
                onValueChange={setIsActive}
                trackColor={{ false: Colors.border.dark, true: Colors.primaryLight }}
                thumbColor={isActive ? Colors.primaryDark : Colors.surfaceSubtle}
                disabled={isSubmitting}
              />
            </View>

            <View style={styles.statusRow}>
              <View style={styles.statusTextWrap}>
                <Text style={styles.statusLabel}>Medicine Reminders</Text>
                <Text style={styles.statusSub}>
                  {frequency === 'As Needed'
                    ? 'As Needed medicines do not use scheduled notifications.'
                    : 'Schedule local notifications for your daily dose times.'}
                </Text>
              </View>
              <Switch
                value={frequency === 'As Needed' ? false : remindersEnabled}
                onValueChange={setRemindersEnabled}
                trackColor={{ false: Colors.border.dark, true: Colors.primaryLight }}
                thumbColor={
                  remindersEnabled && frequency !== 'As Needed'
                    ? Colors.primaryDark
                    : Colors.surfaceSubtle
                }
                disabled={isSubmitting || frequency === 'As Needed' || !isActive}
              />
            </View>

            <Button
              title={isEditing ? 'Update Medicine' : 'Save Medicine'}
              onPress={handleSave}
              variant="primary"
              size="lg"
              loading={isSubmitting}
              disabled={isSubmitting}
              style={styles.saveButton}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: Colors.background,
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
  cancelText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text.secondary,
    fontWeight: Typography.fontWeights.medium,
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
  label: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.text.secondary,
    marginBottom: Spacing.xs,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border.default,
    backgroundColor: Colors.surfaceSubtle,
  },
  chipSelected: {
    backgroundColor: Colors.primaryUltraLight,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    fontWeight: Typography.fontWeights.medium,
  },
  chipTextSelected: {
    color: Colors.primaryDark,
    fontWeight: Typography.fontWeights.bold,
  },
  helperText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.primaryDark,
    marginTop: -Spacing.xs,
    marginBottom: Spacing.md,
  },
  multilineInput: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.xs,
    marginBottom: Spacing.lg,
  },
  statusTextWrap: {
    flex: 1,
    marginRight: Spacing.md,
  },
  statusLabel: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.primary,
  },
  statusSub: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.status.errorBg,
    borderWidth: 1,
    borderColor: Colors.status.error,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  errorBannerText: {
    flex: 1,
    fontSize: Typography.fontSizes.xs,
    color: Colors.status.errorText,
    fontWeight: Typography.fontWeights.medium,
  },
  saveButton: {
    marginBottom: Spacing.xl,
  },
  scheduleSection: {
    backgroundColor: Colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  previewBox: {
    backgroundColor: Colors.primaryUltraLight,
    borderWidth: 1,
    borderColor: Colors.primaryMuted,
    borderRadius: BorderRadius.sm,
    padding: Spacing.sm,
    marginTop: -Spacing.xs,
  },
  previewTitle: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.primaryDark,
    marginBottom: 2,
  },
  previewText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.primary,
  },
  addTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  addTimeInputWrap: {
    flex: 1,
  },
  inlineErrorText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.status.error,
    marginTop: Spacing.xs,
  },
  emptyTimesText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
  },
  selectedTimesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  selectedTimePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primaryUltraLight,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
  },
  selectedTimeText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.primaryDark,
  },
});

export default MedicineFormModal;
