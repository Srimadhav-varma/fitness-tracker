import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface PRCelebrationProps {
  visible: boolean;
  exerciseName: string;
  prType: 'weight' | 'reps' | 'volume' | '1rm';
  newValue: number;
  previousValue?: number;
  unit?: string;
  onDismiss: () => void;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const CONFETTI_COLORS = ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96E6A1', '#DDA0DD'];

function ConfettiPiece({ delay, startX }: { delay: number; startX: number }) {
  const translateY = useRef(new Animated.Value(-50)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const color = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
  const size = 8 + Math.random() * 8;

  useEffect(() => {
    const duration = 2000 + Math.random() * 1000;
    const xDrift = -50 + Math.random() * 100;

    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: screenHeight + 100,
          duration,
          useNativeDriver: true,
        }),
        Animated.timing(translateX, {
          toValue: xDrift,
          duration,
          useNativeDriver: true,
        }),
        Animated.timing(rotate, {
          toValue: 360 * (2 + Math.random() * 2),
          duration,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(duration * 0.7),
          Animated.timing(opacity, {
            toValue: 0,
            duration: duration * 0.3,
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();
  }, []);

  const spin = rotate.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      style={[
        styles.confetti,
        {
          left: startX,
          backgroundColor: color,
          width: size,
          height: size * 1.5,
          transform: [
            { translateY },
            { translateX },
            { rotate: spin },
          ],
          opacity,
        },
      ]}
    />
  );
}

export default function PRCelebration({
  visible,
  exerciseName,
  prType,
  newValue,
  previousValue,
  unit = 'lbs',
  onDismiss,
}: PRCelebrationProps) {
  const scale = useRef(new Animated.Value(0)).current;
  const badgeScale = useRef(new Animated.Value(0)).current;
  const starRotation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      // Entrance animation
      Animated.sequence([
        Animated.spring(scale, {
          toValue: 1,
          friction: 5,
          tension: 100,
          useNativeDriver: true,
        }),
        Animated.spring(badgeScale, {
          toValue: 1,
          friction: 4,
          tension: 120,
          useNativeDriver: true,
        }),
      ]).start();

      // Star rotation
      Animated.loop(
        Animated.timing(starRotation, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: true,
        })
      ).start();

      // Auto dismiss after 3 seconds
      const timer = setTimeout(onDismiss, 3000);
      return () => clearTimeout(timer);
    } else {
      scale.setValue(0);
      badgeScale.setValue(0);
      starRotation.setValue(0);
    }
  }, [visible]);

  const starSpin = starRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const getPRTypeLabel = () => {
    switch (prType) {
      case 'weight':
        return 'Weight PR';
      case 'reps':
        return 'Rep PR';
      case 'volume':
        return 'Volume PR';
      case '1rm':
        return 'Est. 1RM PR';
      default:
        return 'New PR';
    }
  };

  const getImprovement = () => {
    if (!previousValue || previousValue === 0) return null;
    const diff = newValue - previousValue;
    const percent = ((diff / previousValue) * 100).toFixed(1);
    return { diff, percent };
  };

  const improvement = getImprovement();

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}>
        {/* Confetti */}
        {Array.from({ length: 50 }).map((_, i) => (
          <ConfettiPiece
            key={i}
            delay={Math.random() * 500}
            startX={Math.random() * screenWidth}
          />
        ))}

        <Animated.View style={[styles.container, { transform: [{ scale }] }]}>
          {/* Rotating star background */}
          <Animated.View style={[styles.starBg, { transform: [{ rotate: starSpin }] }]}>
            <Ionicons name="star" size={200} color="#FEF3C7" />
          </Animated.View>

          {/* Trophy icon */}
          <View style={styles.trophyContainer}>
            <Ionicons name="trophy" size={60} color="#F59E0B" />
          </View>

          {/* Title */}
          <Text style={styles.title}>🎉 PERSONAL RECORD!</Text>

          {/* Exercise name */}
          <Text style={styles.exerciseName}>{exerciseName}</Text>

          {/* PR Badge */}
          <Animated.View style={[styles.badge, { transform: [{ scale: badgeScale }] }]}>
            <Text style={styles.badgeType}>{getPRTypeLabel()}</Text>
            <Text style={styles.badgeValue}>
              {prType === 'reps' ? `${newValue} reps` : `${newValue} ${unit}`}
            </Text>
          </Animated.View>

          {/* Improvement */}
          {improvement && (
            <View style={styles.improvementContainer}>
              <Ionicons name="arrow-up" size={16} color="#10B981" />
              <Text style={styles.improvementText}>
                +{prType === 'reps' ? improvement.diff : improvement.diff.toFixed(1)} ({improvement.percent}%)
              </Text>
            </View>
          )}

          {/* Tap to dismiss */}
          <Text style={styles.dismissText}>Tap anywhere to continue</Text>
        </Animated.View>

        {/* Touch handler */}
        <View style={StyleSheet.absoluteFill} onTouchEnd={onDismiss} />
      </View>
    </Modal>
  );
}

// Simple inline PR indicator for the workout screen
export function PRIndicator({ type }: { type: 'weight' | 'reps' | 'volume' | '1rm' }) {
  const scale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(scale, {
        toValue: 1.2,
        friction: 3,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[styles.prIndicator, { transform: [{ scale }] }]}>
      <Ionicons name="trophy" size={12} color="#F59E0B" />
      <Text style={styles.prIndicatorText}>PR</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  confetti: {
    position: 'absolute',
    top: -20,
    borderRadius: 2,
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    width: '85%',
    maxWidth: 320,
    overflow: 'hidden',
  },
  starBg: {
    position: 'absolute',
    top: -50,
    opacity: 0.3,
  },
  trophyContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1F2937',
    marginBottom: 8,
  },
  exerciseName: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 20,
  },
  badge: {
    backgroundColor: '#10B981',
    borderRadius: 16,
    paddingHorizontal: 24,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  badgeType: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  badgeValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 4,
  },
  improvementContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 20,
    gap: 4,
  },
  improvementText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
  dismissText: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 8,
  },
  // PR Indicator styles
  prIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  prIndicatorText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#F59E0B',
  },
});
