import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { getRecentWorkouts, SavedWorkout } from '@/database/workoutService';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
}

function formatVolume(volume: number): string {
  if (volume >= 1000) {
    return `${(volume / 1000).toFixed(1)}k kgs`;
  }
  return `${volume.toLocaleString()} kgs`;
}

export default function CalendarScreen() {
  const router = useRouter();
  const [workouts, setWorkouts] = useState<SavedWorkout[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  useFocusEffect(
    useCallback(() => {
      async function loadData() {
        try {
          const data = await getRecentWorkouts(100);
          setWorkouts(data);
        } catch (error) {
          console.error('Error loading workouts:', error);
        }
      }
      loadData();
    }, [])
  );

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  // Create workout lookup by date
  const workoutsByDate = new Map<string, SavedWorkout[]>();
  workouts.forEach(w => {
    const date = new Date(w.startTime);
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    if (!workoutsByDate.has(key)) {
      workoutsByDate.set(key, []);
    }
    workoutsByDate.get(key)!.push(w);
  });

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedDate(null);
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDate(null);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedDate(new Date());
  };

  // Generate calendar days
  const calendarDays: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) {
    calendarDays.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(day);
  }

  // Selected date workouts
  const selectedKey = selectedDate
    ? `${selectedDate.getFullYear()}-${selectedDate.getMonth()}-${selectedDate.getDate()}`
    : null;
  const selectedWorkouts = selectedKey ? workoutsByDate.get(selectedKey) || [] : [];

  // Monthly stats
  const monthWorkouts = workouts.filter(w => {
    const d = new Date(w.startTime);
    return d.getMonth() === month && d.getFullYear() === year;
  });
  const monthVolume = monthWorkouts.reduce((sum, w) => sum + w.totalVolume, 0);
  const monthDuration = monthWorkouts.reduce((sum, w) => sum + w.duration, 0);

  const today = new Date();
  const isToday = (day: number) =>
    day === today.getDate() && month === today.getMonth() && year === today.getFullYear();

  const isSelected = (day: number) =>
    selectedDate &&
    day === selectedDate.getDate() &&
    month === selectedDate.getMonth() &&
    year === selectedDate.getFullYear();

  const hasWorkout = (day: number) => {
    const key = `${year}-${month}-${day}`;
    return workoutsByDate.has(key);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/(tabs)/')} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>Calendar</Text>
        <TouchableOpacity onPress={goToToday} style={styles.todayButton}>
          <Text style={styles.todayButtonText}>Today</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Month Navigation */}
        <View style={styles.monthNav}>
          <TouchableOpacity onPress={goToPreviousMonth} style={styles.navButton}>
            <Ionicons name="chevron-back" size={24} color="#3B82F6" />
          </TouchableOpacity>
          <Text style={styles.monthTitle}>
            {MONTHS[month]} {year}
          </Text>
          <TouchableOpacity onPress={goToNextMonth} style={styles.navButton}>
            <Ionicons name="chevron-forward" size={24} color="#3B82F6" />
          </TouchableOpacity>
        </View>

        {/* Monthly Stats */}
        <View style={styles.monthStats}>
          <View style={styles.monthStatItem}>
            <Text style={styles.monthStatValue}>{monthWorkouts.length}</Text>
            <Text style={styles.monthStatLabel}>Workouts</Text>
          </View>
          <View style={styles.monthStatDivider} />
          <View style={styles.monthStatItem}>
            <Text style={styles.monthStatValue}>{formatVolume(monthVolume)}</Text>
            <Text style={styles.monthStatLabel}>Volume</Text>
          </View>
          <View style={styles.monthStatDivider} />
          <View style={styles.monthStatItem}>
            <Text style={styles.monthStatValue}>{formatDuration(monthDuration)}</Text>
            <Text style={styles.monthStatLabel}>Duration</Text>
          </View>
        </View>

        {/* Calendar Grid */}
        <View style={styles.calendar}>
          {/* Day Headers */}
          <View style={styles.dayHeaders}>
            {DAYS.map(day => (
              <Text key={day} style={styles.dayHeader}>{day}</Text>
            ))}
          </View>

          {/* Calendar Days */}
          <View style={styles.daysGrid}>
            {calendarDays.map((day, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.dayCell,
                  day && isToday(day) && styles.todayCell,
                  day && isSelected(day) && styles.selectedCell,
                ]}
                onPress={() => day && setSelectedDate(new Date(year, month, day))}
                disabled={!day}
              >
                {day && (
                  <>
                    <Text
                      style={[
                        styles.dayText,
                        isToday(day) && styles.todayText,
                        isSelected(day) && styles.selectedText,
                      ]}
                    >
                      {day}
                    </Text>
                    {hasWorkout(day) && (
                      <View
                        style={[
                          styles.workoutDot,
                          (isToday(day) || isSelected(day)) && styles.workoutDotLight,
                        ]}
                      />
                    )}
                  </>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Selected Date Workouts */}
        {selectedDate && (
          <View style={styles.selectedSection}>
            <Text style={styles.selectedTitle}>
              {selectedDate.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </Text>

            {selectedWorkouts.length > 0 ? (
              selectedWorkouts.map(workout => (
                <View key={workout.id} style={styles.workoutCard}>
                  <View style={styles.workoutIcon}>
                    <Ionicons name="fitness" size={20} color="#3B82F6" />
                  </View>
                  <View style={styles.workoutInfo}>
                    <Text style={styles.workoutName}>{workout.name}</Text>
                    <Text style={styles.workoutMeta}>
                      {formatDuration(workout.duration)} • {workout.exercises.length} exercises
                    </Text>
                  </View>
                  <Text style={styles.workoutVolume}>{formatVolume(workout.totalVolume)}</Text>
                </View>
              ))
            ) : (
              <View style={styles.noWorkout}>
                <Ionicons name="calendar-outline" size={32} color="#D1D5DB" />
                <Text style={styles.noWorkoutText}>No workout on this day</Text>
                <TouchableOpacity
                  style={styles.startWorkoutButton}
                  onPress={() => router.push('/workout')}
                >
                  <Text style={styles.startWorkoutText}>Start Workout</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {!selectedDate && (
          <View style={styles.hint}>
            <Ionicons name="hand-left-outline" size={20} color="#9CA3AF" />
            <Text style={styles.hintText}>Tap a date to see workout details</Text>
          </View>
        )}

        <View style={{ height: 40 }} />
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
  todayButton: {
    padding: 8,
  },
  todayButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  navButton: {
    padding: 8,
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  monthStats: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  monthStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  monthStatDivider: {
    width: 1,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 8,
  },
  monthStatValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  monthStatLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  calendar: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  dayHeaders: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  dayHeader: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  todayCell: {
    backgroundColor: '#3B82F6',
  },
  selectedCell: {
    backgroundColor: '#1D4ED8',
  },
  dayText: {
    fontSize: 14,
    color: '#1F2937',
  },
  todayText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  selectedText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  workoutDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#10B981',
    marginTop: 2,
  },
  workoutDotLight: {
    backgroundColor: '#FFFFFF',
  },
  selectedSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  selectedTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  workoutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  workoutIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  workoutInfo: {
    flex: 1,
  },
  workoutName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  workoutMeta: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  workoutVolume: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
  noWorkout: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  noWorkoutText: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
    marginBottom: 16,
  },
  startWorkoutButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  startWorkoutText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  hintText: {
    fontSize: 14,
    color: '#9CA3AF',
  },
});
