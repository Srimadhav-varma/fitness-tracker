import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Alert,
  Platform,
  TextInput,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useWorkoutStore } from '@/stores/workoutStore';
import { 
  getRoutines, 
  createRoutine, 
  deleteRoutine, 
  markRoutineUsed,
  Routine,
  RoutineExercise,
} from '@/database/routineService';
import { exercises as exerciseData } from '@/data/exercises';

function formatLastUsed(timestamp: number): string {
  if (!timestamp) return 'Never used';
  const days = Math.floor((Date.now() - timestamp) / (24 * 60 * 60 * 1000));
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 14) return '1 week ago';
  return `${Math.floor(days / 7)} weeks ago`;
}

export default function RoutinesScreen() {
  const router = useRouter();
  const { startWorkout, startWorkoutWithExercises, setRoutineId } = useWorkoutStore();
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newRoutineName, setNewRoutineName] = useState('');

  // Load routines from database
  useFocusEffect(
    useCallback(() => {
      async function loadRoutines() {
        setLoading(true);
        try {
          const data = await getRoutines();
          setRoutines(data);
        } catch (error) {
          console.error('Error loading routines:', error);
        } finally {
          setLoading(false);
        }
      }
      loadRoutines();
    }, [])
  );

  const handleStartRoutine = async (routine: Routine) => {
    // Mark routine as used
    await markRoutineUsed(routine.id);
    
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
    
    if (setRoutineId) {
      setRoutineId(routine.id);
    }
    
    router.push('/workout');
  };

  const handleCreateRoutine = async () => {
    if (newRoutineName.trim()) {
      const newRoutine = await createRoutine(newRoutineName.trim());
      if (newRoutine) {
        setRoutines([newRoutine, ...routines]);
      }
      setNewRoutineName('');
      setShowCreateModal(false);
    }
  };

  const handleDeleteRoutine = (routineId: string) => {
    const doDelete = async () => {
      const success = await deleteRoutine(routineId);
      if (success) {
        setRoutines(routines.filter(r => r.id !== routineId));
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Delete this routine?')) {
        doDelete();
      }
    } else {
      Alert.alert('Delete Routine', 'Are you sure you want to delete this routine?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: doDelete },
      ]);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/(tabs)/')} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>Routines</Text>
        <TouchableOpacity onPress={() => setShowCreateModal(true)} style={styles.addButton}>
          <Ionicons name="add" size={24} color="#3B82F6" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Info Banner */}
        <View style={styles.infoBanner}>
          <Ionicons name="information-circle" size={20} color="#3B82F6" />
          <Text style={styles.infoText}>
            Create workout routines to quickly start your favorite workouts. Exercises are saved automatically after each workout.
          </Text>
        </View>

        {/* Loading State */}
        {loading && (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color="#3B82F6" />
            <Text style={styles.loadingText}>Loading routines...</Text>
          </View>
        )}

        {/* Routines List */}
        {!loading && routines.map((routine) => (
          <TouchableOpacity
            key={routine.id}
            style={styles.routineCard}
            onPress={() => handleStartRoutine(routine)}
            onLongPress={() => handleDeleteRoutine(routine.id)}
          >
            <View style={[styles.routineColor, { backgroundColor: routine.color }]} />
            <View style={styles.routineContent}>
              <View style={styles.routineHeader}>
                <Text style={styles.routineName}>{routine.name}</Text>
                <Text style={styles.lastUsed}>
                  {routine.lastUsed ? formatLastUsed(routine.lastUsed) : 'Never used'}
                </Text>
              </View>
              <Text style={styles.exerciseCount}>
                {routine.exercises.length} exercises
              </Text>
              <Text style={styles.exerciseList} numberOfLines={1}>
                {routine.exercises.join(' • ') || 'No exercises added'}
              </Text>
            </View>
            <Ionicons name="play-circle" size={32} color={routine.color} />
          </TouchableOpacity>
        ))}

        {!loading && routines.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="list-outline" size={64} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No Routines Yet</Text>
            <Text style={styles.emptyText}>
              Create your first routine to get started
            </Text>
            <TouchableOpacity
              style={styles.createButton}
              onPress={() => setShowCreateModal(true)}
            >
              <Text style={styles.createButtonText}>Create Routine</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Create Routine Modal */}
      <Modal
        visible={showCreateModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Create Routine</Text>
            <TextInput
              style={styles.input}
              placeholder="Routine name"
              value={newRoutineName}
              onChangeText={setNewRoutineName}
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => {
                  setNewRoutineName('');
                  setShowCreateModal(false);
                }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalCreateButton, !newRoutineName.trim() && styles.modalCreateButtonDisabled]}
                onPress={handleCreateRoutine}
                disabled={!newRoutineName.trim()}
              >
                <Text style={styles.modalCreateText}>Create</Text>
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
  addButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#3B82F6',
  },
  loadingState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  routineCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  routineColor: {
    width: 4,
    alignSelf: 'stretch',
  },
  routineContent: {
    flex: 1,
    padding: 16,
  },
  routineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  routineName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  lastUsed: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  exerciseCount: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 4,
  },
  exerciseList: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    marginBottom: 24,
  },
  createButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  modalCreateButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
  },
  modalCreateButtonDisabled: {
    backgroundColor: '#93C5FD',
  },
  modalCreateText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
