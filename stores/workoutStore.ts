import { create } from 'zustand';
import { saveWorkout, SavedWorkout } from '@/database/workoutService';
import { addExercisesToRoutine, RoutineExercise } from '@/database/routineService';

// Types
export interface WorkoutSet {
  id: string;
  weight: number;
  reps: number;
  completed: boolean;
  previousWeight?: number;
  previousReps?: number;
  rpe?: number; // Rate of Perceived Exertion (1-10)
  rir?: number; // Reps in Reserve (0-5)
  isDropSet?: boolean;
  isPR?: boolean;
}

export type SetType = 'normal' | 'warmup' | 'dropset' | 'failure';

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  name: string;
  sets: WorkoutSet[];
  supersetWith?: string; // ID of exercise to superset with
  notes?: string;
  restTime?: number; // Custom rest time in seconds
}

export interface ActiveWorkout {
  id: string;
  name: string;
  startTime: number;
  exercises: WorkoutExercise[];
}

// Superset group type
export interface SupersetGroup {
  exercises: string[]; // Exercise IDs in the superset
}

interface WorkoutStore {
  // Active workout state
  activeWorkout: ActiveWorkout | null;
  routineId: string | null; // Track which routine this workout is from
  
  // Rest timer state
  restTimerActive: boolean;
  restTimerEndTime: number | null;
  restTimerDuration: number;
  
  // Superset state
  supersetGroups: SupersetGroup[];
  
  // UI state
  expandedExerciseId: string | null;
  
  // Workout actions
  startWorkout: (name?: string) => void;
  startWorkoutWithExercises: (name: string, routineExercises: RoutineExercise[]) => void;
  setRoutineId: (id: string | null) => void;
  renameWorkout: (name: string) => void;
  endWorkout: () => Promise<SavedWorkout | null>;
  discardWorkout: () => void;
  
  // Exercise actions
  addExercise: (exercise: Omit<WorkoutExercise, 'sets'> & { sets?: WorkoutSet[] }) => void;
  removeExercise: (exerciseId: string) => void;
  updateExerciseNotes: (exerciseId: string, notes: string) => void;
  setExerciseRestTime: (exerciseId: string, restTime: number) => void;
  
  // Set actions
  addSet: (exerciseId: string) => void;
  addDropSet: (exerciseId: string) => void;
  updateSet: (exerciseId: string, setId: string, data: Partial<WorkoutSet>) => void;
  completeSet: (exerciseId: string, setId: string) => void;
  deleteSet: (exerciseId: string, setId: string) => void;
  setRPE: (exerciseId: string, setId: string, rpe: number) => void;
  setRIR: (exerciseId: string, setId: string, rir: number) => void;
  markAsPR: (exerciseId: string, setId: string, isPR: boolean) => void;
  
  // Superset actions
  createSuperset: (exerciseIds: string[]) => void;
  removeFromSuperset: (exerciseId: string) => void;
  getSupersetPartner: (exerciseId: string) => string | null;
  
  // Timer actions
  startRestTimer: (durationSeconds: number) => void;
  cancelRestTimer: () => void;
  
  // UI actions
  setExpandedExercise: (id: string | null) => void;
}

// Generate unique IDs
const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

export const useWorkoutStore = create<WorkoutStore>((set, get) => ({
  // Initial state
  activeWorkout: null,
  routineId: null,
  restTimerActive: false,
  restTimerEndTime: null,
  restTimerDuration: 90,
  supersetGroups: [],
  expandedExerciseId: null,
  
  // Start a new workout
  startWorkout: (name = 'Quick Workout') => {
    set({
      activeWorkout: {
        id: generateId(),
        name,
        startTime: Date.now(),
        exercises: [],
      },
      routineId: null, // Reset routine ID
      expandedExerciseId: null,
    });
  },
  
  // Start a workout with pre-loaded exercises from a routine
  startWorkoutWithExercises: (name, routineExercises) => {
    // Convert routine exercises to workout exercises with sets
    const exercises: WorkoutExercise[] = routineExercises.map(re => ({
      id: generateId(),
      exerciseId: re.exerciseId,
      name: re.name,
      sets: Array.from({ length: re.sets || 3 }, () => ({
        id: generateId(),
        weight: re.defaultWeight || 0,
        reps: re.defaultReps || 0,
        completed: false,
        previousWeight: re.defaultWeight || 0,
        previousReps: re.defaultReps || 0,
      })),
    }));
    
    set({
      activeWorkout: {
        id: generateId(),
        name,
        startTime: Date.now(),
        exercises,
      },
      routineId: null,
      expandedExerciseId: exercises.length > 0 ? exercises[0].id : null,
    });
  },
  
  // Set routine ID for this workout
  setRoutineId: (id) => {
    set({ routineId: id });
  },
  
  // Rename the current workout
  renameWorkout: (name) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    
    set({
      activeWorkout: {
        ...activeWorkout,
        name,
      },
    });
  },
  
  // End and save workout
  endWorkout: async () => {
    const { activeWorkout, routineId } = get();
    if (!activeWorkout) return null;
    
    // Save to database - saveWorkout calculates endTime, duration, volume internally
    const savedWorkout = await saveWorkout({
      id: activeWorkout.id,
      name: activeWorkout.name,
      startTime: activeWorkout.startTime,
      exercises: activeWorkout.exercises,
    });
    
    // If this workout was from a routine, update the routine with exercises and their details
    if (routineId && activeWorkout.exercises.length > 0) {
      const exerciseNames = activeWorkout.exercises.map(e => e.name);
      
      // Calculate exercise details from the completed workout
      const exerciseDetails: RoutineExercise[] = activeWorkout.exercises.map(e => {
        const completedSets = e.sets.filter(s => s.completed);
        // Get the most common/last weight and reps used
        const lastCompletedSet = completedSets[completedSets.length - 1] || e.sets[e.sets.length - 1];
        return {
          exerciseId: e.exerciseId,
          name: e.name,
          sets: e.sets.length,
          defaultWeight: lastCompletedSet?.weight || 0,
          defaultReps: lastCompletedSet?.reps || 0,
        };
      });
      
      await addExercisesToRoutine(routineId, exerciseNames, exerciseDetails);
    }
    
    // Clear active workout state
    set({
      activeWorkout: null,
      routineId: null,
      restTimerActive: false,
      restTimerEndTime: null,
      expandedExerciseId: null,
    });
    
    return savedWorkout;
  },
  
  // Discard workout without saving
  discardWorkout: () => {
    set({
      activeWorkout: null,
      routineId: null,
      restTimerActive: false,
      restTimerEndTime: null,
      expandedExerciseId: null,
    });
  },
  
  // Add exercise to workout
  addExercise: (exercise) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    
    const newExercise: WorkoutExercise = {
      id: exercise.id || generateId(),
      exerciseId: exercise.exerciseId,
      name: exercise.name,
      sets: exercise.sets || [
        {
          id: generateId(),
          weight: 0,
          reps: 0,
          completed: false,
        },
      ],
    };
    
    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: [...activeWorkout.exercises, newExercise],
      },
      expandedExerciseId: newExercise.id,
    });
  },
  
  // Remove exercise from workout
  removeExercise: (exerciseId) => {
    const { activeWorkout, expandedExerciseId } = get();
    if (!activeWorkout) return;
    
    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.filter((e) => e.id !== exerciseId),
      },
      expandedExerciseId: expandedExerciseId === exerciseId ? null : expandedExerciseId,
    });
  },
  
  // Add set to exercise
  addSet: (exerciseId) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    
    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.map((exercise) => {
          if (exercise.id !== exerciseId) return exercise;
          
          const lastSet = exercise.sets[exercise.sets.length - 1];
          return {
            ...exercise,
            sets: [
              ...exercise.sets,
              {
                id: generateId(),
                weight: lastSet?.weight || 0,
                reps: lastSet?.reps || 0,
                completed: false,
              },
            ],
          };
        }),
      },
    });
  },
  
  // Update set data
  updateSet: (exerciseId, setId, data) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    
    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.map((exercise) => {
          if (exercise.id !== exerciseId) return exercise;
          return {
            ...exercise,
            sets: exercise.sets.map((s) => {
              if (s.id !== setId) return s;
              return { ...s, ...data };
            }),
          };
        }),
      },
    });
  },
  
  // Mark set as complete
  completeSet: (exerciseId, setId) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    
    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.map((exercise) => {
          if (exercise.id !== exerciseId) return exercise;
          return {
            ...exercise,
            sets: exercise.sets.map((s) => {
              if (s.id !== setId) return s;
              return { ...s, completed: !s.completed };
            }),
          };
        }),
      },
    });
  },
  
  // Delete set
  deleteSet: (exerciseId, setId) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    
    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.map((exercise) => {
          if (exercise.id !== exerciseId) return exercise;
          return {
            ...exercise,
            sets: exercise.sets.filter((s) => s.id !== setId),
          };
        }),
      },
    });
  },
  
  // Start rest timer
  startRestTimer: (durationSeconds) => {
    set({
      restTimerActive: true,
      restTimerEndTime: Date.now() + durationSeconds * 1000,
      restTimerDuration: durationSeconds,
    });
  },
  
  // Cancel rest timer
  cancelRestTimer: () => {
    set({
      restTimerActive: false,
      restTimerEndTime: null,
    });
  },
  
  // Set expanded exercise
  setExpandedExercise: (id) => {
    set({ expandedExerciseId: id });
  },
  
  // Update exercise notes
  updateExerciseNotes: (exerciseId, notes) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    
    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.map((e) => {
          if (e.id !== exerciseId) return e;
          return { ...e, notes };
        }),
      },
    });
  },
  
  // Set exercise rest time
  setExerciseRestTime: (exerciseId, restTime) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    
    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.map((e) => {
          if (e.id !== exerciseId) return e;
          return { ...e, restTime };
        }),
      },
    });
  },
  
  // Add drop set
  addDropSet: (exerciseId) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    
    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.map((exercise) => {
          if (exercise.id !== exerciseId) return exercise;
          
          const lastSet = exercise.sets[exercise.sets.length - 1];
          // Drop set typically reduces weight by 20-30%
          const dropWeight = Math.round((lastSet?.weight || 0) * 0.75);
          return {
            ...exercise,
            sets: [
              ...exercise.sets,
              {
                id: generateId(),
                weight: dropWeight,
                reps: lastSet?.reps || 0,
                completed: false,
                isDropSet: true,
              },
            ],
          };
        }),
      },
    });
  },
  
  // Set RPE for a set
  setRPE: (exerciseId, setId, rpe) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    
    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.map((exercise) => {
          if (exercise.id !== exerciseId) return exercise;
          return {
            ...exercise,
            sets: exercise.sets.map((s) => {
              if (s.id !== setId) return s;
              return { ...s, rpe, rir: undefined }; // Clear RIR when setting RPE
            }),
          };
        }),
      },
    });
  },
  
  // Set RIR for a set
  setRIR: (exerciseId, setId, rir) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    
    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.map((exercise) => {
          if (exercise.id !== exerciseId) return exercise;
          return {
            ...exercise,
            sets: exercise.sets.map((s) => {
              if (s.id !== setId) return s;
              return { ...s, rir, rpe: undefined }; // Clear RPE when setting RIR
            }),
          };
        }),
      },
    });
  },
  
  // Mark set as PR
  markAsPR: (exerciseId, setId, isPR) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    
    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.map((exercise) => {
          if (exercise.id !== exerciseId) return exercise;
          return {
            ...exercise,
            sets: exercise.sets.map((s) => {
              if (s.id !== setId) return s;
              return { ...s, isPR };
            }),
          };
        }),
      },
    });
  },
  
  // Create superset
  createSuperset: (exerciseIds) => {
    const { activeWorkout, supersetGroups } = get();
    if (!activeWorkout || exerciseIds.length < 2) return;
    
    // Remove exercises from any existing supersets
    const filteredGroups = supersetGroups.filter(
      group => !group.exercises.some(id => exerciseIds.includes(id))
    );
    
    // Create new superset group
    set({
      supersetGroups: [...filteredGroups, { exercises: exerciseIds }],
    });
    
    // Update exercises with superset reference
    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.map((e) => {
          const isInSuperset = exerciseIds.includes(e.id);
          if (!isInSuperset) return e;
          const partner = exerciseIds.find(id => id !== e.id);
          return { ...e, supersetWith: partner };
        }),
      },
    });
  },
  
  // Remove from superset
  removeFromSuperset: (exerciseId) => {
    const { activeWorkout, supersetGroups } = get();
    if (!activeWorkout) return;
    
    // Find and remove from superset groups
    const newGroups = supersetGroups.map(group => ({
      exercises: group.exercises.filter(id => id !== exerciseId),
    })).filter(group => group.exercises.length > 1);
    
    set({
      supersetGroups: newGroups,
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.map((e) => {
          if (e.id === exerciseId) {
            return { ...e, supersetWith: undefined };
          }
          if (e.supersetWith === exerciseId) {
            return { ...e, supersetWith: undefined };
          }
          return e;
        }),
      },
    });
  },
  
  // Get superset partner
  getSupersetPartner: (exerciseId) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return null;
    
    const exercise = activeWorkout.exercises.find(e => e.id === exerciseId);
    return exercise?.supersetWith || null;
  },
}));
