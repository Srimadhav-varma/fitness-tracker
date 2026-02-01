import exerciseDatabase from './exerciseDatabase.json';
import { 
  ExerciseDetail, 
  Exercise, 
  MUSCLE_DISPLAY_NAMES,
  getExerciseImageUrl,
  getResizedImageUrl,
} from './exerciseTypes';

// Type the imported JSON
const allExercises = exerciseDatabase as ExerciseDetail[];

// Get all exercises (simplified for lists)
export function getAllExercises(): Exercise[] {
  return allExercises.map(ex => ({
    id: ex.id,
    name: ex.name,
    primaryMuscle: MUSCLE_DISPLAY_NAMES[ex.primaryMuscles[0]] || ex.primaryMuscles[0] || 'Other',
    category: ex.equipment || 'Bodyweight',
    equipment: ex.equipment || undefined,
    level: ex.level,
  }));
}

// Get full exercise details by ID
export function getExerciseById(id: string): ExerciseDetail | undefined {
  return allExercises.find(ex => ex.id === id);
}

// Get full exercise details by name
export function getExerciseByName(name: string): ExerciseDetail | undefined {
  return allExercises.find(ex => 
    ex.name.toLowerCase() === name.toLowerCase()
  );
}

// Search exercises by name
export function searchExercises(query: string): Exercise[] {
  const lowerQuery = query.toLowerCase();
  return allExercises
    .filter(ex => ex.name.toLowerCase().includes(lowerQuery))
    .map(ex => ({
      id: ex.id,
      name: ex.name,
      primaryMuscle: MUSCLE_DISPLAY_NAMES[ex.primaryMuscles[0]] || ex.primaryMuscles[0] || 'Other',
      category: ex.equipment || 'Bodyweight',
      equipment: ex.equipment || undefined,
      level: ex.level,
    }));
}

// Get exercises by muscle group
export function getExercisesByMuscle(muscle: string): Exercise[] {
  const lowerMuscle = muscle.toLowerCase();
  return allExercises
    .filter(ex => 
      ex.primaryMuscles.some(m => m.toLowerCase().includes(lowerMuscle)) ||
      ex.secondaryMuscles.some(m => m.toLowerCase().includes(lowerMuscle))
    )
    .map(ex => ({
      id: ex.id,
      name: ex.name,
      primaryMuscle: MUSCLE_DISPLAY_NAMES[ex.primaryMuscles[0]] || ex.primaryMuscles[0] || 'Other',
      category: ex.equipment || 'Bodyweight',
      equipment: ex.equipment || undefined,
      level: ex.level,
    }));
}

// Get exercises by equipment
export function getExercisesByEquipment(equipment: string): Exercise[] {
  const lowerEquipment = equipment.toLowerCase();
  return allExercises
    .filter(ex => ex.equipment?.toLowerCase() === lowerEquipment)
    .map(ex => ({
      id: ex.id,
      name: ex.name,
      primaryMuscle: MUSCLE_DISPLAY_NAMES[ex.primaryMuscles[0]] || ex.primaryMuscles[0] || 'Other',
      category: ex.equipment || 'Bodyweight',
      equipment: ex.equipment || undefined,
      level: ex.level,
    }));
}

// Get exercises by category
export function getExercisesByCategory(category: string): Exercise[] {
  const lowerCategory = category.toLowerCase();
  return allExercises
    .filter(ex => ex.category.toLowerCase() === lowerCategory)
    .map(ex => ({
      id: ex.id,
      name: ex.name,
      primaryMuscle: MUSCLE_DISPLAY_NAMES[ex.primaryMuscles[0]] || ex.primaryMuscles[0] || 'Other',
      category: ex.equipment || 'Bodyweight',
      equipment: ex.equipment || undefined,
      level: ex.level,
    }));
}

// Get exercises by level
export function getExercisesByLevel(level: 'beginner' | 'intermediate' | 'expert'): Exercise[] {
  return allExercises
    .filter(ex => ex.level === level)
    .map(ex => ({
      id: ex.id,
      name: ex.name,
      primaryMuscle: MUSCLE_DISPLAY_NAMES[ex.primaryMuscles[0]] || ex.primaryMuscles[0] || 'Other',
      category: ex.equipment || 'Bodyweight',
      equipment: ex.equipment || undefined,
      level: ex.level,
    }));
}

// Advanced filter
interface ExerciseFilters {
  query?: string;
  muscle?: string;
  equipment?: string;
  category?: string;
  level?: string;
  force?: string;
  mechanic?: string;
}

export function filterExercises(filters: ExerciseFilters): Exercise[] {
  let results = allExercises;

  if (filters.query) {
    const lowerQuery = filters.query.toLowerCase();
    results = results.filter(ex => ex.name.toLowerCase().includes(lowerQuery));
  }

  if (filters.muscle) {
    const lowerMuscle = filters.muscle.toLowerCase();
    results = results.filter(ex => 
      ex.primaryMuscles.some(m => m.toLowerCase().includes(lowerMuscle)) ||
      ex.secondaryMuscles.some(m => m.toLowerCase().includes(lowerMuscle))
    );
  }

  if (filters.equipment) {
    const lowerEquipment = filters.equipment.toLowerCase();
    results = results.filter(ex => ex.equipment?.toLowerCase() === lowerEquipment);
  }

  if (filters.category) {
    const lowerCategory = filters.category.toLowerCase();
    results = results.filter(ex => ex.category.toLowerCase() === lowerCategory);
  }

  if (filters.level) {
    results = results.filter(ex => ex.level === filters.level);
  }

  if (filters.force) {
    results = results.filter(ex => ex.force === filters.force);
  }

  if (filters.mechanic) {
    results = results.filter(ex => ex.mechanic === filters.mechanic);
  }

  return results.map(ex => ({
    id: ex.id,
    name: ex.name,
    primaryMuscle: MUSCLE_DISPLAY_NAMES[ex.primaryMuscles[0]] || ex.primaryMuscles[0] || 'Other',
    category: ex.equipment || 'Bodyweight',
    equipment: ex.equipment || undefined,
    level: ex.level,
  }));
}

// Get all unique muscle groups
export function getAllMuscleGroups(): string[] {
  const muscles = new Set<string>();
  allExercises.forEach(ex => {
    ex.primaryMuscles.forEach(m => muscles.add(m));
  });
  return Array.from(muscles).sort();
}

// Get all unique equipment types
export function getAllEquipment(): string[] {
  const equipment = new Set<string>();
  allExercises.forEach(ex => {
    if (ex.equipment) equipment.add(ex.equipment);
  });
  return Array.from(equipment).sort();
}

// Get all unique categories
export function getAllCategories(): string[] {
  const categories = new Set<string>();
  allExercises.forEach(ex => {
    categories.add(ex.category);
  });
  return Array.from(categories).sort();
}

// Get exercise count
export function getExerciseCount(): number {
  return allExercises.length;
}

// Export image URL helpers
export { getExerciseImageUrl, getResizedImageUrl };

// Export types
export type { ExerciseDetail, Exercise };
