import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { getRecentWorkouts, SavedWorkout } from '@/database/workoutService';

// Helper to format duration
function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
}

// Helper to format time
function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

// Helper to format date
function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

// Helper to format volume
function formatVolume(volume: number): string {
  if (volume >= 1000) {
    return `${(volume / 1000).toFixed(1)}k kgs`;
  }
  return `${volume.toLocaleString()} kgs`;
}

// Group workouts by date
function groupByDate(workouts: SavedWorkout[]): { date: string; workouts: SavedWorkout[] }[] {
  const groups = new Map<string, SavedWorkout[]>();
  
  workouts.forEach(workout => {
    const date = formatDate(workout.startTime);
    if (!groups.has(date)) {
      groups.set(date, []);
    }
    groups.get(date)!.push(workout);
  });
  
  return Array.from(groups.entries()).map(([date, workouts]) => ({
    date,
    workouts,
  }));
}

export default function HistoryScreen() {
  const router = useRouter();
  const [workouts, setWorkouts] = useState<SavedWorkout[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const loadWorkouts = async () => {
    try {
      const data = await getRecentWorkouts(50);
      setWorkouts(data);
    } catch (error) {
      console.error('Error loading workouts:', error);
    } finally {
      setLoading(false);
    }
  };
  
  // Load workouts when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadWorkouts();
    }, [])
  );
  
  const onRefresh = async () => {
    setRefreshing(true);
    await loadWorkouts();
    setRefreshing(false);
  };
  
  const groupedWorkouts = groupByDate(workouts);
  
  // Calculate monthly stats
  const monthlyStats = workouts.reduce(
    (acc, workout) => ({
      totalWorkouts: acc.totalWorkouts + 1,
      totalVolume: acc.totalVolume + workout.totalVolume,
      totalTime: acc.totalTime + workout.duration,
    }),
    { totalWorkouts: 0, totalVolume: 0, totalTime: 0 }
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>Workout History</Text>
        <TouchableOpacity style={styles.calendarButton} onPress={() => router.push('/calendar')}>
          <Ionicons name="calendar-outline" size={24} color="#3B82F6" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Month Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>This Month</Text>
          <View style={styles.summaryStats}>
            <View style={styles.summaryStat}>
              <Text style={styles.summaryValue}>{monthlyStats.totalWorkouts}</Text>
              <Text style={styles.summaryLabel}>Workouts</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryStat}>
              <Text style={styles.summaryValue}>{formatVolume(monthlyStats.totalVolume)}</Text>
              <Text style={styles.summaryLabel}>Volume</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryStat}>
              <Text style={styles.summaryValue}>{formatDuration(monthlyStats.totalTime)}</Text>
              <Text style={styles.summaryLabel}>Total Time</Text>
            </View>
          </View>
        </View>

        {/* Empty State */}
        {!loading && workouts.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="fitness-outline" size={64} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No Workouts Yet</Text>
            <Text style={styles.emptySubtitle}>
              Complete a workout to see it here
            </Text>
          </View>
        )}

        {/* Workout History List */}
        {groupedWorkouts.map((day, dayIndex) => (
          <View key={dayIndex} style={styles.daySection}>
            <Text style={styles.dayTitle}>{day.date}</Text>
            {day.workouts.map((workout) => (
              <TouchableOpacity 
                key={workout.id} 
                style={styles.workoutCard}
                onPress={() => router.push({
                  pathname: '/(tabs)/workout-detail',
                  params: { workout: JSON.stringify(workout) }
                })}
                activeOpacity={0.7}
              >
                <View style={styles.workoutHeader}>
                  <View>
                    <Text style={styles.workoutName}>{workout.name}</Text>
                    <Text style={styles.workoutMeta}>
                      {formatTime(workout.startTime)} • {formatDuration(workout.duration)}
                    </Text>
                  </View>
                  <View style={styles.volumeBadge}>
                    <Text style={styles.volumeText}>{formatVolume(workout.totalVolume)}</Text>
                  </View>
                </View>
                <View style={styles.exerciseList}>
                  {workout.exercises.slice(0, 3).map((exercise, index) => {
                    const completedSets = exercise.sets.filter(s => s.completed);
                    const bestSet = completedSets.length > 0
                      ? completedSets.reduce((best, s) => 
                          (s.weight * s.reps) > (best.weight * best.reps) ? s : best
                        )
                      : null;
                    
                    return (
                      <View key={index} style={styles.exerciseItem}>
                        <Text style={styles.exerciseName}>
                          {completedSets.length}× {exercise.name}
                        </Text>
                        {bestSet && (
                          <Text style={styles.exerciseBest}>
                            {bestSet.weight} kgs × {bestSet.reps}
                          </Text>
                        )}
                      </View>
                    );
                  })}
                  {workout.exercises.length > 3 && (
                    <Text style={styles.moreExercises}>
                      +{workout.exercises.length - 3} more exercises
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ))}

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
    justifyContent: 'space-between',
    alignItems: 'center',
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
  calendarButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  summaryCard: {
    backgroundColor: '#3B82F6',
    borderRadius: 16,
    padding: 20,
    marginTop: 16,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryStat: {
    flex: 1,
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#BFDBFE',
    marginTop: 4,
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  daySection: {
    marginTop: 24,
  },
  dayTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  workoutCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  workoutName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  workoutMeta: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  volumeBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  volumeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
  },
  exerciseList: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 12,
  },
  exerciseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  exerciseName: {
    fontSize: 14,
    color: '#4B5563',
  },
  exerciseBest: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  moreExercises: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
    marginTop: 4,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#4B5563',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
  },
});
