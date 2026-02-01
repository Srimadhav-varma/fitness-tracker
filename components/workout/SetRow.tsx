import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useWorkoutStore } from '@/stores/workoutStore';

interface SetRowProps {
  exerciseId: string;
  set: {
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
  };
  setNumber: number;
  onComplete: () => void;
  isDropSet?: boolean;
}

export function SetRow({ exerciseId, set, setNumber, onComplete, isDropSet }: SetRowProps) {
  const { updateSet, completeSet, setRPE, deleteSet } = useWorkoutStore();
  const [showRPE, setShowRPE] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  const handleComplete = () => {
    completeSet(exerciseId, set.id);
    if (!set.completed) {
      onComplete();
    }
  };
  
  const handleRPESelect = (rpe: number) => {
    setRPE(exerciseId, set.id, rpe);
    setShowRPE(false);
  };

  const previousText = set.previousWeight && set.previousReps
    ? `${set.previousWeight} × ${set.previousReps}`
    : '-';

  const handleDeleteSet = () => {
    deleteSet(exerciseId, set.id);
    setShowOptions(false);
  };

  return (
    <View style={[
      styles.row, 
      set.completed && styles.completedRow,
      (isDropSet || set.isDropSet) && styles.dropSetRow,
    ]}>
      {/* Set Number / Type - Long press for options */}
      <TouchableOpacity 
        style={styles.setNumberContainer}
        onLongPress={() => setShowOptions(true)}
        delayLongPress={300}
      >
        {(isDropSet || set.isDropSet) ? (
          <View style={styles.dropSetBadge}>
            <Ionicons name="arrow-down" size={12} color="#F59E0B" />
          </View>
        ) : (
          <Text style={[styles.setNumber, set.completed && styles.completedText]}>
            {setNumber}
          </Text>
        )}
      </TouchableOpacity>
      
      {/* Delete Set Option */}
      {showOptions && (
        <View style={styles.optionsOverlay}>
          <TouchableOpacity style={styles.deleteSetButton} onPress={handleDeleteSet}>
            <Ionicons name="trash-outline" size={16} color="#FFFFFF" />
            <Text style={styles.deleteSetText}>Delete Set</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelButton} onPress={() => setShowOptions(false)}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Previous */}
      <View style={styles.previousContainer}>
        <Text style={styles.previousText}>{previousText}</Text>
      </View>

      {/* Weight Input */}
      <View style={styles.inputContainer}>
        <TextInput
          style={[styles.input, set.completed && styles.completedInput]}
          value={set.weight ? set.weight.toString() : ''}
          onChangeText={(text) => {
            const weight = text ? parseFloat(text) : 0;
            updateSet(exerciseId, set.id, { weight });
          }}
          keyboardType="decimal-pad"
          placeholder="-"
          placeholderTextColor="#9CA3AF"
          editable={!set.completed}
        />
      </View>

      {/* Reps Input */}
      <View style={styles.inputContainer}>
        <TextInput
          style={[styles.input, set.completed && styles.completedInput]}
          value={set.reps ? set.reps.toString() : ''}
          onChangeText={(text) => {
            const reps = text ? parseInt(text, 10) : 0;
            updateSet(exerciseId, set.id, { reps });
          }}
          keyboardType="number-pad"
          placeholder="-"
          placeholderTextColor="#9CA3AF"
          editable={!set.completed}
        />
      </View>

      {/* Complete / Actions */}
      <View style={styles.actionsContainer}>
        {set.isPR && (
          <View style={styles.prIndicator}>
            <Ionicons name="trophy" size={14} color="#F59E0B" />
          </View>
        )}
        <TouchableOpacity
          style={[styles.checkButton, set.completed && styles.checkedButton]}
          onPress={handleComplete}
        >
          <Ionicons
            name={set.completed ? 'checkmark-circle' : 'checkmark-circle-outline'}
            size={28}
            color={set.completed ? '#10B981' : '#9CA3AF'}
          />
        </TouchableOpacity>
      </View>
      
      {/* RPE/RIR indicator when completed */}
      {set.completed && (
        <TouchableOpacity 
          style={styles.rpeButton}
          onPress={() => setShowRPE(!showRPE)}
        >
          {set.rpe ? (
            <Text style={styles.rpeValue}>RPE {set.rpe}</Text>
          ) : (
            <Text style={styles.rpeAdd}>+ RPE</Text>
          )}
        </TouchableOpacity>
      )}
      
      {/* RPE Selector */}
      {showRPE && (
        <View style={styles.rpeSelector}>
          {[6, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((rpe) => (
            <TouchableOpacity
              key={rpe}
              style={[styles.rpeOption, set.rpe === rpe && styles.rpeOptionActive]}
              onPress={() => handleRPESelect(rpe)}
            >
              <Text style={[styles.rpeOptionText, set.rpe === rpe && styles.rpeOptionTextActive]}>
                {rpe}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    flexWrap: 'wrap',
  },
  completedRow: {
    backgroundColor: '#F0FDF4',
  },
  dropSetRow: {
    backgroundColor: '#FFFBEB',
  },
  setNumberContainer: {
    width: 40,
    alignItems: 'center',
  },
  setNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  dropSetBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  completedText: {
    color: '#10B981',
  },
  previousContainer: {
    flex: 1,
    alignItems: 'center',
  },
  previousText: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  inputContainer: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  input: {
    width: '100%',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    color: '#374151',
  },
  completedInput: {
    backgroundColor: '#D1FAE5',
    color: '#059669',
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 50,
    justifyContent: 'flex-end',
  },
  prIndicator: {
    marginRight: 4,
  },
  checkButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkedButton: {
    opacity: 1,
  },
  rpeButton: {
    width: '100%',
    alignItems: 'flex-end',
    paddingRight: 50,
    marginTop: 4,
  },
  rpeValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  rpeAdd: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  rpeSelector: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'center',
    gap: 4,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  rpeOption: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
  },
  rpeOptionActive: {
    backgroundColor: '#3B82F6',
  },
  rpeOptionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  rpeOptionTextActive: {
    color: '#FFFFFF',
  },
  optionsOverlay: {
    position: 'absolute',
    left: 8,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    zIndex: 10,
  },
  deleteSetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EF4444',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 4,
  },
  deleteSetText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  cancelButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
  },
  cancelText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
});
