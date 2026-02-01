// Enhanced Exercise type with full details from Free Exercise DB
export interface ExerciseDetail {
  id: string;
  name: string;
  force: 'push' | 'pull' | 'static' | null;
  level: 'beginner' | 'intermediate' | 'expert';
  mechanic: 'compound' | 'isolation' | null;
  equipment: string | null;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
  category: 'strength' | 'stretching' | 'plyometrics' | 'strongman' | 'powerlifting' | 'cardio' | 'olympic weightlifting';
  images: string[];
}

// Simplified exercise type for lists and quick display
export interface Exercise {
  id: string;
  name: string;
  primaryMuscle: string;
  category: string;
  equipment?: string;
  level?: string;
}

// Image base URL for Free Exercise DB
export const EXERCISE_IMAGE_BASE_URL = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

// Helper to get full image URL (direct from GitHub)
export function getExerciseImageUrl(imagePath: string): string {
  return `${EXERCISE_IMAGE_BASE_URL}${imagePath}`;
}

// Helper to get resized image URL (using ImageKit with GitHub as origin)
export function getResizedImageUrl(imagePath: string, width: number, height?: number): string {
  // ImageKit is configured with the exercises folder as origin
  const transforms = height ? `tr:w-${width},h-${height}` : `tr:w-${width}`;
  return `https://ik.imagekit.io/yuhonas/${transforms}/${EXERCISE_IMAGE_BASE_URL}${imagePath}`;
}

// Equipment icons mapping
export const EQUIPMENT_ICONS: Record<string, string> = {
  'barbell': 'barbell-outline',
  'dumbbell': 'fitness-outline',
  'cable': 'git-pull-request-outline',
  'machine': 'cube-outline',
  'body only': 'body-outline',
  'kettlebells': 'disc-outline',
  'bands': 'infinite-outline',
  'medicine ball': 'basketball-outline',
  'exercise ball': 'ellipse-outline',
  'foam roll': 'ellipse-outline',
  'e-z curl bar': 'barbell-outline',
  'other': 'fitness-outline',
};

// Muscle group colors for visualization
export const MUSCLE_COLORS: Record<string, string> = {
  'chest': '#EF4444',
  'back': '#3B82F6',
  'shoulders': '#8B5CF6',
  'biceps': '#F59E0B',
  'triceps': '#10B981',
  'forearms': '#6366F1',
  'abdominals': '#EC4899',
  'quadriceps': '#14B8A6',
  'hamstrings': '#F97316',
  'glutes': '#A855F7',
  'calves': '#06B6D4',
  'adductors': '#84CC16',
  'abductors': '#22C55E',
  'traps': '#6366F1',
  'lats': '#0EA5E9',
  'middle back': '#3B82F6',
  'lower back': '#1D4ED8',
  'neck': '#9333EA',
};

// Map muscle names to standardized display names
export const MUSCLE_DISPLAY_NAMES: Record<string, string> = {
  'abdominals': 'Abs',
  'quadriceps': 'Quads',
  'hamstrings': 'Hamstrings',
  'glutes': 'Glutes',
  'calves': 'Calves',
  'chest': 'Chest',
  'lats': 'Lats',
  'middle back': 'Mid Back',
  'lower back': 'Lower Back',
  'traps': 'Traps',
  'shoulders': 'Shoulders',
  'biceps': 'Biceps',
  'triceps': 'Triceps',
  'forearms': 'Forearms',
  'adductors': 'Adductors',
  'abductors': 'Abductors',
  'neck': 'Neck',
};

// Level colors
export const LEVEL_COLORS: Record<string, string> = {
  'beginner': '#10B981',
  'intermediate': '#F59E0B',
  'expert': '#EF4444',
};

// Category icons
export const CATEGORY_ICONS: Record<string, string> = {
  'strength': 'barbell-outline',
  'stretching': 'body-outline',
  'plyometrics': 'flash-outline',
  'strongman': 'trophy-outline',
  'powerlifting': 'medal-outline',
  'cardio': 'heart-outline',
  'olympic weightlifting': 'ribbon-outline',
};
