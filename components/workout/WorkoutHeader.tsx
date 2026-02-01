import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, TextInput, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useWorkoutStore } from '@/stores/workoutStore';

interface WorkoutHeaderProps {
  onFinish: () => void;
  onDiscard: () => void;
}

export function WorkoutHeader({ onFinish, onDiscard }: WorkoutHeaderProps) {
  const { activeWorkout, renameWorkout } = useWorkoutStore();
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    if (!activeWorkout) return;

    // Calculate initial elapsed time
    const startTime = activeWorkout.startTime;
    setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000));

    const interval = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [activeWorkout]);

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const completedSets = activeWorkout?.exercises.reduce((total, ex) => {
    return total + ex.sets.filter(s => s.completed).length;
  }, 0) ?? 0;

  const totalSets = activeWorkout?.exercises.reduce((total, ex) => {
    return total + ex.sets.length;
  }, 0) ?? 0;

  const handleRename = () => {
    setNewName(activeWorkout?.name || '');
    setShowRenameModal(true);
  };

  const handleSaveRename = () => {
    if (newName.trim()) {
      renameWorkout(newName.trim());
    }
    setShowRenameModal(false);
  };

  return (
    <View style={styles.container}>
      {/* Discard Button */}
      <TouchableOpacity 
        style={styles.discardButton} 
        onPress={() => {
          console.log('Discard button pressed');
          onDiscard();
        }}
        activeOpacity={0.7}
      >
        <Ionicons name="close" size={24} color="#EF4444" />
      </TouchableOpacity>

      {/* Center Info */}
      <TouchableOpacity style={styles.centerInfo} onPress={handleRename} activeOpacity={0.7}>
        <View style={styles.nameRow}>
          <Text style={styles.workoutName}>{activeWorkout?.name || 'Workout'}</Text>
          <Ionicons name="pencil" size={14} color="#9CA3AF" style={styles.editIcon} />
        </View>
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Ionicons name="time-outline" size={16} color="#6B7280" />
            <Text style={styles.statText}>{formatDuration(elapsedSeconds)}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Ionicons name="checkmark-circle-outline" size={16} color="#6B7280" />
            <Text style={styles.statText}>{completedSets}/{totalSets} sets</Text>
          </View>
        </View>
      </TouchableOpacity>

      {/* Finish Button */}
      <TouchableOpacity 
        style={[
          styles.finishButton,
          completedSets === 0 && styles.finishButtonDisabled
        ]} 
        onPress={() => {
          console.log('Finish button pressed');
          onFinish();
        }}
        activeOpacity={0.7}
      >
        <Text style={[
          styles.finishButtonText,
          completedSets === 0 && styles.finishButtonTextDisabled
        ]}>
          Finish
        </Text>
      </TouchableOpacity>

      {/* Rename Modal */}
      <Modal
        visible={showRenameModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRenameModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.renameModal}>
            <Text style={styles.modalTitle}>Rename Workout</Text>
            <TextInput
              style={styles.renameInput}
              value={newName}
              onChangeText={setNewName}
              placeholder="Workout name"
              autoFocus
              selectTextOnFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowRenameModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveButton, !newName.trim() && styles.saveButtonDisabled]}
                onPress={handleSaveRename}
                disabled={!newName.trim()}
              >
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  discardButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerInfo: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  workoutName: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1F2937',
  },
  editIcon: {
    marginLeft: 6,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 13,
    color: '#6B7280',
  },
  statDivider: {
    width: 1,
    height: 12,
    backgroundColor: '#D1D5DB',
    marginHorizontal: 12,
  },
  finishButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#10B981',
    borderRadius: 20,
  },
  finishButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  finishButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  finishButtonTextDisabled: {
    color: '#9CA3AF',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  renameModal: {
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
  renameInput: {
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
  saveButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#93C5FD',
  },
  saveButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
