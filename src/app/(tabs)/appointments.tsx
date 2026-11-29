/**
 * Doctor Appointments Screen (Tab)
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

export default function AppointmentsScreen() {
  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Appointments</Text>
          <Text style={styles.subtitle}>Doctor consultations & reminders</Text>
        </View>
        <Button
          title="+ Book"
          onPress={() => {}}
          variant="primary"
          size="sm"
        />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Upcoming (1)</Text>

        <Card variant="elevated" style={styles.appointmentCard}>
          <View style={styles.appointmentHeader}>
            <View style={styles.dateBadge}>
              <Text style={styles.dateMonth}>DEC</Text>
              <Text style={styles.dateDay}>15</Text>
            </View>
            <View style={styles.detailsArea}>
              <Text style={styles.doctorName}>Dr. K. L. Wickramasinghe</Text>
              <Text style={styles.specialty}>Consultant Cardiologist</Text>
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={14} color={Colors.text.muted} />
                <Text style={styles.locationText}>Asiri Central Hospital, Colombo 10 • Room 204</Text>
              </View>
            </View>
          </View>

          <View style={styles.appointmentFooter}>
            <View style={styles.timeTag}>
              <Ionicons name="time-outline" size={14} color={Colors.primaryDark} />
              <Text style={styles.timeTagText}>04:30 PM (Asia/Colombo) • Fee: Rs. 3,500</Text>
            </View>
            <Badge label="Confirmed" variant="success" />
          </View>
        </Card>

        <Text style={[styles.sectionTitle, { marginTop: Spacing.xl }]}>Past Consultations (1)</Text>

        <Card variant="outlined" style={styles.appointmentCard}>
          <View style={styles.appointmentHeader}>
            <View style={[styles.dateBadge, { backgroundColor: Colors.surfaceSubtle }]}>
              <Text style={[styles.dateMonth, { color: Colors.text.muted }]}>OCT</Text>
              <Text style={[styles.dateDay, { color: Colors.text.secondary }]}>20</Text>
            </View>
            <View style={styles.detailsArea}>
              <Text style={styles.doctorName}>Dr. N. H. Alwis</Text>
              <Text style={styles.specialty}>Consultant Physician</Text>
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={14} color={Colors.text.muted} />
                <Text style={styles.locationText}>Sri Jayewardenepura General Hospital, Kotte</Text>
              </View>
            </View>
          </View>

          <View style={styles.appointmentFooter}>
            <Text style={styles.pastNote}>Routine checkup • Fee: Rs. 2,000</Text>
            <Badge label="Completed" variant="neutral" />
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
  sectionTitle: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
    marginBottom: Spacing.md,
  },
  appointmentCard: {
    marginBottom: Spacing.md,
  },
  appointmentHeader: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  dateBadge: {
    width: 56,
    height: 60,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primaryUltraLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateMonth: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.primaryDark,
  },
  dateDay: {
    fontSize: Typography.fontSizes.xl,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.primaryDark,
  },
  detailsArea: {
    flex: 1,
  },
  doctorName: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  specialty: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.primaryDark,
    fontWeight: Typography.fontWeights.medium,
    marginTop: 2,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  locationText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
  },
  appointmentFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border.light,
    paddingTop: Spacing.sm,
  },
  timeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeTagText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
  },
  pastNote: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
  },
});
