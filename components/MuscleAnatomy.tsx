import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Body, { ExtendedBodyPart, Slug } from 'react-muscle-highlighter';

interface MuscleAnatomyProps {
  activeMuscles: string[];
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

// Convert our muscle names to body part data for the library
function getBodyData(muscles: string[]): readonly ExtendedBodyPart[] {
  const slugs = new Set<Slug>();
  
  muscles.forEach(muscle => {
    const mapped = muscleToSlug[muscle];
    if (mapped) {
      mapped.forEach(s => slugs.add(s));
    }
  });
  
  return Array.from(slugs).map(slug => ({
    slug,
    color: '#EF4444', // Red color for active muscles
    intensity: 1,
  }));
}

export function MuscleAnatomy({ activeMuscles }: MuscleAnatomyProps) {
  const bodyData = getBodyData(activeMuscles);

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
      
      {/* Legend */}
      <View style={styles.legend}>
        {activeMuscles.length > 0 ? (
          <View style={styles.legendContent}>
            <View style={styles.muscleChips}>
              {activeMuscles.map((muscle, index) => (
                <View key={index} style={styles.muscleChip}>
                  <View style={styles.chipDot} />
                  <Text style={styles.chipText}>{muscle}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <Text style={styles.noMuscles}>No muscle data available</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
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
  legendContent: {
    alignItems: 'center',
  },
  muscleChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  muscleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  chipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
    marginRight: 6,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#DC2626',
  },
  noMuscles: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});
