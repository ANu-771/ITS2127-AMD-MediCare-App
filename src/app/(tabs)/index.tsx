import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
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
import {
  formatAppointmentDate,
  formatAppointmentTime,
} from '@/services/appointmentUtils';
import {
  buildDashboardSummary,
  formatDashboardDate,
  formatDashboardHealthReading,
  getTimeOfDayGreeting,
  PDF_COMING_SOON_ALERT,
} from '@/services/dashboardService';
import {
  formatLocalDateTime,
  getCategoryMeta,
} from '@/services/healthAnalyticsService';
import { useAppointmentStore } from '@/stores/appointmentStore';
import { useAuthStore } from '@/stores/authStore';
import { useHealthStore } from '@/stores/healthStore';
import { useMedicationStore } from '@/stores/medicationStore';

const MONTH_SHORT = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

function getMonthDay(dateStr: string): { month: string; day: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return { month: '--', day: '--' };
  const idx = Number(match[2]) - 1;
  return { month: MONTH_SHORT[idx] || match[2], day: match[3] };
}

export default function DashboardScreen() {
  const router = useRouter();
  const firebaseUser = useAuthStore((s) => s.firebaseUser);
  const profile = useAuthStore((s) => s.profile);
  const user = useAuthStore((s) => s.user);
  const uid = firebaseUser?.uid || profile?.uid || user?.uid || '';

  const medicines = useMedicationStore((s) => s.medicines);
  const doseLogs = useMedicationStore((s) => s.doseLogs);
  const medLoading = useMedicationStore((s) => s.isLoading);
  const medError = useMedicationStore((s) => s.error);
  const loadMedicationData = useMedicationStore((s) => s.loadMedicationData);
  const clearMedError = useMedicationStore((s) => s.clearError);

  const healthRecords = useHealthStore((s) => s.records);
  const healthLoading = useHealthStore((s) => s.isLoading);
  const healthError = useHealthStore((s) => s.error);
  const loadHealthRecords = useHealthStore((s) => s.loadHealthRecords);
  const refreshHealthRecords = useHealthStore((s) => s.refreshHealthRecords);
  const clearHealthError = useHealthStore((s) => s.clearError);

  const appointments = useAppointmentStore((s) => s.appointments);
  const apptLoading = useAppointmentStore((s) => s.isLoading);
  const apptError = useAppointmentStore((s) => s.error);
  const loadAppointments = useAppointmentStore((s) => s.loadAppointments);
  const refreshAppointments = useAppointmentStore((s) => s.refreshAppointments);
  const clearApptError = useAppointmentStore((s) => s.clearError);

  const [refreshing, setRefreshing] = useState(false);
  const lastLoadedRef = useRef<{ uid: string; timestamp: number }>({
    uid: '',
    timestamp: 0,
  });

  const patientName =
    profile?.fullName?.trim() ||
    user?.fullName?.trim() ||
    firebaseUser?.displayName?.trim() ||
    'Patient';

  const fetchAllDashboardData = useCallback(
    async (targetUid: string, force: boolean = false) => {
      if (!targetUid) return;
      const nowMs = Date.now();
      const sameUser = lastLoadedRef.current.uid === targetUid;
      if (!force && sameUser && nowMs - lastLoadedRef.current.timestamp < 60000) {
        return;
      }

      lastLoadedRef.current = { uid: targetUid, timestamp: nowMs };
      await Promise.all([
        loadMedicationData(targetUid, force),
        force ? refreshHealthRecords(targetUid) : loadHealthRecords(targetUid),
        force ? refreshAppointments(targetUid) : loadAppointments(targetUid),
      ]);
    },
    [
      loadMedicationData,
      loadHealthRecords,
      refreshHealthRecords,
      loadAppointments,
      refreshAppointments,
    ]
  );

  // Load patient dashboard data when authenticated user changes
  useEffect(() => {
    if (!uid) {
      lastLoadedRef.current = { uid: '', timestamp: 0 };
      return;
    }
    fetchAllDashboardData(uid, false);
  }, [uid, fetchAllDashboardData]);

  // Refresh dashboard data when returning to foreground after a pause
  useEffect(() => {
    if (!uid) return;
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        fetchAllDashboardData(uid, false);
      }
    });
    return () => {
      sub.remove();
    };
  }, [uid, fetchAllDashboardData]);

  const handleRefresh = async () => {
    if (!uid) return;
    setRefreshing(true);
    await fetchAllDashboardData(uid, true);
    setRefreshing(false);
  };

  const summary = useMemo(
    () =>
      buildDashboardSummary({
        medicines,
        doseLogs,
        appointments,
        healthRecords,
      }),
    [medicines, doseLogs, appointments, healthRecords]
  );

  const now = new Date();
  const greeting = getTimeOfDayGreeting(now);
  const dateLabel = formatDashboardDate(now);

  const combinedError = medError || healthError || apptError;
  const isInitialLoading =
    (medLoading || healthLoading || apptLoading) &&
    medicines.length === 0 &&
    healthRecords.length === 0 &&
    appointments.length === 0;

  const handleDismissErrors = () => {
    clearMedError();
    clearHealthError();
    clearApptError();
  };

  const handleComingSoonReport = () => {
    Alert.alert(PDF_COMING_SOON_ALERT.title, PDF_COMING_SOON_ALERT.message, [
      { text: PDF_COMING_SOON_ALERT.buttonText },
    ]);
  };

  const adherencePct = summary.dailyAdherence.percentage;
  const adherenceProgressWidth: `${number}%` =
    adherencePct !== null ? `${Math.min(Math.max(adherencePct, 0), 100)}%` : '0%';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
      >
        <View style={styles.topBar}>
          <View style={styles.welcomeInfo}>
            <Text style={styles.greetingSubtitle}>{greeting}</Text>
            <Text style={styles.greetingTitle} numberOfLines={1}>
              {patientName}
            </Text>
            <Text style={styles.dateSubtitle}>{dateLabel}</Text>
            <Text style={styles.welcomeMessage}>
              Here is your daily health and medication summary.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.avatarButton}
            onPress={() => router.push('/(tabs)/profile')}
            accessibilityLabel="Open Patient Profile"
          >
            <Ionicons name="person" size={20} color={Colors.primaryDark} />
          </TouchableOpacity>
        </View>

        {combinedError && (
          <Card variant="outlined" style={styles.errorCard}>
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle" size={18} color={Colors.status.error} />
              <Text style={styles.errorText}>{combinedError}</Text>
            </View>
            <View style={styles.errorActions}>
              <Button
                title="Retry"
                onPress={() => uid && fetchAllDashboardData(uid, true)}
                variant="outline"
                size="sm"
              />
              <Button
                title="Dismiss"
                onPress={handleDismissErrors}
                variant="ghost"
                size="sm"
              />
            </View>
          </Card>
        )}

        {isInitialLoading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading your health dashboard...</Text>
          </View>
        ) : (
          <>
            <Card variant="tinted" style={styles.adherenceCard}>
              <View style={styles.adherenceRow}>
                <View style={styles.adherenceInfo}>
                  <Badge
                    label="Today's Adherence"
                    variant={adherencePct === null ? 'neutral' : 'success'}
                  />
                  <Text style={styles.adherencePercent}>
                    {adherencePct !== null ? `${adherencePct}%` : 'No Due Doses'}
                  </Text>
                  <Text style={styles.adherenceSub}>
                    {summary.dailyAdherence.totalDoses === 0
                      ? 'No scheduled doses due yet today'
                      : `${summary.dailyAdherence.takenDoses} of ${summary.dailyAdherence.totalDoses} due scheduled doses taken`}
                  </Text>
                </View>
                <View style={styles.adherenceCircle}>
                  <Ionicons
                    name="shield-checkmark"
                    size={32}
                    color={Colors.primary}
                  />
                </View>
              </View>

              <View style={styles.progressTrack}>
                <View
                  style={[styles.progressFill, { width: adherenceProgressWidth }]}
                />
              </View>
            </Card>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Medicine Summary</Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/medicines')}>
                <Text style={styles.seeAllText}>View Medicines</Text>
              </TouchableOpacity>
            </View>

            <Card variant="elevated" style={styles.summaryCard}>
              <View style={styles.statsGrid}>
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>
                    {summary.medicineSummary.totalActive}
                  </Text>
                  <Text style={styles.statLabel}>Active Meds</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>
                    {summary.medicineSummary.scheduledToday}
                  </Text>
                  <Text style={styles.statLabel}>Scheduled Today</Text>
                </View>
                <View style={[styles.statBox, styles.statTaken]}>
                  <Text style={[styles.statNumber, { color: Colors.status.successText }]}>
                    {summary.medicineSummary.takenToday}
                  </Text>
                  <Text style={styles.statLabel}>Taken</Text>
                </View>
                <View style={[styles.statBox, styles.statSkipped]}>
                  <Text style={[styles.statNumber, { color: Colors.status.warningText }]}>
                    {summary.medicineSummary.skippedToday}
                  </Text>
                  <Text style={styles.statLabel}>Skipped</Text>
                </View>
                <View style={[styles.statBox, styles.statMissed]}>
                  <Text style={[styles.statNumber, { color: Colors.status.errorText }]}>
                    {summary.medicineSummary.missedToday}
                  </Text>
                  <Text style={styles.statLabel}>Missed</Text>
                </View>
              </View>

              {summary.medicineSummary.totalActive === 0 && (
                <Text style={styles.inlineEmptyText}>
                  No active medicines added yet. Tap Add Medicine below to begin.
                </Text>
              )}
            </Card>

            <Text style={styles.sectionTitle}>Quick Actions</Text>
            <View style={styles.quickActionsGrid}>
              <TouchableOpacity
                style={styles.quickActionCard}
                onPress={() => router.push('/(tabs)/medicines')}
                activeOpacity={0.75}
              >
                <View style={styles.quickIconCircle}>
                  <Ionicons name="add-circle" size={20} color={Colors.primaryDark} />
                </View>
                <Text style={styles.quickActionLabel}>Add Medicine</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickActionCard}
                onPress={() => router.push('/(tabs)/health')}
                activeOpacity={0.75}
              >
                <View style={styles.quickIconCircle}>
                  <Ionicons name="pulse" size={20} color={Colors.primaryDark} />
                </View>
                <Text style={styles.quickActionLabel}>Record Health Data</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickActionCard}
                onPress={() => router.push('/(tabs)/appointments')}
                activeOpacity={0.75}
              >
                <View style={styles.quickIconCircle}>
                  <Ionicons name="calendar" size={20} color={Colors.primaryDark} />
                </View>
                <Text style={styles.quickActionLabel}>Add Appointment</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickActionCard}
                onPress={() => router.push('/(tabs)/medicines')}
                activeOpacity={0.75}
              >
                <View style={styles.quickIconCircle}>
                  <Ionicons name="medkit" size={20} color={Colors.primaryDark} />
                </View>
                <Text style={styles.quickActionLabel}>View Medicines</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Upcoming Appointments</Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/appointments')}>
                <Text style={styles.seeAllText}>Manage</Text>
              </TouchableOpacity>
            </View>

            {summary.upcomingAppointments.length === 0 ? (
              <Card variant="outlined" style={styles.emptyCard}>
                <Text style={styles.emptyCardTitle}>No Upcoming Appointments</Text>
                <Text style={styles.emptyCardSub}>
                  Keep track of your doctor consultations and visit reminders.
                </Text>
                <Button
                  title="Go to Appointments"
                  onPress={() => router.push('/(tabs)/appointments')}
                  variant="outline"
                  size="sm"
                  style={styles.emptyCardBtn}
                />
              </Card>
            ) : (
              summary.upcomingAppointments.map((appt) => {
                const dateParts = getMonthDay(appt.appointmentDate);
                return (
                  <Card
                    key={appt.appointmentId}
                    variant="elevated"
                    style={styles.appointmentCard}
                  >
                    <TouchableOpacity
                      style={styles.appointmentRow}
                      activeOpacity={0.75}
                      onPress={() => router.push('/(tabs)/appointments')}
                    >
                      <View style={styles.appointmentDateBox}>
                        <Text style={styles.appointmentMonth}>
                          {dateParts.month}
                        </Text>
                        <Text style={styles.appointmentDay}>{dateParts.day}</Text>
                      </View>
                      <View style={styles.appointmentDetails}>
                        <Text style={styles.doctorName} numberOfLines={1}>
                          {appt.doctorName}
                        </Text>
                        {appt.specialty ? (
                          <Text style={styles.specialtyText} numberOfLines={1}>
                            {appt.specialty}
                          </Text>
                        ) : null}
                        <Text style={styles.timeText} numberOfLines={1}>
                          {appt.hospitalOrClinic}
                        </Text>
                        <Text style={styles.timeText}>
                          {formatAppointmentDate(appt.appointmentDate)} •{' '}
                          {formatAppointmentTime(appt.appointmentTime)}
                        </Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={Colors.text.muted}
                      />
                    </TouchableOpacity>
                  </Card>
                );
              })
            )}

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Health Records</Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/health')}>
                <Text style={styles.seeAllText}>View Health</Text>
              </TouchableOpacity>
            </View>

            {summary.recentHealthRecords.length === 0 ? (
              <Card variant="outlined" style={styles.emptyCard}>
                <Text style={styles.emptyCardTitle}>No Health Records Yet</Text>
                <Text style={styles.emptyCardSub}>
                  Record Blood Pressure, Blood Glucose, Weight, Heart Rate, or
                  Temperature to monitor your personal measurements.
                </Text>
                <Button
                  title="Go to Health"
                  onPress={() => router.push('/(tabs)/health')}
                  variant="outline"
                  size="sm"
                  style={styles.emptyCardBtn}
                />
              </Card>
            ) : (
              <View style={styles.vitalsGrid}>
                {summary.recentHealthRecords.map((rec) => {
                  const meta = getCategoryMeta(rec.recordType);
                  return (
                    <TouchableOpacity
                      key={rec.recordId}
                      style={styles.vitalMiniCard}
                      activeOpacity={0.75}
                      onPress={() => router.push('/(tabs)/health')}
                    >
                      <View style={styles.vitalIconRow}>
                        <View
                          style={[
                            styles.vitalIconCircle,
                            { backgroundColor: meta.tintBg },
                          ]}
                        >
                          <Ionicons
                            name={meta.icon as keyof typeof Ionicons.glyphMap}
                            size={16}
                            color={meta.accentColor}
                          />
                        </View>
                        <Badge label={meta.shortLabel} variant="neutral" />
                      </View>
                      <Text style={styles.vitalValue} numberOfLines={1}>
                        {formatDashboardHealthReading(rec)}
                      </Text>
                      <Text style={styles.vitalType}>{meta.label}</Text>
                      <Text style={styles.vitalDate} numberOfLines={1}>
                        {formatLocalDateTime(rec.recordedAt)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <Card variant="outlined" style={styles.reportCard}>
              <View style={styles.reportRow}>
                <View style={styles.reportIconBox}>
                  <Ionicons
                    name="document-text-outline"
                    size={22}
                    color={Colors.primaryDark}
                  />
                </View>
                <View style={styles.reportInfo}>
                  <View style={styles.reportTitleRow}>
                    <Text style={styles.reportTitle}>PDF Health Reports</Text>
                    <Badge label="Coming Soon" variant="info" />
                  </View>
                  <Text style={styles.reportSub}>
                    Exportable health summaries are planned for a future update.
                  </Text>
                </View>
              </View>
              <Button
                title="About Health Reports"
                onPress={handleComingSoonReport}
                variant="outline"
                size="sm"
                style={styles.reportBtn}
              />
            </Card>
          </>
        )}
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
    alignItems: 'flex-start',
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  welcomeInfo: {
    flex: 1,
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
  dateSubtitle: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.primaryDark,
    marginTop: 2,
  },
  welcomeMessage: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 4,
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
  errorCard: {
    marginBottom: Spacing.md,
    borderColor: Colors.status.error,
    backgroundColor: Colors.status.errorBg,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  errorText: {
    flex: 1,
    fontSize: Typography.fontSizes.xs,
    color: Colors.status.errorText,
  },
  errorActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  loadingState: {
    paddingVertical: Spacing.xxxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.text.secondary,
    marginTop: Spacing.md,
  },
  adherenceCard: {
    marginBottom: Spacing.md,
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
    fontSize: Typography.fontSizes.xxl,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.primaryDark,
    marginTop: Spacing.xs,
  },
  adherenceSub: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
  },
  adherenceCircle: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 8,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.background,
    marginTop: Spacing.md,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primary,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  seeAllText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.primaryDark,
    fontWeight: Typography.fontWeights.semiBold,
  },
  summaryCard: {
    marginBottom: Spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  statBox: {
    flexGrow: 1,
    minWidth: '18%',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xs,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primaryUltraLight,
    alignItems: 'center',
  },
  statTaken: {
    backgroundColor: Colors.status.successBg,
  },
  statSkipped: {
    backgroundColor: Colors.status.warningBg,
  },
  statMissed: {
    backgroundColor: Colors.status.errorBg,
  },
  statNumber: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.primaryDark,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.secondary,
    marginTop: 2,
    textAlign: 'center',
  },
  inlineEmptyText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: Spacing.sm,
    textAlign: 'center',
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  quickActionCard: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  quickIconCircle: {
    width: 34,
    height: 34,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryUltraLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionLabel: {
    flex: 1,
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.primary,
  },
  appointmentCard: {
    marginBottom: Spacing.sm,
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
    color: Colors.primaryDark,
    fontWeight: Typography.fontWeights.medium,
    marginTop: 2,
  },
  timeText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  vitalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  vitalMiniCard: {
    width: '48.5%',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  vitalIconRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  vitalIconCircle: {
    width: 30,
    height: 30,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vitalValue: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  vitalType: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  vitalDate: {
    fontSize: 11,
    color: Colors.text.muted,
    marginTop: 2,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  emptyCardTitle: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  emptyCardSub: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: Spacing.md,
  },
  emptyCardBtn: {
    marginTop: Spacing.sm,
  },
  reportCard: {
    marginTop: Spacing.sm,
    backgroundColor: Colors.surface,
  },
  reportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  reportIconBox: {
    width: 42,
    height: 42,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primaryUltraLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportInfo: {
    flex: 1,
  },
  reportTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.xs,
  },
  reportTitle: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  reportSub: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  reportBtn: {
    marginTop: Spacing.sm,
  },
});
