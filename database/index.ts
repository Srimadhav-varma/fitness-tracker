import { Platform } from 'react-native';

// Database instance - will be initialized on native platforms only
let db: any = null;

// Initialize database (native only - SQLite doesn't work on web)
export async function initializeDatabase() {
  if (Platform.OS === 'web') {
    console.log('SQLite not supported on web - using mock data');
    return;
  }

  try {
    // Dynamic import to avoid loading on web
    const SQLite = await import('expo-sqlite');
    db = SQLite.openDatabaseSync('fitnessTracker.db');

    // Create tables
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS exercises (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        target_muscle_group TEXT,
        equipment TEXT,
        is_custom INTEGER DEFAULT 0,
        created_at INTEGER,
        updated_at INTEGER
      );
      
      CREATE TABLE IF NOT EXISTS routines (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        color TEXT,
        created_at INTEGER,
        updated_at INTEGER
      );
      
      CREATE TABLE IF NOT EXISTS workouts (
        id TEXT PRIMARY KEY,
        routine_id TEXT,
        start_time INTEGER NOT NULL,
        end_time INTEGER,
        notes TEXT,
        created_at INTEGER,
        updated_at INTEGER
      );
      
      CREATE TABLE IF NOT EXISTS workout_sets (
        id TEXT PRIMARY KEY,
        workout_id TEXT NOT NULL,
        exercise_id TEXT NOT NULL,
        set_number INTEGER,
        weight REAL,
        reps INTEGER,
        rpe INTEGER,
        is_completed INTEGER DEFAULT 0,
        notes TEXT,
        created_at INTEGER,
        updated_at INTEGER
      );
    `);
    
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization error:', error);
  }
}

// Export getter for database instance
export function getDatabase() {
  return db;
}

