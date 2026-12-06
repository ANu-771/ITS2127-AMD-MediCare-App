import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme/colors';
import { Typography } from '@/constants/theme/typography';
import { Spacing } from '@/constants/theme/spacing';
import { BorderRadius } from '@/constants/theme/borderRadius';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import {
  calculateDailyAdherence,
  calculateMonthlyAdherence,
  formatLocalDateKey,
} from '@/services/adherenceService';
import type { AdherenceRating, DoseLog, DoseStatus, Medicine } from '@/types/medication';

interface AdherenceCalendarViewProps {
  medicines: Medicine[];
  doseLogs: DoseLog[];
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function formatDateHeading(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function getRatingColors(rating: AdherenceRating) {
  switch (rating) {
    case 'good':
      return {
        bg: Colors.status.successBg,
        dot: Colors.status.success,
        text: Colors.status.successText,
      };
    case 'partial':
      return {
        bg: Colors.status.warningBg,
        dot: Colors.status.warning,
        text: Colors.status.warningText,
      };
    case 'poor':
      return {
        bg: Colors.status.errorBg,
        dot: Colors.status.error,
        text: Colors.status.errorText,
      };
    case 'none':
    default:
      return {
        bg: Colors.surfaceSubtle,
        dot: Colors.text.light,
        text: Colors.text.secondary,
      };
  }
}

function getDoseStatusMeta(status: DoseStatus) {
  switch (status) {
    case 'taken':
      return { label: 'Taken', variant: 'success' as const };
    case 'skipped':
      return { label: 'Skipped', variant: 'warning' as const };
    case 'missed':
    default:
      return { label: 'Missed', variant: 'error' as const };
  }
}

export const AdherenceCalendarView: React.FC<AdherenceCalendarViewProps> = ({
  medicines,
  doseLogs,
}) => {
  const now = new Date();
  const todayKey = formatLocalDateKey(now);

  const [displayYear, setDisplayYear] = useState(now.getFullYear());
  const [displayMonth, setDisplayMonth] = useState(now.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  // Calculate monthly adherence summaries once per month or data update
  const monthlyMap = useMemo(
    () => calculateMonthlyAdherence(displayYear, displayMonth, medicines, doseLogs),
    [displayYear, displayMonth, medicines, doseLogs]
  );

  // Get the selected day's records and summary
  const selectedDaySummary = useMemo(
    () => calculateDailyAdherence(selectedDateKey, medicines, doseLogs),
    [selectedDateKey, medicines, doseLogs]
  );

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(displayYear, displayMonth, 1).getDay();
    const daysInMonth = new Date(displayYear, displayMonth + 1, 0).getDate();
    const cells: (string | null)[] = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${displayYear}-${String(displayMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push(dateKey);
    }
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }
    return cells;
  }, [displayYear, displayMonth]);

  const goToPreviousMonth = () => {
    if (displayMonth === 0) {
      setDisplayYear((y) => y - 1);
      setDisplayMonth(11);
    } else {
      setDisplayMonth((m) => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (displayMonth === 11) {
      setDisplayYear((y) => y + 1);
      setDisplayMonth(0);
    } else {
      setDisplayMonth((m) => m + 1);
    }
  };

  const selectedBadge = (() => {
    if (selectedDaySummary.rating === 'good') {
      return { label: 'Good Adherence', variant: 'success' as const };
    }
    if (selectedDaySummary.rating === 'partial') {
      return { label: 'Partial Adherence', variant: 'warning' as const };
    }
    if (selectedDaySummary.rating === 'poor') {
      return { label: 'Poor Adherence', variant: 'error' as const };
    }
    return { label: 'No Due Doses', variant: 'neutral' as const };
  })();

  return (
    <View>
      <Card variant="elevated" style={styles.calendarCard}>
        <View style={styles.monthHeader}>
          <TouchableOpacity
            onPress={goToPreviousMonth}
            style={styles.navBtn}
            accessibilityLabel="Previous month"
          >
            <Ionicons name="chevron-back" size={20} color={Colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.monthTitle}>
            {MONTH_NAMES[displayMonth]} {displayYear}
          </Text>
          <TouchableOpacity
            onPress={goToNextMonth}
            style={styles.navBtn}
            accessibilityLabel="Next month"
          >
            <Ionicons name="chevron-forward" size={20} color={Colors.text.primary} />
          </TouchableOpacity>
        </View>

        <View style={styles.weekdayRow}>
          {WEEKDAYS.map((dayName) => (
            <Text key={dayName} style={styles.weekdayText}>
              {dayName}
            </Text>
          ))}
        </View>

        <View style={styles.daysGrid}>
          {calendarCells.map((dateKey, idx) => {
            if (!dateKey) {
              return <View key={`empty-${idx}`} style={styles.dayCellWrapper} />;
            }

            const dayNumber = Number(dateKey.split('-')[2]);
            const dayData = monthlyMap[dateKey];
            const rating = dayData?.rating ?? 'none';
            const colors = getRatingColors(rating);
            const isSelected = selectedDateKey === dateKey;
            const isToday = todayKey === dateKey;

            return (
              <View key={dateKey} style={styles.dayCellWrapper}>
                <TouchableOpacity
                  style={[
                    styles.dayCell,
                    { backgroundColor: colors.bg },
                    isToday && styles.todayCellBorder,
                    isSelected && styles.selectedCellBorder,
                  ]}
                  onPress={() => setSelectedDateKey(dateKey)}
                >
                  <Text
                    style={[
                      styles.dayText,
                      { color: colors.text },
                      isSelected && styles.selectedDayText,
                    ]}
                  >
                    {dayNumber}
                  </Text>
                  <View style={[styles.dot, { backgroundColor: colors.dot }]} />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>

        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: Colors.status.success }]} />
            <Text style={styles.legendLabel}>Good (80%+)</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: Colors.status.warning }]} />
            <Text style={styles.legendLabel}>Partial (50-79%)</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: Colors.status.error }]} />
            <Text style={styles.legendLabel}>Poor (&lt;50%)</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: Colors.text.light }]} />
            <Text style={styles.legendLabel}>None</Text>
          </View>
        </View>
      </Card>

      <Card variant="elevated" style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <View>
            <Text style={styles.summaryDate}>{formatDateHeading(selectedDateKey)}</Text>
            <Text style={styles.summarySub}>Daily Adherence Summary</Text>
          </View>
          <Badge label={selectedBadge.label} variant={selectedBadge.variant} />
        </View>

        {selectedDaySummary.totalDoses === 0 || selectedDaySummary.percentage === null ? (
          <View style={styles.emptySummaryBox}>
            <Ionicons name="calendar-clear-outline" size={28} color={Colors.primary} />
            <Text style={styles.emptySummaryTitle}>No Due Scheduled Doses</Text>
            <Text style={styles.emptySummaryText}>
              There are no scheduled medicine doses due on this date (PRN and future doses
              are excluded).
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.percentageBanner}>
              <Text style={styles.percentageValue}>
                {selectedDaySummary.percentage}%
              </Text>
              <Text style={styles.percentageCaption}>
                {selectedDaySummary.takenDoses} of {selectedDaySummary.totalDoses} due
                doses taken
              </Text>
            </View>

            <View style={styles.statsGrid}>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>{selectedDaySummary.totalDoses}</Text>
                <Text style={styles.statLabel}>Scheduled</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: Colors.status.successBg }]}>
                <Text style={[styles.statNum, { color: Colors.status.successText }]}>
                  {selectedDaySummary.takenDoses}
                </Text>
                <Text style={[styles.statLabel, { color: Colors.status.successText }]}>
                  Taken
                </Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: Colors.status.warningBg }]}>
                <Text style={[styles.statNum, { color: Colors.status.warningText }]}>
                  {selectedDaySummary.skippedDoses}
                </Text>
                <Text style={[styles.statLabel, { color: Colors.status.warningText }]}>
                  Skipped
                </Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: Colors.status.errorBg }]}>
                <Text style={[styles.statNum, { color: Colors.status.errorText }]}>
                  {selectedDaySummary.missedDoses}
                </Text>
                <Text style={[styles.statLabel, { color: Colors.status.errorText }]}>
                  Missed
                </Text>
              </View>
            </View>

            {selectedDaySummary.logs.length > 0 && (
              <View style={styles.dayLogsSection}>
                <Text style={styles.dayLogsTitle}>Recorded Doses on This Day</Text>
                {selectedDaySummary.logs.map((log) => {
                  const meta = getDoseStatusMeta(log.status);
                  const timePart = log.scheduledDateTime.split('T')[1] || '';
                  return (
                    <View key={log.doseId} style={styles.dayLogRow}>
                      <View style={styles.dayLogInfo}>
                        <Text style={styles.dayLogMed}>{log.medicineName}</Text>
                        <Text style={styles.dayLogSub}>
                          {log.dosage}
                          {timePart ? ` • ${timePart}` : ''}
                        </Text>
                      </View>
                      <Badge label={meta.label} variant={meta.variant} />
                    </View>
                  );
                })}
              </View>
            )}
          </>
        )}
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  calendarCard: {
    marginBottom: Spacing.md,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: Spacing.xs,
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.muted,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCellWrapper: {
    width: '14.2857%',
    padding: 2,
  },
  dayCell: {
    height: 40,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayCellBorder: {
    borderWidth: 1,
    borderColor: Colors.primaryDark,
  },
  selectedCellBorder: {
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  dayText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
  },
  selectedDayText: {
    fontWeight: Typography.fontWeights.bold,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: BorderRadius.full,
    marginTop: 2,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border.light,
    paddingTop: Spacing.sm,
    marginTop: Spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: BorderRadius.full,
  },
  legendLabel: {
    fontSize: 11,
    color: Colors.text.secondary,
  },
  summaryCard: {
    marginBottom: Spacing.lg,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  summaryDate: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  summarySub: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  emptySummaryBox: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
  },
  emptySummaryTitle: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
    marginTop: Spacing.xs,
  },
  emptySummaryText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    textAlign: 'center',
    marginTop: 4,
  },
  percentageBanner: {
    backgroundColor: Colors.primaryUltraLight,
    borderWidth: 1,
    borderColor: Colors.primaryMuted,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  percentageValue: {
    fontSize: Typography.fontSizes.xxl,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.primaryDark,
  },
  percentageCaption: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: BorderRadius.sm,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
  },
  statNum: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  statLabel: {
    fontSize: 11,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  dayLogsSection: {
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border.light,
    gap: Spacing.xs,
  },
  dayLogsTitle: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.secondary,
    marginBottom: 4,
  },
  dayLogRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  dayLogInfo: {
    flex: 1,
  },
  dayLogMed: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.primary,
  },
  dayLogSub: {
    fontSize: 11,
    color: Colors.text.muted,
  },
});

export default AdherenceCalendarView;
