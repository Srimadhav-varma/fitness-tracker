// Exercise type definition
export interface Exercise {
  id: string;
  name: string;
  primaryMuscle: string;
  category: string;
}

// Sample exercise data for MVP - will be replaced with database data
export const exercises: Exercise[] = [
  // Chest
  { id: '1', name: 'Bench Press', primaryMuscle: 'Chest', category: 'Barbell' },
  { id: '2', name: 'Incline Bench Press', primaryMuscle: 'Chest', category: 'Barbell' },
  { id: '3', name: 'Dumbbell Fly', primaryMuscle: 'Chest', category: 'Dumbbell' },
  { id: '4', name: 'Push Up', primaryMuscle: 'Chest', category: 'Bodyweight' },
  { id: '5', name: 'Cable Crossover', primaryMuscle: 'Chest', category: 'Cable' },
  
  // Back
  { id: '6', name: 'Deadlift', primaryMuscle: 'Back', category: 'Barbell' },
  { id: '7', name: 'Barbell Row', primaryMuscle: 'Back', category: 'Barbell' },
  { id: '8', name: 'Lat Pulldown', primaryMuscle: 'Back', category: 'Cable' },
  { id: '9', name: 'Pull Up', primaryMuscle: 'Back', category: 'Bodyweight' },
  { id: '10', name: 'Seated Cable Row', primaryMuscle: 'Back', category: 'Cable' },
  
  // Shoulders
  { id: '11', name: 'Overhead Press', primaryMuscle: 'Shoulders', category: 'Barbell' },
  { id: '12', name: 'Lateral Raise', primaryMuscle: 'Shoulders', category: 'Dumbbell' },
  { id: '13', name: 'Face Pull', primaryMuscle: 'Shoulders', category: 'Cable' },
  { id: '14', name: 'Arnold Press', primaryMuscle: 'Shoulders', category: 'Dumbbell' },
  
  // Legs
  { id: '15', name: 'Squat', primaryMuscle: 'Quads', category: 'Barbell' },
  { id: '16', name: 'Leg Press', primaryMuscle: 'Quads', category: 'Machine' },
  { id: '17', name: 'Romanian Deadlift', primaryMuscle: 'Hamstrings', category: 'Barbell' },
  { id: '18', name: 'Leg Curl', primaryMuscle: 'Hamstrings', category: 'Machine' },
  { id: '19', name: 'Leg Extension', primaryMuscle: 'Quads', category: 'Machine' },
  { id: '20', name: 'Calf Raise', primaryMuscle: 'Calves', category: 'Machine' },
  { id: '21', name: 'Bulgarian Split Squat', primaryMuscle: 'Quads', category: 'Dumbbell' },
  { id: '22', name: 'Hip Thrust', primaryMuscle: 'Glutes', category: 'Barbell' },
  
  // Arms
  { id: '23', name: 'Bicep Curl', primaryMuscle: 'Biceps', category: 'Dumbbell' },
  { id: '24', name: 'Hammer Curl', primaryMuscle: 'Biceps', category: 'Dumbbell' },
  { id: '25', name: 'Tricep Pushdown', primaryMuscle: 'Triceps', category: 'Cable' },
  { id: '26', name: 'Skull Crusher', primaryMuscle: 'Triceps', category: 'Barbell' },
  { id: '27', name: 'Tricep Dip', primaryMuscle: 'Triceps', category: 'Bodyweight' },
  
  // Core
  { id: '28', name: 'Plank', primaryMuscle: 'Core', category: 'Bodyweight' },
  { id: '29', name: 'Cable Crunch', primaryMuscle: 'Core', category: 'Cable' },
  { id: '30', name: 'Hanging Leg Raise', primaryMuscle: 'Core', category: 'Bodyweight' },
];

export const muscleGroups = [
  'Chest',
  'Back',
  'Shoulders',
  'Quads',
  'Hamstrings',
  'Glutes',
  'Calves',
  'Biceps',
  'Triceps',
  'Core',
];
