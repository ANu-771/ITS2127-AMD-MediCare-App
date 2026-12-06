import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme/colors';
import { Typography } from '@/constants/theme/typography';
import { Spacing } from '@/constants/theme/spacing';
import { BorderRadius } from '@/constants/theme/borderRadius';
import { Card } from '@/components/common/Card';
import {
  formatAppointmentDate,
  getLocalTodayDateString,
} from '@/services/appointmentService';
import type { Appointment } from '@/types/appointment';

interface AppointmentCalendarViewProps {
  appointments: Appointment[];
  selectedDate: string | null;
  onSelectDate: (dateKey: string | null) => void;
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

export const AppointmentCalendarView: React.FC<AppointmentCalendarViewProps> = ({
  appointments,
  selectedDate,
  onSelectDate,
}) => {
  const now = new Date();
  const todayKey = getLocalTodayDateString(now);

  const [displayYear, setDisplayYear] = useState(now.getFullYear());
  const [displayMonth, setDisplayMonth] = useState(now.getMonth());

  // Map YYYY-MM-DD -> statuses for quick day highlight markers
  const dateStatusMap = useMemo(() => {
    const map = new Map<string, { hasUpcoming: boolean; count: number }>();
    for (const appt of appointments) {
      const prev = map.get(appt.appointmentDate) || {
        hasUpcoming: false,
        count: 0,
      };
      map.set(appt.appointmentDate, {
        hasUpcoming: prev.hasUpcoming || appt.status === 'Upcoming',
        count: prev.count + 1,
      });
    }
    return map;
  }, [appointments]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(displayYear, displayMonth, 1).getDay();
    const daysInMonth = new Date(displayYear, displayMonth + 1, 0).getDate();
    const cells: ({ day: number; dateKey: string } | null)[] = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${displayYear}-${String(displayMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({ day, dateKey });
    }
    return cells;
  }, [displayYear, displayMonth]);

  const goPrevMonth = () => {
    if (displayMonth === 0) {
      setDisplayMonth(11);
      setDisplayYear((y) => y - 1);
    } else {
      setDisplayMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (displayMonth === 11) {
      setDisplayMonth(0);
      setDisplayYear((y) => y + 1);
    } else {
      setDisplayMonth((m) => m + 1);
    }
  };

  return (
    <Card variant="elevated" style={styles.calendarCard}>
      <View style={styles.monthHeader}>
        <TouchableOpacity onPress={goPrevMonth} style={styles.navBtn}>
          <Ionicons name="chevron-back" size={18} color={Colors.primaryDark} />
        </TouchableOpacity>
        <Text style={styles.monthTitle}>
          {MONTH_NAMES[displayMonth]} {displayYear}
        </Text>
        <TouchableOpacity onPress={goNextMonth} style={styles.navBtn}>
          <Ionicons name="chevron-forward" size={18} color={Colors.primaryDark} />
        </TouchableOpacity>
      </View>

      <View style={styles.weekdayRow}>
        {WEEKDAYS.map((dayName) => (
          <Text key={dayName} style={styles.weekdayText}>
            {dayName}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {calendarCells.map((cell, index) => {
          if (!cell) {
            return <View key={`blank-${index}`} style={styles.dayCell} />;
          }

          const marker = dateStatusMap.get(cell.dateKey);
          const isSelected = selectedDate === cell.dateKey;
          const isToday = cell.dateKey === todayKey;

          return (
            <TouchableOpacity
              key={cell.dateKey}
              style={styles.dayCell}
              onPress={() => onSelectDate(isSelected ? null : cell.dateKey)}
              activeOpacity={0.75}
            >
              <View
                style={[
                  styles.dayCircle,
                  marker && styles.dayHasAppointment,
                  isToday && styles.dayToday,
                  isSelected && styles.daySelected,
                ]}
              >
                <Text
                  style={[
                    styles.dayNumber,
                    marker && styles.dayNumberMarked,
                    isSelected && styles.dayNumberSelected,
                  ]}
                >
                  {cell.day}
                </Text>
              </View>
              {marker ? (
                <View
                  style={[
                    styles.dot,
                    {
                      backgroundColor: marker.hasUpcoming
                        ? Colors.primary
                        : Colors.text.muted,
                    },
                  ]}
                />
              ) : (
                <View style={styles.dotSpacer} />
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.footerRow}>
        <Text style={styles.footerHint}>
          {selectedDate
            ? `Showing appointments on ${formatAppointmentDate(selectedDate)}`
            : 'Tap any date to filter appointments'}
        </Text>
        {selectedDate && (
          <TouchableOpacity onPress={() => onSelectDate(null)}>
            <Text style={styles.clearDateText}>Clear Date</Text>
          </TouchableOpacity>
        )}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  calendarCard: {
    marginBottom: Spacing.md,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  navBtn: {
    padding: Spacing.xs,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryUltraLight,
  },
  monthTitle: {
    fontSize: Typography.fontSizes.md,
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
    fontSize: 11,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.muted,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    alignItems: 'center',
    paddingVertical: 3,
  },
  dayCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayHasAppointment: {
    backgroundColor: Colors.primaryUltraLight,
  },
  dayToday: {
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  daySelected: {
    backgroundColor: Colors.primary,
  },
  dayNumber: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.primary,
    fontWeight: Typography.fontWeights.medium,
  },
  dayNumberMarked: {
    color: Colors.primaryDark,
    fontWeight: Typography.fontWeights.bold,
  },
  dayNumberSelected: {
    color: Colors.text.inverse,
    fontWeight: Typography.fontWeights.bold,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 2,
  },
  dotSpacer: {
    height: 7,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.border.light,
    paddingTop: Spacing.xs,
  },
  footerHint: {
    fontSize: 11,
    color: Colors.text.secondary,
  },
  clearDateText: {
    fontSize: 11,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.primaryDark,
  },
});

export default AppointmentCalendarView;
