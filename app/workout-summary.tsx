import React, { useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SavedWorkout } from '@/database/workoutService';
import { MuscleAnatomy } from '@/components/MuscleAnatomy';
import { exercises as exerciseData } from '@/data/exercises';

export default function WorkoutSummaryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ workout: string }>();
  
  // Parse workout data from params
  let workout: SavedWorkout | null = null;
  try {
    workout = params.workout ? JSON.parse(params.workout) : null;
  } catch (e) {
    console.error('Error parsing workout data:', e);
  }

  if (!workout) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Workout data not found</Text>
          <TouchableOpacity
            style={styles.homeButton}
            onPress={() => router.replace('/')}
          >
            <Text style={styles.homeButtonText}>Go Home</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const formatDuration = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;

    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m ${secs}s`;
  };

  const formatVolume = (volume: number) => {
    if (volume >= 1000) {
      return `${(volume / 1000).toFixed(1)}k kgs`;
    }
    return `${volume} kgs`;
  };

  // Get unique muscle groups worked
  const musclesWorked = useMemo(() => {
    const muscles = new Set<string>();
    workout?.exercises.forEach((exercise) => {
      // Find the exercise in our data to get its primary muscle
      const exerciseInfo = exerciseData.find(
        (e) => e.name.toLowerCase() === exercise.name.toLowerCase()
      );
      if (exerciseInfo?.primaryMuscle) {
        muscles.add(exerciseInfo.primaryMuscle);
      }
    });
    return Array.from(muscles);
  }, [workout?.exercises]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Success Header */}
        <View style={styles.successHeader}>
          <View style={styles.checkCircle}>
            <Ionicons name="checkmark" size={48} color="#FFFFFF" />
          </View>
          <Text style={styles.successTitle}>Workout Complete! 🎉</Text>
          <Text style={styles.workoutName}>{workout.name}</Text>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Ionicons name="time-outline" size={28} color="#3B82F6" />
            <Text style={styles.statValue}>{formatDuration(workout.duration)}</Text>
            <Text style={styles.statLabel}>Duration</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="barbell-outline" size={28} color="#10B981" />
            <Text style={styles.statValue}>{formatVolume(workout.totalVolume)}</Text>
            <Text style={styles.statLabel}>Volume</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="checkmark-done-outline" size={28} color="#F59E0B" />
            <Text style={styles.statValue}>{workout.completedSets}</Text>
            <Text style={styles.statLabel}>Sets</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="fitness-outline" size={28} color="#8B5CF6" />
            <Text style={styles.statValue}>{workout.exercises.length}</Text>
            <Text style={styles.statLabel}>Exercises</Text>
          </View>
        </View>

        {/* Muscle Anatomy */}
        {musclesWorked.length > 0 && (
          <View style={styles.anatomySection}>
            <Text style={styles.sectionTitle}>Muscles Targeted</Text>
            <MuscleAnatomy activeMuscles={musclesWorked} />
          </View>
        )}

        {/* Exercise Summary */}
        <View style={styles.exerciseSection}>
          <Text style={styles.sectionTitle}>Exercises</Text>
          {workout.exercises.map((exercise) => {
            const completedSets = exercise.sets.filter(s => s.completed);
            const exerciseVolume = completedSets.reduce(
              (sum, s) => sum + (s.weight * s.reps),
              0
            );
            const bestSet = completedSets.reduce(
              (best, s) => (s.weight > best.weight ? s : best),
              { weight: 0, reps: 0 }
            );

            return (
              <View key={exercise.id} style={styles.exerciseCard}>
                <View style={styles.exerciseHeader}>
                  <Text style={styles.exerciseName}>{exercise.name}</Text>
                  <Text style={styles.exerciseVolume}>
                    {exerciseVolume.toLocaleString()} kgs
                  </Text>
                </View>
                <View style={styles.exerciseStats}>
                  <Text style={styles.exerciseStat}>
                    {completedSets.length} sets completed
                  </Text>
                  {bestSet.weight > 0 && (
                    <Text style={styles.exerciseBest}>
                      Best: {bestSet.weight} × {bestSet.reps}
                    </Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.shareButton}
            onPress={() => {/* TODO: Implement share */}}
          >
            <Ionicons name="share-outline" size={20} color="#3B82F6" />
            <Text style={styles.shareButtonText}>Share Workout</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.doneButton}
            onPress={() => router.replace('/')}
          >
            <Text style={styles.doneButtonText}>Done</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    padding: 20,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: '#6B7280',
    marginBottom: 20,
  },
  homeButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  homeButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  successHeader: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  checkCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  workoutName: {
    fontSize: 18,
    color: '#6B7280',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 32,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  anatomySection: {
    marginBottom: 24,
  },
  exerciseSection: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 16,
  },
  exerciseCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
  },
  exerciseVolume: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
  },
  exerciseStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  exerciseStat: {
    fontSize: 14,
    color: '#6B7280',
  },
  exerciseBest: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '500',
  },
  actions: {
    gap: 12,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    paddingVertical: 16,
    gap: 8,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3B82F6',
  },
  doneButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  doneButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
