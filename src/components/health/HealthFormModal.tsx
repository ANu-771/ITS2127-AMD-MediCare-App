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
  HEALTH_RECORD_CATEGORIES,
  type CreateHealthRecordInput,
  type HealthRecord,
  type HealthRecordType,
} from '@/types/health';
import {
  buildLocalRecordedAtIso,
  extractLocalDateAndTime,
  getCategoryMeta,
  getLocalCurrentTimeKey,
  getLocalTodayDateKey,
  validateHealthRecordInput,
} from '@/services/healthAnalyticsService';

interface HealthFormModalProps {
  visible: boolean;
  initialRecord?: HealthRecord | null;
  initialType?: HealthRecordType;
  isSubmitting: boolean;
  serverError?: string | null;
  onClose: () => void;
  onSubmit: (data: CreateHealthRecordInput) => Promise<void>;
}

export const HealthFormModal: React.FC<HealthFormModalProps> = ({
  visible,
  initialRecord,
  initialType = 'blood_pressure',
  isSubmitting,
  serverError,
  onClose,
  onSubmit,
}) => {
  const isEditing = Boolean(initialRecord);
  const initialDateTime = initialRecord
    ? extractLocalDateAndTime(initialRecord.recordedAt)
    : { dateKey: getLocalTodayDateKey(), timeKey: getLocalCurrentTimeKey() };

  const startingType = initialRecord?.recordType || initialType;
  const startingMeta = getCategoryMeta(startingType);

  const [recordType, setRecordType] = useState<HealthRecordType>(startingType);
  const [unit, setUnit] = useState<string>(
    initialRecord?.unit || startingMeta.defaultUnit
  );
  const [primaryText, setPrimaryText] = useState<string>(
    initialRecord ? String(initialRecord.value) : ''
  );
  const [secondaryText, setSecondaryText] = useState<string>(
    initialRecord?.secondaryValue !== null &&
      initialRecord?.secondaryValue !== undefined
      ? String(initialRecord.secondaryValue)
      : ''
  );
  const [dateKey, setDateKey] = useState<string>(initialDateTime.dateKey);
  const [timeKey, setTimeKey] = useState<string>(initialDateTime.timeKey);
  const [notes, setNotes] = useState<string>(initialRecord?.notes || '');
  const [validationError, setValidationError] = useState<string | null>(null);

  const activeMeta = getCategoryMeta(recordType);

  const handleSelectCategory = (nextType: HealthRecordType) => {
    const meta = getCategoryMeta(nextType);
    setRecordType(nextType);
    setUnit(meta.defaultUnit);
    setPrimaryText('');
    setSecondaryText('');
    setValidationError(null);
  };

  const handleResetToNow = () => {
    setDateKey(getLocalTodayDateKey());
    setTimeKey(getLocalCurrentTimeKey());
    setValidationError(null);
  };

  const handleSave = async () => {
    const cleanedPrimary = primaryText.trim();
    const cleanedSecondary = secondaryText.trim();

    if (!cleanedPrimary) {
      setValidationError(
        recordType === 'blood_pressure'
          ? 'Please enter the systolic value (mmHg).'
          : `Please enter a ${activeMeta.label.toLowerCase()} reading.`
      );
      return;
    }

    const parsedPrimary = Number(cleanedPrimary);
    if (!Number.isFinite(parsedPrimary)) {
      setValidationError('Please enter a valid number.');
      return;
    }

    let parsedSecondary: number | null = null;
    if (recordType === 'blood_pressure') {
      if (!cleanedSecondary) {
        setValidationError('Please enter the diastolic value (mmHg).');
        return;
      }
      const numSec = Number(cleanedSecondary);
      if (!Number.isFinite(numSec)) {
        setValidationError('Please enter a valid diastolic number.');
        return;
      }
      parsedSecondary = numSec;
    }

    const recordedAt = buildLocalRecordedAtIso(dateKey, timeKey);
    if (!recordedAt) {
      setValidationError('Use YYYY-MM-DD for date and HH:mm (24-hour) for time.');
      return;
    }

    const payload: CreateHealthRecordInput = {
      recordType,
      value: parsedPrimary,
      secondaryValue: parsedSecondary,
      unit,
      recordedAt,
      notes: notes.trim(),
    };

    const err = validateHealthRecordInput(payload);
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
              {isEditing ? 'Edit Health Record' : 'Add Health Record'}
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

            <Text style={styles.sectionLabel}>Measurement Category</Text>
            <View style={styles.categoryWrap}>
              {HEALTH_RECORD_CATEGORIES.map((cat) => {
                const selected = recordType === cat.type;
                return (
                  <TouchableOpacity
                    key={cat.type}
                    style={[
                      styles.categoryChip,
                      selected && styles.categoryChipSelected,
                    ]}
                    disabled={isEditing}
                    onPress={() => handleSelectCategory(cat.type)}
                  >
                    <Ionicons
                      name={cat.icon as keyof typeof Ionicons.glyphMap}
                      size={15}
                      color={selected ? Colors.primaryDark : Colors.text.secondary}
                    />
                    <Text
                      style={[
                        styles.categoryChipText,
                        selected && styles.categoryChipTextSelected,
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {recordType === 'blood_pressure' && (
              <View style={styles.bpRow}>
                <View style={styles.bpCol}>
                  <Input
                    label="Systolic (mmHg) *"
                    placeholder="e.g. 120"
                    keyboardType="numeric"
                    value={primaryText}
                    onChangeText={setPrimaryText}
                  />
                </View>
                <View style={styles.bpCol}>
                  <Input
                    label="Diastolic (mmHg) *"
                    placeholder="e.g. 80"
                    keyboardType="numeric"
                    value={secondaryText}
                    onChangeText={setSecondaryText}
                  />
                </View>
              </View>
            )}

            {recordType === 'blood_glucose' && (
              <>
                <Text style={styles.sectionLabel}>Unit</Text>
                <View style={styles.unitRow}>
                  {activeMeta.allowedUnits.map((u) => (
                    <TouchableOpacity
                      key={u}
                      style={[styles.unitChip, unit === u && styles.unitChipSelected]}
                      onPress={() => setUnit(u)}
                    >
                      <Text
                        style={[
                          styles.unitChipText,
                          unit === u && styles.unitChipTextSelected,
                        ]}
                      >
                        {u}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Input
                  label={`Blood Glucose Value (${unit}) *`}
                  placeholder={unit === 'mg/dL' ? 'e.g. 96' : 'e.g. 5.3'}
                  keyboardType="decimal-pad"
                  value={primaryText}
                  onChangeText={setPrimaryText}
                />
              </>
            )}

            {recordType === 'weight' && (
              <Input
                label="Weight (kg) *"
                placeholder="e.g. 68.5"
                keyboardType="decimal-pad"
                value={primaryText}
                onChangeText={setPrimaryText}
              />
            )}

            {recordType === 'heart_rate' && (
              <Input
                label="Heart Rate (BPM) *"
                placeholder="e.g. 72"
                keyboardType="numeric"
                value={primaryText}
                onChangeText={setPrimaryText}
              />
            )}

            {recordType === 'temperature' && (
              <>
                <Text style={styles.sectionLabel}>Unit</Text>
                <View style={styles.unitRow}>
                  {activeMeta.allowedUnits.map((u) => (
                    <TouchableOpacity
                      key={u}
                      style={[styles.unitChip, unit === u && styles.unitChipSelected]}
                      onPress={() => setUnit(u)}
                    >
                      <Text
                        style={[
                          styles.unitChipText,
                          unit === u && styles.unitChipTextSelected,
                        ]}
                      >
                        {u}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Input
                  label={`Body Temperature (${unit}) *`}
                  placeholder={unit === '°C' ? 'e.g. 36.8' : 'e.g. 98.2'}
                  keyboardType="decimal-pad"
                  value={primaryText}
                  onChangeText={setPrimaryText}
                />
              </>
            )}

            <View style={styles.dateTimeHeader}>
              <Text style={styles.sectionLabel}>Measurement Date & Time (Local)</Text>
              <TouchableOpacity onPress={handleResetToNow}>
                <Text style={styles.nowLink}>Use Current Time</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.bpRow}>
              <View style={styles.bpCol}>
                <Input
                  label="Date (YYYY-MM-DD) *"
                  placeholder="2026-12-06"
                  value={dateKey}
                  onChangeText={setDateKey}
                  autoCapitalize="none"
                />
              </View>
              <View style={styles.bpCol}>
                <Input
                  label="Time (HH:mm) *"
                  placeholder="08:30"
                  value={timeKey}
                  onChangeText={setTimeKey}
                  autoCapitalize="none"
                />
              </View>
            </View>

            <Input
              label="Notes (Optional)"
              placeholder="e.g. Morning reading before breakfast"
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
              style={styles.notesInput}
            />

            <Text style={styles.infoNote}>
              For personal health tracking only. Always discuss measurements with a
              qualified doctor.
            </Text>

            <View style={styles.actions}>
              <Button
                title="Cancel"
                onPress={onClose}
                variant="outline"
                style={styles.actionBtn}
                disabled={isSubmitting}
              />
              <Button
                title={isEditing ? 'Save Changes' : 'Save Record'}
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
  categoryWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border.default,
    backgroundColor: Colors.surfaceSubtle,
  },
  categoryChipSelected: {
    backgroundColor: Colors.primaryUltraLight,
    borderColor: Colors.primary,
  },
  categoryChipText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.text.secondary,
  },
  categoryChipTextSelected: {
    color: Colors.primaryDark,
    fontWeight: Typography.fontWeights.semiBold,
  },
  bpRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  bpCol: {
    flex: 1,
  },
  unitRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  unitChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border.default,
    backgroundColor: Colors.surface,
  },
  unitChipSelected: {
    backgroundColor: Colors.primaryUltraLight,
    borderColor: Colors.primary,
  },
  unitChipText: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.text.secondary,
  },
  unitChipTextSelected: {
    color: Colors.primaryDark,
    fontWeight: Typography.fontWeights.bold,
  },
  dateTimeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  nowLink: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.primaryDark,
  },
  notesInput: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  infoNote: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
    marginBottom: Spacing.md,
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

export default HealthFormModal;
