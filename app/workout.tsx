import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useWorkoutStore } from '@/stores/workoutStore';
import { WorkoutHeader } from '@/components/workout/WorkoutHeader';
import { ExerciseCard } from '@/components/workout/ExerciseCard';
import { ExercisePicker } from '@/components/workout/ExercisePicker';
import { RestTimerModal } from '@/components/workout/RestTimerModal';
import PRCelebration from '@/components/PRCelebration';
import PlateCalculator from '@/components/PlateCalculator';
import { Exercise } from '@/data/exercises';
import { checkForPR } from '@/database/exerciseHistoryService';

// Cross-platform alert helper
const showAlert = (
  title: string,
  message: string,
  buttons: { text: string; style?: string; onPress?: () => void }[]
) => {
  if (Platform.OS === 'web') {
    // On web, use window.confirm for simple dialogs
    const confirmButton = buttons.find(b => b.style !== 'cancel');
    const result = window.confirm(`${title}\n\n${message}`);
    if (result && confirmButton?.onPress) {
      confirmButton.onPress();
    }
  } else {
    Alert.alert(title, message, buttons as any);
  }
};

export default function WorkoutScreen() {
  const router = useRouter();
  const { activeWorkout, addExercise, endWorkout, discardWorkout } = useWorkoutStore();
  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [showPlateCalc, setShowPlateCalc] = useState(false);
  
  // PR celebration state
  const [prCelebration, setPrCelebration] = useState<{
    visible: boolean;
    exerciseName: string;
    prType: 'weight' | 'reps' | 'volume' | '1rm';
    newValue: number;
    previousValue?: number;
  }>({
    visible: false,
    exerciseName: '',
    prType: 'weight',
    newValue: 0,
  });

  // If no active workout, redirect to home
  if (!activeWorkout) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.noWorkoutContainer}>
          <Ionicons name="barbell-outline" size={64} color="#D1D5DB" />
          <Text style={styles.noWorkoutTitle}>No Active Workout</Text>
          <Text style={styles.noWorkoutSubtitle}>
            Start a workout from the dashboard
          </Text>
          <TouchableOpacity
            style={styles.goHomeButton}
            onPress={() => router.replace('/')}
          >
            <Text style={styles.goHomeButtonText}>Go to Dashboard</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const handleFinishWorkout = () => {
    console.log('handleFinishWorkout called');
    const completedSets = activeWorkout.exercises.reduce(
      (total, ex) => total + ex.sets.filter((s) => s.completed).length,
      0
    );
    console.log('completedSets:', completedSets);

    if (completedSets === 0) {
      console.log('No completed sets, showing alert');
      if (Platform.OS === 'web') {
        window.alert('Complete at least one set before finishing your workout.');
      } else {
        Alert.alert(
          'No Completed Sets',
          'Complete at least one set before finishing your workout.',
          [{ text: 'OK' }]
        );
      }
      return;
    }

    showAlert(
      'Finish Workout?',
      'Are you sure you want to finish this workout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Finish',
          onPress: async () => {
            const savedWorkout = await endWorkout();
            if (savedWorkout) {
              router.replace({
                pathname: '/workout-summary',
                params: { workout: JSON.stringify(savedWorkout) },
              });
            } else {
              router.replace('/');
            }
          },
        },
      ]
    );
  };

  const handleDiscardWorkout = () => {
    console.log('handleDiscardWorkout called');
    showAlert(
      'Discard Workout?',
      'All progress will be lost. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => {
            discardWorkout();
            router.replace('/');
          },
        },
      ]
    );
  };

  const handleAddExercise = (exercise: Exercise) => {
    addExercise({
      id: `${Date.now()}-${exercise.id}`,
      exerciseId: exercise.id,
      name: exercise.name,
      sets: [
        { id: `set-${Date.now()}-1`, weight: 0, reps: 0, completed: false },
      ],
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <WorkoutHeader
        onFinish={handleFinishWorkout}
        onDiscard={handleDiscardWorkout}
      />

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Exercise List */}
        {activeWorkout.exercises.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="add-circle-outline" size={48} color="#D1D5DB" />
            <Text style={styles.emptyStateTitle}>No Exercises Yet</Text>
            <Text style={styles.emptyStateSubtitle}>
              Add exercises to start logging your workout
            </Text>
          </View>
        ) : (
          activeWorkout.exercises.map((exercise) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
            />
          ))
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Fixed Add Exercise Button at Bottom */}
      <View style={styles.bottomButtonContainer} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.addExerciseButton}
          onPress={() => {
            console.log('Add Exercise button pressed!');
            setShowExercisePicker(true);
          }}
          activeOpacity={0.8}
        >
          <Ionicons name="add-circle" size={24} color="#FFFFFF" />
          <Text style={styles.addExerciseText}>Add Exercise</Text>
        </TouchableOpacity>
      </View>

      {/* Exercise Picker Modal */}
      <ExercisePicker
        visible={showExercisePicker}
        onClose={() => {
          console.log('Closing ExercisePicker');
          setShowExercisePicker(false);
        }}
        onSelectExercise={handleAddExercise}
      />

      {/* Rest Timer Modal */}
      <RestTimerModal />
      
      {/* Plate Calculator */}
      <PlateCalculator
        visible={showPlateCalc}
        onClose={() => setShowPlateCalc(false)}
      />
      
      {/* PR Celebration */}
      <PRCelebration
        visible={prCelebration.visible}
        exerciseName={prCelebration.exerciseName}
        prType={prCelebration.prType}
        newValue={prCelebration.newValue}
        previousValue={prCelebration.previousValue}
        onDismiss={() => setPrCelebration({ ...prCelebration, visible: false })}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  noWorkoutContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  noWorkoutTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 16,
  },
  noWorkoutSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 8,
    textAlign: 'center',
  },
  goHomeButton: {
    marginTop: 24,
    backgroundColor: '#3B82F6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  goHomeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
  },
  emptyStateSubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
    textAlign: 'center',
  },
  bottomButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingBottom: 32,
    backgroundColor: '#F9FAFB',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    zIndex: 10,
  },
  addExerciseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    padding: 16,
    gap: 8,
    minHeight: 56,
  },
  addExerciseButtonPressed: {
    backgroundColor: '#2563EB',
  },
  addExerciseText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
