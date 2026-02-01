import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Vibration } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useWorkoutStore } from '@/stores/workoutStore';

export function RestTimerModal() {
  const { restTimerActive, restTimerEndTime, restTimerDuration, cancelRestTimer } = useWorkoutStore();
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  useEffect(() => {
    if (!restTimerActive || !restTimerEndTime) return;

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((restTimerEndTime - Date.now()) / 1000));
      setRemainingSeconds(remaining);

      if (remaining <= 0) {
        Vibration.vibrate([0, 500, 200, 500]);
        cancelRestTimer();
      }
    }, 100);

    return () => clearInterval(interval);
  }, [restTimerActive, restTimerEndTime, cancelRestTimer]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = restTimerDuration > 0 
    ? (restTimerDuration - remainingSeconds) / restTimerDuration 
    : 0;

  const addTime = (seconds: number) => {
    const newEndTime = (restTimerEndTime || Date.now()) + seconds * 1000;
    useWorkoutStore.setState({ restTimerEndTime: newEndTime });
  };

  if (!restTimerActive) return null;

  return (
    <Modal
      visible={restTimerActive}
      transparent
      animationType="slide"
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Rest Timer</Text>
            <TouchableOpacity onPress={cancelRestTimer}>
              <Ionicons name="close" size={28} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Timer Display */}
          <View style={styles.timerContainer}>
            <View style={styles.progressRing}>
              <Text style={styles.timerText}>{formatTime(remainingSeconds)}</Text>
            </View>
          </View>

          {/* Time Adjustment Buttons */}
          <View style={styles.adjustButtons}>
            <TouchableOpacity
              style={styles.adjustButton}
              onPress={() => addTime(-15)}
            >
              <Text style={styles.adjustText}>-15s</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.adjustButton}
              onPress={() => addTime(15)}
            >
              <Text style={styles.adjustText}>+15s</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.adjustButton}
              onPress={() => addTime(30)}
            >
              <Text style={styles.adjustText}>+30s</Text>
            </TouchableOpacity>
          </View>

          {/* Skip Button */}
          <TouchableOpacity
            style={styles.skipButton}
            onPress={cancelRestTimer}
          >
            <Text style={styles.skipText}>Skip Rest</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },
  timerContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  progressRing: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 8,
    borderColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
  },
  timerText: {
    fontSize: 48,
    fontWeight: '700',
    color: '#1F2937',
  },
  adjustButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 24,
  },
  adjustButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  adjustText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  skipButton: {
    backgroundColor: '#EF4444',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  skipText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
