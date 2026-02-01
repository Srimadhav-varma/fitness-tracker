import { Platform } from 'react-native';
import { getDatabase } from './index';

// Types for database operations
export interface SavedWorkout {
  id: string;
  name: string;
  startTime: number;
  endTime: number;
  duration: number;
  totalVolume: number;
  totalSets: number;
  completedSets: number;
  exercises: SavedWorkoutExercise[];
}

export interface SavedWorkoutExercise {
  id: string;
  exerciseId: string;
  name: string;
  sets: SavedWorkoutSet[];
}

export interface SavedWorkoutSet {
  id: string;
  weight: number;
  reps: number;
  completed: boolean;
}

// Generate unique ID
const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// Save workout to database
export async function saveWorkout(workout: {
  id: string;
  name: string;
  startTime: number;
  exercises: Array<{
    id: string;
    exerciseId: string;
    name: string;
    sets: Array<{
      id: string;
      weight: number;
      reps: number;
      completed: boolean;
    }>;
  }>;
}): Promise<SavedWorkout | null> {
  if (Platform.OS === 'web') {
    // For web, store in localStorage as fallback
    const endTime = Date.now();
    const completedSets = workout.exercises.reduce(
      (total, ex) => total + ex.sets.filter(s => s.completed).length,
      0
    );
    const totalSets = workout.exercises.reduce(
      (total, ex) => total + ex.sets.length,
      0
    );
    const totalVolume = workout.exercises.reduce((total, ex) => {
      return total + ex.sets
        .filter(s => s.completed)
        .reduce((sum, s) => sum + (s.weight * s.reps), 0);
    }, 0);

    const savedWorkout: SavedWorkout = {
      id: workout.id,
      name: workout.name,
      startTime: workout.startTime,
      endTime,
      duration: endTime - workout.startTime,
      totalVolume,
      totalSets,
      completedSets,
      exercises: workout.exercises,
    };

    // Store in localStorage
    try {
      const existingWorkouts = JSON.parse(localStorage.getItem('workouts') || '[]');
      existingWorkouts.unshift(savedWorkout);
      localStorage.setItem('workouts', JSON.stringify(existingWorkouts.slice(0, 100)));
      console.log('Workout saved to localStorage:', savedWorkout.id);
      return savedWorkout;
    } catch (e) {
      console.error('Error saving to localStorage:', e);
      return savedWorkout;
    }
  }

  const db = getDatabase();
  if (!db) {
    console.error('Database not initialized');
    return null;
  }

  try {
    const endTime = Date.now();
    const now = Date.now();

    // Insert workout
    await db.runAsync(
      `INSERT INTO workouts (id, start_time, end_time, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [workout.id, workout.startTime, endTime, workout.name, now, now]
    );

    // Insert workout sets
    let setOrder = 0;
    for (const exercise of workout.exercises) {
      for (const set of exercise.sets) {
        if (set.completed) {
          await db.runAsync(
            `INSERT INTO workout_sets (id, workout_id, exercise_id, set_number, weight, reps, is_completed, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [set.id, workout.id, exercise.exerciseId, ++setOrder, set.weight, set.reps, 1, now, now]
          );
        }
      }
    }

    // Calculate stats
    const completedSets = workout.exercises.reduce(
      (total, ex) => total + ex.sets.filter(s => s.completed).length,
      0
    );
    const totalSets = workout.exercises.reduce(
      (total, ex) => total + ex.sets.length,
      0
    );
    const totalVolume = workout.exercises.reduce((total, ex) => {
      return total + ex.sets
        .filter(s => s.completed)
        .reduce((sum, s) => sum + (s.weight * s.reps), 0);
    }, 0);

    const savedWorkout: SavedWorkout = {
      id: workout.id,
      name: workout.name,
      startTime: workout.startTime,
      endTime,
      duration: endTime - workout.startTime,
      totalVolume,
      totalSets,
      completedSets,
      exercises: workout.exercises,
    };

    console.log('Workout saved to database:', workout.id);
    return savedWorkout;
  } catch (error) {
    console.error('Error saving workout:', error);
    return null;
  }
}

// Get recent workouts
export async function getRecentWorkouts(limit: number = 10): Promise<SavedWorkout[]> {
  if (Platform.OS === 'web') {
    try {
      const workouts = JSON.parse(localStorage.getItem('workouts') || '[]');
      return workouts.slice(0, limit);
    } catch (e) {
      return [];
    }
  }

  const db = getDatabase();
  if (!db) return [];

  try {
    const workouts = await db.getAllAsync(
      `SELECT * FROM workouts ORDER BY start_time DESC LIMIT ?`,
      [limit]
    );

    // For each workout, get sets grouped by exercise
    const result: SavedWorkout[] = [];
    for (const workout of workouts as any[]) {
      const sets = await db.getAllAsync(
        `SELECT * FROM workout_sets WHERE workout_id = ? ORDER BY set_number`,
        [workout.id]
      ) as any[];

      // Group sets by exercise
      const exerciseMap = new Map<string, SavedWorkoutExercise>();
      for (const set of sets) {
        if (!exerciseMap.has(set.exercise_id)) {
          exerciseMap.set(set.exercise_id, {
            id: set.exercise_id,
            exerciseId: set.exercise_id,
            name: set.exercise_id, // Would need to join with exercises table
            sets: [],
          });
        }
        exerciseMap.get(set.exercise_id)!.sets.push({
          id: set.id,
          weight: set.weight,
          reps: set.reps,
          completed: !!set.is_completed,
        });
      }

      const completedSets = sets.filter(s => s.is_completed).length;
      const totalVolume = sets
        .filter(s => s.is_completed)
        .reduce((sum, s) => sum + (s.weight * s.reps), 0);

      result.push({
        id: workout.id,
        name: workout.notes || 'Workout',
        startTime: workout.start_time,
        endTime: workout.end_time,
        duration: workout.end_time - workout.start_time,
        totalVolume,
        totalSets: sets.length,
        completedSets,
        exercises: Array.from(exerciseMap.values()),
      });
    }

    return result;
  } catch (error) {
    console.error('Error getting workouts:', error);
    return [];
  }
}

// Get previous set data for an exercise (for comparison)
export async function getPreviousSetData(exerciseId: string): Promise<{
  weight: number;
  reps: number;
} | null> {
  if (Platform.OS === 'web') {
    try {
      const workouts = JSON.parse(localStorage.getItem('workouts') || '[]') as SavedWorkout[];
      for (const workout of workouts) {
        for (const exercise of workout.exercises) {
          if (exercise.exerciseId === exerciseId) {
            const completedSets = exercise.sets.filter(s => s.completed);
            if (completedSets.length > 0) {
              const lastSet = completedSets[completedSets.length - 1];
              return { weight: lastSet.weight, reps: lastSet.reps };
            }
          }
        }
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  const db = getDatabase();
  if (!db) return null;

  try {
    const result = await db.getFirstAsync(
      `SELECT weight, reps FROM workout_sets 
       WHERE exercise_id = ? AND is_completed = 1 
       ORDER BY created_at DESC LIMIT 1`,
      [exerciseId]
    ) as any;

    if (result) {
      return { weight: result.weight, reps: result.reps };
    }
    return null;
  } catch (error) {
    console.error('Error getting previous set data:', error);
    return null;
  }
}
