import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  Platform,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { 
  filterExercises, 
  getAllMuscleGroups, 
  getAllEquipment,
  getExerciseCount,
  getExerciseById,
  getExerciseImageUrl,
  Exercise,
} from '@/data/exerciseService';
import { LEVEL_COLORS, EQUIPMENT_ICONS } from '@/data/exerciseTypes';
import ExerciseDetailModal from '@/components/ExerciseDetailModal';

// Simplified muscle groups for filter
const MUSCLE_FILTERS = [
  'chest', 'back', 'shoulders', 'biceps', 'triceps', 
  'quadriceps', 'hamstrings', 'glutes', 'calves', 'abdominals'
];

// Equipment filters
const EQUIPMENT_FILTERS = [
  'barbell', 'dumbbell', 'cable', 'machine', 'body only', 'kettlebells'
];

export default function ExercisesScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<string | null>(null);
  const [selectedEquipment, setSelectedEquipment] = useState<string | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [showExerciseDetail, setShowExerciseDetail] = useState(false);

  const filteredExercises = useMemo(() => {
    return filterExercises({
      query: searchQuery || undefined,
      muscle: selectedMuscle || undefined,
      equipment: selectedEquipment || undefined,
      level: selectedLevel || undefined,
    });
  }, [searchQuery, selectedMuscle, selectedEquipment, selectedLevel]);

  const handleAddExercise = () => {
    if (Platform.OS === 'web') {
      window.alert('Create custom exercise feature coming soon!');
    } else {
      Alert.alert('Coming Soon', 'Create custom exercise feature coming soon!');
    }
  };

  const handleExercisePress = useCallback((exerciseId: string) => {
    setSelectedExerciseId(exerciseId);
    setShowExerciseDetail(true);
  }, []);

  const handleCloseDetail = useCallback(() => {
    setShowExerciseDetail(false);
    setSelectedExerciseId(null);
  }, []);

  const handleViewStats = useCallback((exerciseName: string) => {
    router.push({
      pathname: '/(tabs)/exercise-detail',
      params: { exercise: exerciseName }
    });
  }, [router]);

  const clearFilters = () => {
    setSelectedMuscle(null);
    setSelectedEquipment(null);
    setSelectedLevel(null);
  };

  const activeFilterCount = [selectedMuscle, selectedEquipment, selectedLevel].filter(Boolean).length;

  const renderExerciseItem = useCallback(({ item }: { item: Exercise }) => {
    const exercise = getExerciseById(item.id);
    const imageUrl = exercise?.images?.[0] 
      ? getExerciseImageUrl(exercise.images[0]) 
      : null;
    
    return (
      <TouchableOpacity 
        style={styles.exerciseItem} 
        activeOpacity={0.7}
        onPress={() => handleExercisePress(item.id)}
      >
        {/* Exercise Image or Icon */}
        <View style={styles.exerciseImageContainer}>
          {imageUrl ? (
            <Image 
              source={{ uri: imageUrl }} 
              style={styles.exerciseImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.exerciseIcon}>
              <Ionicons
                name={getIconForEquipment(item.equipment || 'other')}
                size={24}
                color="#3B82F6"
              />
            </View>
          )}
        </View>
        
        <View style={styles.exerciseInfo}>
          <Text style={styles.exerciseName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.exerciseMeta}>
            {item.equipment || 'Bodyweight'} • {item.primaryMuscle}
          </Text>
          {item.level && (
            <View style={styles.levelBadge}>
              <View style={[styles.levelDot, { backgroundColor: LEVEL_COLORS[item.level] }]} />
              <Text style={[styles.levelText, { color: LEVEL_COLORS[item.level] }]}>
                {item.level}
              </Text>
            </View>
          )}
        </View>
        
        <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
      </TouchableOpacity>
    );
  }, [handleExercisePress]);

  const keyExtractor = useCallback((item: Exercise) => item.id, []);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Exercises</Text>
          <Text style={styles.subtitle}>{getExerciseCount()} exercises available</Text>
        </View>
        <TouchableOpacity 
          style={styles.addButton} 
          activeOpacity={0.7}
          onPress={handleAddExercise}
        >
          <Ionicons name="add" size={24} color="#3B82F6" />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchSection}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#9CA3AF" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search 800+ exercises..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} activeOpacity={0.7}>
              <Ionicons name="close-circle" size={20} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>
        
        {/* Filter Toggle */}
        <TouchableOpacity 
          style={[styles.filterToggle, showFilters && styles.filterToggleActive]}
          onPress={() => setShowFilters(!showFilters)}
        >
          <Ionicons 
            name="options-outline" 
            size={20} 
            color={showFilters ? '#3B82F6' : '#6B7280'} 
          />
          {activeFilterCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Expandable Filters */}
      {showFilters && (
        <View style={styles.filtersContainer}>
          {/* Muscle Filter */}
          <View style={styles.filterGroup}>
            <Text style={styles.filterLabel}>Muscle Group</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.filterChips}>
                {MUSCLE_FILTERS.map((muscle) => (
                  <TouchableOpacity
                    key={muscle}
                    style={[
                      styles.filterChip,
                      selectedMuscle === muscle && styles.filterChipActive,
                    ]}
                    onPress={() => setSelectedMuscle(selectedMuscle === muscle ? null : muscle)}
                  >
                    <Text style={[
                      styles.filterChipText,
                      selectedMuscle === muscle && styles.filterChipTextActive,
                    ]}>
                      {muscle.charAt(0).toUpperCase() + muscle.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Equipment Filter */}
          <View style={styles.filterGroup}>
            <Text style={styles.filterLabel}>Equipment</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.filterChips}>
                {EQUIPMENT_FILTERS.map((equip) => (
                  <TouchableOpacity
                    key={equip}
                    style={[
                      styles.filterChip,
                      selectedEquipment === equip && styles.filterChipActive,
                    ]}
                    onPress={() => setSelectedEquipment(selectedEquipment === equip ? null : equip)}
                  >
                    <Text style={[
                      styles.filterChipText,
                      selectedEquipment === equip && styles.filterChipTextActive,
                    ]}>
                      {equip.charAt(0).toUpperCase() + equip.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Level Filter */}
          <View style={styles.filterGroup}>
            <Text style={styles.filterLabel}>Difficulty</Text>
            <View style={styles.filterChips}>
              {['beginner', 'intermediate', 'expert'].map((level) => (
                <TouchableOpacity
                  key={level}
                  style={[
                    styles.filterChip,
                    selectedLevel === level && styles.filterChipActive,
                    { borderColor: LEVEL_COLORS[level] },
                  ]}
                  onPress={() => setSelectedLevel(selectedLevel === level ? null : level)}
                >
                  <View style={[styles.levelDot, { backgroundColor: LEVEL_COLORS[level] }]} />
                  <Text style={[
                    styles.filterChipText,
                    selectedLevel === level && styles.filterChipTextActive,
                  ]}>
                    {level.charAt(0).toUpperCase() + level.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Clear Filters */}
          {activeFilterCount > 0 && (
            <TouchableOpacity style={styles.clearButton} onPress={clearFilters}>
              <Ionicons name="close-circle-outline" size={16} color="#EF4444" />
              <Text style={styles.clearButtonText}>Clear all filters</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Results count */}
      <View style={styles.resultsHeader}>
        <Text style={styles.resultsCount}>
          {filteredExercises.length} exercise{filteredExercises.length !== 1 ? 's' : ''}
          {selectedMuscle && ` • ${selectedMuscle}`}
          {selectedEquipment && ` • ${selectedEquipment}`}
        </Text>
      </View>

      {/* Exercise List */}
      <FlatList
        data={filteredExercises}
        keyExtractor={keyExtractor}
        renderItem={renderExerciseItem}
        contentContainerStyle={styles.listContent}
        style={styles.list}
        initialNumToRender={15}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews={true}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="barbell-outline" size={48} color="#D1D5DB" />
            <Text style={styles.emptyText}>No exercises found</Text>
            <Text style={styles.emptySubtext}>
              Try a different search or filter
            </Text>
          </View>
        }
      />

      {/* Exercise Detail Modal */}
      <ExerciseDetailModal
        visible={showExerciseDetail}
        exerciseId={selectedExerciseId || undefined}
        onClose={handleCloseDetail}
        onViewStats={handleViewStats}
      />
    </SafeAreaView>
  );
}

function getIconForEquipment(equipment: string): keyof typeof Ionicons.glyphMap {
  const iconMap: Record<string, keyof typeof Ionicons.glyphMap> = {
    'barbell': 'barbell',
    'dumbbell': 'fitness',
    'cable': 'git-pull-request',
    'machine': 'cube',
    'body only': 'body',
    'kettlebells': 'disc',
    'bands': 'infinite',
    'medicine ball': 'basketball',
    'exercise ball': 'ellipse',
    'foam roll': 'ellipse',
    'e-z curl bar': 'barbell',
    'other': 'fitness',
  };
  return iconMap[equipment.toLowerCase()] || 'barbell';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
  },
  subtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
    paddingVertical: 0,
  },
  filterToggle: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterToggleActive: {
    backgroundColor: '#EFF6FF',
  },
  filterBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  filtersContainer: {
    backgroundColor: '#FFFFFF',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterGroup: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
  },
  filterChips: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    gap: 6,
  },
  filterChipActive: {
    backgroundColor: '#3B82F6',
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  levelDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
  },
  clearButtonText: {
    fontSize: 13,
    color: '#EF4444',
    fontWeight: '500',
  },
  resultsHeader: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#F9FAFB',
  },
  resultsCount: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  exerciseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  exerciseImageContainer: {
    width: 56,
    height: 56,
    borderRadius: 12,
    overflow: 'hidden',
    marginRight: 12,
  },
  exerciseImage: {
    width: '100%',
    height: '100%',
  },
  exerciseIcon: {
    width: '100%',
    height: '100%',
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  exerciseMeta: {
    fontSize: 13,
    color: '#6B7280',
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  levelText: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
  },
});
