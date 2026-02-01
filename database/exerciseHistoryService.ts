import { Platform } from 'react-native';
import { getDatabase } from './index';
import { getRecentWorkouts, SavedWorkout } from './workoutService';

// Types for exercise history
export interface ExerciseHistory {
  date: number;
  workoutId: string;
  workoutName: string;
  sets: ExerciseSet[];
  totalVolume: number;
  bestSet: ExerciseSet | null;
  estimated1RM: number;
}

export interface ExerciseSet {
  weight: number;
  reps: number;
  completed: boolean;
  rpe?: number;
  isPersonalRecord?: boolean;
}

export interface PersonalRecord {
  exerciseName: string;
  type: 'weight' | 'volume' | '1rm' | 'reps';
  value: number;
  date: number;
  workoutId: string;
  previousValue?: number;
}

export interface ExerciseStats {
  exerciseName: string;
  totalSessions: number;
  totalSets: number;
  totalReps: number;
  totalVolume: number;
  maxWeight: number;
  maxReps: number;
  estimated1RM: number;
  lastPerformed: number;
  personalRecords: PersonalRecord[];
  history: ExerciseHistory[];
}

// Calculate estimated 1RM using Brzycki formula
export function calculate1RM(weight: number, reps: number): number {
  if (reps === 0 || weight === 0) return 0;
  if (reps === 1) return weight;
  // Brzycki formula: 1RM = weight × (36 / (37 - reps))
  return Math.round(weight * (36 / (37 - Math.min(reps, 36))));
}

// Get exercise history from all workouts
export async function getExerciseHistory(exerciseName: string): Promise<ExerciseStats> {
  const workouts = await getRecentWorkouts(500); // Get all workouts
  
  const history: ExerciseHistory[] = [];
  let totalSets = 0;
  let totalReps = 0;
  let totalVolume = 0;
  let maxWeight = 0;
  let maxReps = 0;
  let estimated1RM = 0;
  let lastPerformed = 0;
  const prs: PersonalRecord[] = [];

  // Track running max for PR detection
  let runningMaxWeight = 0;
  let runningMaxVolume = 0;
  let runningMax1RM = 0;

  // Sort workouts by date (oldest first for PR tracking)
  const sortedWorkouts = [...workouts].sort((a, b) => a.startTime - b.startTime);

  sortedWorkouts.forEach(workout => {
    const exercise = workout.exercises.find(
      e => e.name.toLowerCase() === exerciseName.toLowerCase()
    );

    if (exercise) {
      const completedSets = exercise.sets.filter(s => s.completed);
      if (completedSets.length === 0) return;

      const sessionVolume = completedSets.reduce((sum, s) => sum + (s.weight * s.reps), 0);
      const sessionMaxWeight = Math.max(...completedSets.map(s => s.weight));
      const sessionMaxReps = Math.max(...completedSets.map(s => s.reps));
      const bestSet = completedSets.reduce((best, set) => {
        const set1RM = calculate1RM(set.weight, set.reps);
        const best1RM = best ? calculate1RM(best.weight, best.reps) : 0;
        return set1RM > best1RM ? set : best;
      }, completedSets[0]);
      const session1RM = bestSet ? calculate1RM(bestSet.weight, bestSet.reps) : 0;

      // Check for PRs
      if (sessionMaxWeight > runningMaxWeight) {
        prs.push({
          exerciseName,
          type: 'weight',
          value: sessionMaxWeight,
          date: workout.startTime,
          workoutId: workout.id,
          previousValue: runningMaxWeight > 0 ? runningMaxWeight : undefined,
        });
        runningMaxWeight = sessionMaxWeight;
      }

      if (session1RM > runningMax1RM) {
        prs.push({
          exerciseName,
          type: '1rm',
          value: session1RM,
          date: workout.startTime,
          workoutId: workout.id,
          previousValue: runningMax1RM > 0 ? runningMax1RM : undefined,
        });
        runningMax1RM = session1RM;
      }

      // Update stats
      totalSets += completedSets.length;
      totalReps += completedSets.reduce((sum, s) => sum + s.reps, 0);
      totalVolume += sessionVolume;
      maxWeight = Math.max(maxWeight, sessionMaxWeight);
      maxReps = Math.max(maxReps, sessionMaxReps);
      estimated1RM = Math.max(estimated1RM, session1RM);

      if (workout.startTime > lastPerformed) {
        lastPerformed = workout.startTime;
      }

      // Mark PR sets
      const setsWithPRs = completedSets.map(s => ({
        ...s,
        isPersonalRecord: s.weight === sessionMaxWeight && sessionMaxWeight === runningMaxWeight,
      }));

      history.push({
        date: workout.startTime,
        workoutId: workout.id,
        workoutName: workout.name,
        sets: setsWithPRs,
        totalVolume: sessionVolume,
        bestSet: bestSet,
        estimated1RM: session1RM,
      });
    }
  });

  // Sort history by date descending (most recent first)
  history.sort((a, b) => b.date - a.date);

  return {
    exerciseName,
    totalSessions: history.length,
    totalSets,
    totalReps,
    totalVolume,
    maxWeight,
    maxReps,
    estimated1RM,
    lastPerformed,
    personalRecords: prs.sort((a, b) => b.date - a.date),
    history,
  };
}

// Get all PRs across all exercises
export async function getAllPersonalRecords(): Promise<PersonalRecord[]> {
  const workouts = await getRecentWorkouts(500);
  const allPRs: PersonalRecord[] = [];
  const exerciseMaxes: Record<string, { weight: number; volume: number; oneRM: number }> = {};

  // Sort by date
  const sortedWorkouts = [...workouts].sort((a, b) => a.startTime - b.startTime);

  sortedWorkouts.forEach(workout => {
    workout.exercises.forEach(exercise => {
      const completedSets = exercise.sets.filter(s => s.completed);
      if (completedSets.length === 0) return;

      const name = exercise.name;
      if (!exerciseMaxes[name]) {
        exerciseMaxes[name] = { weight: 0, volume: 0, oneRM: 0 };
      }

      const sessionMaxWeight = Math.max(...completedSets.map(s => s.weight));
      const sessionVolume = completedSets.reduce((sum, s) => sum + (s.weight * s.reps), 0);
      const session1RM = Math.max(...completedSets.map(s => calculate1RM(s.weight, s.reps)));

      if (sessionMaxWeight > exerciseMaxes[name].weight) {
        allPRs.push({
          exerciseName: name,
          type: 'weight',
          value: sessionMaxWeight,
          date: workout.startTime,
          workoutId: workout.id,
          previousValue: exerciseMaxes[name].weight > 0 ? exerciseMaxes[name].weight : undefined,
        });
        exerciseMaxes[name].weight = sessionMaxWeight;
      }

      if (session1RM > exerciseMaxes[name].oneRM) {
        allPRs.push({
          exerciseName: name,
          type: '1rm',
          value: session1RM,
          date: workout.startTime,
          workoutId: workout.id,
          previousValue: exerciseMaxes[name].oneRM > 0 ? exerciseMaxes[name].oneRM : undefined,
        });
        exerciseMaxes[name].oneRM = session1RM;
      }
    });
  });

  return allPRs.sort((a, b) => b.date - a.date);
}

// Get recent PRs (within last N days)
export async function getRecentPRs(days: number = 7): Promise<PersonalRecord[]> {
  const allPRs = await getAllPersonalRecords();
  const cutoff = Date.now() - (days * 24 * 60 * 60 * 1000);
  return allPRs.filter(pr => pr.date >= cutoff);
}

// Check if a set is a new PR during workout
export async function checkForPR(
  exerciseName: string,
  weight: number,
  reps: number
): Promise<{ isWeightPR: boolean; is1RMPR: boolean; current1RM: number; currentMaxWeight: number }> {
  const stats = await getExerciseHistory(exerciseName);
  const new1RM = calculate1RM(weight, reps);

  return {
    isWeightPR: weight > stats.maxWeight,
    is1RMPR: new1RM > stats.estimated1RM,
    current1RM: stats.estimated1RM,
    currentMaxWeight: stats.maxWeight,
  };
}
