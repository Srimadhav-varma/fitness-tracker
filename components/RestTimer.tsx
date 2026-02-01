import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Vibration,
  Platform,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface RestTimerProps {
  defaultDuration?: number; // in seconds
  exerciseName?: string;
  autoStart?: boolean;
  onComplete?: () => void;
  onSkip?: () => void;
  visible?: boolean;
  compact?: boolean;
}

const PRESET_TIMES = [30, 60, 90, 120, 180, 300];

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function RestTimer({
  defaultDuration = 90,
  exerciseName,
  autoStart = false,
  onComplete,
  onSkip,
  visible = true,
  compact = false,
}: RestTimerProps) {
  const [duration, setDuration] = useState(defaultDuration);
  const [timeLeft, setTimeLeft] = useState(defaultDuration);
  const [isRunning, setIsRunning] = useState(autoStart);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const progress = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(intervalRef.current!);
            setIsRunning(false);
            // Vibrate on completion
            if (Platform.OS !== 'web') {
              Vibration.vibrate([0, 200, 100, 200]);
            }
            onComplete?.();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      // Animate progress
      Animated.timing(progress, {
        toValue: 0,
        duration: timeLeft * 1000,
        useNativeDriver: false,
      }).start();
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning]);

  const startTimer = useCallback(() => {
    setIsRunning(true);
  }, []);

  const pauseTimer = useCallback(() => {
    setIsRunning(false);
    progress.stopAnimation();
  }, []);

  const resetTimer = useCallback(() => {
    setIsRunning(false);
    setTimeLeft(duration);
    progress.setValue(1);
  }, [duration]);

  const skipTimer = useCallback(() => {
    setIsRunning(false);
    setTimeLeft(0);
    progress.setValue(0);
    onSkip?.();
  }, [onSkip]);

  const setNewDuration = useCallback((newDuration: number) => {
    setDuration(newDuration);
    setTimeLeft(newDuration);
    progress.setValue(1);
    setShowPicker(false);
  }, []);

  const addTime = useCallback((seconds: number) => {
    setTimeLeft((prev) => Math.max(0, prev + seconds));
  }, []);

  if (!visible) return null;

  // Compact inline version
  if (compact) {
    return (
      <View style={styles.compactContainer}>
        <TouchableOpacity
          style={styles.compactTimer}
          onPress={() => setIsExpanded(!isExpanded)}
        >
          <Ionicons name="timer-outline" size={18} color="#6B7280" />
          <Text style={styles.compactTime}>{formatTime(timeLeft)}</Text>
          <Ionicons
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={16}
            color="#6B7280"
          />
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.compactControls}>
            {!isRunning ? (
              <TouchableOpacity style={styles.compactButton} onPress={startTimer}>
                <Ionicons name="play" size={20} color="#3B82F6" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.compactButton} onPress={pauseTimer}>
                <Ionicons name="pause" size={20} color="#F59E0B" />
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.compactButton} onPress={resetTimer}>
              <Ionicons name="refresh" size={20} color="#6B7280" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.compactButton} onPress={() => setShowPicker(true)}>
              <Ionicons name="settings-outline" size={20} color="#6B7280" />
            </TouchableOpacity>
          </View>
        )}

        {/* Duration Picker */}
        <Modal
          visible={showPicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowPicker(false)}
        >
          <TouchableOpacity
            style={styles.pickerOverlay}
            activeOpacity={1}
            onPress={() => setShowPicker(false)}
          >
            <View style={styles.pickerContent}>
              <Text style={styles.pickerTitle}>Rest Duration</Text>
              <View style={styles.presetGrid}>
                {PRESET_TIMES.map((time) => (
                  <TouchableOpacity
                    key={time}
                    style={[
                      styles.presetButton,
                      duration === time && styles.presetButtonActive,
                    ]}
                    onPress={() => setNewDuration(time)}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        duration === time && styles.presetTextActive,
                      ]}
                    >
                      {formatTime(time)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </TouchableOpacity>
        </Modal>
      </View>
    );
  }

  // Full modal version
  const progressWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Modal
      visible={true}
      transparent
      animationType="slide"
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Rest Timer</Text>
            {exerciseName && (
              <Text style={styles.subtitle}>{exerciseName}</Text>
            )}
          </View>

          {/* Timer Display */}
          <View style={styles.timerDisplay}>
            <Text style={[styles.timeText, timeLeft === 0 && styles.timeComplete]}>
              {formatTime(timeLeft)}
            </Text>
            {timeLeft === 0 && (
              <Text style={styles.completeText}>Time's up!</Text>
            )}
          </View>

          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <Animated.View
              style={[
                styles.progressBar,
                { width: progressWidth },
                timeLeft === 0 && styles.progressComplete,
              ]}
            />
          </View>

          {/* Quick Adjust */}
          <View style={styles.quickAdjust}>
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

          {/* Preset Durations */}
          <View style={styles.presets}>
            {PRESET_TIMES.map((time) => (
              <TouchableOpacity
                key={time}
                style={[
                  styles.presetChip,
                  duration === time && styles.presetChipActive,
                ]}
                onPress={() => setNewDuration(time)}
              >
                <Text
                  style={[
                    styles.presetChipText,
                    duration === time && styles.presetChipTextActive,
                  ]}
                >
                  {formatTime(time)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Controls */}
          <View style={styles.controls}>
            {!isRunning ? (
              <TouchableOpacity
                style={[styles.controlButton, styles.startButton]}
                onPress={startTimer}
              >
                <Ionicons name="play" size={28} color="#FFFFFF" />
                <Text style={styles.controlButtonText}>Start</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.controlButton, styles.pauseButton]}
                onPress={pauseTimer}
              >
                <Ionicons name="pause" size={28} color="#FFFFFF" />
                <Text style={styles.controlButtonText}>Pause</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.controlButton, styles.resetButton]}
              onPress={resetTimer}
            >
              <Ionicons name="refresh" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Skip Button */}
          <TouchableOpacity style={styles.skipButton} onPress={skipTimer}>
            <Text style={styles.skipText}>Skip Rest</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// Export timer utilities for exercise-level settings
export function getDefaultRestTime(exerciseType: string): number {
  // Default rest times based on exercise type
  const restTimes: Record<string, number> = {
    compound: 180, // 3 min for compound lifts
    isolation: 90, // 1.5 min for isolation
    cardio: 30, // 30 sec for cardio intervals
    core: 60, // 1 min for core
  };
  return restTimes[exerciseType] || 90;
}

export function saveExerciseRestTime(exerciseName: string, duration: number): void {
  if (typeof localStorage !== 'undefined') {
    const restTimes = JSON.parse(localStorage.getItem('exerciseRestTimes') || '{}');
    restTimes[exerciseName] = duration;
    localStorage.setItem('exerciseRestTimes', JSON.stringify(restTimes));
  }
}

export function getExerciseRestTime(exerciseName: string): number | null {
  if (typeof localStorage !== 'undefined') {
    const restTimes = JSON.parse(localStorage.getItem('exerciseRestTimes') || '{}');
    return restTimes[exerciseName] || null;
  }
  return null;
}

const styles = StyleSheet.create({
  // Compact styles
  compactContainer: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 8,
  },
  compactTimer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  compactTime: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
  },
  compactControls: {
    flexDirection: 'row',
    marginTop: 8,
    gap: 8,
  },
  compactButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Picker
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  pickerContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 300,
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 16,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  presetButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
  },
  presetButtonActive: {
    backgroundColor: '#3B82F6',
  },
  presetText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  presetTextActive: {
    color: '#FFFFFF',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  timerDisplay: {
    alignItems: 'center',
    marginBottom: 20,
  },
  timeText: {
    fontSize: 72,
    fontWeight: '200',
    color: '#1F2937',
    fontVariant: ['tabular-nums'],
  },
  timeComplete: {
    color: '#10B981',
  },
  completeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#10B981',
    marginTop: 8,
  },
  progressContainer: {
    width: '100%',
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 20,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#3B82F6',
    borderRadius: 3,
  },
  progressComplete: {
    backgroundColor: '#10B981',
  },
  quickAdjust: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  adjustButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
  },
  adjustText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  presetChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  presetChipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
  },
  presetChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
  },
  presetChipTextActive: {
    color: '#3B82F6',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  controlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  startButton: {
    flex: 1,
    backgroundColor: '#10B981',
  },
  pauseButton: {
    flex: 1,
    backgroundColor: '#F59E0B',
  },
  resetButton: {
    width: 52,
    height: 52,
    backgroundColor: '#F3F4F6',
    borderRadius: 26,
  },
  controlButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  skipButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  skipText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
});
