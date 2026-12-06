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
  formatHealthValue,
  formatLocalDateTime,
  getCategoryMeta,
} from '@/services/healthAnalyticsService';
import type { HealthRecord } from '@/types/health';

interface HealthDetailModalProps {
  visible: boolean;
  record: HealthRecord | null;
  onClose: () => void;
  onEdit: (record: HealthRecord) => void;
  onDelete: (record: HealthRecord) => void;
}

export const HealthDetailModal: React.FC<HealthDetailModalProps> = ({
  visible,
  record,
  onClose,
  onEdit,
  onDelete,
}) => {
  if (!record) return null;

  const meta = getCategoryMeta(record.recordType);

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
          <Text style={styles.headerTitle}>Record Details</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Card variant="elevated" style={styles.heroCard}>
            <View style={styles.heroTop}>
              <View style={[styles.iconCircle, { backgroundColor: meta.tintBg }]}>
                <Ionicons
                  name={meta.icon as keyof typeof Ionicons.glyphMap}
                  size={24}
                  color={meta.accentColor}
                />
              </View>
              <Badge label={meta.label} variant="info" />
            </View>

            <Text style={styles.heroValue}>{formatHealthValue(record)}</Text>
            <Text style={styles.heroDate}>
              Measured: {formatLocalDateTime(record.recordedAt)}
            </Text>
          </Card>

          <Card variant="outlined" style={styles.detailCard}>
            {record.recordType === 'blood_pressure' ? (
              <>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Systolic</Text>
                  <Text style={styles.detailValue}>
                    {Math.round(record.value)} {record.unit}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Diastolic</Text>
                  <Text style={styles.detailValue}>
                    {record.secondaryValue !== null
                      ? `${Math.round(record.secondaryValue)} ${record.unit}`
                      : '-'}
                  </Text>
                </View>
              </>
            ) : (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Recorded Value</Text>
                <Text style={styles.detailValue}>{formatHealthValue(record)}</Text>
              </View>
            )}

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Unit</Text>
              <Text style={styles.detailValue}>{record.unit}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Notes</Text>
              <Text style={styles.detailValue}>
                {record.notes ? record.notes : 'No notes added'}
              </Text>
            </View>

            {record.createdAt && (
              <View style={[styles.detailRow, styles.lastRow]}>
                <Text style={styles.detailLabel}>Saved At</Text>
                <Text style={styles.detailMuted}>
                  {formatLocalDateTime(record.createdAt)}
                </Text>
              </View>
            )}
          </Card>

          <Text style={styles.disclaimer}>
            This measurement log is for personal tracking only and does not
            provide a medical diagnosis.
          </Text>

          <View style={styles.actions}>
            <Button
              title="Edit Record"
              onPress={() => onEdit(record)}
              variant="primary"
              style={styles.actionBtn}
              icon={<Ionicons name="create-outline" size={16} color={Colors.text.inverse} />}
            />
            <Button
              title="Delete"
              onPress={() => onDelete(record)}
              variant="danger"
              style={styles.actionBtn}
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroValue: {
    fontSize: Typography.fontSizes.xxxl,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  heroDate: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 4,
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
  detailMuted: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
  },
  disclaimer: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionBtn: {
    flex: 1,
  },
});

export default HealthDetailModal;
