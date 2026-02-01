import React, { useState, useCallback, useMemo } from 'react';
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
import { exercises as exerciseData, muscleGroups } from '@/data/exercises';
import { MuscleAnatomy } from '@/components/MuscleAnatomy';

const { width: screenWidth } = Dimensions.get('window');

type TimeRange = '1W' | '1M' | '3M' | 'ALL';

interface MuscleStats {
  muscle: string;
  sets: number;
  volume: number;
  exercises: number;
  workouts: number;
  lastWorked: number | null;
  color: string;
}

// Colors for muscle groups
const muscleColors: Record<string, string> = {
  'Chest': '#EF4444',
  'Back': '#3B82F6',
  'Shoulders': '#F59E0B',
  'Quads': '#10B981',
  'Hamstrings': '#8B5CF6',
  'Glutes': '#EC4899',
  'Calves': '#06B6D4',
  'Biceps': '#F97316',
  'Triceps': '#6366F1',
  'Core': '#14B8A6',
};

// Get muscle group for an exercise name
function getMuscleGroup(exerciseName: string): string | null {
  const exercise = exerciseData.find(
    e => e.name.toLowerCase() === exerciseName.toLowerCase()
  );
  return exercise?.primaryMuscle || null;
}

// Calculate muscle group stats from workouts
function calculateMuscleStats(
  workouts: SavedWorkout[],
  range: TimeRange
): MuscleStats[] {
  const now = Date.now();
  const ranges: Record<TimeRange, number> = {
    '1W': 7 * 24 * 60 * 60 * 1000,
    '1M': 30 * 24 * 60 * 60 * 1000,
    '3M': 90 * 24 * 60 * 60 * 1000,
    'ALL': Infinity,
  };

  const cutoff = now - ranges[range];
  const filtered = workouts.filter(w => w.startTime >= cutoff);

  // Initialize stats for all muscle groups
  const statsMap: Record<string, {
    sets: number;
    volume: number;
    exerciseNames: Set<string>;
    workoutIds: Set<string>;
    lastWorked: number | null;
  }> = {};

  muscleGroups.forEach(muscle => {
    statsMap[muscle] = {
      sets: 0,
      volume: 0,
      exerciseNames: new Set(),
      workoutIds: new Set(),
      lastWorked: null,
    };
  });

  // Process workouts
  filtered.forEach(workout => {
    workout.exercises.forEach(exercise => {
      const muscle = getMuscleGroup(exercise.name);
      if (muscle && statsMap[muscle]) {
        // Count sets
        const completedSets = exercise.sets.filter(s => s.completed);
        statsMap[muscle].sets += completedSets.length;

        // Calculate volume
        const exerciseVolume = completedSets.reduce(
          (sum, s) => sum + (s.weight * s.reps),
          0
        );
        statsMap[muscle].volume += exerciseVolume;

        // Track unique exercises and workouts
        statsMap[muscle].exerciseNames.add(exercise.name);
        statsMap[muscle].workoutIds.add(workout.id);

        // Track last worked date
        if (!statsMap[muscle].lastWorked || workout.startTime > statsMap[muscle].lastWorked) {
          statsMap[muscle].lastWorked = workout.startTime;
        }
      }
    });
  });

  // Convert to array and sort by volume
  return muscleGroups.map(muscle => ({
    muscle,
    sets: statsMap[muscle].sets,
    volume: statsMap[muscle].volume,
    exercises: statsMap[muscle].exerciseNames.size,
    workouts: statsMap[muscle].workoutIds.size,
    lastWorked: statsMap[muscle].lastWorked,
    color: muscleColors[muscle] || '#6B7280',
  })).sort((a, b) => b.volume - a.volume);
}

function formatVolume(volume: number): string {
  if (volume >= 1000000) return `${(volume / 1000000).toFixed(1)}M`;
  if (volume >= 1000) return `${(volume / 1000).toFixed(1)}k`;
  return volume.toLocaleString();
}

function formatLastWorked(timestamp: number | null): string {
  if (!timestamp) return 'Never';
  
  const now = Date.now();
  const diff = now - timestamp;
  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30)} months ago`;
}

// Horizontal bar component
function HorizontalBar({ 
  value, 
  maxValue, 
  color, 
  label 
}: { 
  value: number; 
  maxValue: number; 
  color: string; 
  label: string;
}) {
  const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0;
  
  return (
    <View style={barStyles.container}>
      <View style={barStyles.labelContainer}>
        <Text style={barStyles.label}>{label}</Text>
        <Text style={barStyles.value}>{formatVolume(value)} kgs</Text>
      </View>
      <View style={barStyles.barBackground}>
        <View 
          style={[
            barStyles.barFill, 
            { 
              width: `${Math.max(percentage, 2)}%`,
              backgroundColor: color,
            }
          ]} 
        />
      </View>
    </View>
  );
}

const barStyles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  labelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  value: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  barBackground: {
    height: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 6,
  },
});

export default function MuscleStatsScreen() {
  const router = useRouter();
  const [timeRange, setTimeRange] = useState<TimeRange>('1M');
  const [workouts, setWorkouts] = useState<SavedWorkout[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMuscle, setSelectedMuscle] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      async function loadData() {
        try {
          const data = await getRecentWorkouts(200);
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

  const muscleStats = useMemo(
    () => calculateMuscleStats(workouts, timeRange),
    [workouts, timeRange]
  );

  const maxVolume = Math.max(...muscleStats.map(s => s.volume), 1);
  const totalSets = muscleStats.reduce((sum, s) => sum + s.sets, 0);
  const totalVolume = muscleStats.reduce((sum, s) => sum + s.volume, 0);

  // Get muscles that were worked (for anatomy visualization)
  const workedMuscles = muscleStats
    .filter(s => s.sets > 0)
    .map(s => s.muscle);

  const timeRanges: TimeRange[] = ['1W', '1M', '3M', 'ALL'];

  // Get selected muscle details
  const selectedMuscleStats = selectedMuscle 
    ? muscleStats.find(s => s.muscle === selectedMuscle) 
    : null;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/(tabs)/progress')} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>Muscle Stats</Text>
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

        {/* Summary Stats */}
        <View style={styles.summaryGrid}>
          <View style={styles.summaryCard}>
            <Ionicons name="layers" size={24} color="#3B82F6" />
            <Text style={styles.summaryValue}>{totalSets}</Text>
            <Text style={styles.summaryLabel}>Total Sets</Text>
          </View>
          <View style={styles.summaryCard}>
            <Ionicons name="barbell" size={24} color="#10B981" />
            <Text style={styles.summaryValue}>{formatVolume(totalVolume)}</Text>
            <Text style={styles.summaryLabel}>Total Volume</Text>
          </View>
          <View style={styles.summaryCard}>
            <Ionicons name="body" size={24} color="#8B5CF6" />
            <Text style={styles.summaryValue}>{workedMuscles.length}</Text>
            <Text style={styles.summaryLabel}>Muscles Worked</Text>
          </View>
        </View>

        {/* Muscle Anatomy Visualization */}
        <View style={styles.anatomySection}>
          <Text style={styles.sectionTitle}>Muscles Trained</Text>
          <MuscleAnatomy activeMuscles={workedMuscles} />
        </View>

        {/* Volume by Muscle Group */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Volume by Muscle Group</Text>
          <View style={styles.chartCard}>
            {muscleStats.map((stat) => (
              <HorizontalBar
                key={stat.muscle}
                label={stat.muscle}
                value={stat.volume}
                maxValue={maxVolume}
                color={stat.color}
              />
            ))}
          </View>
        </View>

        {/* Detailed Muscle Cards */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Detailed Breakdown</Text>
          {muscleStats.map((stat) => (
            <TouchableOpacity
              key={stat.muscle}
              style={[
                styles.muscleCard,
                selectedMuscle === stat.muscle && styles.muscleCardSelected,
              ]}
              onPress={() => setSelectedMuscle(
                selectedMuscle === stat.muscle ? null : stat.muscle
              )}
            >
              <View style={styles.muscleCardHeader}>
                <View style={styles.muscleInfo}>
                  <View 
                    style={[
                      styles.muscleIndicator, 
                      { backgroundColor: stat.color }
                    ]} 
                  />
                  <Text style={styles.muscleName}>{stat.muscle}</Text>
                </View>
                <View style={styles.muscleVolume}>
                  <Text style={styles.volumeText}>
                    {formatVolume(stat.volume)} kgs
                  </Text>
                  <Ionicons 
                    name={selectedMuscle === stat.muscle ? "chevron-up" : "chevron-down"} 
                    size={20} 
                    color="#9CA3AF" 
                  />
                </View>
              </View>

              {selectedMuscle === stat.muscle && (
                <View style={styles.muscleDetails}>
                  <View style={styles.detailRow}>
                    <View style={styles.detailItem}>
                      <Ionicons name="layers-outline" size={18} color="#6B7280" />
                      <Text style={styles.detailValue}>{stat.sets}</Text>
                      <Text style={styles.detailLabel}>Sets</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Ionicons name="fitness-outline" size={18} color="#6B7280" />
                      <Text style={styles.detailValue}>{stat.exercises}</Text>
                      <Text style={styles.detailLabel}>Exercises</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Ionicons name="calendar-outline" size={18} color="#6B7280" />
                      <Text style={styles.detailValue}>{stat.workouts}</Text>
                      <Text style={styles.detailLabel}>Workouts</Text>
                    </View>
                  </View>
                  <View style={styles.lastWorkedRow}>
                    <Ionicons name="time-outline" size={16} color="#9CA3AF" />
                    <Text style={styles.lastWorkedText}>
                      Last worked: {formatLastWorked(stat.lastWorked)}
                    </Text>
                  </View>
                  {stat.sets > 0 && (
                    <View style={styles.avgRow}>
                      <Text style={styles.avgText}>
                        Avg volume per workout: {formatVolume(Math.round(stat.volume / stat.workouts))} kgs
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Sets Distribution Pie-like visualization */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sets Distribution</Text>
          <View style={styles.distributionCard}>
            <View style={styles.distributionBars}>
              {muscleStats.filter(s => s.sets > 0).map((stat) => {
                const percentage = totalSets > 0 ? (stat.sets / totalSets) * 100 : 0;
                return (
                  <View 
                    key={stat.muscle} 
                    style={[
                      styles.distributionSegment,
                      { 
                        flex: percentage,
                        backgroundColor: stat.color,
                      }
                    ]} 
                  />
                );
              })}
            </View>
            <View style={styles.distributionLegend}>
              {muscleStats.filter(s => s.sets > 0).map((stat) => {
                const percentage = totalSets > 0 ? (stat.sets / totalSets) * 100 : 0;
                return (
                  <View key={stat.muscle} style={styles.legendItem}>
                    <View 
                      style={[
                        styles.legendDot, 
                        { backgroundColor: stat.color }
                      ]} 
                    />
                    <Text style={styles.legendText}>
                      {stat.muscle} ({stat.sets} sets, {percentage.toFixed(0)}%)
                    </Text>
                  </View>
                );
              })}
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
    padding: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  placeholder: {
    width: 32,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  timeRangeContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  timeRangeButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  timeRangeButtonActive: {
    backgroundColor: '#3B82F6',
  },
  timeRangeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  timeRangeTextActive: {
    color: '#FFFFFF',
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 8,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  anatomySection: {
    marginBottom: 20,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
  },
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
  },
  muscleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  muscleCardSelected: {
    borderWidth: 2,
    borderColor: '#3B82F6',
  },
  muscleCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  muscleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  muscleIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  muscleName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  muscleVolume: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  volumeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
  },
  muscleDetails: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  detailItem: {
    alignItems: 'center',
  },
  detailValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 4,
  },
  detailLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  lastWorkedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  lastWorkedText: {
    fontSize: 13,
    color: '#6B7280',
  },
  avgRow: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 10,
  },
  avgText: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
  },
  distributionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
  },
  distributionBars: {
    flexDirection: 'row',
    height: 24,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
  },
  distributionSegment: {
    minWidth: 2,
  },
  distributionLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    marginBottom: 4,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  legendText: {
    fontSize: 12,
    color: '#6B7280',
  },
});
