import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Dimensions,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { 
  ExerciseDetail, 
  getExerciseById, 
  getExerciseByName,
  getExerciseImageUrl,
} from '@/data/exerciseService';
import { LEVEL_COLORS, MUSCLE_COLORS, MUSCLE_DISPLAY_NAMES } from '@/data/exerciseTypes';

const { width: screenWidth } = Dimensions.get('window');

interface ExerciseDetailModalProps {
  visible: boolean;
  exerciseId?: string;
  exerciseName?: string;
  onClose: () => void;
  onAddToWorkout?: (exerciseId: string) => void;
  onViewStats?: (exerciseName: string) => void;
}

export default function ExerciseDetailModal({
  visible,
  exerciseId,
  exerciseName,
  onClose,
  onAddToWorkout,
  onViewStats,
}: ExerciseDetailModalProps) {
  const [exercise, setExercise] = useState<ExerciseDetail | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [imageLoading, setImageLoading] = useState(true);
  const [isAnimating, setIsAnimating] = useState(true);
  const [imagesLoaded, setImagesLoaded] = useState<boolean[]>([]);
  const animationRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (visible) {
      let ex: ExerciseDetail | undefined;
      if (exerciseId) {
        ex = getExerciseById(exerciseId);
      } else if (exerciseName) {
        ex = getExerciseByName(exerciseName);
      }
      setExercise(ex || null);
      setCurrentImageIndex(0);
      setImageLoading(true);
      setIsAnimating(true);
      setImagesLoaded([]);
    } else {
      // Clean up when modal closes
      if (animationRef.current) {
        clearInterval(animationRef.current);
        animationRef.current = null;
      }
    }
  }, [visible, exerciseId, exerciseName]);

  // Auto-animate between images
  useEffect(() => {
    if (exercise && exercise.images.length > 1 && isAnimating && visible) {
      animationRef.current = setInterval(() => {
        // Fade out
        Animated.timing(fadeAnim, {
          toValue: 0.3,
          duration: 150,
          useNativeDriver: true,
        }).start(() => {
          setCurrentImageIndex((prev) => (prev + 1) % exercise.images.length);
          // Fade in
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 150,
            useNativeDriver: true,
          }).start();
        });
      }, 1200); // Change image every 1.2 seconds

      return () => {
        if (animationRef.current) {
          clearInterval(animationRef.current);
        }
      };
    }
  }, [exercise, isAnimating, visible, fadeAnim]);

  const toggleAnimation = () => {
    setIsAnimating(!isAnimating);
  };

  const nextImage = () => {
    if (exercise && exercise.images.length > 1) {
      setIsAnimating(false);
      setCurrentImageIndex((prev) => (prev + 1) % exercise.images.length);
    }
  };

  const prevImage = () => {
    if (exercise && exercise.images.length > 1) {
      setIsAnimating(false);
      setCurrentImageIndex((prev) => 
        prev === 0 ? exercise.images.length - 1 : prev - 1
      );
    }
  };

  if (!exercise) {
    return (
      <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
        <View style={styles.overlay}>
          <View style={styles.container}>
            <View style={styles.header}>
              <Text style={styles.title}>Exercise Not Found</Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <View style={styles.notFound}>
              <Ionicons name="alert-circle-outline" size={64} color="#9CA3AF" />
              <Text style={styles.notFoundText}>
                Could not find exercise details
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="arrow-back" size={24} color="#1F2937" />
              </TouchableOpacity>
            </View>
            <Text style={styles.title} numberOfLines={1}>{exercise.name}</Text>
            <View style={styles.headerRight}>
              {onAddToWorkout && (
                <TouchableOpacity 
                  style={styles.addButton}
                  onPress={() => onAddToWorkout(exercise.id)}
                >
                  <Ionicons name="add" size={24} color="#3B82F6" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Image Carousel with Animation */}
            {exercise.images.length > 0 && (
              <View style={styles.imageSection}>
                <View style={styles.imageContainer}>
                  {imageLoading && (
                    <View style={styles.imageLoader}>
                      <ActivityIndicator size="large" color="#3B82F6" />
                    </View>
                  )}
                  <Animated.Image
                    source={{ uri: getExerciseImageUrl(exercise.images[currentImageIndex]) }}
                    style={[styles.exerciseImage, { opacity: fadeAnim }]}
                    resizeMode="contain"
                    onLoad={() => setImageLoading(false)}
                    onError={() => setImageLoading(false)}
                  />
                  
                  {/* Play/Pause button overlay */}
                  {exercise.images.length > 1 && (
                    <TouchableOpacity 
                      style={styles.playPauseButton}
                      onPress={toggleAnimation}
                    >
                      <View style={styles.playPauseInner}>
                        <Ionicons 
                          name={isAnimating ? 'pause' : 'play'} 
                          size={20} 
                          color="#FFFFFF" 
                        />
                      </View>
                    </TouchableOpacity>
                  )}
                  
                  {/* Manual image navigation */}
                  {exercise.images.length > 1 && (
                    <>
                      <TouchableOpacity 
                        style={[styles.imageNavButton, styles.imageNavLeft]}
                        onPress={prevImage}
                      >
                        <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={[styles.imageNavButton, styles.imageNavRight]}
                        onPress={nextImage}
                      >
                        <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
                      </TouchableOpacity>
                    </>
                  )}
                </View>
                
                {/* Image dots with animation indicator */}
                {exercise.images.length > 1 && (
                  <View style={styles.imageDots}>
                    {exercise.images.map((_, idx) => (
                      <View
                        key={idx}
                        style={[
                          styles.imageDot,
                          idx === currentImageIndex && styles.imageDotActive,
                        ]}
                      />
                    ))}
                  </View>
                )}
                
                <View style={styles.imageHintRow}>
                  <Ionicons 
                    name={isAnimating ? 'play-circle' : 'pause-circle'} 
                    size={16} 
                    color="#9CA3AF" 
                  />
                  <Text style={styles.imageHint}>
                    {isAnimating ? 'Animating form' : 'Paused'} • Tap center to {isAnimating ? 'pause' : 'play'}
                  </Text>
                </View>
              </View>
            )}

            {/* Quick Info Tags */}
            <View style={styles.tagsSection}>
              {exercise.level && (
                <View style={[styles.tag, { backgroundColor: `${LEVEL_COLORS[exercise.level]}20` }]}>
                  <View style={[styles.tagDot, { backgroundColor: LEVEL_COLORS[exercise.level] }]} />
                  <Text style={[styles.tagText, { color: LEVEL_COLORS[exercise.level] }]}>
                    {exercise.level.charAt(0).toUpperCase() + exercise.level.slice(1)}
                  </Text>
                </View>
              )}
              
              {exercise.equipment && (
                <View style={styles.tag}>
                  <Ionicons name="barbell-outline" size={14} color="#6B7280" />
                  <Text style={styles.tagText}>{exercise.equipment}</Text>
                </View>
              )}
              
              {exercise.mechanic && (
                <View style={styles.tag}>
                  <Ionicons name="git-branch-outline" size={14} color="#6B7280" />
                  <Text style={styles.tagText}>{exercise.mechanic}</Text>
                </View>
              )}
              
              {exercise.force && (
                <View style={styles.tag}>
                  <Ionicons name="arrow-forward-outline" size={14} color="#6B7280" />
                  <Text style={styles.tagText}>{exercise.force}</Text>
                </View>
              )}
              
              <View style={styles.tag}>
                <Ionicons name="trophy-outline" size={14} color="#6B7280" />
                <Text style={styles.tagText}>{exercise.category}</Text>
              </View>
            </View>

            {/* Muscles Targeted */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Muscles Targeted</Text>
              
              <View style={styles.muscleGroup}>
                <Text style={styles.muscleLabel}>Primary</Text>
                <View style={styles.muscleChips}>
                  {exercise.primaryMuscles.map((muscle, idx) => (
                    <View 
                      key={idx} 
                      style={[
                        styles.muscleChip, 
                        { backgroundColor: `${MUSCLE_COLORS[muscle] || '#6B7280'}20` }
                      ]}
                    >
                      <View 
                        style={[
                          styles.muscleDot, 
                          { backgroundColor: MUSCLE_COLORS[muscle] || '#6B7280' }
                        ]} 
                      />
                      <Text 
                        style={[
                          styles.muscleChipText,
                          { color: MUSCLE_COLORS[muscle] || '#6B7280' }
                        ]}
                      >
                        {MUSCLE_DISPLAY_NAMES[muscle] || muscle}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
              
              {exercise.secondaryMuscles.length > 0 && (
                <View style={styles.muscleGroup}>
                  <Text style={styles.muscleLabel}>Secondary</Text>
                  <View style={styles.muscleChips}>
                    {exercise.secondaryMuscles.map((muscle, idx) => (
                      <View 
                        key={idx} 
                        style={[styles.muscleChip, styles.secondaryMuscleChip]}
                      >
                        <Text style={styles.secondaryMuscleText}>
                          {MUSCLE_DISPLAY_NAMES[muscle] || muscle}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>

            {/* Instructions */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Instructions</Text>
              {exercise.instructions.map((instruction, idx) => (
                <View key={idx} style={styles.instructionRow}>
                  <View style={styles.instructionNumber}>
                    <Text style={styles.instructionNumberText}>{idx + 1}</Text>
                  </View>
                  <Text style={styles.instructionText}>{instruction}</Text>
                </View>
              ))}
            </View>

            {/* Tips Section */}
            <View style={styles.tipsSection}>
              <View style={styles.tipHeader}>
                <Ionicons name="bulb-outline" size={20} color="#F59E0B" />
                <Text style={styles.tipTitle}>Tips</Text>
              </View>
              <Text style={styles.tipText}>
                • Focus on controlled movements rather than speed{'\n'}
                • Breathe out during the exertion phase{'\n'}
                • Maintain proper form throughout the exercise{'\n'}
                • Start with lighter weight to master the technique
              </Text>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
              {onViewStats && (
                <TouchableOpacity 
                  style={styles.viewStatsButton}
                  onPress={() => {
                    onClose();
                    onViewStats(exercise.name);
                  }}
                >
                  <Ionicons name="stats-chart" size={20} color="#3B82F6" />
                  <Text style={styles.viewStatsText}>View Stats & History</Text>
                </TouchableOpacity>
              )}
              
              {onAddToWorkout && (
                <TouchableOpacity 
                  style={styles.addToWorkoutButton}
                  onPress={() => onAddToWorkout(exercise.id)}
                >
                  <Ionicons name="add-circle" size={24} color="#FFFFFF" />
                  <Text style={styles.addToWorkoutText}>Add to Workout</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.bottomSpacer} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '95%',
    minHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerLeft: {
    width: 40,
  },
  headerRight: {
    width: 40,
    alignItems: 'flex-end',
  },
  closeButton: {
    padding: 4,
  },
  addButton: {
    padding: 4,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
  },
  notFound: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  notFoundText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  imageSection: {
    backgroundColor: '#F9FAFB',
    padding: 16,
  },
  imageContainer: {
    height: 250,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  imageLoader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    zIndex: 1,
  },
  exerciseImage: {
    width: '100%',
    height: '100%',
  },
  imageNavButton: {
    position: 'absolute',
    top: '50%',
    marginTop: -20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageNavLeft: {
    left: 8,
  },
  imageNavRight: {
    right: 8,
  },
  imageDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 12,
    gap: 6,
  },
  imageDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D1D5DB',
  },
  imageDotActive: {
    backgroundColor: '#3B82F6',
    width: 20,
  },
  imageHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    gap: 6,
  },
  imageHint: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  playPauseButton: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    zIndex: 10,
  },
  playPauseInner: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagsSection: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 8,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    gap: 6,
  },
  tagDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  tagText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
  },
  section: {
    padding: 16,
    paddingTop: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
  },
  muscleGroup: {
    marginBottom: 12,
  },
  muscleLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 8,
  },
  muscleChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  muscleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  muscleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  muscleChipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryMuscleChip: {
    backgroundColor: '#F3F4F6',
  },
  secondaryMuscleText: {
    fontSize: 14,
    color: '#6B7280',
  },
  instructionRow: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: 12,
  },
  instructionNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  instructionNumberText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  instructionText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    color: '#374151',
  },
  tipsSection: {
    margin: 16,
    marginTop: 0,
    padding: 16,
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  tipTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#92400E',
  },
  tipText: {
    fontSize: 14,
    lineHeight: 22,
    color: '#92400E',
  },
  actionButtons: {
    paddingHorizontal: 16,
    gap: 12,
    marginTop: 8,
  },
  viewStatsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3B82F6',
    gap: 8,
  },
  viewStatsText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#3B82F6',
  },
  addToWorkoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    gap: 8,
  },
  addToWorkoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  bottomSpacer: {
    height: 40,
  },
});
