/**
 * Patient Dashboard (Home Tab)
 * Central overview of medication schedule, vital metrics, and appointments
 */

import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme/colors';
import { Typography } from '@/constants/theme/typography';
import { Spacing } from '@/constants/theme/spacing';
import { BorderRadius } from '@/constants/theme/borderRadius';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { useAuthStore } from '@/stores/authStore';
import { SamplePatients, SampleDoctors } from '@/constants/localization';

export default function DashboardScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const patientName = user?.fullName || SamplePatients.primary.fullName;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Top Header & Greeting */}
        <View style={styles.topBar}>
          <View>
            <Text style={styles.greetingSubtitle}>Welcome back,</Text>
            <Text style={styles.greetingTitle}>{patientName}</Text>
          </View>
          <TouchableOpacity
            style={styles.avatarButton}
            onPress={() => router.push('/(tabs)/profile')}
          >
            <Ionicons name="person" size={20} color={Colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Adherence Overview Banner */}
        <Card variant="tinted" style={styles.adherenceCard}>
          <View style={styles.adherenceRow}>
            <View style={styles.adherenceInfo}>
              <Badge label="Today's Adherence" variant="success" />
              <Text style={styles.adherencePercent}>100%</Text>
              <Text style={styles.adherenceSub}>2 of 2 scheduled doses completed</Text>
            </View>
            <View style={styles.adherenceCircle}>
              <Ionicons name="shield-checkmark" size={36} color={Colors.primary} />
            </View>
          </View>
        </Card>

        {/* Upcoming Doses Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Next Scheduled Dose</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/medicines')}>
            <Text style={styles.seeAllText}>See All</Text>
          </TouchableOpacity>
        </View>

        <Card variant="elevated" style={styles.doseCard}>
          <View style={styles.doseHeader}>
            <View style={styles.doseIconCircle}>
              <Ionicons name="medkit" size={22} color={Colors.primary} />
            </View>
            <View style={styles.doseTitleArea}>
              <Text style={styles.doseName}>Amoxicillin</Text>
              <Text style={styles.doseDetails}>500mg • After Meal • 08:00 PM</Text>
            </View>
            <Badge label="Scheduled" variant="info" />
          </View>
          <View style={styles.doseActions}>
            <Button
              title="Take Now"
              onPress={() => {}}
              variant="primary"
              size="sm"
              icon={<Ionicons name="checkmark" size={16} color={Colors.text.inverse} />}
              style={{ flex: 1 }}
            />
            <Button
              title="Skip"
              onPress={() => {}}
              variant="outline"
              size="sm"
              style={{ flex: 0.8 }}
            />
          </View>
        </Card>

        {/* Vitals Snapshot */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Health Vitals</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/health')}>
            <Text style={styles.seeAllText}>View Charts</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.vitalsGrid}>
          <Card variant="outlined" style={styles.vitalMiniCard}>
            <View style={styles.vitalIconRow}>
              <Ionicons name="pulse" size={18} color={Colors.status.error} />
              <Badge label="Normal" variant="success" />
            </View>
            <Text style={styles.vitalValue}>118 / 78</Text>
            <Text style={styles.vitalUnit}>Blood Pressure (mmHg)</Text>
          </Card>

          <Card variant="outlined" style={styles.vitalMiniCard}>
            <View style={styles.vitalIconRow}>
              <Ionicons name="water" size={18} color={Colors.secondary} />
              <Badge label="Normal" variant="success" />
            </View>
            <Text style={styles.vitalValue}>96</Text>
            <Text style={styles.vitalUnit}>Fasting Glucose (mg/dL)</Text>
          </Card>
        </View>

        {/* Upcoming Doctor Appointment */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Next Appointment</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/appointments')}>
            <Text style={styles.seeAllText}>Manage</Text>
          </TouchableOpacity>
        </View>

        <Card variant="elevated" style={styles.appointmentCard}>
          <View style={styles.appointmentRow}>
            <View style={styles.appointmentDateBox}>
              <Text style={styles.appointmentMonth}>DEC</Text>
              <Text style={styles.appointmentDay}>15</Text>
            </View>
            <View style={styles.appointmentDetails}>
              <Text style={styles.doctorName}>Dr. K. L. Wickramasinghe</Text>
              <Text style={styles.specialtyText}>Cardiologist • Asiri Central, Colombo</Text>
              <Text style={styles.timeText}>04:30 PM (Asia/Colombo) • Room 204</Text>
            </View>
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
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  greetingSubtitle: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text.secondary,
  },
  greetingTitle: {
    fontSize: Typography.fontSizes.xxl,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  avatarButton: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryUltraLight,
    borderWidth: 1.5,
    borderColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adherenceCard: {
    marginBottom: Spacing.lg,
  },
  adherenceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  adherenceInfo: {
    flex: 1,
    gap: Spacing.xxs,
  },
  adherencePercent: {
    fontSize: Typography.fontSizes.xxxl,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.primaryDark,
    marginTop: Spacing.xs,
  },
  adherenceSub: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
  },
  adherenceCircle: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  seeAllText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.primary,
    fontWeight: Typography.fontWeights.semiBold,
  },
  doseCard: {
    marginBottom: Spacing.md,
  },
  doseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  doseIconCircle: {
    width: 42,
    height: 42,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryUltraLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doseTitleArea: {
    flex: 1,
  },
  doseName: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  doseDetails: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  doseActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border.light,
    paddingTop: Spacing.sm,
  },
  vitalsGrid: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  vitalMiniCard: {
    flex: 1,
  },
  vitalIconRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  vitalValue: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  vitalUnit: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
    marginTop: 2,
  },
  appointmentCard: {
    marginBottom: Spacing.md,
  },
  appointmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  appointmentDateBox: {
    width: 52,
    height: 56,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primaryUltraLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appointmentMonth: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.primaryDark,
  },
  appointmentDay: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.primaryDark,
  },
  appointmentDetails: {
    flex: 1,
  },
  doctorName: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  specialtyText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  timeText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
    marginTop: 2,
  },
});
