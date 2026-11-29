/**
 * Medicines Management Screen (Tab)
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

export default function MedicinesScreen() {
  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Medications</Text>
          <Text style={styles.subtitle}>Active prescriptions & stock alerts</Text>
        </View>
        <Button
          title="+ Add"
          onPress={() => {}}
          variant="primary"
          size="sm"
        />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Low Stock Warning Card */}
        <Card variant="tinted" style={styles.refillBanner}>
          <View style={styles.bannerRow}>
            <Ionicons name="alert-circle" size={24} color={Colors.status.warning} />
            <View style={styles.bannerText}>
              <Text style={styles.bannerTitle}>Refill Needed Soon (Sri Lanka)</Text>
              <Text style={styles.bannerSubtitle}>Metformin 850mg has only 4 tablets remaining. (Approx. Rs. 380)</Text>
            </View>
          </View>
        </Card>

        {/* Medicine List */}
        <Text style={styles.sectionHeader}>Active Prescriptions (3)</Text>

        <Card variant="elevated" style={styles.medCard}>
          <View style={styles.medHeader}>
            <View style={styles.medIconBox}>
              <Ionicons name="medical" size={22} color={Colors.primary} />
            </View>
            <View style={styles.medDetails}>
              <Text style={styles.medName}>Amoxicillin</Text>
              <Text style={styles.medCategory}>Capsule • 500mg</Text>
              <Text style={styles.medSchedule}>Twice daily (08:00 AM, 08:00 PM) • After meal</Text>
            </View>
          </View>
          <View style={styles.medFooter}>
            <Badge label="In Stock: 18 pills" variant="success" />
            <Text style={styles.prescribedBy}>Dr. K. L. Wickramasinghe (NHSL)</Text>
          </View>
        </Card>

        <Card variant="elevated" style={styles.medCard}>
          <View style={styles.medHeader}>
            <View style={styles.medIconBox}>
              <Ionicons name="medical" size={22} color={Colors.primary} />
            </View>
            <View style={styles.medDetails}>
              <Text style={styles.medName}>Metformin</Text>
              <Text style={styles.medCategory}>Tablet • 850mg</Text>
              <Text style={styles.medSchedule}>Once daily (09:00 AM) • With meal</Text>
            </View>
          </View>
          <View style={styles.medFooter}>
            <Badge label="Low Stock: 4 pills" variant="warning" />
            <Text style={styles.prescribedBy}>Dr. S. K. Pathirana (Lanka Hospitals)</Text>
          </View>
        </Card>

        <Card variant="elevated" style={styles.medCard}>
          <View style={styles.medHeader}>
            <View style={styles.medIconBox}>
              <Ionicons name="medical" size={22} color={Colors.primary} />
            </View>
            <View style={styles.medDetails}>
              <Text style={styles.medName}>Atorvastatin</Text>
              <Text style={styles.medCategory}>Tablet • 20mg</Text>
              <Text style={styles.medSchedule}>Once daily (09:00 PM) • Anytime</Text>
            </View>
          </View>
          <View style={styles.medFooter}>
            <Badge label="In Stock: 24 pills" variant="success" />
            <Text style={styles.prescribedBy}>Dr. V. Sivakumar (TH Jaffna)</Text>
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
  refillBanner: {
    marginBottom: Spacing.lg,
    borderColor: Colors.status.warning,
    backgroundColor: Colors.status.warningBg,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  bannerText: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.status.warningText,
  },
  bannerSubtitle: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.status.warningText,
    marginTop: 2,
  },
  sectionHeader: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
    marginBottom: Spacing.md,
  },
  medCard: {
    marginBottom: Spacing.md,
  },
  medHeader: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  medIconBox: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primaryUltraLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medDetails: {
    flex: 1,
  },
  medName: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  medCategory: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
    marginTop: 2,
  },
  medSchedule: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 4,
  },
  medFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border.light,
    paddingTop: Spacing.sm,
  },
  prescribedBy: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
  },
});
