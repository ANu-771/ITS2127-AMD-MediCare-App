import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  type LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme/colors';
import { Typography } from '@/constants/theme/typography';
import { Spacing } from '@/constants/theme/spacing';
import { BorderRadius } from '@/constants/theme/borderRadius';
import { Card } from '@/components/common/Card';
import {
  buildChartSeries,
  getCategoryMeta,
} from '@/services/healthAnalyticsService';
import type {
  HealthRangeFilter,
  HealthRecord,
  HealthRecordType,
} from '@/types/health';

interface HealthTrendChartProps {
  records: HealthRecord[];
  recordType: HealthRecordType;
  range: HealthRangeFilter;
  onRangeChange: (range: HealthRangeFilter) => void;
  onAddPress?: () => void;
}

const PLOT_HEIGHT = 164;
const PLOT_PAD_TOP = 14;
const PLOT_PAD_BOTTOM = 14;
const PLOT_PAD_X = 16;

interface PlotCoord {
  x: number;
  yPrimary: number;
  ySecondary: number | null;
}

function getLineSegmentStyle(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;

  return {
    left: cx - length / 2,
    top: cy - 1.25,
    width: length,
    backgroundColor: color,
    transform: [{ rotate: `${angle}rad` }],
  };
}

function formatAxisTick(value: number, unit: string): string {
  if (unit === 'mmol/L' || unit === 'kg' || unit === '°C' || unit === '°F') {
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  }
  return String(Math.round(value));
}

export const HealthTrendChart: React.FC<HealthTrendChartProps> = ({
  records,
  recordType,
  range,
  onRangeChange,
  onAddPress,
}) => {
  const meta = getCategoryMeta(recordType);
  const [plotWidth, setPlotWidth] = useState<number>(260);
  const [unitOverride, setUnitOverride] = useState<Record<string, string>>({});
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);

  const preferredUnit = unitOverride[recordType];
  const series = useMemo(
    () => buildChartSeries(records, recordType, range, preferredUnit),
    [records, recordType, range, preferredUnit]
  );

  const activePoint = useMemo(() => {
    if (series.points.length === 0) return null;
    if (selectedPointId) {
      const found = series.points.find((p) => p.recordId === selectedPointId);
      if (found) return found;
    }
    return series.latestPoint;
  }, [series, selectedPointId]);

  const coords: PlotCoord[] = useMemo(() => {
    const count = series.points.length;
    if (count === 0) return [];

    const innerH = PLOT_HEIGHT - PLOT_PAD_TOP - PLOT_PAD_BOTTOM;
    const span = Math.max(series.maxValue - series.minValue, 1);

    const valueToY = (val: number) => {
      const ratio = (val - series.minValue) / span;
      return PLOT_PAD_TOP + (1 - ratio) * innerH;
    };

    return series.points.map((pt, idx) => {
      const x =
        count === 1
          ? plotWidth / 2
          : PLOT_PAD_X + (idx / (count - 1)) * Math.max(plotWidth - PLOT_PAD_X * 2, 10);

      return {
        x,
        yPrimary: valueToY(pt.primaryValue),
        ySecondary: pt.secondaryValue !== null ? valueToY(pt.secondaryValue) : null,
      };
    });
  }, [series, plotWidth]);

  const midValue = (series.minValue + series.maxValue) / 2;

  const handlePlotLayout = (event: LayoutChangeEvent) => {
    const w = event.nativeEvent.layout.width;
    if (w > 40 && Math.abs(w - plotWidth) > 2) {
      setPlotWidth(w);
    }
  };

  // Pick up to 4 evenly spaced date labels for X-axis readability
  const xAxisLabels = useMemo(() => {
    const pts = series.points;
    if (pts.length <= 4) return pts.map((p) => p.label);
    const idxs = [
      0,
      Math.floor((pts.length - 1) / 3),
      Math.floor(((pts.length - 1) * 2) / 3),
      pts.length - 1,
    ];
    return Array.from(new Set(idxs)).map((i) => pts[i].label);
  }, [series.points]);

  const primaryColor = meta.accentColor;
  const secondaryColor = Colors.secondary;

  return (
    <Card variant="elevated" style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.titleWrap}>
          <View style={[styles.iconBox, { backgroundColor: meta.tintBg }]}>
            <Ionicons
              name={meta.icon as keyof typeof Ionicons.glyphMap}
              size={18}
              color={meta.accentColor}
            />
          </View>
          <View>
            <Text style={styles.chartTitle}>{meta.label} Trend</Text>
            <Text style={styles.chartSubtitle}>
              {series.points.length === 0
                ? 'No measurements in range'
                : `${series.points.length} chronological record${series.points.length === 1 ? '' : 's'} (${series.displayUnit})`}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.controlsRow}>
        <View style={styles.rangeGroup}>
          {(
            [
              { key: '7d', label: '7 Days' },
              { key: '30d', label: '30 Days' },
              { key: 'all', label: 'All' },
            ] as { key: HealthRangeFilter; label: string }[]
          ).map((item) => {
            const active = range === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={[styles.rangeChip, active && styles.rangeChipActive]}
                onPress={() => onRangeChange(item.key)}
              >
                <Text
                  style={[
                    styles.rangeChipText,
                    active && styles.rangeChipTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {meta.allowedUnits.length > 1 && (
          <View style={styles.unitGroup}>
            {meta.allowedUnits.map((u) => {
              const active = series.displayUnit === u;
              return (
                <TouchableOpacity
                  key={u}
                  style={[styles.unitChip, active && styles.unitChipActive]}
                  onPress={() =>
                    setUnitOverride((prev) => ({ ...prev, [recordType]: u }))
                  }
                >
                  <Text
                    style={[
                      styles.unitChipText,
                      active && styles.unitChipTextActive,
                    ]}
                  >
                    {u}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {series.hasMixedUnits && (
        <Text style={styles.mixedUnitNote}>
          Chart values converted to {series.displayUnit} for comparison. Original
          units remain saved on each record.
        </Text>
      )}

      {recordType === 'blood_pressure' && series.points.length > 0 && (
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: primaryColor }]} />
            <Text style={styles.legendText}>Systolic</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: secondaryColor }]} />
            <Text style={styles.legendText}>Diastolic</Text>
          </View>
        </View>
      )}

      {series.points.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="stats-chart-outline" size={28} color={Colors.primary} />
          <Text style={styles.emptyTitle}>No {meta.label} Readings</Text>
          <Text style={styles.emptySub}>
            Try switching to All records or log a new {meta.label.toLowerCase()} reading.
          </Text>
          {onAddPress && (
            <TouchableOpacity style={styles.emptyAddBtn} onPress={onAddPress}>
              <Text style={styles.emptyAddBtnText}>+ Add {meta.shortLabel} Record</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <>
          <View style={styles.chartBody}>
            <View style={styles.yAxisCol}>
              <Text style={styles.axisLabel}>
                {formatAxisTick(series.maxValue, series.displayUnit)}
              </Text>
              <Text style={styles.axisLabel}>
                {formatAxisTick(midValue, series.displayUnit)}
              </Text>
              <Text style={styles.axisLabel}>
                {formatAxisTick(series.minValue, series.displayUnit)}
              </Text>
            </View>

            <View style={styles.plotAreaWrap}>
              <View style={styles.plotArea} onLayout={handlePlotLayout}>
                <View style={[styles.gridLine, { top: PLOT_PAD_TOP }]} />
                <View style={[styles.gridLine, { top: PLOT_HEIGHT / 2 }]} />
                <View
                  style={[styles.gridLine, { top: PLOT_HEIGHT - PLOT_PAD_BOTTOM }]}
                />

                {/* Secondary diastolic line segments */}
                {recordType === 'blood_pressure' &&
                  coords.map((pt, idx) => {
                    if (idx === 0) return null;
                    const prev = coords[idx - 1];
                    if (prev.ySecondary === null || pt.ySecondary === null) {
                      return null;
                    }
                    return (
                      <View
                        key={`sec-line-${series.points[idx].recordId}`}
                        style={[
                          styles.segmentLine,
                          getLineSegmentStyle(
                            prev.x,
                            prev.ySecondary,
                            pt.x,
                            pt.ySecondary,
                            secondaryColor
                          ),
                        ]}
                      />
                    );
                  })}

                {/* Primary line segments */}
                {coords.map((pt, idx) => {
                  if (idx === 0) return null;
                  const prev = coords[idx - 1];
                  return (
                    <View
                      key={`pri-line-${series.points[idx].recordId}`}
                      style={[
                        styles.segmentLine,
                        getLineSegmentStyle(
                          prev.x,
                          prev.yPrimary,
                          pt.x,
                          pt.yPrimary,
                          primaryColor
                        ),
                      ]}
                    />
                  );
                })}

                {/* Data points and tap targets */}
                {coords.map((pt, idx) => {
                  const item = series.points[idx];
                  const isSelected = activePoint?.recordId === item.recordId;
                  return (
                    <React.Fragment key={`dots-${item.recordId}`}>
                      {pt.ySecondary !== null && (
                        <View
                          style={[
                            styles.dot,
                            {
                              left: pt.x - (isSelected ? 6 : 4.5),
                              top: pt.ySecondary - (isSelected ? 6 : 4.5),
                              width: isSelected ? 12 : 9,
                              height: isSelected ? 12 : 9,
                              borderRadius: isSelected ? 6 : 4.5,
                              backgroundColor: secondaryColor,
                              borderColor: Colors.surface,
                            },
                          ]}
                        />
                      )}

                      <View
                        style={[
                          styles.dot,
                          {
                            left: pt.x - (isSelected ? 6 : 4.5),
                            top: pt.yPrimary - (isSelected ? 6 : 4.5),
                            width: isSelected ? 12 : 9,
                            height: isSelected ? 12 : 9,
                            borderRadius: isSelected ? 6 : 4.5,
                            backgroundColor: primaryColor,
                            borderColor: Colors.surface,
                          },
                        ]}
                      />

                      <TouchableOpacity
                        style={[
                          styles.tapTarget,
                          {
                            left: pt.x - 16,
                            top: pt.yPrimary - 16,
                          },
                        ]}
                        onPress={() => setSelectedPointId(item.recordId)}
                        accessibilityLabel={`Select reading on ${item.fullDateLabel}`}
                      />
                    </React.Fragment>
                  );
                })}
              </View>

              <View style={styles.xAxisRow}>
                {xAxisLabels.map((lbl, idx) => (
                  <Text key={`${lbl}-${idx}`} style={styles.axisLabel}>
                    {lbl}
                  </Text>
                ))}
              </View>
            </View>
          </View>

          {series.points.length === 1 && (
            <Text style={styles.singlePointNote}>
              Single record shown. Add another reading to view a chronological trend line.
            </Text>
          )}

          {activePoint && (
            <View style={styles.selectedBar}>
              <View style={styles.selectedLeft}>
                <Text style={styles.selectedDate}>{activePoint.fullDateLabel}</Text>
                <Text style={styles.selectedOriginal}>
                  Saved as {activePoint.originalDisplay}
                </Text>
              </View>
              <View style={styles.selectedRight}>
                {recordType === 'blood_pressure' ? (
                  <View style={styles.bpValuesBox}>
                    <Text style={[styles.bpValText, { color: primaryColor }]}>
                      Sys: {Math.round(activePoint.primaryValue)} {series.displayUnit}
                    </Text>
                    <Text style={[styles.bpValText, { color: secondaryColor }]}>
                      Dia:{' '}
                      {activePoint.secondaryValue !== null
                        ? Math.round(activePoint.secondaryValue)
                        : '-'}{' '}
                      {series.displayUnit}
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.selectedVal}>
                    {activePoint.primaryValue} {series.displayUnit}
                  </Text>
                )}
              </View>
            </View>
          )}
        </>
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartTitle: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  chartSubtitle: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  rangeGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  rangeChip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  rangeChipActive: {
    backgroundColor: Colors.primaryUltraLight,
    borderColor: Colors.primary,
  },
  rangeChipText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.text.secondary,
  },
  rangeChipTextActive: {
    color: Colors.primaryDark,
    fontWeight: Typography.fontWeights.semiBold,
  },
  unitGroup: {
    flexDirection: 'row',
    gap: 4,
  },
  unitChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  unitChipActive: {
    backgroundColor: Colors.primaryUltraLight,
    borderColor: Colors.primary,
  },
  unitChipText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
  },
  unitChipTextActive: {
    color: Colors.primaryDark,
    fontWeight: Typography.fontWeights.bold,
  },
  mixedUnitNote: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
    marginBottom: Spacing.xs,
  },
  legendRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.xs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  legendText: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    fontWeight: Typography.fontWeights.medium,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.xs,
  },
  emptyTitle: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text.primary,
    marginTop: Spacing.xs,
  },
  emptySub: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.secondary,
    textAlign: 'center',
    marginTop: 4,
  },
  emptyAddBtn: {
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryUltraLight,
    borderWidth: 1,
    borderColor: Colors.primaryMuted,
  },
  emptyAddBtnText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.primaryDark,
  },
  chartBody: {
    flexDirection: 'row',
    marginTop: Spacing.xs,
  },
  yAxisCol: {
    width: 40,
    height: PLOT_HEIGHT,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingRight: Spacing.xs,
    paddingVertical: 8,
  },
  axisLabel: {
    fontSize: 10,
    color: Colors.text.muted,
  },
  plotAreaWrap: {
    flex: 1,
  },
  plotArea: {
    height: PLOT_HEIGHT,
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border.light,
    position: 'relative',
    overflow: 'hidden',
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: Colors.border.default,
  },
  segmentLine: {
    position: 'absolute',
    height: 2.5,
    borderRadius: 2,
  },
  dot: {
    position: 'absolute',
    borderWidth: 2,
  },
  tapTarget: {
    position: 'absolute',
    width: 32,
    height: 32,
  },
  xAxisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingHorizontal: 4,
  },
  singlePointNote: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.text.muted,
    marginTop: Spacing.xs,
    textAlign: 'center',
  },
  selectedBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.sm,
    padding: Spacing.sm,
    backgroundColor: Colors.primaryUltraLight,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.primaryMuted,
  },
  selectedLeft: {
    flex: 1,
  },
  selectedDate: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semiBold,
    color: Colors.text.primary,
  },
  selectedOriginal: {
    fontSize: 11,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  selectedRight: {
    alignItems: 'flex-end',
  },
  selectedVal: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.primaryDark,
  },
  bpValuesBox: {
    alignItems: 'flex-end',
  },
  bpValText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.bold,
  },
});

export default HealthTrendChart;
