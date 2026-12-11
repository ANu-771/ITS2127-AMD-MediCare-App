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
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { MedicineFormModal } from '@/components/medicines/MedicineFormModal';
import { MedicineDetailModal } from '@/components/medicines/MedicineDetailModal';
import { AdherenceCalendarView } from '@/components/medicines/AdherenceCalendarView';
import {
  formatMedicineScheduleSummary,
  getScheduledTimesForDate,
  isPrnMedicine,
} from '@/services/scheduleService';
import { useAuthStore } from '@/stores/authStore';
import { useMedicationStore } from '@/stores/medicationStore';
import type {
  CreateMedicineInput,
  DoseLog,
  DoseStatus,
  Medicine,
  MedicineFilterStatus,
  MedicineType,
} from '@/types/medication';

type ScreenTab = 'medicines' | 'history' | 'adherence';

function getDoseStatusMeta(status: DoseStatus): {
  label: string;
  variant: 'success' | 'warning' | 'error';
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
} {
  if (status === 'taken') {
    return {
      label: 'Taken',
      variant: 'success',
      icon: 'checkmark-circle',
      color: Colors.status.successText,
    };
  }
  if (status === 'missed') {
    return {
      label: 'Missed',
      variant: 'error',
      icon: 'alert-circle',
      color: Colors.status.errorText,
    };
  }
  return {
    label: 'Skipped',
    variant: 'warning',
    icon: 'remove-circle',
    color: Colors.status.warningText,
  };
}

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getCurrentTimeSlot(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatDisplayTime(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  if (Number.isNaN(h) || !mStr) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, '0')}:${mStr} ${suffix}`;
}

function formatScheduledDateTimeLabel(dt: string): string {
  const [datePart, timePart] = dt.split('T');
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart || '');
  const dateDisplay = match ? `${match[3]}/${match[2]}/${match[1]}` : datePart;
  if (!timePart) return dateDisplay;
  return `${dateDisplay} at ${formatDisplayTime(timePart)}`;
}

function formatRecordedTimestamp(isoString: string | null): string {
  if (!isoString) return 'Just now';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  const d = String(parsed.getDate()).padStart(2, '0');
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const y = parsed.getFullYear();
  const hh = String(parsed.getHours()).padStart(2, '0');
  const mm = String(parsed.getMinutes()).padStart(2, '0');
  return `${d}/${m}/${y} ${formatDisplayTime(`${hh}:${mm}`)}`;
}

function getMedicineIcon(type: MedicineType): keyof typeof Ionicons.glyphMap {
  switch (type) {
    case 'Syrup':
      return 'water-outline';
    case 'Injection':
      return 'fitness-outline';
    case 'Capsule':
    case 'Tablet':
    case 'Other':
    default:
      return 'medical';
  }
}

export default function MedicinesScreen() {
  const uid = useAuthStore((s) => s.firebaseUser?.uid || s.profile?.uid || '');
  const {
    medicines,
    doseLogs,
    isLoading,
    isSubmitting,
    isReconciling,
    recordingDoseKey,
    reminderPermissionGranted,
    pendingNotificationMedicineId,
    error,
    loadMedicationData,
    addMedicine,
    updateMedicine,
    deleteMedicine,
    recordDose,
    requestNotificationPermission,
    setPendingNotificationMedicineId,
    clearError,
  } = useMedicationStore();

  const [activeTab, setActiveTab] = useState<ScreenTab>('medicines');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<MedicineFilterStatus>('active');
  const [formModalVisible, setFormModalVisible] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState<Medicine | null>(null);
  const [detailMedicine, setDetailMedicine] = useState<Medicine | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const activeDetailMedicine = useMemo(() => {
    if (detailMedicine) return detailMedicine;
    if (!pendingNotificationMedicineId) return null;
    return (
      medicines.find((m) => m.medicineId === pendingNotificationMedicineId) || null
    );
  }, [detailMedicine, pendingNotificationMedicineId, medicines]);

  useEffect(() => {
    if (uid) {
      loadMedicationData(uid);
    }
  }, [uid, loadMedicationData]);

  const handleRefresh = async () => {
    if (!uid) return;
    setRefreshing(true);
    await loadMedicationData(uid, true);
    setRefreshing(false);
  };

  const todayDateKey = getTodayDateKey();

  const counts = useMemo(() => {
    const active = medicines.filter((m) => m.isActive).length;
    const inactive = medicines.filter((m) => !m.isActive).length;
    return { active, inactive, all: medicines.length };
  }, [medicines]);

  const filteredMedicines = useMemo(() => {
    const queryLower = searchQuery.trim().toLowerCase();
    return medicines.filter((med) => {
      if (statusFilter === 'active' && !med.isActive) return false;
      if (statusFilter === 'inactive' && med.isActive) return false;
      if (!queryLower) return true;

      return (
        med.medicineName.toLowerCase().includes(queryLower) ||
        med.medicineType.toLowerCase().includes(queryLower) ||
        med.dosage.toLowerCase().includes(queryLower) ||
        med.instructions.toLowerCase().includes(queryLower) ||
        med.notes.toLowerCase().includes(queryLower)
      );
    });
  }, [medicines, statusFilter, searchQuery]);

  // Map recorded doses by medicine and time so we can show status on each slot
  const doseLookup = useMemo(() => {
    const map = new Map<string, DoseLog>();
    for (const log of doseLogs) {
      map.set(`${log.medicineId}__${log.scheduledDateTime}`, log);
    }
    return map;
  }, [doseLogs]);

  const openAddModal = () => {
    clearError();
    setEditingMedicine(null);
    setFormModalVisible(true);
  };

  const openEditModal = (medicine: Medicine) => {
    clearError();
    setDetailMedicine(null);
    setPendingNotificationMedicineId(null);
    setEditingMedicine(medicine);
    setFormModalVisible(true);
  };

  const handleFormSubmit = async (data: CreateMedicineInput) => {
    if (!uid) return;
    if (editingMedicine) {
      const updated = await updateMedicine(uid, editingMedicine.medicineId, data);
      if (updated) {
        setFormModalVisible(false);
        setEditingMedicine(null);
      }
    } else {
      const created = await addMedicine(uid, data);
      if (created) {
        setFormModalVisible(false);
      }
    }
  };

  const confirmDeleteMedicine = (medicine: Medicine) => {
    if (!uid || isSubmitting) return;
    Alert.alert(
      'Delete Medicine',
      `Deleting "${medicine.medicineName}" will permanently remove the medicine and all of its recorded dose history.\n\nIf you want to preserve dose history, edit the medicine and mark it Inactive instead.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Permanently',
          style: 'destructive',
          onPress: async () => {
            const ok = await deleteMedicine(uid, medicine.medicineId);
            if (ok && activeDetailMedicine?.medicineId === medicine.medicineId) {
              setDetailMedicine(null);
              setPendingNotificationMedicineId(null);
            }
          },
        },
      ]
    );
  };

  const handleRecordDose = async (
    medicine: Medicine,
    status: DoseStatus,
    timeSlot: string
  ) => {
    if (!uid) return;
    const scheduledDateTime = `${todayDateKey}T${timeSlot}`;
    const slotKey = `${medicine.medicineId}__${scheduledDateTime}`;

    const result = await recordDose(
      uid,
      {
        medicineId: medicine.medicineId,
        medicineName: medicine.medicineName,
        dosage: medicine.dosage,
        status,
        scheduledDateTime,
      },
      slotKey
    );

    if (!result.ok && result.errorMessage) {
      Alert.alert('Dose Recording Notice', result.errorMessage);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Medicines</Text>
          <Text style={styles.subtitle}>Prescriptions & daily dose tracking</Text>
        </View>
        <Button
          title="+ Add Medicine"
          onPress={openAddModal}
          variant="primary"
          size="sm"
        />
      </View>

      <View style={styles.tabSwitcherContainer}>
        <TouchableOpacity
          style={[
            styles.tabPill,
            activeTab === 'medicines' && styles.tabPillActive,
          ]}
          onPress={() => setActiveTab('medicines')}
        >
          <Ionicons
            name="medkit-outline"
            size={15}
            color={activeTab === 'medicines' ? Colors.primaryDark : Colors.text.secondary}
          />
          <Text
            style={[
              styles.tabPillText,
              activeTab === 'medicines' && styles.tabPillTextActive,
            ]}
            numberOfLines={1}
          >
            Medicines ({medicines.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabPill,
            activeTab === 'history' && styles.tabPillActive,
          ]}
          onPress={() => setActiveTab('history')}
        >
          <Ionicons
            name="time-outline"
            size={15}
            color={activeTab === 'history' ? Colors.primaryDark : Colors.text.secondary}
          />
          <Text
            style={[
              styles.tabPillText,
              activeTab === 'history' && styles.tabPillTextActive,
            ]}
            numberOfLines={1}
          >
            History ({doseLogs.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabPill,
            activeTab === 'adherence' && styles.tabPillActive,
          ]}
          onPress={() => setActiveTab('adherence')}
        >
          <Ionicons
            name="calendar-outline"
            size={15}
            color={activeTab === 'adherence' ? Colors.primaryDark : Colors.text.secondary}
          />
          <Text
            style={[
              styles.tabPillText,
              activeTab === 'adherence' && styles.tabPillTextActive,
            ]}
            numberOfLines={1}
          >
            Adherence
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing || isReconciling}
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
                Dose reminders are off because notification permission was not granted.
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
              <Ionicons name="alert-circle" size={20} color={Colors.status.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
            <View style={styles.errorActions}>
              <Button
                title="Retry"
                onPress={() => uid && loadMedicationData(uid, true)}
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

        {isLoading && medicines.length === 0 && doseLogs.length === 0 ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading your medicines and doses...</Text>
          </View>
        ) : activeTab === 'medicines' ? (
          <>
            <View style={styles.searchBar}>
              <Ionicons name="search-outline" size={18} color={Colors.text.muted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by medicine name, dosage, or instruction..."
                placeholderTextColor={Colors.text.muted}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={18} color={Colors.text.muted} />
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.filterRow}>
              {(
                [
                  { key: 'active', label: `Active (${counts.active})` },
                  { key: 'inactive', label: `Inactive (${counts.inactive})` },
                  { key: 'all', label: `All (${counts.all})` },
                ] as { key: MedicineFilterStatus; label: string }[]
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
            </View>

            {filteredMedicines.length === 0 ? (
              <Card variant="flat" style={styles.emptyCard}>
                <View style={styles.emptyIconCircle}>
                  <Ionicons name="medkit-outline" size={32} color={Colors.primary} />
                </View>
                <Text style={styles.emptyTitle}>
                  {medicines.length === 0
                    ? 'No Medicines Added Yet'
                    : 'No Matching Medicines'}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {medicines.length === 0
                    ? 'Add your prescribed medicines to track dosages and daily intake.'
                    : 'Try clearing your search query or switching between Active and Inactive filters.'}
                </Text>
                {medicines.length === 0 && (
                  <Button
                    title="Add Your First Medicine"
                    onPress={openAddModal}
                    variant="primary"
                    size="md"
                    style={{ marginTop: Spacing.md }}
                  />
                )}
              </Card>
            ) : (
              filteredMedicines.map((med) => (
                <Card key={med.medicineId} variant="elevated" style={styles.medCard}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => setDetailMedicine(med)}
                  >
                    <View style={styles.medHeader}>
                      <View style={styles.medIconBox}>
                        <Ionicons
                          name={getMedicineIcon(med.medicineType)}
                          size={22}
                          color={Colors.primary}
                        />
                      </View>
                      <View style={styles.medDetails}>
                        <View style={styles.medTitleRow}>
                          <Text style={styles.medName} numberOfLines={1}>
                            {med.medicineName}
                          </Text>
                          <Badge
                            label={med.isActive ? 'Active' : 'Inactive'}
                            variant={med.isActive ? 'success' : 'neutral'}
                          />
                        </View>
                        <Text style={styles.medCategory}>
                          {med.medicineType} • {med.dosage}
                        </Text>
                        <Text style={styles.medSchedule}>
                          {med.frequency === 'Custom Interval' ||
                          med.frequency === 'Specific Times'
                            ? `${med.frequency} (${formatMedicineScheduleSummary(med)})`
                            : med.frequency}
                          {med.instructions ? ` • ${med.instructions}` : ''}
                        </Text>
                        {med.isActive && !isPrnMedicine(med) && (
                          <View style={styles.reminderStatusRow}>
                            <Ionicons
                              name={
                                med.remindersEnabled
                                  ? 'notifications-outline'
                                  : 'notifications-off-outline'
                              }
                              size={12}
                              color={
                                med.remindersEnabled
                                  ? Colors.primaryDark
                                  : Colors.text.muted
                              }
                            />
                            <Text
                              style={[
                                styles.reminderStatusText,
                                !med.remindersEnabled && styles.reminderStatusMuted,
                              ]}
                            >
                              {med.remindersEnabled ? 'Reminders On' : 'Reminders Off'}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </TouchableOpacity>

                  {med.isActive && (
                    <View style={styles.doseSection}>
                      <Text style={styles.doseSectionLabel}>Today&apos;s Doses</Text>

                      {isPrnMedicine(med) ? (
                        <View style={styles.doseSlotRow}>
                          <Text style={styles.prnText}>As Needed (PRN)</Text>
                          <View style={styles.doseBtnGroup}>
                            <TouchableOpacity
                              style={[
                                styles.doseActionBtn,
                                styles.takeBtn,
                                Boolean(recordingDoseKey) && styles.disabledBtn,
                              ]}
                              disabled={Boolean(recordingDoseKey)}
                              onPress={() =>
                                handleRecordDose(med, 'taken', getCurrentTimeSlot())
                              }
                            >
                              <Ionicons
                                name="checkmark"
                                size={14}
                                color={Colors.text.inverse}
                              />
                              <Text style={styles.takeBtnText}>Record Taken</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={[
                                styles.doseActionBtn,
                                styles.skipBtn,
                                Boolean(recordingDoseKey) && styles.disabledBtn,
                              ]}
                              disabled={Boolean(recordingDoseKey)}
                              onPress={() =>
                                handleRecordDose(med, 'skipped', getCurrentTimeSlot())
                              }
                            >
                              <Text style={styles.skipBtnText}>Skip</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ) : (() => {
                        const todaySlots = getScheduledTimesForDate(med, todayDateKey);
                        if (todaySlots.length === 0) {
                          return (
                            <Text style={styles.prnText}>
                              No scheduled doses due today.
                            </Text>
                          );
                        }
                        return todaySlots.map((timeSlot) => {
                          const scheduledDateTime = `${todayDateKey}T${timeSlot}`;
                          const slotKey = `${med.medicineId}__${scheduledDateTime}`;
                          const recorded = doseLookup.get(slotKey);
                          const isBusySlot = recordingDoseKey === slotKey;

                          return (
                            <View key={slotKey} style={styles.doseSlotRow}>
                              <View style={styles.doseTimeWrap}>
                                <Ionicons
                                  name="time-outline"
                                  size={16}
                                  color={Colors.text.secondary}
                                />
                                <Text style={styles.doseTimeText}>
                                  {formatDisplayTime(timeSlot)}
                                </Text>
                              </View>

                              {recorded && recorded.status !== 'missed' ? (
                                (() => {
                                  const meta = getDoseStatusMeta(recorded.status);
                                  return (
                                    <Badge
                                      label={meta.label}
                                      variant={meta.variant}
                                      icon={
                                        <Ionicons
                                          name={meta.icon}
                                          size={14}
                                          color={meta.color}
                                        />
                                      }
                                    />
                                  );
                                })()
                              ) : (
                                <View style={styles.doseBtnGroup}>
                                  {recorded?.status === 'missed' && (
                                    <Badge
                                      label="Missed"
                                      variant="error"
                                      icon={
                                        <Ionicons
                                          name="alert-circle"
                                          size={14}
                                          color={Colors.status.errorText}
                                        />
                                      }
                                    />
                                  )}
                                  <TouchableOpacity
                                    style={[
                                      styles.doseActionBtn,
                                      styles.takeBtn,
                                      Boolean(recordingDoseKey) && styles.disabledBtn,
                                    ]}
                                    disabled={Boolean(recordingDoseKey)}
                                    onPress={() => handleRecordDose(med, 'taken', timeSlot)}
                                  >
                                    {isBusySlot ? (
                                      <ActivityIndicator
                                        size="small"
                                        color={Colors.text.inverse}
                                      />
                                    ) : (
                                      <>
                                        <Ionicons
                                          name="checkmark"
                                          size={14}
                                          color={Colors.text.inverse}
                                        />
                                        <Text style={styles.takeBtnText}>Taken</Text>
                                      </>
                                    )}
                                  </TouchableOpacity>

                                  {recorded?.status !== 'missed' && (
                                    <TouchableOpacity
                                      style={[
                                        styles.doseActionBtn,
                                        styles.skipBtn,
                                        Boolean(recordingDoseKey) && styles.disabledBtn,
                                      ]}
                                      disabled={Boolean(recordingDoseKey)}
                                      onPress={() =>
                                        handleRecordDose(med, 'skipped', timeSlot)
                                      }
                                    >
                                      <Text style={styles.skipBtnText}>Skip</Text>
                                    </TouchableOpacity>
                                  )}
                                </View>
                              )}
                            </View>
                          );
                        });
                      })()}
                    </View>
                  )}

                  <View style={styles.medFooter}>
                    <TouchableOpacity
                      style={styles.footerLinkBtn}
                      onPress={() => setDetailMedicine(med)}
                    >
                      <Ionicons
                        name="information-circle-outline"
                        size={16}
                        color={Colors.primaryDark}
                      />
                      <Text style={styles.footerLinkText}>Details</Text>
                    </TouchableOpacity>

                    <View style={styles.footerRightActions}>
                      <TouchableOpacity
                        style={styles.footerIconBtn}
                        onPress={() => openEditModal(med)}
                      >
                        <Ionicons
                          name="create-outline"
                          size={18}
                          color={Colors.primaryDark}
                        />
                        <Text style={styles.editText}>Edit</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.footerIconBtn}
                        onPress={() => confirmDeleteMedicine(med)}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={18}
                          color={Colors.status.error}
                        />
                        <Text style={styles.deleteText}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </Card>
              ))
            )}
          </>
        ) : activeTab === 'history' ? (
          <>
            {doseLogs.length === 0 ? (
              <Card variant="flat" style={styles.emptyCard}>
                <View style={styles.emptyIconCircle}>
                  <Ionicons name="time-outline" size={32} color={Colors.primary} />
                </View>
                <Text style={styles.emptyTitle}>No Dose History Yet</Text>
                <Text style={styles.emptySubtitle}>
                  Mark any medicine dose as Taken or Skipped to see your history here.
                </Text>
              </Card>
            ) : (
              doseLogs.map((log) => {
                const meta = getDoseStatusMeta(log.status);
                return (
                  <Card key={log.doseId} variant="outlined" style={styles.historyCard}>
                    <View style={styles.historyTopRow}>
                      <View style={styles.historyMedInfo}>
                        <Text style={styles.historyMedName}>{log.medicineName}</Text>
                        <Text style={styles.historyDosage}>{log.dosage}</Text>
                      </View>
                      <Badge label={meta.label} variant={meta.variant} />
                    </View>

                  <View style={styles.historyMeta}>
                    <View style={styles.historyMetaRow}>
                      <Ionicons
                        name="calendar-outline"
                        size={14}
                        color={Colors.text.secondary}
                      />
                      <Text style={styles.historyMetaText}>
                        Scheduled: {formatScheduledDateTimeLabel(log.scheduledDateTime)}
                      </Text>
                    </View>
                    <View style={styles.historyMetaRow}>
                      <Ionicons
                        name="checkmark-done-outline"
                        size={14}
                        color={Colors.text.muted}
                      />
                      <Text style={styles.historyMetaSub}>
                        Recorded: {formatRecordedTimestamp(log.recordedAt)}
                      </Text>
                    </View>
                    {log.notes ? (
                      <Text style={styles.historyNotes}>Note: {log.notes}</Text>
                    ) : null}
                  </View>
                  </Card>
                );
              })
            )}
          </>
        ) : (
          <AdherenceCalendarView medicines={medicines} doseLogs={doseLogs} />
        )}
      </ScrollView>

      <MedicineFormModal
        key={
          editingMedicine
            ? `edit-${editingMedicine.medicineId}`
            : formModalVisible
              ? 'add-open'
              : 'add-closed'
        }
        visible={formModalVisible}
        initialMedicine={editingMedicine}
        isSubmitting={isSubmitting}
        serverError={error}
        onClose={() => {
          setFormModalVisible(false);
          setEditingMedicine(null);
        }}
        onSubmit={handleFormSubmit}
      />

      <MedicineDetailModal
        visible={Boolean(activeDetailMedicine)}
        medicine={activeDetailMedicine}
        doseLogs={doseLogs}
        onClose={() => {
          setDetailMedicine(null);
          setPendingNotificationMedicineId(null);
        }}
        onEdit={openEditModal}
        onDelete={confirmDeleteMedicine}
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
  tabSwitcherContainer: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.light,
  },
  tabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: Spacing.xs,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surfaceSubtle,
  },
  tabPillActive: {
    backgroundColor: Colors.primaryUltraLight,
    borderWidth: 1,
    borderColor: Colors.primaryMuted,
  },
  tabPillText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.secondary,
    flexShrink: 1,
  },
  tabPillTextActive: {
    color: Colors.primaryDark,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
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
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: Spacing.sm,
    fontSize: Typography.fontSizes.sm,
    color: Colors.text.primary,
  },
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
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
    fontWeight: Typography.fontWeights.bold,
  },
  emptyCard: {
    alignItems: 'center',
    padding: Spacing.xl,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryUltraLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  emptySubtitle: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    textAlign: 'center',
    marginTop: Spacing.xs,
  },
  medCard: {
    marginBottom: Spacing.md,
  },
  medHeader: {
    flexDirection: 'row',
    gap: Spacing.md,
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
  medTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  medName: {
    flex: 1,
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
  doseSection: {
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border.light,
    gap: Spacing.xs,
  },
  doseSectionLabel: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.secondary,
    marginBottom: 2,
  },
  doseSlotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.backgroundSecondary,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  doseTimeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  doseTimeText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.primary,
  },
  prnText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    fontWeight: Typography.fontWeights.medium,
  },
  doseBtnGroup: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  doseActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: BorderRadius.sm,
  },
  takeBtn: {
    backgroundColor: Colors.primary,
  },
  takeBtnText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.inverse,
  },
  skipBtn: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  skipBtnText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.text.secondary,
  },
  disabledBtn: {
    opacity: 0.5,
  },
  medFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border.light,
    paddingTop: Spacing.sm,
    marginTop: Spacing.md,
  },
  footerLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  footerLinkText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.primaryDark,
  },
  footerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  footerIconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  editText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.primaryDark,
  },
  deleteText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.status.error,
  },
  historyCard: {
    marginBottom: Spacing.sm,
  },
  historyTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  historyMedInfo: {
    flex: 1,
  },
  historyMedName: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  historyDosage: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  historyMeta: {
    gap: 4,
    borderTopWidth: 1,
    borderTopColor: Colors.border.light,
    paddingTop: Spacing.xs,
    marginTop: Spacing.xs,
  },
  historyMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  historyMetaText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.primary,
    fontWeight: Typography.fontWeights.medium,
  },
  historyMetaSub: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
  },
  historyNotes: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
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
  reminderStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  reminderStatusText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.primaryDark,
  },
  reminderStatusMuted: {
    color: Colors.text.muted,
  },
});
