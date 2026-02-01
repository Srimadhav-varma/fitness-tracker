import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SetRow } from './SetRow';
import { useWorkoutStore } from '@/stores/workoutStore';
import PlateCalculator from '../PlateCalculator';
import RestTimer, { getExerciseRestTime, saveExerciseRestTime } from '../RestTimer';

interface ExerciseCardProps {
  exercise: {
    id: string;
    exerciseId: string;
    name: string;
    sets: Array<{
      id: string;
      weight: number;
      reps: number;
      completed: boolean;
      previousWeight?: number;
      previousReps?: number;
      isDropSet?: boolean;
      rpe?: number;
      rir?: number;
      isPR?: boolean;
    }>;
    supersetWith?: string;
    notes?: string;
    restTime?: number;
  };
  supersetPartnerName?: string;
}

export function ExerciseCard({ exercise, supersetPartnerName }: ExerciseCardProps) {
  const { 
    addSet, 
    addDropSet,
    removeExercise, 
    expandedExerciseId, 
    setExpandedExercise, 
    startRestTimer,
    updateExerciseNotes,
    setExerciseRestTime,
    activeWorkout,
    createSuperset,
    removeFromSuperset,
  } = useWorkoutStore();
  
  const [showPlateCalc, setShowPlateCalc] = useState(false);
  const [showRestSettings, setShowRestSettings] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [notes, setNotes] = useState(exercise.notes || '');
  const [showSupersetPicker, setShowSupersetPicker] = useState(false);
  
  const isExpanded = expandedExerciseId === exercise.id;
  const completedSets = exercise.sets.filter((s) => s.completed).length;
  const totalSets = exercise.sets.length;
  const hasPR = exercise.sets.some(s => s.isPR);
  
  // Get custom rest time or default
  const customRestTime = exercise.restTime || getExerciseRestTime(exercise.name) || 90;

  const toggleExpand = () => {
    setExpandedExercise(isExpanded ? null : exercise.id);
  };
  
  const handleRestTimeChange = (time: number) => {
    setExerciseRestTime(exercise.id, time);
    saveExerciseRestTime(exercise.name, time);
    setShowRestSettings(false);
  };
  
  const handleSaveNotes = () => {
    updateExerciseNotes(exercise.id, notes);
    setShowNotes(false);
  };
  
  // Get other exercises for superset selection
  const otherExercises = activeWorkout?.exercises.filter(
    e => e.id !== exercise.id && !e.supersetWith
  ) || [];
  
  const handleCreateSuperset = (partnerId: string) => {
    createSuperset([exercise.id, partnerId]);
    setShowSupersetPicker(false);
  };
  
  const handleRemoveSuperset = () => {
    removeFromSuperset(exercise.id);
  };

  return (
    <View style={[styles.container, exercise.supersetWith && styles.supersetContainer]}>
      {/* Superset Indicator */}
      {exercise.supersetWith && (
        <View style={styles.supersetBadge}>
          <Ionicons name="link" size={12} color="#8B5CF6" />
          <Text style={styles.supersetText}>
            Superset{supersetPartnerName ? ` with ${supersetPartnerName}` : ''}
          </Text>
        </View>
      )}
      
      {/* Header */}
      <TouchableOpacity style={styles.header} onPress={toggleExpand}>
        <View style={styles.headerLeft}>
          <View style={styles.nameRow}>
            <Text style={styles.exerciseName}>{exercise.name}</Text>
            {hasPR && (
              <View style={styles.prBadge}>
                <Ionicons name="trophy" size={12} color="#F59E0B" />
                <Text style={styles.prText}>PR</Text>
              </View>
            )}
          </View>
          <Text style={styles.setCount}>
            {completedSets}/{totalSets} sets
          </Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.removeButton}
            onPress={() => removeExercise(exercise.id)}
          >
            <Ionicons name="trash-outline" size={20} color="#EF4444" />
          </TouchableOpacity>
          <Ionicons
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={24}
            color="#6B7280"
          />
        </View>
      </TouchableOpacity>

      {/* Sets Table */}
      {isExpanded && (
        <View style={styles.setsContainer}>
          {/* Quick Actions */}
          <View style={styles.quickActions}>
            <TouchableOpacity 
              style={styles.quickAction}
              onPress={() => setShowPlateCalc(true)}
            >
              <Ionicons name="calculator-outline" size={16} color="#6B7280" />
              <Text style={styles.quickActionText}>Plates</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.quickAction}
              onPress={() => setShowRestSettings(true)}
            >
              <Ionicons name="timer-outline" size={16} color="#6B7280" />
              <Text style={styles.quickActionText}>{customRestTime}s</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.quickAction}
              onPress={() => setShowNotes(!showNotes)}
            >
              <Ionicons name="document-text-outline" size={16} color={notes ? '#3B82F6' : '#6B7280'} />
              <Text style={[styles.quickActionText, notes && styles.quickActionActive]}>Notes</Text>
            </TouchableOpacity>
            {exercise.supersetWith ? (
              <TouchableOpacity 
                style={[styles.quickAction, styles.supersetActive]}
                onPress={handleRemoveSuperset}
              >
                <Ionicons name="link" size={16} color="#8B5CF6" />
                <Text style={[styles.quickActionText, { color: '#8B5CF6' }]}>Unlink</Text>
              </TouchableOpacity>
            ) : otherExercises.length > 0 && (
              <TouchableOpacity 
                style={styles.quickAction}
                onPress={() => setShowSupersetPicker(true)}
              >
                <Ionicons name="link-outline" size={16} color="#6B7280" />
                <Text style={styles.quickActionText}>Superset</Text>
              </TouchableOpacity>
            )}
          </View>
          
          {/* Notes Input */}
          {showNotes && (
            <View style={styles.notesContainer}>
              <TextInput
                style={styles.notesInput}
                value={notes}
                onChangeText={setNotes}
                placeholder="Add notes for this exercise..."
                multiline
                onBlur={handleSaveNotes}
              />
            </View>
          )}

          {/* Table Header */}
          <View style={styles.tableHeader}>
            <Text style={[styles.headerCell, styles.setCell]}>SET</Text>
            <Text style={[styles.headerCell, styles.prevCell]}>PREV</Text>
            <Text style={[styles.headerCell, styles.inputCell]}>KGs</Text>
            <Text style={[styles.headerCell, styles.inputCell]}>REPS</Text>
            <View style={styles.checkCell} />
          </View>

          {/* Set Rows */}
          {exercise.sets.map((set, index) => (
            <SetRow
              key={set.id}
              exerciseId={exercise.id}
              set={set}
              setNumber={index + 1}
              onComplete={() => startRestTimer(customRestTime)}
              isDropSet={set.isDropSet}
            />
          ))}

          {/* Add Set Buttons */}
          <View style={styles.addSetRow}>
            <TouchableOpacity
              style={styles.addSetButton}
              onPress={() => addSet(exercise.id)}
            >
              <Ionicons name="add" size={18} color="#3B82F6" />
              <Text style={styles.addSetText}>Add Set</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.addSetButton, styles.dropSetButton]}
              onPress={() => addDropSet(exercise.id)}
            >
              <Ionicons name="arrow-down" size={18} color="#F59E0B" />
              <Text style={[styles.addSetText, styles.dropSetText]}>Drop Set</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      
      {/* Plate Calculator Modal */}
      <PlateCalculator
        visible={showPlateCalc}
        onClose={() => setShowPlateCalc(false)}
        targetWeight={exercise.sets[exercise.sets.length - 1]?.weight}
      />
      
      {/* Rest Time Settings */}
      {showRestSettings && (
        <View style={styles.restSettingsOverlay}>
          <View style={styles.restSettingsContent}>
            <Text style={styles.restSettingsTitle}>Rest Timer</Text>
            <View style={styles.restOptions}>
              {[30, 60, 90, 120, 180, 300].map((time) => (
                <TouchableOpacity
                  key={time}
                  style={[
                    styles.restOption,
                    customRestTime === time && styles.restOptionActive,
                  ]}
                  onPress={() => handleRestTimeChange(time)}
                >
                  <Text style={[
                    styles.restOptionText,
                    customRestTime === time && styles.restOptionTextActive,
                  ]}>
                    {time < 60 ? `${time}s` : `${time / 60}m`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity 
              style={styles.restCloseButton}
              onPress={() => setShowRestSettings(false)}
            >
              <Text style={styles.restCloseText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      
      {/* Superset Picker */}
      {showSupersetPicker && (
        <View style={styles.restSettingsOverlay}>
          <View style={styles.restSettingsContent}>
            <Text style={styles.restSettingsTitle}>Create Superset With</Text>
            <View style={styles.supersetList}>
              {otherExercises.map((ex) => (
                <TouchableOpacity
                  key={ex.id}
                  style={styles.supersetOption}
                  onPress={() => handleCreateSuperset(ex.id)}
                >
                  <Text style={styles.supersetOptionText}>{ex.name}</Text>
                  <Ionicons name="link" size={18} color="#8B5CF6" />
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity 
              style={styles.restCloseButton}
              onPress={() => setShowSupersetPicker(false)}
            >
              <Text style={styles.restCloseText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginHorizontal: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  supersetContainer: {
    borderLeftWidth: 3,
    borderLeftColor: '#8B5CF6',
  },
  supersetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 4,
  },
  supersetText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#8B5CF6',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerLeft: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  exerciseName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  prBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  prText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#F59E0B',
  },
  setCount: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  removeButton: {
    padding: 4,
  },
  setsContainer: {
    paddingBottom: 8,
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  quickAction: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  quickActionActive: {
    color: '#3B82F6',
  },
  notesContainer: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  notesInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#1F2937',
    minHeight: 60,
    textAlignVertical: 'top',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerCell: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    textAlign: 'center',
  },
  setCell: {
    width: 40,
  },
  prevCell: {
    flex: 1,
  },
  inputCell: {
    flex: 1,
  },
  checkCell: {
    width: 40,
  },
  addSetRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    marginHorizontal: 12,
  },
  addSetButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3B82F6',
    borderStyle: 'dashed',
    gap: 4,
  },
  dropSetButton: {
    borderColor: '#F59E0B',
  },
  addSetText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3B82F6',
  },
  dropSetText: {
    color: '#F59E0B',
  },
  restSettingsOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  restSettingsContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    width: '90%',
    maxWidth: 300,
  },
  restSettingsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 16,
  },
  restOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  restOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    minWidth: 70,
    alignItems: 'center',
  },
  restOptionActive: {
    backgroundColor: '#3B82F6',
  },
  restOptionText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  restOptionTextActive: {
    color: '#FFFFFF',
  },
  restCloseButton: {
    marginTop: 16,
    paddingVertical: 12,
    backgroundColor: '#1F2937',
    borderRadius: 8,
    alignItems: 'center',
  },
  restCloseText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  supersetActive: {
    backgroundColor: '#F3E8FF',
  },
  supersetList: {
    gap: 8,
    marginBottom: 16,
  },
  supersetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  supersetOptionText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
});
