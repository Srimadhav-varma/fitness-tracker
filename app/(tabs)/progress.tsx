import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { getRecentWorkouts, SavedWorkout } from '@/database/workoutService';

const { width: screenWidth } = Dimensions.get('window');

type TimeRange = '1W' | '1M' | '3M' | '6M' | 'ALL';

// Calculate stats from workouts
function calculateStats(workouts: SavedWorkout[], range: TimeRange) {
  const now = Date.now();
  const ranges: Record<TimeRange, number> = {
    '1W': 7 * 24 * 60 * 60 * 1000,
    '1M': 30 * 24 * 60 * 60 * 1000,
    '3M': 90 * 24 * 60 * 60 * 1000,
    '6M': 180 * 24 * 60 * 60 * 1000,
    'ALL': Infinity,
  };

  const cutoff = now - ranges[range];
  const filtered = workouts.filter(w => w.startTime >= cutoff);

  const totalVolume = filtered.reduce((sum, w) => sum + w.totalVolume, 0);
  const totalDuration = filtered.reduce((sum, w) => sum + w.duration, 0);
  const totalSets = filtered.reduce((sum, w) => 
    sum + w.exercises.reduce((s, e) => s + e.sets.length, 0), 0);

  return {
    workouts: filtered.length,
    totalVolume,
    totalDuration,
    totalSets,
    avgVolume: filtered.length ? Math.round(totalVolume / filtered.length) : 0,
    avgDuration: filtered.length ? Math.round(totalDuration / filtered.length) : 0,
  };
}

function formatVolume(volume: number): string {
  if (volume >= 1000000) return `${(volume / 1000000).toFixed(1)}M`;
  if (volume >= 1000) return `${(volume / 1000).toFixed(1)}k`;
  return volume.toString();
}

function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
}

// Simple bar chart component with labels
function SimpleBarChart({ data, color, labels, formatValue }: { 
  data: number[]; 
  color: string; 
  labels?: string[];
  formatValue?: (value: number) => string;
}) {
  const max = Math.max(...data, 1);
  const barWidth = Math.min((screenWidth - 80) / Math.max(data.length, 1) - 8, 40);

  if (data.length === 0) {
    return (
      <View style={chartStyles.noData}>
        <Text style={chartStyles.noDataText}>No data yet</Text>
      </View>
    );
  }

  return (
    <View style={chartStyles.container}>
      <View style={chartStyles.bars}>
        {data.map((value, index) => (
          <View key={index} style={chartStyles.barContainer}>
            <Text style={chartStyles.barValue}>
              {formatValue ? formatValue(value) : value.toLocaleString()}
            </Text>
            <View
              style={[
                chartStyles.bar,
                {
                  height: Math.max((value / max) * 80, 4),
                  backgroundColor: color,
                  width: barWidth,
                },
              ]}
            />
            {labels && labels[index] && (
              <Text style={chartStyles.barLabel}>{labels[index]}</Text>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

const chartStyles = StyleSheet.create({
  container: {
    height: 140,
    marginVertical: 16,
  },
  bars: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingBottom: 20,
  },
  barContainer: {
    alignItems: 'center',
  },
  bar: {
    borderRadius: 4,
  },
  barValue: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 4,
  },
  barLabel: {
    fontSize: 10,
    color: '#9CA3AF',
    marginTop: 4,
  },
  noData: {
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noDataText: {
    fontSize: 14,
    color: '#9CA3AF',
  },
});

export default function ProgressScreen() {
  const router = useRouter();
  const [timeRange, setTimeRange] = useState<TimeRange>('1M');
  const [workouts, setWorkouts] = useState<SavedWorkout[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      async function loadData() {
        try {
          const data = await getRecentWorkouts(100);
          setWorkouts(data);
        } catch (error) {
          console.error('Error loading workouts:', error);
        } finally {
          setLoading(false);
        }
      }
      loadData();
    }, [])
  );

  const stats = calculateStats(workouts, timeRange);
  
  // Generate chart data (last 7 data points) with labels
  const recentWorkouts = workouts.slice(0, 7).reverse();
  const volumeData = recentWorkouts.map(w => w.totalVolume);
  const durationData = recentWorkouts.map(w => w.duration / 60000);
  const chartLabels = recentWorkouts.map(w => {
    const date = new Date(w.startTime);
    return `${date.getMonth() + 1}/${date.getDate()}`;
  });

  const timeRanges: TimeRange[] = ['1W', '1M', '3M', '6M', 'ALL'];

  // Find personal records
  const exercisePRs = new Map<string, { weight: number; date: number }>();
  workouts.forEach(w => {
    w.exercises.forEach(e => {
      e.sets.forEach(s => {
        if (s.weight) {
          const current = exercisePRs.get(e.exerciseName);
          if (!current || s.weight > current.weight) {
            exercisePRs.set(e.exerciseName, { weight: s.weight, date: w.startTime });
          }
        }
      });
    });
  });

  const topPRs = Array.from(exercisePRs.entries())
    .sort((a, b) => b[1].weight - a[1].weight)
    .slice(0, 5);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/(tabs)/')} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>Progress</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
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

        {/* Stats Overview */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Ionicons name="barbell" size={24} color="#3B82F6" />
            <Text style={styles.statValue}>{stats.workouts}</Text>
            <Text style={styles.statLabel}>Workouts</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="trending-up" size={24} color="#10B981" />
            <Text style={styles.statValue}>{formatVolume(stats.totalVolume)}</Text>
            <Text style={styles.statLabel}>Total Volume</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="time" size={24} color="#F59E0B" />
            <Text style={styles.statValue}>{formatDuration(stats.totalDuration)}</Text>
            <Text style={styles.statLabel}>Total Time</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="layers" size={24} color="#8B5CF6" />
            <Text style={styles.statValue}>{stats.totalSets}</Text>
            <Text style={styles.statLabel}>Total Sets</Text>
          </View>
        </View>

        {/* Volume Chart */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Volume Per Workout (kgs)</Text>
          <SimpleBarChart 
            data={volumeData} 
            color="#3B82F6" 
            labels={chartLabels}
            formatValue={(v) => v >= 1000 ? `${(v/1000).toFixed(1)}k` : v.toString()}
          />
        </View>

        {/* Duration Chart */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Duration Per Workout (min)</Text>
          <SimpleBarChart 
            data={durationData} 
            color="#10B981" 
            labels={chartLabels}
            formatValue={(v) => Math.round(v).toString()}
          />
        </View>

        {/* Personal Records */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Records</Text>
          {topPRs.length > 0 ? (
            topPRs.map(([exercise, pr], index) => (
              <View key={exercise} style={styles.prItem}>
                <View style={styles.prRank}>
                  <Text style={styles.prRankText}>#{index + 1}</Text>
                </View>
                <View style={styles.prInfo}>
                  <Text style={styles.prExercise}>{exercise}</Text>
                  <Text style={styles.prDate}>
                    {new Date(pr.date).toLocaleDateString()}
                  </Text>
                </View>
                <Text style={styles.prWeight}>{pr.weight} kgs</Text>
              </View>
            ))
          ) : (
            <View style={styles.noData}>
              <Ionicons name="trophy-outline" size={48} color="#D1D5DB" />
              <Text style={styles.noDataText}>Complete workouts to see your PRs!</Text>
            </View>
          )}
        </View>

        {/* Muscle Group Stats Button */}
        <TouchableOpacity
          style={styles.muscleStatsButton}
          onPress={() => router.push('/(tabs)/muscle-stats')}
        >
          <View style={styles.muscleStatsContent}>
            <View style={styles.muscleStatsIcon}>
              <Ionicons name="body" size={24} color="#8B5CF6" />
            </View>
            <View style={styles.muscleStatsText}>
              <Text style={styles.muscleStatsTitle}>Muscle Group Stats</Text>
              <Text style={styles.muscleStatsSubtitle}>See sets, volume & more by muscle</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </TouchableOpacity>

        {/* Averages */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Averages</Text>
          <View style={styles.averagesRow}>
            <View style={styles.averageItem}>
              <Text style={styles.averageValue}>{formatVolume(stats.avgVolume)}</Text>
              <Text style={styles.averageLabel}>Avg Volume/Workout</Text>
            </View>
            <View style={styles.averageItem}>
              <Text style={styles.averageValue}>{formatDuration(stats.avgDuration)}</Text>
              <Text style={styles.averageLabel}>Avg Duration</Text>
            </View>
          </View>
        </View>

        <View style={{ height: 40 }} />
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
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  timeRangeContainer: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 4,
    marginBottom: 20,
  },
  timeRangeButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
  },
  timeRangeButtonActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  timeRangeText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  timeRangeTextActive: {
    color: '#1F2937',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    width: (screenWidth - 44) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  prItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  prRank: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  prRankText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F59E0B',
  },
  prInfo: {
    flex: 1,
  },
  prExercise: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  prDate: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  prWeight: {
    fontSize: 16,
    fontWeight: '600',
    color: '#10B981',
  },
  noData: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  noDataText: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
  },
  averagesRow: {
    flexDirection: 'row',
    gap: 16,
  },
  averageItem: {
    flex: 1,
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  averageValue: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
  },
  averageLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    textAlign: 'center',
  },
  muscleStatsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  muscleStatsContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  muscleStatsIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EDE9FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  muscleStatsText: {
    flex: 1,
  },
  muscleStatsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  muscleStatsSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
});
