import { Platform } from 'react-native';
import { getDatabase } from './index';

// Types for routine exercise with default values
export interface RoutineExercise {
  exerciseId: string;
  name: string;
  sets: number;
  defaultWeight: number;
  defaultReps: number;
}

// Types for routines
export interface Routine {
  id: string;
  name: string;
  exercises: string[]; // Exercise names (legacy, for backwards compatibility)
  exerciseDetails?: RoutineExercise[]; // Full exercise details with weights
  color: string;
  lastUsed: number;
  createdAt: number;
}

// Generate unique ID
const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// Colors for routines
const ROUTINE_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444', '#EC4899', '#06B6D4', '#84CC16'];

// Initialize routines table
export async function initRoutinesTable(): Promise<void> {
  if (Platform.OS === 'web') {
    // Web uses localStorage, no table init needed
    if (!localStorage.getItem('routines')) {
      localStorage.setItem('routines', JSON.stringify([]));
    }
    return;
  }

  const db = await getDatabase();
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS routines (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      exercises TEXT NOT NULL,
      color TEXT NOT NULL,
      lastUsed INTEGER DEFAULT 0,
      createdAt INTEGER NOT NULL
    );
  `);
}

// Get all routines
export async function getRoutines(): Promise<Routine[]> {
  if (Platform.OS === 'web') {
    try {
      const stored = localStorage.getItem('routines');
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error loading routines from localStorage:', error);
      return [];
    }
  }

  try {
    const db = await getDatabase();
    await initRoutinesTable();
    
    const results = await db.getAllAsync<{
      id: string;
      name: string;
      exercises: string;
      color: string;
      lastUsed: number;
      createdAt: number;
    }>('SELECT * FROM routines ORDER BY lastUsed DESC, createdAt DESC');

    return results.map(row => ({
      id: row.id,
      name: row.name,
      exercises: JSON.parse(row.exercises),
      color: row.color,
      lastUsed: row.lastUsed,
      createdAt: row.createdAt,
    }));
  } catch (error) {
    console.error('Error loading routines:', error);
    return [];
  }
}

// Create a new routine
export async function createRoutine(name: string, exercises: string[] = []): Promise<Routine | null> {
  const routine: Routine = {
    id: generateId(),
    name,
    exercises,
    color: ROUTINE_COLORS[Math.floor(Math.random() * ROUTINE_COLORS.length)],
    lastUsed: 0,
    createdAt: Date.now(),
  };

  if (Platform.OS === 'web') {
    try {
      const routines = await getRoutines();
      routines.unshift(routine);
      localStorage.setItem('routines', JSON.stringify(routines));
      return routine;
    } catch (error) {
      console.error('Error creating routine:', error);
      return null;
    }
  }

  try {
    const db = await getDatabase();
    await initRoutinesTable();

    await db.runAsync(
      `INSERT INTO routines (id, name, exercises, color, lastUsed, createdAt) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [routine.id, routine.name, JSON.stringify(routine.exercises), routine.color, routine.lastUsed, routine.createdAt]
    );

    return routine;
  } catch (error) {
    console.error('Error creating routine:', error);
    return null;
  }
}

// Update a routine
export async function updateRoutine(id: string, updates: Partial<Omit<Routine, 'id' | 'createdAt'>>): Promise<boolean> {
  if (Platform.OS === 'web') {
    try {
      const routines = await getRoutines();
      const index = routines.findIndex(r => r.id === id);
      if (index === -1) return false;
      
      routines[index] = { ...routines[index], ...updates };
      localStorage.setItem('routines', JSON.stringify(routines));
      return true;
    } catch (error) {
      console.error('Error updating routine:', error);
      return false;
    }
  }

  try {
    const db = await getDatabase();
    
    const setClauses: string[] = [];
    const values: any[] = [];

    if (updates.name !== undefined) {
      setClauses.push('name = ?');
      values.push(updates.name);
    }
    if (updates.exercises !== undefined) {
      setClauses.push('exercises = ?');
      values.push(JSON.stringify(updates.exercises));
    }
    if (updates.color !== undefined) {
      setClauses.push('color = ?');
      values.push(updates.color);
    }
    if (updates.lastUsed !== undefined) {
      setClauses.push('lastUsed = ?');
      values.push(updates.lastUsed);
    }

    if (setClauses.length === 0) return false;

    values.push(id);
    await db.runAsync(
      `UPDATE routines SET ${setClauses.join(', ')} WHERE id = ?`,
      values
    );

    return true;
  } catch (error) {
    console.error('Error updating routine:', error);
    return false;
  }
}

// Update lastUsed timestamp when routine is used
export async function markRoutineUsed(id: string): Promise<boolean> {
  return updateRoutine(id, { lastUsed: Date.now() });
}

// Add exercises to a routine (from completed workout) - with full details
export async function addExercisesToRoutine(
  id: string, 
  exerciseNames: string[],
  exerciseDetails?: RoutineExercise[]
): Promise<boolean> {
  if (Platform.OS === 'web') {
    try {
      const routines = await getRoutines();
      const index = routines.findIndex(r => r.id === id);
      if (index === -1) return false;
      
      // Merge existing exercises with new ones (avoid duplicates)
      const existingExercises = routines[index].exercises;
      const newExercises = [...new Set([...existingExercises, ...exerciseNames])];
      
      // If we have exercise details, merge them
      let newExerciseDetails = routines[index].exerciseDetails || [];
      if (exerciseDetails) {
        exerciseDetails.forEach(detail => {
          const existingIndex = newExerciseDetails.findIndex(e => e.name === detail.name);
          if (existingIndex >= 0) {
            // Update existing exercise with latest weights/reps
            newExerciseDetails[existingIndex] = detail;
          } else {
            newExerciseDetails.push(detail);
          }
        });
      }
      
      routines[index].exercises = newExercises;
      routines[index].exerciseDetails = newExerciseDetails;
      routines[index].lastUsed = Date.now();
      localStorage.setItem('routines', JSON.stringify(routines));
      return true;
    } catch (error) {
      console.error('Error adding exercises to routine:', error);
      return false;
    }
  }

  try {
    const db = await getDatabase();
    const results = await db.getAllAsync<{ exercises: string }>(
      'SELECT exercises FROM routines WHERE id = ?',
      [id]
    );

    if (results.length === 0) return false;

    const existingExercises = JSON.parse(results[0].exercises);
    const newExercises = [...new Set([...existingExercises, ...exerciseNames])];

    await db.runAsync(
      'UPDATE routines SET exercises = ?, lastUsed = ? WHERE id = ?',
      [JSON.stringify(newExercises), Date.now(), id]
    );

    return true;
  } catch (error) {
    console.error('Error adding exercises to routine:', error);
    return false;
  }
}

// Delete a routine
export async function deleteRoutine(id: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    try {
      const routines = await getRoutines();
      const filtered = routines.filter(r => r.id !== id);
      localStorage.setItem('routines', JSON.stringify(filtered));
      return true;
    } catch (error) {
      console.error('Error deleting routine:', error);
      return false;
    }
  }

  try {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM routines WHERE id = ?', [id]);
    return true;
  } catch (error) {
    console.error('Error deleting routine:', error);
    return false;
  }
}

// Get a single routine by ID
export async function getRoutineById(id: string): Promise<Routine | null> {
  if (Platform.OS === 'web') {
    try {
      const routines = await getRoutines();
      return routines.find(r => r.id === id) || null;
    } catch (error) {
      console.error('Error getting routine:', error);
      return null;
    }
  }

  try {
    const db = await getDatabase();
    const results = await db.getAllAsync<{
      id: string;
      name: string;
      exercises: string;
      color: string;
      lastUsed: number;
      createdAt: number;
    }>('SELECT * FROM routines WHERE id = ?', [id]);

    if (results.length === 0) return null;

    const row = results[0];
    return {
      id: row.id,
      name: row.name,
      exercises: JSON.parse(row.exercises),
      color: row.color,
      lastUsed: row.lastUsed,
      createdAt: row.createdAt,
    };
  } catch (error) {
    console.error('Error getting routine:', error);
    return null;
  }
}
