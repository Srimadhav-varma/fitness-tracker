import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Alert,
  Platform,
  Modal,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useWorkoutStore } from '@/stores/workoutStore';
import { getRecentWorkouts, SavedWorkout } from '@/database/workoutService';
import { getRoutines, createRoutine, Routine, RoutineExercise } from '@/database/routineService';
import { exercises as exerciseData } from '@/data/exercises';
import { RecoveryAnatomy } from '@/components/RecoveryAnatomy';

interface MuscleRecoveryData {
  muscle: string;
  lastWorked: number;
  daysSince: number;
}

// Helper functions
function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
}

function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const twoDaysAgo = new Date(today);
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
  
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  if (date.toDateString() === twoDaysAgo.toDateString()) return '2 days ago';
  
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function formatVolume(volume: number): string {
  if (volume >= 1000) {
    return `${(volume / 1000).toFixed(1)}k kgs`;
  }
  return `${volume.toLocaleString()} kgs`;
}

// Calculate streak of consecutive days with workouts
function calculateStreak(workouts: SavedWorkout[]): number {
  if (workouts.length === 0) return 0;
  
  // Get unique workout dates (as date strings YYYY-MM-DD)
  const workoutDates = new Set<string>();
  workouts.forEach(w => {
    const date = new Date(w.startTime);
    const dateStr = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    workoutDates.add(dateStr);
  });
  
  // Start from today and count consecutive days backwards
  let streak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Check if there's a workout today or yesterday (to allow for ongoing streak)
  const todayStr = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = `${yesterday.getFullYear()}-${yesterday.getMonth()}-${yesterday.getDate()}`;
  
  // Start counting from today if there's a workout today, otherwise from yesterday
  let currentDate = new Date(today);
  if (!workoutDates.has(todayStr)) {
    if (workoutDates.has(yesterdayStr)) {
      currentDate = yesterday;
    } else {
      return 0; // No workout today or yesterday, streak is 0
    }
  }
  
  // Count consecutive days
  while (true) {
    const dateStr = `${currentDate.getFullYear()}-${currentDate.getMonth()}-${currentDate.getDate()}`;
    if (workoutDates.has(dateStr)) {
      streak++;
      currentDate.setDate(currentDate.getDate() - 1);
    } else {
      break;
    }
  }
  
  return streak;
}

export default function HomeScreen() {
  const router = useRouter();
  const { activeWorkout, startWorkout, startWorkoutWithExercises, setRoutineId } = useWorkoutStore();
  const [recentWorkouts, setRecentWorkouts] = useState<SavedWorkout[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [showWorkoutPicker, setShowWorkoutPicker] = useState(false);
  const [showNewRoutineModal, setShowNewRoutineModal] = useState(false);
  const [newRoutineName, setNewRoutineName] = useState('');
  const [muscleRecoveryData, setMuscleRecoveryData] = useState<MuscleRecoveryData[]>([]);
  const [weeklyStats, setWeeklyStats] = useState({
    workouts: 0,
    totalVolume: '0',
    avgDuration: '0 min',
    streak: 0,
  });

  // Load recent workouts and calculate stats
  useFocusEffect(
    useCallback(() => {
      async function loadData() {
        const workouts = await getRecentWorkouts(50); // Get more workouts for streak calculation
        setRecentWorkouts(workouts.slice(0, 3)); // Only show 3 recent
        
        // Load routines
        const savedRoutines = await getRoutines();
        setRoutines(savedRoutines);
        
        // Calculate weekly stats from recent workouts
        if (workouts.length > 0) {
          const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
          const weekWorkouts = workouts.filter(w => w.startTime >= oneWeekAgo);
          const totalVolume = weekWorkouts.reduce((sum, w) => sum + w.totalVolume, 0);
          const totalDuration = weekWorkouts.reduce((sum, w) => sum + w.duration, 0);
          const avgDuration = weekWorkouts.length > 0 ? totalDuration / weekWorkouts.length : 0;
          
          // Calculate streak - count consecutive days with workouts
          const streak = calculateStreak(workouts);
          
          setWeeklyStats({
            workouts: weekWorkouts.length,
            totalVolume: formatVolume(totalVolume),
            avgDuration: formatDuration(avgDuration),
            streak,
          });

          // Calculate muscle recovery data
          const muscleLastWorked: Record<string, number> = {};
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          // Go through all workouts from last 7 days
          workouts.forEach(workout => {
            workout.exercises.forEach(exercise => {
              const exerciseInfo = exerciseData.find(e => e.name === exercise.name);
              if (exerciseInfo) {
                const muscle = exerciseInfo.primaryMuscle;
                // Only keep the most recent workout date for each muscle
                if (!muscleLastWorked[muscle] || workout.startTime > muscleLastWorked[muscle]) {
                  muscleLastWorked[muscle] = workout.startTime;
                }
              }
            });
          });

          // Convert to recovery data format
          const recoveryData: MuscleRecoveryData[] = Object.entries(muscleLastWorked).map(([muscle, lastWorked]) => {
            const workoutDate = new Date(lastWorked);
            workoutDate.setHours(0, 0, 0, 0);
            const daysSince = Math.floor((today.getTime() - workoutDate.getTime()) / (24 * 60 * 60 * 1000));
            return {
              muscle,
              lastWorked,
              daysSince,
            };
          });

          // Sort by most recently worked
          recoveryData.sort((a, b) => a.daysSince - b.daysSince);
          setMuscleRecoveryData(recoveryData);
        }
      }
      loadData();
    }, [])
  );

  const handleStartWorkout = () => {
    if (activeWorkout) {
      // If there's already an active workout, go to it
      router.push('/workout');
    } else {
      // Show the workout picker modal
      setShowWorkoutPicker(true);
    }
  };

  const handleSelectRoutine = (routine: Routine) => {
    // Check if routine has exercise details saved
    if (routine.exerciseDetails && routine.exerciseDetails.length > 0) {
      // Start with saved exercise details (includes weights/reps)
      startWorkoutWithExercises(routine.name, routine.exerciseDetails);
    } else if (routine.exercises && routine.exercises.length > 0) {
      // Fallback: convert exercise names to RoutineExercise objects
      const routineExercises: RoutineExercise[] = routine.exercises.map(name => {
        const exercise = exerciseData.find(e => e.name === name);
        return {
          exerciseId: exercise?.id || name,
          name,
          sets: 3,
          defaultWeight: 0,
          defaultReps: 10,
        };
      });
      startWorkoutWithExercises(routine.name, routineExercises);
    } else {
      // No exercises saved, start empty
      startWorkout(routine.name);
    }
    setRoutineId(routine.id);
    setShowWorkoutPicker(false);
    router.push('/workout');
  };

  const handleStartEmptyWorkout = () => {
    startWorkout('Quick Workout');
    setRoutineId(null);
    setShowWorkoutPicker(false);
    router.push('/workout');
  };

  const handleCreateNewRoutine = async () => {
    if (newRoutineName.trim()) {
      const newRoutine = await createRoutine(newRoutineName.trim());
      if (newRoutine) {
        setRoutines([newRoutine, ...routines]);
        startWorkout(newRoutine.name);
        setRoutineId(newRoutine.id);
        setNewRoutineName('');
        setShowNewRoutineModal(false);
        setShowWorkoutPicker(false);
        router.push('/workout');
      }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Dashboard</Text>
        </View>
        <TouchableOpacity 
          style={styles.profileButton}
          onPress={() => router.push('/(tabs)/profile')}
          activeOpacity={0.7}
        >
          <Ionicons name="person-circle-outline" size={36} color="#3B82F6" />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Active Workout Banner (if exists) */}
        {activeWorkout && (
          <TouchableOpacity 
            style={styles.activeWorkoutBanner}
            onPress={() => router.push('/workout')}
          >
            <View style={styles.activePulse} />
            <View style={styles.activeWorkoutInfo}>
              <Text style={styles.activeWorkoutTitle}>Workout in Progress</Text>
              <Text style={styles.activeWorkoutName}>{activeWorkout.name}</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        )}

        {/* Start Workout Button */}
        <TouchableOpacity 
          style={styles.startButton}
          onPress={handleStartWorkout}
          activeOpacity={0.8}
        >
          <View style={styles.startButtonContent}>
            <Ionicons name="add-circle" size={32} color="#FFFFFF" />
            <View style={styles.startButtonText}>
              <Text style={styles.startButtonTitle}>
                {activeWorkout ? 'Continue Workout' : 'Start Workout'}
              </Text>
              <Text style={styles.startButtonSubtitle}>
                {activeWorkout ? 'Resume your session' : 'Begin a new session'}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Quick Actions - Moved to top */}
        <View style={styles.quickActionsSection}>
          <View style={styles.quickActions}>
            <TouchableOpacity 
              style={styles.quickAction}
              onPress={() => router.push('/(tabs)/routines')}
              activeOpacity={0.7}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: '#EFF6FF' }]}>
                <Ionicons name="list" size={24} color="#3B82F6" />
              </View>
              <Text style={styles.quickActionText}>Routines</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.quickAction}
              onPress={() => router.push('/(tabs)/progress')}
              activeOpacity={0.7}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: '#F0FDF4' }]}>
                <Ionicons name="stats-chart" size={24} color="#10B981" />
              </View>
              <Text style={styles.quickActionText}>Progress</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.quickAction}
              onPress={() => router.push('/(tabs)/explore')}
              activeOpacity={0.7}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="body" size={24} color="#F59E0B" />
              </View>
              <Text style={styles.quickActionText}>Exercises</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.quickAction}
              onPress={() => router.push('/(tabs)/calendar')}
              activeOpacity={0.7}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: '#F3E8FF' }]}>
                <Ionicons name="calendar" size={24} color="#8B5CF6" />
              </View>
              <Text style={styles.quickActionText}>Calendar</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Weekly Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>This Week</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <View style={[styles.statIcon, { backgroundColor: '#EFF6FF' }]}>
                <Ionicons name="barbell" size={20} color="#3B82F6" />
              </View>
              <Text style={styles.statValue}>{weeklyStats.workouts}</Text>
              <Text style={styles.statLabel}>Workouts</Text>
            </View>
            <View style={styles.statCard}>
              <View style={[styles.statIcon, { backgroundColor: '#F0FDF4' }]}>
                <Ionicons name="trending-up" size={20} color="#10B981" />
              </View>
              <Text style={styles.statValue}>{weeklyStats.totalVolume}</Text>
              <Text style={styles.statLabel}>Volume (kgs)</Text>
            </View>
            <View style={styles.statCard}>
              <View style={[styles.statIcon, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="time" size={20} color="#F59E0B" />
              </View>
              <Text style={styles.statValue}>{weeklyStats.avgDuration}</Text>
              <Text style={styles.statLabel}>Avg Duration</Text>
            </View>
            <View style={styles.statCard}>
              <View style={[styles.statIcon, { backgroundColor: '#FEE2E2' }]}>
                <Ionicons name="flame" size={20} color="#EF4444" />
              </View>
              <Text style={styles.statValue}>{weeklyStats.streak}</Text>
              <Text style={styles.statLabel}>Day Streak</Text>
            </View>
          </View>

          {/* Recovery Anatomy */}
          <View style={styles.recoverySection}>
            <Text style={styles.recoveryTitle}>Muscle Recovery</Text>
            <RecoveryAnatomy muscleData={muscleRecoveryData} />
          </View>
        </View>

        {/* Recent Workouts */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Workouts</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/history')}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>
          
          {recentWorkouts.length === 0 ? (
            <View style={styles.emptyWorkouts}>
              <Text style={styles.emptyWorkoutsText}>No workouts yet. Start your first one!</Text>
            </View>
          ) : (
            recentWorkouts.map((workout) => (
              <TouchableOpacity 
                key={workout.id} 
                style={styles.workoutCard}
                onPress={() => router.push({
                  pathname: '/(tabs)/workout-detail',
                  params: { workout: JSON.stringify(workout) }
                })}
                activeOpacity={0.7}
              >
                <View style={styles.workoutIcon}>
                  <Ionicons name="fitness" size={24} color="#3B82F6" />
                </View>
                <View style={styles.workoutInfo}>
                  <Text style={styles.workoutName}>{workout.name}</Text>
                  <Text style={styles.workoutMeta}>
                    {formatDate(workout.startTime)} • {formatDuration(workout.duration)} • {workout.exercises.length} exercises
                  </Text>
                </View>
                <View style={styles.workoutVolume}>
                  <Text style={styles.volumeValue}>{formatVolume(workout.totalVolume)}</Text>
                  <Text style={styles.volumeLabel}>volume</Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Workout Picker Modal */}
      <Modal
        visible={showWorkoutPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowWorkoutPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.workoutPickerModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Start Workout</Text>
              <TouchableOpacity onPress={() => setShowWorkoutPicker(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {/* Empty Workout Option */}
            <TouchableOpacity
              style={styles.emptyWorkoutOption}
              onPress={handleStartEmptyWorkout}
            >
              <View style={styles.emptyWorkoutIcon}>
                <Ionicons name="add" size={28} color="#3B82F6" />
              </View>
              <View style={styles.emptyWorkoutText}>
                <Text style={styles.emptyWorkoutTitle}>Empty Workout</Text>
                <Text style={styles.emptyWorkoutSubtitle}>Start from scratch</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </TouchableOpacity>

            {/* Create New Routine */}
            <TouchableOpacity
              style={styles.newRoutineOption}
              onPress={() => setShowNewRoutineModal(true)}
            >
              <View style={[styles.emptyWorkoutIcon, { backgroundColor: '#F0FDF4' }]}>
                <Ionicons name="create-outline" size={24} color="#10B981" />
              </View>
              <View style={styles.emptyWorkoutText}>
                <Text style={styles.emptyWorkoutTitle}>New Routine</Text>
                <Text style={styles.emptyWorkoutSubtitle}>Create and start a new routine</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </TouchableOpacity>

            {/* Saved Routines */}
            {routines.length > 0 && (
              <>
                <Text style={styles.routinesSectionTitle}>Your Routines</Text>
                <ScrollView style={styles.routinesList} showsVerticalScrollIndicator={false}>
                  {routines.map((routine) => (
                    <TouchableOpacity
                      key={routine.id}
                      style={styles.routineOption}
                      onPress={() => handleSelectRoutine(routine)}
                    >
                      <View style={[styles.routineColor, { backgroundColor: routine.color }]} />
                      <View style={styles.routineInfo}>
                        <Text style={styles.routineOptionName}>{routine.name}</Text>
                        <Text style={styles.routineOptionMeta}>
                          {routine.exercises.length} exercises
                        </Text>
                      </View>
                      <Ionicons name="play-circle" size={28} color={routine.color} />
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* New Routine Name Modal */}
      <Modal
        visible={showNewRoutineModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowNewRoutineModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.newRoutineModal}>
            <Text style={styles.newRoutineTitle}>Create Routine</Text>
            <TextInput
              style={styles.routineNameInput}
              placeholder="Routine name"
              value={newRoutineName}
              onChangeText={setNewRoutineName}
              autoFocus
            />
            <View style={styles.newRoutineButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setNewRoutineName('');
                  setShowNewRoutineModal(false);
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.createButton, !newRoutineName.trim() && styles.createButtonDisabled]}
                onPress={handleCreateNewRoutine}
                disabled={!newRoutineName.trim()}
              >
                <Text style={styles.createButtonText}>Start</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
  },
  greeting: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
  },
  profileButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  activeWorkoutBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EF4444',
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
  },
  activePulse: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    marginRight: 12,
  },
  activeWorkoutInfo: {
    flex: 1,
  },
  activeWorkoutTitle: {
    fontSize: 12,
    color: '#FEE2E2',
    fontWeight: '500',
  },
  activeWorkoutName: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#3B82F6',
    borderRadius: 16,
    padding: 20,
    marginTop: 16,
  },
  startButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  startButtonText: {
    marginLeft: 12,
  },
  startButtonTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  startButtonSubtitle: {
    fontSize: 14,
    color: '#BFDBFE',
    marginTop: 2,
  },
  section: {
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
  },
  seeAllText: {
    fontSize: 14,
    color: '#3B82F6',
    fontWeight: '500',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'flex-start',
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
  },
  statLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  recoverySection: {
    marginTop: 16,
  },
  recoveryTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 4,
  },
  quickActionsSection: {
    marginTop: 16,
  },
  workoutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  workoutIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  workoutInfo: {
    flex: 1,
  },
  workoutName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  workoutMeta: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  workoutVolume: {
    alignItems: 'flex-end',
  },
  volumeValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  volumeLabel: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  quickAction: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickActionText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  emptyWorkouts: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  emptyWorkoutsText: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  workoutPickerModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 16,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  emptyWorkoutOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  emptyWorkoutIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  emptyWorkoutText: {
    flex: 1,
  },
  emptyWorkoutTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
  },
  emptyWorkoutSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  newRoutineOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  routinesSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  routinesList: {
    maxHeight: 300,
  },
  routineOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  routineColor: {
    width: 4,
    height: 40,
    borderRadius: 2,
    marginRight: 12,
  },
  routineInfo: {
    flex: 1,
  },
  routineOptionName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
  },
  routineOptionMeta: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  newRoutineModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    marginHorizontal: 20,
    marginTop: 'auto',
    marginBottom: 'auto',
  },
  newRoutineTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
    textAlign: 'center',
  },
  routineNameInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  newRoutineButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  createButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
  },
  createButtonDisabled: {
    backgroundColor: '#93C5FD',
  },
  createButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
