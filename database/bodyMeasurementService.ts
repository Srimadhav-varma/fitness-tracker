import { Platform } from 'react-native';

// Types for body measurements
export interface BodyMeasurement {
  id: string;
  date: number;
  weight?: number;
  bodyFat?: number;
  neck?: number;
  shoulders?: number;
  chest?: number;
  leftBicep?: number;
  rightBicep?: number;
  leftForearm?: number;
  rightForearm?: number;
  waist?: number;
  hips?: number;
  leftThigh?: number;
  rightThigh?: number;
  leftCalf?: number;
  rightCalf?: number;
  notes?: string;
}

export interface ProgressPhoto {
  id: string;
  date: number;
  uri: string;
  type: 'front' | 'side' | 'back';
  weight?: number;
  notes?: string;
}

export interface WeightGoal {
  targetWeight: number;
  startWeight: number;
  startDate: number;
  targetDate?: number;
}

// Storage keys
const MEASUREMENTS_KEY = 'body_measurements';
const PHOTOS_KEY = 'progress_photos';
const WEIGHT_GOAL_KEY = 'weight_goal';

// Generate unique ID
const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// Get storage (localStorage for web)
function getStorage() {
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
    return {
      getItem: (key: string) => localStorage.getItem(key),
      setItem: (key: string, value: string) => localStorage.setItem(key, value),
    };
  }
  // For native, we'll use AsyncStorage pattern but store in memory for now
  const memoryStorage: Record<string, string> = {};
  return {
    getItem: (key: string) => memoryStorage[key] || null,
    setItem: (key: string, value: string) => { memoryStorage[key] = value; },
  };
}

// ==================== BODY MEASUREMENTS ====================

export async function saveMeasurement(measurement: Omit<BodyMeasurement, 'id'>): Promise<BodyMeasurement> {
  const storage = getStorage();
  const newMeasurement: BodyMeasurement = {
    ...measurement,
    id: generateId(),
  };

  try {
    const existing = JSON.parse(storage.getItem(MEASUREMENTS_KEY) || '[]') as BodyMeasurement[];
    existing.unshift(newMeasurement);
    storage.setItem(MEASUREMENTS_KEY, JSON.stringify(existing));
    return newMeasurement;
  } catch (e) {
    console.error('Error saving measurement:', e);
    return newMeasurement;
  }
}

export async function getMeasurements(limit?: number): Promise<BodyMeasurement[]> {
  const storage = getStorage();
  try {
    const data = JSON.parse(storage.getItem(MEASUREMENTS_KEY) || '[]') as BodyMeasurement[];
    // Sort by date descending
    data.sort((a, b) => b.date - a.date);
    return limit ? data.slice(0, limit) : data;
  } catch (e) {
    console.error('Error getting measurements:', e);
    return [];
  }
}

export async function getMeasurementById(id: string): Promise<BodyMeasurement | null> {
  const measurements = await getMeasurements();
  return measurements.find(m => m.id === id) || null;
}

export async function updateMeasurement(id: string, updates: Partial<BodyMeasurement>): Promise<boolean> {
  const storage = getStorage();
  try {
    const data = JSON.parse(storage.getItem(MEASUREMENTS_KEY) || '[]') as BodyMeasurement[];
    const index = data.findIndex(m => m.id === id);
    if (index === -1) return false;
    
    data[index] = { ...data[index], ...updates };
    storage.setItem(MEASUREMENTS_KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    console.error('Error updating measurement:', e);
    return false;
  }
}

export async function deleteMeasurement(id: string): Promise<boolean> {
  const storage = getStorage();
  try {
    const data = JSON.parse(storage.getItem(MEASUREMENTS_KEY) || '[]') as BodyMeasurement[];
    const filtered = data.filter(m => m.id !== id);
    storage.setItem(MEASUREMENTS_KEY, JSON.stringify(filtered));
    return true;
  } catch (e) {
    console.error('Error deleting measurement:', e);
    return false;
  }
}

// Get weight history for charts
export async function getWeightHistory(): Promise<{ date: number; weight: number }[]> {
  const measurements = await getMeasurements();
  return measurements
    .filter(m => m.weight !== undefined)
    .map(m => ({ date: m.date, weight: m.weight! }))
    .sort((a, b) => a.date - b.date);
}

// Get latest measurement values
export async function getLatestMeasurements(): Promise<Partial<BodyMeasurement>> {
  const measurements = await getMeasurements(1);
  return measurements[0] || {};
}

// ==================== PROGRESS PHOTOS ====================

export async function saveProgressPhoto(photo: Omit<ProgressPhoto, 'id'>): Promise<ProgressPhoto> {
  const storage = getStorage();
  const newPhoto: ProgressPhoto = {
    ...photo,
    id: generateId(),
  };

  try {
    const existing = JSON.parse(storage.getItem(PHOTOS_KEY) || '[]') as ProgressPhoto[];
    existing.unshift(newPhoto);
    storage.setItem(PHOTOS_KEY, JSON.stringify(existing));
    return newPhoto;
  } catch (e) {
    console.error('Error saving photo:', e);
    return newPhoto;
  }
}

export async function getProgressPhotos(limit?: number): Promise<ProgressPhoto[]> {
  const storage = getStorage();
  try {
    const data = JSON.parse(storage.getItem(PHOTOS_KEY) || '[]') as ProgressPhoto[];
    data.sort((a, b) => b.date - a.date);
    return limit ? data.slice(0, limit) : data;
  } catch (e) {
    console.error('Error getting photos:', e);
    return [];
  }
}

export async function getPhotosByType(type: 'front' | 'side' | 'back'): Promise<ProgressPhoto[]> {
  const photos = await getProgressPhotos();
  return photos.filter(p => p.type === type);
}

export async function deleteProgressPhoto(id: string): Promise<boolean> {
  const storage = getStorage();
  try {
    const data = JSON.parse(storage.getItem(PHOTOS_KEY) || '[]') as ProgressPhoto[];
    const filtered = data.filter(p => p.id !== id);
    storage.setItem(PHOTOS_KEY, JSON.stringify(filtered));
    return true;
  } catch (e) {
    console.error('Error deleting photo:', e);
    return false;
  }
}

// ==================== WEIGHT GOAL ====================

export async function setWeightGoal(goal: WeightGoal): Promise<void> {
  const storage = getStorage();
  storage.setItem(WEIGHT_GOAL_KEY, JSON.stringify(goal));
}

export async function getWeightGoal(): Promise<WeightGoal | null> {
  const storage = getStorage();
  try {
    const data = storage.getItem(WEIGHT_GOAL_KEY);
    return data ? JSON.parse(data) : null;
  } catch (e) {
    console.error('Error getting weight goal:', e);
    return null;
  }
}

export async function clearWeightGoal(): Promise<void> {
  const storage = getStorage();
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
    localStorage.removeItem(WEIGHT_GOAL_KEY);
  }
}

// Calculate progress towards goal
export async function getGoalProgress(): Promise<{
  current: number;
  target: number;
  start: number;
  progressPercent: number;
  remaining: number;
  trend: 'gaining' | 'losing' | 'maintaining';
} | null> {
  const goal = await getWeightGoal();
  if (!goal) return null;

  const weights = await getWeightHistory();
  if (weights.length === 0) return null;

  const current = weights[weights.length - 1].weight;
  const totalChange = goal.targetWeight - goal.startWeight;
  const currentChange = current - goal.startWeight;
  const progressPercent = totalChange !== 0 ? (currentChange / totalChange) * 100 : 0;

  // Determine trend from last 7 days
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recentWeights = weights.filter(w => w.date >= weekAgo);
  let trend: 'gaining' | 'losing' | 'maintaining' = 'maintaining';
  
  if (recentWeights.length >= 2) {
    const diff = recentWeights[recentWeights.length - 1].weight - recentWeights[0].weight;
    if (diff > 0.5) trend = 'gaining';
    else if (diff < -0.5) trend = 'losing';
  }

  return {
    current,
    target: goal.targetWeight,
    start: goal.startWeight,
    progressPercent: Math.min(100, Math.max(0, progressPercent)),
    remaining: Math.abs(goal.targetWeight - current),
    trend,
  };
}

// Get measurement changes over time
export async function getMeasurementChanges(days: number = 30): Promise<{
  measurement: keyof BodyMeasurement;
  change: number;
  percentChange: number;
}[]> {
  const measurements = await getMeasurements();
  if (measurements.length < 2) return [];

  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  const recent = measurements[0];
  const older = measurements.find(m => m.date <= cutoff) || measurements[measurements.length - 1];

  const numericFields: (keyof BodyMeasurement)[] = [
    'weight', 'bodyFat', 'chest', 'waist', 'hips', 
    'leftBicep', 'rightBicep', 'leftThigh', 'rightThigh'
  ];

  const changes: { measurement: keyof BodyMeasurement; change: number; percentChange: number }[] = [];

  numericFields.forEach(field => {
    const recentVal = recent[field] as number | undefined;
    const olderVal = older[field] as number | undefined;
    
    if (recentVal !== undefined && olderVal !== undefined && olderVal !== 0) {
      const change = recentVal - olderVal;
      const percentChange = (change / olderVal) * 100;
      if (change !== 0) {
        changes.push({ measurement: field, change, percentChange });
      }
    }
  });

  return changes;
}
