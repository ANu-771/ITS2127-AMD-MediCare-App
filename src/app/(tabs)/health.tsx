/**
 * Health Records & Vitals Screen (Tab)
 */

import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme/colors';
import { Typography } from '@/constants/theme/typography';
import { Spacing } from '@/constants/theme/spacing';
import { BorderRadius } from '@/constants/theme/borderRadius';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';

export default function HealthScreen() {
  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Health Records</Text>
          <Text style={styles.subtitle}>Vital biometric tracking & history</Text>
        </View>
        <Button
          title="PDF Report"
          onPress={() => {}}
          variant="outline"
          size="sm"
          icon={<Ionicons name="document-text-outline" size={16} color={Colors.primaryDark} />}
        />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Quick Action: Log New Vital */}
        <View style={styles.quickActionRow}>
          <Text style={styles.sectionTitle}>Current Readings</Text>
          <Button
            title="+ Log Vital"
            onPress={() => {}}
            variant="primary"
            size="sm"
          />
        </View>

        {/* 2x2 Grid of Key Vitals */}
        <View style={styles.grid}>
          {/* Blood Pressure */}
          <Card variant="elevated" style={styles.gridCard}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconCircle, { backgroundColor: '#FEE2E2' }]}>
                <Ionicons name="pulse" size={20} color={Colors.status.error} />
              </View>
              <Badge label="Normal" variant="success" />
            </View>
            <Text style={styles.metricValue}>118/78</Text>
            <Text style={styles.metricName}>Blood Pressure (mmHg)</Text>
            <Text style={styles.metricDate}>29/11/2026 • 08:30 AM</Text>
          </Card>

          {/* Blood Glucose */}
          <Card variant="elevated" style={styles.gridCard}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconCircle, { backgroundColor: '#E0F2FE' }]}>
                <Ionicons name="water" size={20} color={Colors.secondary} />
              </View>
              <Badge label="Fasting" variant="info" />
            </View>
            <Text style={styles.metricValue}>96</Text>
            <Text style={styles.metricName}>Blood Glucose (mg/dL)</Text>
            <Text style={styles.metricDate}>29/11/2026 • 07:15 AM</Text>
          </Card>

          {/* Heart Rate */}
          <Card variant="elevated" style={styles.gridCard}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconCircle, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="heart" size={20} color={Colors.status.warning} />
              </View>
              <Badge label="Normal" variant="success" />
            </View>
            <Text style={styles.metricValue}>72</Text>
            <Text style={styles.metricName}>Heart Rate (BPM)</Text>
            <Text style={styles.metricDate}>28/11/2026 • 09:00 PM</Text>
          </Card>

          {/* Body Weight */}
          <Card variant="elevated" style={styles.gridCard}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconCircle, { backgroundColor: Colors.primaryUltraLight }]}>
                <Ionicons name="fitness" size={20} color={Colors.primary} />
              </View>
              <Badge label="Stable" variant="success" />
            </View>
            <Text style={styles.metricValue}>68.5</Text>
            <Text style={styles.metricName}>Body Weight (kg)</Text>
            <Text style={styles.metricDate}>27/11/2026 • 07:00 AM</Text>
          </Card>
        </View>

        {/* Recent Measurement History */}
        <Text style={[styles.sectionTitle, { marginTop: Spacing.lg }]}>Recent Vitals History</Text>

        <Card variant="outlined" style={styles.historyCard}>
          <View style={styles.historyRow}>
            <Ionicons name="pulse" size={20} color={Colors.status.error} />
            <View style={styles.historyDetails}>
              <Text style={styles.historyTitle}>Blood Pressure: 122/80 mmHg</Text>
              <Text style={styles.historyTime}>28/11/2026 • Resting (NHSL clinic check)</Text>
            </View>
            <Badge label="Normal" variant="success" />
          </View>
        </Card>

        <Card variant="outlined" style={styles.historyCard}>
          <View style={styles.historyRow}>
            <Ionicons name="water" size={20} color={Colors.secondary} />
            <View style={styles.historyDetails}>
              <Text style={styles.historyTitle}>Glucose: 104 mg/dL</Text>
              <Text style={styles.historyTime}>27/11/2026 • Post-Meal (Lunch)</Text>
            </View>
            <Badge label="Normal" variant="success" />
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.backgroundSecondary,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.light,
  },
  title: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  subtitle: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  quickActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  gridCard: {
    width: '47.5%',
    padding: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricValue: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  metricName: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  metricDate: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
    marginTop: 4,
  },
  historyCard: {
    marginBottom: Spacing.sm,
    padding: Spacing.md,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  historyDetails: {
    flex: 1,
  },
  historyTitle: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.primary,
  },
  historyTime: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
    marginTop: 2,
  },
});
