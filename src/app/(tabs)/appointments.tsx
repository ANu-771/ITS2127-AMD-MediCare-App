import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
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
import { AppointmentFormModal } from '@/components/appointments/AppointmentFormModal';
import { AppointmentDetailModal } from '@/components/appointments/AppointmentDetailModal';
import { AppointmentCalendarView } from '@/components/appointments/AppointmentCalendarView';
import {
  filterAppointments,
  formatAppointmentDate,
  formatAppointmentTime,
} from '@/services/appointmentService';
import { useAuthStore } from '@/stores/authStore';
import { useAppointmentStore } from '@/stores/appointmentStore';
import type {
  Appointment,
  AppointmentFilterStatus,
  AppointmentStatus,
  CreateAppointmentInput,
} from '@/types/appointment';

type ViewMode = 'list' | 'calendar';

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

function getDateBadgeParts(dateStr: string): { month: string; day: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return { month: '--', day: '--' };
  const monthIdx = Number(match[2]) - 1;
  return {
    month: MONTH_SHORT[monthIdx] || match[2],
    day: match[3],
  };
}

function getStatusVariant(status: AppointmentStatus): BadgeVariant {
  if (status === 'Upcoming') return 'success';
  if (status === 'Completed') return 'neutral';
  return 'error';
}

export default function AppointmentsScreen() {
  const uid = useAuthStore((s) => s.firebaseUser?.uid || s.profile?.uid || '');
  const {
    appointments,
    statusFilter,
    searchQuery,
    selectedDate,
    isLoading,
    isSubmitting,
    reminderPermissionGranted,
    pendingNotificationAppointmentId,
    error,
    loadAppointments,
    refreshAppointments,
    addAppointment,
    updateAppointment,
    deleteAppointment,
    requestNotificationPermission,
    setStatusFilter,
    setSearchQuery,
    setSelectedDate,
    setPendingNotificationAppointmentId,
    clearError,
  } = useAppointmentStore();

  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [formVisible, setFormVisible] = useState(false);
  const [editingAppointment, setEditingAppointment] =
    useState<Appointment | null>(null);
  const [detailAppointment, setDetailAppointment] =
    useState<Appointment | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (uid) {
      loadAppointments(uid);
    }
  }, [uid, loadAppointments]);

  const activeDetailAppointment = useMemo(() => {
    if (detailAppointment) return detailAppointment;
    if (!pendingNotificationAppointmentId) return null;
    return (
      appointments.find(
        (a) => a.appointmentId === pendingNotificationAppointmentId
      ) || null
    );
  }, [detailAppointment, pendingNotificationAppointmentId, appointments]);

  const handleRefresh = async () => {
    if (!uid) return;
    setRefreshing(true);
    await refreshAppointments(uid);
    setRefreshing(false);
  };

  const counts = useMemo(() => {
    let upcoming = 0;
    let completed = 0;
    let cancelled = 0;
    for (const appt of appointments) {
      if (appt.status === 'Upcoming') upcoming++;
      else if (appt.status === 'Completed') completed++;
      else if (appt.status === 'Cancelled') cancelled++;
    }
    return {
      all: appointments.length,
      upcoming,
      completed,
      cancelled,
    };
  }, [appointments]);

  const filteredAppointments = useMemo(
    () =>
      filterAppointments(appointments, {
        status: statusFilter,
        searchQuery,
        selectedDate: viewMode === 'calendar' ? selectedDate : null,
      }),
    [appointments, statusFilter, searchQuery, viewMode, selectedDate]
  );

  const groupedSections = useMemo(() => {
    const upcoming = filteredAppointments.filter((a) => a.status === 'Upcoming');
    const completed = filteredAppointments.filter((a) => a.status === 'Completed');
    const cancelled = filteredAppointments.filter((a) => a.status === 'Cancelled');
    return { upcoming, completed, cancelled };
  }, [filteredAppointments]);

  const openAddModal = () => {
    clearError();
    setEditingAppointment(null);
    setFormVisible(true);
  };

  const openEditModal = (appt: Appointment) => {
    clearError();
    setDetailAppointment(null);
    setPendingNotificationAppointmentId(null);
    setEditingAppointment(appt);
    setFormVisible(true);
  };

  const handleFormSubmit = async (data: CreateAppointmentInput) => {
    if (!uid) return;
    if (editingAppointment) {
      const updated = await updateAppointment(
        uid,
        editingAppointment.appointmentId,
        data
      );
      if (updated) {
        setFormVisible(false);
        setEditingAppointment(null);
      }
    } else {
      const created = await addAppointment(uid, data);
      if (created) {
        setFormVisible(false);
      }
    }
  };

  const handleStatusChange = async (
    appt: Appointment,
    status: AppointmentStatus
  ) => {
    if (!uid || isSubmitting) return;
    const updated = await updateAppointment(uid, appt.appointmentId, {
      status,
      reminderEnabled: status === 'Upcoming' ? appt.reminderEnabled : false,
    });
    if (updated && activeDetailAppointment?.appointmentId === appt.appointmentId) {
      setDetailAppointment(updated);
    }
  };

  const confirmDeleteAppointment = (appt: Appointment) => {
    if (!uid || isSubmitting) return;
    Alert.alert(
      'Delete Appointment',
      `Delete your appointment with ${appt.doctorName} on ${formatAppointmentDate(appt.appointmentDate)}? Any scheduled reminder for this visit will also be cancelled.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const ok = await deleteAppointment(uid, appt.appointmentId);
            if (ok && activeDetailAppointment?.appointmentId === appt.appointmentId) {
              setDetailAppointment(null);
              setPendingNotificationAppointmentId(null);
            }
          },
        },
      ]
    );
  };

  const renderAppointmentCard = (appt: Appointment) => {
    const badgeParts = getDateBadgeParts(appt.appointmentDate);
    const isUpcoming = appt.status === 'Upcoming';

    return (
      <Card
        key={appt.appointmentId}
        variant={isUpcoming ? 'elevated' : 'outlined'}
        style={styles.appointmentCard}
      >
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => setDetailAppointment(appt)}
        >
          <View style={styles.appointmentHeader}>
            <View
              style={[
                styles.dateBadge,
                !isUpcoming && { backgroundColor: Colors.surfaceSubtle },
              ]}
            >
              <Text
                style={[
                  styles.dateMonth,
                  !isUpcoming && { color: Colors.text.muted },
                ]}
              >
                {badgeParts.month}
              </Text>
              <Text
                style={[
                  styles.dateDay,
                  !isUpcoming && { color: Colors.text.secondary },
                ]}
              >
                {badgeParts.day}
              </Text>
            </View>

            <View style={styles.detailsArea}>
              <View style={styles.titleRow}>
                <Text style={styles.doctorName} numberOfLines={1}>
                  {appt.doctorName}
                </Text>
                <Badge
                  label={appt.status}
                  variant={getStatusVariant(appt.status)}
                />
              </View>

              {appt.specialty ? (
                <Text style={styles.specialty}>{appt.specialty}</Text>
              ) : null}

              <View style={styles.locationRow}>
                <Ionicons
                  name="location-outline"
                  size={14}
                  color={Colors.text.muted}
                />
                <Text style={styles.locationText} numberOfLines={1}>
                  {appt.hospitalOrClinic}
                </Text>
              </View>

              <View style={styles.timeMetaRow}>
                <Ionicons
                  name="time-outline"
                  size={14}
                  color={Colors.primaryDark}
                />
                <Text style={styles.timeTagText}>
                  {formatAppointmentDate(appt.appointmentDate)} •{' '}
                  {formatAppointmentTime(appt.appointmentTime)}
                </Text>
              </View>

              {isUpcoming && (
                <View style={styles.reminderRow}>
                  <Ionicons
                    name={
                      appt.reminderEnabled
                        ? 'notifications-outline'
                        : 'notifications-off-outline'
                    }
                    size={12}
                    color={
                      appt.reminderEnabled ? Colors.primaryDark : Colors.text.muted
                    }
                  />
                  <Text
                    style={[
                      styles.reminderText,
                      !appt.reminderEnabled && styles.reminderTextMuted,
                    ]}
                  >
                    {appt.reminderEnabled ? 'Reminder On' : 'Reminder Off'}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </TouchableOpacity>

        <View style={styles.appointmentFooter}>
          <TouchableOpacity
            style={styles.footerBtn}
            onPress={() => setDetailAppointment(appt)}
          >
            <Ionicons
              name="information-circle-outline"
              size={15}
              color={Colors.primaryDark}
            />
            <Text style={styles.footerLinkText}>Details</Text>
          </TouchableOpacity>

          <View style={styles.footerRight}>
            <TouchableOpacity
              style={styles.footerBtn}
              onPress={() => openEditModal(appt)}
            >
              <Ionicons
                name="create-outline"
                size={15}
                color={Colors.primaryDark}
              />
              <Text style={styles.footerLinkText}>Edit</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.footerBtn}
              onPress={() => confirmDeleteAppointment(appt)}
            >
              <Ionicons
                name="trash-outline"
                size={15}
                color={Colors.status.error}
              />
              <Text style={styles.deleteLinkText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Card>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Appointments</Text>
          <Text style={styles.subtitle}>Doctor consultations & reminders</Text>
        </View>
        <Button
          title="+ Book"
          onPress={openAddModal}
          variant="primary"
          size="sm"
        />
      </View>

      <View style={styles.modeSwitcherContainer}>
        <TouchableOpacity
          style={[styles.modePill, viewMode === 'list' && styles.modePillActive]}
          onPress={() => setViewMode('list')}
        >
          <Ionicons
            name="list-outline"
            size={15}
            color={viewMode === 'list' ? Colors.primaryDark : Colors.text.secondary}
          />
          <Text
            style={[
              styles.modePillText,
              viewMode === 'list' && styles.modePillTextActive,
            ]}
          >
            Appointments ({appointments.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.modePill,
            viewMode === 'calendar' && styles.modePillActive,
          ]}
          onPress={() => setViewMode('calendar')}
        >
          <Ionicons
            name="calendar-outline"
            size={15}
            color={
              viewMode === 'calendar' ? Colors.primaryDark : Colors.text.secondary
            }
          />
          <Text
            style={[
              styles.modePillText,
              viewMode === 'calendar' && styles.modePillTextActive,
            ]}
          >
            Calendar View
          </Text>
        </TouchableOpacity>
      </View>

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
        {reminderPermissionGranted === false && (
          <Card variant="outlined" style={styles.permissionBanner}>
            <View style={styles.permissionRow}>
              <Ionicons
                name="notifications-off-outline"
                size={18}
                color={Colors.status.warningText}
              />
              <Text style={styles.permissionText}>
                Appointment reminders are muted because notification permission was
                not granted.
              </Text>
              <Button
                title="Enable"
                onPress={requestNotificationPermission}
                variant="outline"
                size="sm"
              />
            </View>
          </Card>
        )}

        {error && (
          <Card variant="outlined" style={styles.errorCard}>
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle" size={18} color={Colors.status.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
            <View style={styles.errorActions}>
              <Button
                title="Retry"
                onPress={() => uid && loadAppointments(uid)}
                variant="outline"
                size="sm"
              />
              <Button
                title="Dismiss"
                onPress={clearError}
                variant="ghost"
                size="sm"
              />
            </View>
          </Card>
        )}

        {isLoading && appointments.length === 0 ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading your appointments...</Text>
          </View>
        ) : (
          <>
            {viewMode === 'calendar' && (
              <AppointmentCalendarView
                appointments={appointments}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
              />
            )}

            <View style={styles.searchBar}>
              <Ionicons name="search-outline" size={18} color={Colors.text.muted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by doctor name, hospital, or reason..."
                placeholderTextColor={Colors.text.muted}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons
                    name="close-circle"
                    size={18}
                    color={Colors.text.muted}
                  />
                </TouchableOpacity>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {(
                [
                  { key: 'all', label: `All (${counts.all})` },
                  { key: 'Upcoming', label: `Upcoming (${counts.upcoming})` },
                  { key: 'Completed', label: `Completed (${counts.completed})` },
                  { key: 'Cancelled', label: `Cancelled (${counts.cancelled})` },
                ] as { key: AppointmentFilterStatus; label: string }[]
              ).map((item) => {
                const selected = statusFilter === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
                    style={[styles.filterChip, selected && styles.filterChipSelected]}
                    onPress={() => setStatusFilter(item.key)}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        selected && styles.filterChipTextSelected,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {filteredAppointments.length === 0 ? (
              <Card variant="flat" style={styles.emptyCard}>
                <View style={styles.emptyIconCircle}>
                  <Ionicons
                    name="calendar-outline"
                    size={30}
                    color={Colors.primary}
                  />
                </View>
                <Text style={styles.emptyTitle}>
                  {appointments.length === 0
                    ? 'No Appointments Scheduled'
                    : 'No Matching Appointments'}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {appointments.length === 0
                    ? 'Book a consultation to keep track of clinic visits and get timely reminders.'
                    : 'Try clearing your search, status filter, or selected calendar date.'}
                </Text>
                {appointments.length === 0 && (
                  <Button
                    title="Book First Appointment"
                    onPress={openAddModal}
                    variant="primary"
                    size="md"
                    style={styles.emptyBtn}
                  />
                )}
              </Card>
            ) : statusFilter === 'all' ? (
              <>
                {groupedSections.upcoming.length > 0 && (
                  <>
                    <Text style={styles.sectionTitle}>
                      Upcoming ({groupedSections.upcoming.length})
                    </Text>
                    {groupedSections.upcoming.map(renderAppointmentCard)}
                  </>
                )}

                {groupedSections.completed.length > 0 && (
                  <>
                    <Text style={styles.sectionTitle}>
                      Completed ({groupedSections.completed.length})
                    </Text>
                    {groupedSections.completed.map(renderAppointmentCard)}
                  </>
                )}

                {groupedSections.cancelled.length > 0 && (
                  <>
                    <Text style={styles.sectionTitle}>
                      Cancelled ({groupedSections.cancelled.length})
                    </Text>
                    {groupedSections.cancelled.map(renderAppointmentCard)}
                  </>
                )}
              </>
            ) : (
              filteredAppointments.map(renderAppointmentCard)
            )}
          </>
        )}
      </ScrollView>

      <AppointmentFormModal
        key={
          editingAppointment
            ? `edit-${editingAppointment.appointmentId}`
            : formVisible
              ? `add-${selectedDate || 'default'}`
              : 'closed'
        }
        visible={formVisible}
        initialAppointment={editingAppointment}
        defaultDate={viewMode === 'calendar' ? selectedDate : null}
        isSubmitting={isSubmitting}
        serverError={error}
        onClose={() => {
          setFormVisible(false);
          setEditingAppointment(null);
        }}
        onSubmit={handleFormSubmit}
      />

      <AppointmentDetailModal
        visible={Boolean(activeDetailAppointment)}
        appointment={activeDetailAppointment}
        isSubmitting={isSubmitting}
        onClose={() => {
          setDetailAppointment(null);
          setPendingNotificationAppointmentId(null);
        }}
        onEdit={openEditModal}
        onDelete={confirmDeleteAppointment}
        onUpdateStatus={handleStatusChange}
      />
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
  modeSwitcherContainer: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.light,
  },
  modePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surfaceSubtle,
  },
  modePillActive: {
    backgroundColor: Colors.primaryUltraLight,
    borderWidth: 1,
    borderColor: Colors.primaryMuted,
  },
  modePillText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.secondary,
  },
  modePillTextActive: {
    color: Colors.primaryDark,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  permissionBanner: {
    marginBottom: Spacing.md,
    borderColor: Colors.status.warning,
    backgroundColor: Colors.status.warningBg,
  },
  permissionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  permissionText: {
    flex: 1,
    fontSize: Typography.fontSizes.xs,
    color: Colors.status.warningText,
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: Spacing.sm,
    fontSize: Typography.fontSizes.sm,
    color: Colors.text.primary,
  },
  filterRow: {
    gap: Spacing.xs,
    paddingBottom: Spacing.md,
  },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  filterChipSelected: {
    backgroundColor: Colors.primaryUltraLight,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.text.secondary,
  },
  filterChipTextSelected: {
    color: Colors.primaryDark,
    fontWeight: Typography.fontWeights.semiBold,
  },
  sectionTitle: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
    marginBottom: Spacing.sm,
    marginTop: Spacing.xs,
  },
  appointmentCard: {
    marginBottom: Spacing.sm,
  },
  appointmentHeader: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  dateBadge: {
    width: 54,
    height: 58,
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
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  doctorName: {
    flex: 1,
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
    flex: 1,
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
  },
  timeMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  timeTagText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    fontWeight: Typography.fontWeights.medium,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  reminderText: {
    fontSize: 11,
    color: Colors.primaryDark,
    fontWeight: Typography.fontWeights.medium,
  },
  reminderTextMuted: {
    color: Colors.text.muted,
  },
  appointmentFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border.light,
    paddingTop: Spacing.xs,
    marginTop: Spacing.sm,
  },
  footerRight: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  footerLinkText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.primaryDark,
  },
  deleteLinkText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.status.error,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryUltraLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  emptyTitle: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  emptySubtitle: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: Spacing.md,
  },
  emptyBtn: {
    marginTop: Spacing.md,
  },
});
