import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Body, { ExtendedBodyPart, Slug } from 'react-muscle-highlighter';

interface MuscleRecoveryData {
  muscle: string;
  lastWorked: number; // timestamp
  daysSince: number;
}

interface RecoveryAnatomyProps {
  muscleData: MuscleRecoveryData[];
}

// Map our exercise muscle names to the library's slug names
const muscleToSlug: Record<string, Slug[]> = {
  'Chest': ['chest'],
  'Back': ['upper-back', 'trapezius'],
  'Shoulders': ['deltoids'],
  'Quads': ['quadriceps'],
  'Hamstrings': ['hamstring'],
  'Glutes': ['gluteal'],
  'Calves': ['calves'],
  'Biceps': ['biceps'],
  'Triceps': ['triceps'],
  'Core': ['abs', 'obliques'],
  'Abs': ['abs', 'obliques'],
  'Forearms': ['forearm'],
  'Traps': ['trapezius'],
  'Lats': ['upper-back'],
  'Lower Back': ['lower-back'],
};

// Get color based on recovery status (days since last workout)
function getRecoveryColor(daysSince: number): string {
  if (daysSince === 0) {
    return '#DC2626'; // Just worked out today - intense red
  } else if (daysSince === 1) {
    return '#EF4444'; // Worked out yesterday - still sore
  } else if (daysSince === 2) {
    return '#F97316'; // 2 days ago - recovering
  } else if (daysSince === 3) {
    return '#FBBF24'; // 3 days ago - almost recovered
  } else if (daysSince <= 5) {
    return '#A3E635'; // 4-5 days - ready to train again
  } else {
    return '#22C55E'; // 6+ days - fully recovered
  }
}

// Get intensity based on recovery (for visual emphasis)
function getIntensity(daysSince: number): number {
  if (daysSince === 0) return 1;
  if (daysSince === 1) return 0.9;
  if (daysSince === 2) return 0.75;
  if (daysSince === 3) return 0.6;
  if (daysSince <= 5) return 0.5;
  return 0.4;
}

// Convert muscle recovery data to body part data for the library
function getBodyData(muscleData: MuscleRecoveryData[]): readonly ExtendedBodyPart[] {
  const bodyParts: ExtendedBodyPart[] = [];
  
  muscleData.forEach(({ muscle, daysSince }) => {
    const slugs = muscleToSlug[muscle];
    if (slugs) {
      const color = getRecoveryColor(daysSince);
      const intensity = getIntensity(daysSince);
      slugs.forEach(slug => {
        // Check if already added (avoid duplicates)
        if (!bodyParts.find(bp => bp.slug === slug)) {
          bodyParts.push({
            slug,
            color,
            intensity,
          });
        }
      });
    }
  });
  
  return bodyParts;
}

// Get status text based on days since workout
function getStatusText(daysSince: number): string {
  if (daysSince === 0) return 'Trained today';
  if (daysSince === 1) return 'Recovering';
  if (daysSince === 2) return 'Almost ready';
  if (daysSince === 3) return 'Ready';
  return 'Fully rested';
}

export function RecoveryAnatomy({ muscleData }: RecoveryAnatomyProps) {
  const bodyData = getBodyData(muscleData);

  return (
    <View style={styles.container}>
      <View style={styles.bodyContainer}>
        {/* Front View */}
        <View style={styles.bodyView}>
          <Text style={styles.viewLabel}>FRONT</Text>
          <Body
            data={bodyData}
            side="front"
            gender="male"
            scale={1.2}
            border="#E5E7EB"
          />
        </View>
        
        {/* Back View */}
        <View style={styles.bodyView}>
          <Text style={styles.viewLabel}>BACK</Text>
          <Body
            data={bodyData}
            side="back"
            gender="male"
            scale={1.2}
            border="#E5E7EB"
          />
        </View>
      </View>
      
      {/* Muscle Status Legend */}
      <View style={styles.legend}>
        {muscleData.length > 0 ? (
          <View style={styles.muscleGrid}>
            {muscleData.map((muscle, index) => (
              <View 
                key={index} 
                style={[
                  styles.muscleItem, 
                  { borderLeftColor: getRecoveryColor(muscle.daysSince) }
                ]}
              >
                <Text style={styles.muscleName}>{muscle.muscle}</Text>
                <Text style={[
                  styles.muscleStatus,
                  { color: getRecoveryColor(muscle.daysSince) }
                ]}>
                  {getStatusText(muscle.daysSince)}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.emptyText}>Complete a workout to see recovery data</Text>
        )}
      </View>
      
      {/* Recovery Legend */}
      <View style={styles.colorLegend}>
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#DC2626' }]} />
            <Text style={styles.legendText}>Today</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#F97316' }]} />
            <Text style={styles.legendText}>Recovering</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#22C55E' }]} />
            <Text style={styles.legendText}>Ready</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
  },
  bodyContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-start',
    paddingVertical: 8,
  },
  bodyView: {
    alignItems: 'center',
    flex: 1,
  },
  viewLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 8,
    letterSpacing: 1,
  },
  legend: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  muscleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  muscleItem: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 10,
    minWidth: 100,
    borderLeftWidth: 4,
  },
  muscleName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  muscleStatus: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    paddingVertical: 20,
  },
  colorLegend: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 4,
  },
  legendText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
});
