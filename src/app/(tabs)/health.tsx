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
import { HealthFormModal } from '@/components/health/HealthFormModal';
import { HealthDetailModal } from '@/components/health/HealthDetailModal';
import { HealthTrendChart } from '@/components/health/HealthTrendChart';
import {
  filterHealthRecords,
  formatHealthValue,
  formatLocalDateTime,
  getCategoryMeta,
} from '@/services/healthAnalyticsService';
import { useAuthStore } from '@/stores/authStore';
import { useHealthStore } from '@/stores/healthStore';
import {
  HEALTH_RECORD_CATEGORIES,
  type CreateHealthRecordInput,
  type HealthRangeFilter,
  type HealthRecord,
  type HealthRecordType,
} from '@/types/health';

type HealthViewTab = 'overview' | 'history';

export default function HealthScreen() {
  const uid = useAuthStore((s) => s.firebaseUser?.uid || s.profile?.uid || '');
  const {
    records,
    selectedCategory,
    historyCategoryFilter,
    chartRange,
    historyRange,
    isLoading,
    isSubmitting,
    error,
    loadHealthRecords,
    refreshHealthRecords,
    addHealthRecord,
    updateHealthRecord,
    deleteHealthRecord,
    setSelectedCategory,
    setHistoryCategoryFilter,
    setChartRange,
    setHistoryRange,
    clearError,
  } = useHealthStore();

  const [activeTab, setActiveTab] = useState<HealthViewTab>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [formVisible, setFormVisible] = useState(false);
  const [formDefaultType, setFormDefaultType] =
    useState<HealthRecordType>('blood_pressure');
  const [editingRecord, setEditingRecord] = useState<HealthRecord | null>(null);
  const [detailRecord, setDetailRecord] = useState<HealthRecord | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (uid) {
      loadHealthRecords(uid);
    }
  }, [uid, loadHealthRecords]);

  const handleRefresh = async () => {
    if (!uid) return;
    setRefreshing(true);
    await refreshHealthRecords(uid);
    setRefreshing(false);
  };

  // Latest record for each of the 5 health measurement types
  const latestByType = useMemo(() => {
    const map = new Map<HealthRecordType, HealthRecord>();
    for (const rec of records) {
      if (!map.has(rec.recordType)) {
        map.set(rec.recordType, rec);
      }
    }
    return map;
  }, [records]);

  const filteredHistory = useMemo(
    () =>
      filterHealthRecords(records, {
        type: historyCategoryFilter,
        range: historyRange,
        dateFilter,
        searchQuery,
      }),
    [records, historyCategoryFilter, historyRange, dateFilter, searchQuery]
  );

  const recentRecords = useMemo(() => records.slice(0, 5), [records]);

  const openAddModal = (type: HealthRecordType = selectedCategory) => {
    clearError();
    setEditingRecord(null);
    setFormDefaultType(type);
    setFormVisible(true);
  };

  const openEditModal = (record: HealthRecord) => {
    clearError();
    setDetailRecord(null);
    setEditingRecord(record);
    setFormDefaultType(record.recordType);
    setFormVisible(true);
  };

  const handleFormSubmit = async (data: CreateHealthRecordInput) => {
    if (!uid) return;
    if (editingRecord) {
      const updated = await updateHealthRecord(uid, editingRecord.recordId, data);
      if (updated) {
        setFormVisible(false);
        setEditingRecord(null);
      }
    } else {
      const created = await addHealthRecord(uid, data);
      if (created) {
        setSelectedCategory(created.recordType);
        setFormVisible(false);
      }
    }
  };

  const confirmDeleteRecord = (record: HealthRecord) => {
    if (!uid || isSubmitting) return;
    const meta = getCategoryMeta(record.recordType);
    Alert.alert(
      'Delete Health Record',
      `Delete this ${meta.label} reading (${formatHealthValue(record)})? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const ok = await deleteHealthRecord(uid, record.recordId);
            if (ok && detailRecord?.recordId === record.recordId) {
              setDetailRecord(null);
            }
          },
        },
      ]
    );
  };

  const renderRecordCard = (record: HealthRecord) => {
    const meta = getCategoryMeta(record.recordType);
    return (
      <Card key={record.recordId} variant="outlined" style={styles.recordCard}>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => setDetailRecord(record)}
        >
          <View style={styles.recordTopRow}>
            <View style={styles.recordLeft}>
              <View style={[styles.recordIcon, { backgroundColor: meta.tintBg }]}>
                <Ionicons
                  name={meta.icon as keyof typeof Ionicons.glyphMap}
                  size={18}
                  color={meta.accentColor}
                />
              </View>
              <View style={styles.recordInfo}>
                <Text style={styles.recordValue}>{formatHealthValue(record)}</Text>
                <Text style={styles.recordMeta}>
                  {meta.label} • {formatLocalDateTime(record.recordedAt)}
                </Text>
              </View>
            </View>
            <Badge label={record.unit} variant="neutral" />
          </View>

          {record.notes ? (
            <Text style={styles.recordNotes} numberOfLines={2}>
              Note: {record.notes}
            </Text>
          ) : null}
        </TouchableOpacity>

        <View style={styles.recordFooter}>
          <TouchableOpacity
            style={styles.footerLinkBtn}
            onPress={() => setDetailRecord(record)}
          >
            <Ionicons
              name="information-circle-outline"
              size={15}
              color={Colors.primaryDark}
            />
            <Text style={styles.footerLinkText}>Details</Text>
          </TouchableOpacity>

          <View style={styles.footerActions}>
            <TouchableOpacity
              style={styles.footerLinkBtn}
              onPress={() => openEditModal(record)}
            >
              <Ionicons
                name="create-outline"
                size={15}
                color={Colors.primaryDark}
              />
              <Text style={styles.footerLinkText}>Edit</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.footerLinkBtn}
              onPress={() => confirmDeleteRecord(record)}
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
          <Text style={styles.title}>Health Records</Text>
          <Text style={styles.subtitle}>Personal vitals tracking & trends</Text>
        </View>
        <Button
          title="+ Add Record"
          onPress={() => openAddModal()}
          variant="primary"
          size="sm"
        />
      </View>

      <View style={styles.tabSwitcherContainer}>
        <TouchableOpacity
          style={[
            styles.tabPill,
            activeTab === 'overview' && styles.tabPillActive,
          ]}
          onPress={() => setActiveTab('overview')}
        >
          <Ionicons
            name="stats-chart-outline"
            size={15}
            color={activeTab === 'overview' ? Colors.primaryDark : Colors.text.secondary}
          />
          <Text
            style={[
              styles.tabPillText,
              activeTab === 'overview' && styles.tabPillTextActive,
            ]}
          >
            Overview & Charts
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
          >
            History ({records.length})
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
        {error && (
          <Card variant="outlined" style={styles.errorCard}>
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle" size={18} color={Colors.status.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
            <View style={styles.errorActions}>
              <Button
                title="Retry"
                onPress={() => uid && loadHealthRecords(uid)}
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

        {isLoading && records.length === 0 ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading your health records...</Text>
          </View>
        ) : activeTab === 'overview' ? (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Measurement Overview</Text>
              <Text style={styles.sectionHint}>Tap a category for chart</Text>
            </View>

            <View style={styles.grid}>
              {HEALTH_RECORD_CATEGORIES.map((cat) => {
                const latest = latestByType.get(cat.type);
                const selected = selectedCategory === cat.type;
                return (
                  <TouchableOpacity
                    key={cat.type}
                    style={[
                      styles.overviewCardWrap,
                      selected && styles.overviewCardSelected,
                    ]}
                    activeOpacity={0.8}
                    onPress={() => setSelectedCategory(cat.type)}
                  >
                    <View style={styles.overviewTop}>
                      <View
                        style={[styles.iconCircle, { backgroundColor: cat.tintBg }]}
                      >
                        <Ionicons
                          name={cat.icon as keyof typeof Ionicons.glyphMap}
                          size={18}
                          color={cat.accentColor}
                        />
                      </View>
                      <Badge
                        label={latest ? latest.unit : cat.defaultUnit}
                        variant={selected ? 'success' : 'neutral'}
                      />
                    </View>

                    <Text style={styles.metricValue} numberOfLines={1}>
                      {latest
                        ? latest.recordType === 'blood_pressure'
                          ? `${Math.round(latest.value)}/${latest.secondaryValue !== null ? Math.round(latest.secondaryValue) : '-'}`
                          : String(latest.value)
                        : '--'}
                    </Text>
                    <Text style={styles.metricName}>{cat.label}</Text>
                    <Text style={styles.metricDate} numberOfLines={1}>
                      {latest
                        ? formatLocalDateTime(latest.recordedAt)
                        : 'No reading yet'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <HealthTrendChart
              records={records}
              recordType={selectedCategory}
              range={chartRange}
              onRangeChange={setChartRange}
              onAddPress={() => openAddModal(selectedCategory)}
            />

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Records</Text>
              {records.length > 0 && (
                <TouchableOpacity onPress={() => setActiveTab('history')}>
                  <Text style={styles.seeAllText}>View All ({records.length})</Text>
                </TouchableOpacity>
              )}
            </View>

            {recentRecords.length === 0 ? (
              <Card variant="flat" style={styles.emptyCard}>
                <View style={styles.emptyIconCircle}>
                  <Ionicons name="heart-outline" size={30} color={Colors.primary} />
                </View>
                <Text style={styles.emptyTitle}>No Health Records Yet</Text>
                <Text style={styles.emptySubtitle}>
                  Log Blood Pressure, Blood Glucose, Weight, Heart Rate, or Body
                  Temperature to track your personal history and trends.
                </Text>
                <Button
                  title="Add First Record"
                  onPress={() => openAddModal()}
                  variant="primary"
                  size="md"
                  style={styles.emptyActionBtn}
                />
              </Card>
            ) : (
              recentRecords.map(renderRecordCard)
            )}
          </>
        ) : (
          <>
            <View style={styles.searchBar}>
              <Ionicons name="search-outline" size={18} color={Colors.text.muted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by type, reading, or notes..."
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

            <View style={styles.searchBar}>
              <Ionicons name="calendar-outline" size={18} color={Colors.text.muted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Filter by date (YYYY-MM-DD or DD/MM/YYYY)..."
                placeholderTextColor={Colors.text.muted}
                value={dateFilter}
                onChangeText={setDateFilter}
              />
              {dateFilter.length > 0 && (
                <TouchableOpacity onPress={() => setDateFilter('')}>
                  <Ionicons name="close-circle" size={18} color={Colors.text.muted} />
                </TouchableOpacity>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipScrollRow}
            >
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  historyCategoryFilter === 'all' && styles.filterChipSelected,
                ]}
                onPress={() => setHistoryCategoryFilter('all')}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    historyCategoryFilter === 'all' && styles.filterChipTextSelected,
                  ]}
                >
                  All Types
                </Text>
              </TouchableOpacity>

              {HEALTH_RECORD_CATEGORIES.map((cat) => {
                const selected = historyCategoryFilter === cat.type;
                return (
                  <TouchableOpacity
                    key={cat.type}
                    style={[styles.filterChip, selected && styles.filterChipSelected]}
                    onPress={() => setHistoryCategoryFilter(cat.type)}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        selected && styles.filterChipTextSelected,
                      ]}
                    >
                      {cat.shortLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.rangeRow}>
              {(
                [
                  { key: '7d', label: 'Last 7 Days' },
                  { key: '30d', label: 'Last 30 Days' },
                  { key: 'all', label: 'All Dates' },
                ] as { key: HealthRangeFilter; label: string }[]
              ).map((item) => {
                const selected = historyRange === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
                    style={[styles.filterChip, selected && styles.filterChipSelected]}
                    onPress={() => setHistoryRange(item.key)}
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

            {filteredHistory.length === 0 ? (
              <Card variant="flat" style={styles.emptyCard}>
                <View style={styles.emptyIconCircle}>
                  <Ionicons name="time-outline" size={30} color={Colors.primary} />
                </View>
                <Text style={styles.emptyTitle}>
                  {records.length === 0
                    ? 'No Health History Yet'
                    : 'No Matching Records'}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {records.length === 0
                    ? 'Record your vitals to view your complete personal health log.'
                    : 'Try clearing your search, date text, or category filters.'}
                </Text>
              </Card>
            ) : (
              filteredHistory.map(renderRecordCard)
            )}
          </>
        )}

        <Text style={styles.disclaimer}>
          Measurements and charts are for personal record keeping only and do not
          constitute a medical diagnosis.
        </Text>
      </ScrollView>

      <HealthFormModal
        key={
          editingRecord
            ? `edit-${editingRecord.recordId}`
            : formVisible
              ? `add-${formDefaultType}`
              : 'closed'
        }
        visible={formVisible}
        initialRecord={editingRecord}
        initialType={formDefaultType}
        isSubmitting={isSubmitting}
        serverError={error}
        onClose={() => {
          setFormVisible(false);
          setEditingRecord(null);
        }}
        onSubmit={handleFormSubmit}
      />

      <HealthDetailModal
        visible={Boolean(detailRecord)}
        record={detailRecord}
        onClose={() => setDetailRecord(null)}
        onEdit={openEditModal}
        onDelete={confirmDeleteRecord}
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
    gap: Spacing.xs,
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    marginTop: Spacing.xs,
  },
  sectionTitle: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  sectionHint: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
  },
  seeAllText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.primaryDark,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  overviewCardWrap: {
    width: '48.5%',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  overviewCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryUltraLight,
  },
  overviewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  iconCircle: {
    width: 34,
    height: 34,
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
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  metricDate: {
    fontSize: 11,
    color: Colors.text.muted,
    marginTop: 2,
  },
  recordCard: {
    marginBottom: Spacing.sm,
  },
  recordTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  recordLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  recordIcon: {
    width: 38,
    height: 38,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordInfo: {
    flex: 1,
  },
  recordValue: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  recordMeta: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  recordNotes: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: Spacing.xs,
  },
  recordFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border.light,
    marginTop: Spacing.sm,
    paddingTop: Spacing.xs,
  },
  footerActions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  footerLinkBtn: {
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
  chipScrollRow: {
    gap: Spacing.xs,
    paddingBottom: Spacing.sm,
  },
  rangeRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    marginBottom: Spacing.md,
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
  emptyActionBtn: {
    marginTop: Spacing.md,
  },
  disclaimer: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
    textAlign: 'center',
    marginTop: Spacing.md,
  },
});
