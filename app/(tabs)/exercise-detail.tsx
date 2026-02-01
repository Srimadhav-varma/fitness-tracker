import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import {
  getExerciseHistory,
  ExerciseStats,
  ExerciseHistory,
  calculate1RM,
} from '@/database/exerciseHistoryService';

const { width: screenWidth } = Dimensions.get('window');

type TimeRange = '1M' | '3M' | '6M' | 'ALL';

function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatDateLong(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatVolume(volume: number): string {
  if (volume >= 1000000) return `${(volume / 1000000).toFixed(1)}M`;
  if (volume >= 1000) return `${(volume / 1000).toFixed(1)}k`;
  return volume.toLocaleString();
}

// Simple line chart component
function LineChart({ 
  data, 
  color, 
  height = 120,
  formatValue,
  formatLabel,
}: { 
  data: { date: number; value: number }[];
  color: string;
  height?: number;
  formatValue?: (value: number) => string;
  formatLabel?: (date: number) => string;
}) {
  if (data.length === 0) {
    return (
      <View style={[chartStyles.noData, { height }]}>
        <Text style={chartStyles.noDataText}>No data yet</Text>
      </View>
    );
  }

  const maxValue = Math.max(...data.map(d => d.value));
  const minValue = Math.min(...data.map(d => d.value));
  const range = maxValue - minValue || 1;
  const chartWidth = screenWidth - 80;

  return (
    <View style={chartStyles.container}>
      {/* Y-axis labels */}
      <View style={chartStyles.yAxis}>
        <Text style={chartStyles.yLabel}>{formatValue ? formatValue(maxValue) : maxValue}</Text>
        <Text style={chartStyles.yLabel}>{formatValue ? formatValue(minValue) : minValue}</Text>
      </View>
      
      {/* Chart area */}
      <View style={[chartStyles.chartArea, { height }]}>
        {/* Grid lines */}
        <View style={chartStyles.gridLine} />
        <View style={[chartStyles.gridLine, { top: '50%' }]} />
        <View style={[chartStyles.gridLine, { top: '100%' }]} />
        
        {/* Data points and lines */}
        <View style={chartStyles.dataContainer}>
          {data.map((point, index) => {
            const x = (index / Math.max(data.length - 1, 1)) * chartWidth;
            const y = height - ((point.value - minValue) / range) * (height - 20) - 10;
            
            return (
              <React.Fragment key={index}>
                {/* Line to next point */}
                {index < data.length - 1 && (
                  <View
                    style={[
                      chartStyles.line,
                      {
                        left: x,
                        top: y,
                        width: chartWidth / Math.max(data.length - 1, 1),
                        transform: [
                          {
                            rotate: `${Math.atan2(
                              (height - ((data[index + 1].value - minValue) / range) * (height - 20) - 10) - y,
                              chartWidth / Math.max(data.length - 1, 1)
                            ) * (180 / Math.PI)}deg`,
                          },
                        ],
                        backgroundColor: color,
                      },
                    ]}
                  />
                )}
                {/* Data point */}
                <View
                  style={[
                    chartStyles.point,
                    {
                      left: x - 4,
                      top: y - 4,
                      backgroundColor: color,
                    },
                  ]}
                />
              </React.Fragment>
            );
          })}
        </View>
      </View>
      
      {/* X-axis labels */}
      <View style={chartStyles.xAxis}>
        {data.length > 0 && (
          <>
            <Text style={chartStyles.xLabel}>
              {formatLabel ? formatLabel(data[0].date) : formatDate(data[0].date)}
            </Text>
            <Text style={chartStyles.xLabel}>
              {formatLabel ? formatLabel(data[data.length - 1].date) : formatDate(data[data.length - 1].date)}
            </Text>
          </>
        )}
      </View>
    </View>
  );
}

const chartStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingTop: 8,
  },
  yAxis: {
    width: 40,
    justifyContent: 'space-between',
    paddingRight: 8,
  },
  yLabel: {
    fontSize: 10,
    color: '#9CA3AF',
    textAlign: 'right',
  },
  chartArea: {
    flex: 1,
    position: 'relative',
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#F3F4F6',
    top: 0,
  },
  dataContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  line: {
    position: 'absolute',
    height: 2,
    transformOrigin: 'left center',
  },
  point: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  xAxis: {
    position: 'absolute',
    bottom: -20,
    left: 40,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  xLabel: {
    fontSize: 10,
    color: '#9CA3AF',
  },
  noData: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  noDataText: {
    fontSize: 14,
    color: '#9CA3AF',
  },
});

export default function ExerciseDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const exerciseName = (params.exercise as string) || '';
  
  const [stats, setStats] = useState<ExerciseStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<TimeRange>('3M');
  const [expandedSession, setExpandedSession] = useState<string | null>(null);

  const timeRanges: TimeRange[] = ['1M', '3M', '6M', 'ALL'];

  useFocusEffect(
    useCallback(() => {
      async function loadData() {
        setLoading(true);
        try {
          const data = await getExerciseHistory(exerciseName);
          setStats(data);
        } catch (error) {
          console.error('Error loading exercise history:', error);
        } finally {
          setLoading(false);
        }
      }
      loadData();
    }, [exerciseName])
  );

  // Filter history by time range
  const filteredHistory = useMemo(() => {
    if (!stats) return [];
    
    const now = Date.now();
    const ranges: Record<TimeRange, number> = {
      '1M': 30 * 24 * 60 * 60 * 1000,
      '3M': 90 * 24 * 60 * 60 * 1000,
      '6M': 180 * 24 * 60 * 60 * 1000,
      'ALL': Infinity,
    };
    
    const cutoff = now - ranges[timeRange];
    return stats.history.filter(h => h.date >= cutoff);
  }, [stats, timeRange]);

  // Chart data for weight progression
  const weightChartData = useMemo(() => {
    return filteredHistory
      .map(h => ({
        date: h.date,
        value: h.bestSet?.weight || 0,
      }))
      .filter(d => d.value > 0)
      .reverse();
  }, [filteredHistory]);

  // Chart data for volume progression
  const volumeChartData = useMemo(() => {
    return filteredHistory
      .map(h => ({
        date: h.date,
        value: h.totalVolume,
      }))
      .filter(d => d.value > 0)
      .reverse();
  }, [filteredHistory]);

  // Chart data for estimated 1RM progression
  const oneRMChartData = useMemo(() => {
    return filteredHistory
      .map(h => ({
        date: h.date,
        value: h.estimated1RM,
      }))
      .filter(d => d.value > 0)
      .reverse();
  }, [filteredHistory]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.push('/(tabs)/explore')} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#1F2937" />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>{exerciseName}</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/(tabs)/explore')} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{exerciseName}</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Stats Overview */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Ionicons name="trophy" size={20} color="#F59E0B" />
            <Text style={styles.statValue}>{stats?.maxWeight || 0} lbs</Text>
            <Text style={styles.statLabel}>Max Weight</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="flash" size={20} color="#8B5CF6" />
            <Text style={styles.statValue}>{stats?.estimated1RM || 0} lbs</Text>
            <Text style={styles.statLabel}>Est. 1RM</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="layers" size={20} color="#3B82F6" />
            <Text style={styles.statValue}>{stats?.totalSets || 0}</Text>
            <Text style={styles.statLabel}>Total Sets</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="calendar" size={20} color="#10B981" />
            <Text style={styles.statValue}>{stats?.totalSessions || 0}</Text>
            <Text style={styles.statLabel}>Sessions</Text>
          </View>
        </View>

        {/* Time Range Selector */}
        <View style={styles.timeRangeContainer}>
          {timeRanges.map((range) => (
            <TouchableOpacity
              key={range}
              style={[
                styles.timeRangeButton,
                timeRange === range && styles.timeRangeButtonActive,
              ]}
              onPress={() => setTimeRange(range)}
            >
              <Text
                style={[
                  styles.timeRangeText,
                  timeRange === range && styles.timeRangeTextActive,
                ]}
              >
                {range}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Weight Progression Chart */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Weight Progression</Text>
          <Text style={styles.chartSubtitle}>Best set weight per session</Text>
          <LineChart 
            data={weightChartData} 
            color="#3B82F6"
            formatValue={(v) => `${v} lbs`}
          />
        </View>

        {/* Estimated 1RM Chart */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Estimated 1RM</Text>
          <Text style={styles.chartSubtitle}>Calculated from best set (Brzycki formula)</Text>
          <LineChart 
            data={oneRMChartData} 
            color="#8B5CF6"
            formatValue={(v) => `${v} lbs`}
          />
        </View>

        {/* Volume Chart */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Volume Per Session</Text>
          <Text style={styles.chartSubtitle}>Total weight × reps</Text>
          <LineChart 
            data={volumeChartData} 
            color="#10B981"
            formatValue={(v) => formatVolume(v)}
          />
        </View>

        {/* Personal Records */}
        {stats && stats.personalRecords.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Personal Records</Text>
            {stats.personalRecords.slice(0, 5).map((pr, index) => (
              <View key={`${pr.type}-${pr.date}`} style={styles.prItem}>
                <View style={[styles.prBadge, { backgroundColor: pr.type === 'weight' ? '#FEF3C7' : '#EDE9FE' }]}>
                  <Ionicons 
                    name={pr.type === 'weight' ? 'barbell' : 'flash'} 
                    size={16} 
                    color={pr.type === 'weight' ? '#F59E0B' : '#8B5CF6'} 
                  />
                </View>
                <View style={styles.prInfo}>
                  <Text style={styles.prType}>
                    {pr.type === 'weight' ? 'Max Weight' : 'Est. 1RM'}
                  </Text>
                  <Text style={styles.prDate}>{formatDateLong(pr.date)}</Text>
                </View>
                <View style={styles.prValue}>
                  <Text style={styles.prValueText}>{pr.value} lbs</Text>
                  {pr.previousValue && (
                    <Text style={styles.prImprovement}>
                      +{pr.value - pr.previousValue} lbs
                    </Text>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Session History */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>History</Text>
          {filteredHistory.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="fitness-outline" size={48} color="#D1D5DB" />
              <Text style={styles.emptyText}>No sessions in this time range</Text>
            </View>
          ) : (
            filteredHistory.map((session) => (
              <TouchableOpacity
                key={session.workoutId}
                style={styles.sessionCard}
                onPress={() => setExpandedSession(
                  expandedSession === session.workoutId ? null : session.workoutId
                )}
                activeOpacity={0.7}
              >
                <View style={styles.sessionHeader}>
                  <View>
                    <Text style={styles.sessionDate}>{formatDateLong(session.date)}</Text>
                    <Text style={styles.sessionWorkout}>{session.workoutName}</Text>
                  </View>
                  <View style={styles.sessionStats}>
                    <Text style={styles.sessionVolume}>{formatVolume(session.totalVolume)} lbs</Text>
                    <Ionicons 
                      name={expandedSession === session.workoutId ? 'chevron-up' : 'chevron-down'} 
                      size={20} 
                      color="#9CA3AF" 
                    />
                  </View>
                </View>
                
                {/* Best Set Summary */}
                {session.bestSet && (
                  <View style={styles.bestSetBadge}>
                    <Ionicons name="star" size={12} color="#F59E0B" />
                    <Text style={styles.bestSetText}>
                      Best: {session.bestSet.weight} lbs × {session.bestSet.reps} reps
                      {session.estimated1RM > 0 && ` (${session.estimated1RM} 1RM)`}
                    </Text>
                  </View>
                )}

                {/* Expanded Sets */}
                {expandedSession === session.workoutId && (
                  <View style={styles.setsContainer}>
                    {session.sets.map((set, index) => (
                      <View key={index} style={styles.setRow}>
                        <Text style={styles.setNumber}>Set {index + 1}</Text>
                        <Text style={styles.setDetails}>
                          {set.weight} lbs × {set.reps} reps
                        </Text>
                        {set.isPersonalRecord && (
                          <View style={styles.prTag}>
                            <Text style={styles.prTagText}>PR</Text>
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                )}
              </TouchableOpacity>
            ))
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
    marginLeft: -8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  placeholder: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  timeRangeContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  timeRangeButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  timeRangeButtonActive: {
    backgroundColor: '#3B82F6',
  },
  timeRangeText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  timeRangeTextActive: {
    color: '#FFFFFF',
  },
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  chartSubtitle: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 16,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
  },
  prItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  prBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  prInfo: {
    flex: 1,
  },
  prType: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  prDate: {
    fontSize: 12,
    color: '#6B7280',
  },
  prValue: {
    alignItems: 'flex-end',
  },
  prValueText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  prImprovement: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10B981',
  },
  sessionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  sessionDate: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  sessionWorkout: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  sessionStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sessionVolume: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
  },
  bestSetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 8,
    gap: 4,
  },
  bestSetText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#B45309',
  },
  setsContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  setNumber: {
    fontSize: 13,
    color: '#6B7280',
    width: 50,
  },
  setDetails: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    flex: 1,
  },
  prTag: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  prTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#F59E0B',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 12,
  },
});
