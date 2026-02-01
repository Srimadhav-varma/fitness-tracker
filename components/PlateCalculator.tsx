import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface PlateCalculatorProps {
  visible: boolean;
  onClose: () => void;
  targetWeight?: number;
  onWeightChange?: (weight: number) => void;
}

interface PlateConfig {
  weight: number;
  color: string;
  width: number;
  available: boolean;
}

const DEFAULT_BAR_WEIGHT_LBS = 45;
const DEFAULT_BAR_WEIGHT_KG = 20;

const PLATES_LBS: PlateConfig[] = [
  { weight: 45, color: '#1E3A8A', width: 45, available: true },
  { weight: 35, color: '#FBBF24', width: 40, available: true },
  { weight: 25, color: '#16A34A', width: 35, available: true },
  { weight: 12.5, color: '#8B5CF6', width: 28, available: true },
  { weight: 10, color: '#F97316', width: 25, available: true },
  { weight: 7.5, color: '#EC4899', width: 22, available: true },
  { weight: 5, color: '#EF4444', width: 20, available: true },
  { weight: 2.5, color: '#6B7280', width: 15, available: true },
];

const PLATES_KG: PlateConfig[] = [
  { weight: 25, color: '#1E3A8A', width: 45, available: true },
  { weight: 20, color: '#3B82F6', width: 42, available: true },
  { weight: 15, color: '#FBBF24', width: 38, available: true },
  { weight: 12.5, color: '#8B5CF6', width: 35, available: true },
  { weight: 10, color: '#16A34A', width: 32, available: true },
  { weight: 7.5, color: '#EC4899', width: 28, available: true },
  { weight: 5, color: '#F97316', width: 25, available: true },
  { weight: 2.5, color: '#EF4444', width: 20, available: true },
  { weight: 1.25, color: '#6B7280', width: 15, available: true },
];

function calculatePlates(targetWeight: number, barWeight: number, availablePlates: PlateConfig[]): number[] {
  // Weight per side = (total - bar) / 2
  let remainingPerSide = (targetWeight - barWeight) / 2;
  
  if (remainingPerSide < 0) return [];
  
  const platesPerSide: number[] = [];
  
  // Sort plates by weight descending
  const sortedPlates = [...availablePlates]
    .filter(p => p.available)
    .sort((a, b) => b.weight - a.weight);
  
  for (const plate of sortedPlates) {
    while (remainingPerSide >= plate.weight) {
      platesPerSide.push(plate.weight);
      remainingPerSide -= plate.weight;
    }
  }
  
  // Check if we exactly hit the target
  if (Math.abs(remainingPerSide) > 0.01) {
    return []; // Can't make this weight with available plates
  }
  
  return platesPerSide;
}

function getPlateConfig(weight: number, unit: 'lbs' | 'kg'): PlateConfig {
  const plateList = unit === 'kg' ? PLATES_KG : PLATES_LBS;
  return plateList.find(p => p.weight === weight) || plateList[plateList.length - 1];
}

export default function PlateCalculator({ visible, onClose, targetWeight, onWeightChange }: PlateCalculatorProps) {
  const [unit, setUnit] = useState<'lbs' | 'kg'>('lbs');
  const [weight, setWeight] = useState(targetWeight?.toString() || '135');
  const [barWeight, setBarWeight] = useState(DEFAULT_BAR_WEIGHT_LBS);
  const [plates, setPlates] = useState<PlateConfig[]>(PLATES_LBS.map(p => ({ ...p })));
  const [customPlateWeight, setCustomPlateWeight] = useState('');
  const [customBarWeight, setCustomBarWeight] = useState('');
  const [showCustomBar, setShowCustomBar] = useState(false);
  
  const handleUnitChange = (newUnit: 'lbs' | 'kg') => {
    if (newUnit === unit) return;
    setUnit(newUnit);
    if (newUnit === 'kg') {
      setBarWeight(DEFAULT_BAR_WEIGHT_KG);
      setPlates(PLATES_KG.map(p => ({ ...p })));
      // Convert weight
      const currentWeight = parseFloat(weight) || 0;
      setWeight(Math.round(currentWeight * 0.453592).toString());
    } else {
      setBarWeight(DEFAULT_BAR_WEIGHT_LBS);
      setPlates(PLATES_LBS.map(p => ({ ...p })));
      // Convert weight
      const currentWeight = parseFloat(weight) || 0;
      setWeight(Math.round(currentWeight * 2.20462).toString());
    }
  };

  const targetWeightNum = parseFloat(weight) || 0;
  
  const calculatedPlates = useMemo(() => {
    return calculatePlates(targetWeightNum, barWeight, plates);
  }, [targetWeightNum, barWeight, plates]);

  const totalWeight = useMemo(() => {
    const platesWeight = calculatedPlates.reduce((sum, w) => sum + w, 0) * 2;
    return barWeight + platesWeight;
  }, [calculatedPlates, barWeight]);

  const canMakeWeight = calculatedPlates.length > 0 || targetWeightNum === barWeight;

  const togglePlate = (index: number) => {
    const newPlates = [...plates];
    newPlates[index] = { ...newPlates[index], available: !newPlates[index].available };
    setPlates(newPlates);
  };

  const addCustomPlate = () => {
    const plateWeight = parseFloat(customPlateWeight);
    if (!plateWeight || plateWeight <= 0) return;
    
    // Check if plate already exists
    if (plates.some(p => p.weight === plateWeight)) {
      setCustomPlateWeight('');
      return;
    }
    
    // Generate a random color for custom plate
    const colors = ['#14B8A6', '#A855F7', '#F43F5E', '#84CC16', '#06B6D4', '#F97316'];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const width = Math.max(12, Math.min(45, plateWeight * 1.5));
    
    const newPlate: PlateConfig = {
      weight: plateWeight,
      color,
      width,
      available: true,
    };
    
    // Insert in sorted order (descending)
    const newPlates = [...plates, newPlate].sort((a, b) => b.weight - a.weight);
    setPlates(newPlates);
    setCustomPlateWeight('');
  };

  const removePlate = (weight: number) => {
    setPlates(plates.filter(p => p.weight !== weight));
  };

  const applyCustomBarWeight = () => {
    const bw = parseFloat(customBarWeight);
    if (bw && bw > 0) {
      setBarWeight(bw);
    }
    setShowCustomBar(false);
    setCustomBarWeight('');
  };

  const quickWeights = unit === 'lbs' 
    ? [95, 135, 185, 225, 275, 315, 365, 405]
    : [40, 60, 80, 100, 120, 140, 160, 180];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Plate Calculator</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Target Weight Input */}
            <View style={styles.inputSection}>
              <Text style={styles.sectionTitle}>Target Weight (tap to edit)</Text>
              <View style={styles.weightInputRow}>
                <TextInput
                  style={styles.weightInput}
                  value={weight}
                  onChangeText={setWeight}
                  keyboardType="decimal-pad"
                  placeholder="Enter any weight"
                  placeholderTextColor="#9CA3AF"
                  selectTextOnFocus
                />
                <View style={styles.unitToggle}>
                  <TouchableOpacity
                    style={[styles.unitButton, unit === 'lbs' && styles.unitButtonActive]}
                    onPress={() => handleUnitChange('lbs')}
                  >
                    <Text style={[styles.unitText, unit === 'lbs' && styles.unitTextActive]}>lbs</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.unitButton, unit === 'kg' && styles.unitButtonActive]}
                    onPress={() => handleUnitChange('kg')}
                  >
                    <Text style={[styles.unitText, unit === 'kg' && styles.unitTextActive]}>kg</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Quick Select */}
            <View style={styles.quickSelect}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {quickWeights.map((qw) => (
                  <TouchableOpacity
                    key={qw}
                    style={[styles.quickButton, parseFloat(weight) === qw && styles.quickButtonActive]}
                    onPress={() => setWeight(qw.toString())}
                  >
                    <Text style={[styles.quickText, parseFloat(weight) === qw && styles.quickTextActive]}>
                      {qw}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Bar Weight Selector */}
            <View style={styles.barSection}>
              <Text style={styles.sectionTitle}>Bar Weight</Text>
              <View style={styles.barOptions}>
                {(unit === 'lbs' ? [45, 35, 20, 15] : [20, 15, 10, 7]).map((bw) => (
                  <TouchableOpacity
                    key={bw}
                    style={[styles.barButton, barWeight === bw && styles.barButtonActive]}
                    onPress={() => setBarWeight(bw)}
                  >
                    <Text style={[styles.barText, barWeight === bw && styles.barTextActive]}>
                      {bw} {unit}
                    </Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity
                  style={[styles.barButton, showCustomBar && styles.barButtonActive]}
                  onPress={() => setShowCustomBar(!showCustomBar)}
                >
                  <Text style={[styles.barText, showCustomBar && styles.barTextActive]}>Custom</Text>
                </TouchableOpacity>
              </View>
              {showCustomBar && (
                <View style={styles.customBarRow}>
                  <TextInput
                    style={styles.customBarInput}
                    value={customBarWeight}
                    onChangeText={setCustomBarWeight}
                    placeholder={`Bar weight (${unit})`}
                    placeholderTextColor="#9CA3AF"
                    keyboardType="decimal-pad"
                  />
                  <TouchableOpacity style={styles.customBarApply} onPress={applyCustomBarWeight}>
                    <Text style={styles.customBarApplyText}>Apply</Text>
                  </TouchableOpacity>
                </View>
              )}
              {![45, 35, 20, 15, 10, 7].includes(barWeight) && (
                <Text style={styles.customBarLabel}>Current: {barWeight} {unit}</Text>
              )}
            </View>

            {/* Visual Barbell */}
            <View style={styles.barbellSection}>
              <Text style={styles.sectionTitle}>Load Each Side</Text>
              {canMakeWeight ? (
                <View style={styles.barbellContainer}>
                  {/* Left side plates */}
                  <View style={styles.plateSide}>
                    {[...calculatedPlates].reverse().map((plateWeight, idx) => {
                      const config = getPlateConfig(plateWeight, unit);
                      return (
                        <View
                          key={`left-${idx}`}
                          style={[
                            styles.plate,
                            {
                              backgroundColor: config.color,
                              height: config.width,
                            },
                          ]}
                        >
                          <Text style={styles.plateText}>{plateWeight}</Text>
                        </View>
                      );
                    })}
                  </View>

                  {/* Bar */}
                  <View style={styles.bar}>
                    <View style={styles.barCollar} />
                    <View style={styles.barCenter}>
                      <Text style={styles.barWeightText}>{barWeight}</Text>
                    </View>
                    <View style={styles.barCollar} />
                  </View>

                  {/* Right side plates */}
                  <View style={styles.plateSide}>
                    {calculatedPlates.map((plateWeight, idx) => {
                      const config = getPlateConfig(plateWeight, unit);
                      return (
                        <View
                          key={`right-${idx}`}
                          style={[
                            styles.plate,
                            {
                              backgroundColor: config.color,
                              height: config.width,
                            },
                          ]}
                        >
                          <Text style={styles.plateText}>{plateWeight}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              ) : (
                <View style={styles.cannotMake}>
                  <Ionicons name="alert-circle" size={24} color="#EF4444" />
                  <Text style={styles.cannotMakeText}>
                    Cannot make {weight} {unit} with available plates
                  </Text>
                </View>
              )}
            </View>

            {/* Plate Summary */}
            {canMakeWeight && calculatedPlates.length > 0 && (
              <View style={styles.summarySection}>
                <Text style={styles.sectionTitle}>Per Side</Text>
                <View style={styles.summaryList}>
                  {/* Group plates by weight */}
                  {Array.from(new Set(calculatedPlates)).map((weight) => {
                    const count = calculatedPlates.filter(p => p === weight).length;
                    const config = getPlateConfig(weight, unit);
                    return (
                      <View key={weight} style={styles.summaryItem}>
                        <View style={[styles.summaryDot, { backgroundColor: config.color }]} />
                        <Text style={styles.summaryText}>
                          {count} × {weight} {unit}
                        </Text>
                      </View>
                    );
                  })}
                </View>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total Weight:</Text>
                  <Text style={styles.totalValue}>{totalWeight} {unit}</Text>
                </View>
              </View>
            )}

            {/* Available Plates Toggle */}
            <View style={styles.availablePlates}>
              <Text style={styles.sectionTitle}>Available Plates</Text>
              <View style={styles.plateToggles}>
                {plates.map((plate, idx) => (
                  <TouchableOpacity
                    key={plate.weight}
                    style={[
                      styles.plateToggle,
                      !plate.available && styles.plateToggleDisabled,
                    ]}
                    onPress={() => togglePlate(idx)}
                    onLongPress={() => removePlate(plate.weight)}
                    delayLongPress={500}
                  >
                    <View style={[styles.plateToggleDot, { backgroundColor: plate.color }]} />
                    <Text style={[styles.plateToggleText, !plate.available && styles.plateToggleTextDisabled]}>
                      {plate.weight}
                    </Text>
                    <Ionicons
                      name={plate.available ? 'checkmark-circle' : 'close-circle'}
                      size={18}
                      color={plate.available ? '#10B981' : '#D1D5DB'}
                    />
                  </TouchableOpacity>
                ))}
              </View>
              
              {/* Add Custom Plate */}
              <View style={styles.customPlateRow}>
                <TextInput
                  style={styles.customPlateInput}
                  value={customPlateWeight}
                  onChangeText={setCustomPlateWeight}
                  placeholder={`Add plate (${unit})`}
                  placeholderTextColor="#9CA3AF"
                  keyboardType="decimal-pad"
                />
                <TouchableOpacity
                  style={styles.customPlateButton}
                  onPress={addCustomPlate}
                >
                  <Ionicons name="add" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
              <Text style={styles.hintText}>Long press a plate to remove it</Text>
            </View>
          </ScrollView>

          {/* Apply Button */}
          {onWeightChange && (
            <TouchableOpacity
              style={styles.applyButton}
              onPress={() => {
                onWeightChange(targetWeightNum);
                onClose();
              }}
            >
              <Text style={styles.applyButtonText}>Apply {targetWeightNum} {unit}</Text>
            </TouchableOpacity>
          )}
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
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  inputSection: {
    padding: 20,
    paddingBottom: 0,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 12,
  },
  weightInputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  weightInput: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
  },
  unitToggle: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 4,
  },
  unitButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  unitButtonActive: {
    backgroundColor: '#3B82F6',
  },
  unitText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  unitTextActive: {
    color: '#FFFFFF',
  },
  quickSelect: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  quickButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    marginRight: 8,
  },
  quickButtonActive: {
    backgroundColor: '#3B82F6',
  },
  quickText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  quickTextActive: {
    color: '#FFFFFF',
  },
  barSection: {
    padding: 20,
    paddingTop: 0,
  },
  barOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  barButton: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    alignItems: 'center',
  },
  barButtonActive: {
    backgroundColor: '#1F2937',
  },
  barText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  barTextActive: {
    color: '#FFFFFF',
  },
  barbellSection: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  barbellContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
  },
  plateSide: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  plate: {
    width: 10,
    borderRadius: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 1,
  },
  plateText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#FFFFFF',
    transform: [{ rotate: '-90deg' }],
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  barCollar: {
    width: 8,
    height: 20,
    backgroundColor: '#9CA3AF',
    borderRadius: 2,
  },
  barCenter: {
    width: 80,
    height: 12,
    backgroundColor: '#6B7280',
    justifyContent: 'center',
    alignItems: 'center',
  },
  barWeightText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cannotMake: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    gap: 8,
  },
  cannotMakeText: {
    fontSize: 14,
    color: '#EF4444',
  },
  summarySection: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  summaryList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 8,
  },
  summaryDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  summaryText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  totalLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  availablePlates: {
    padding: 20,
  },
  plateToggles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  plateToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 8,
  },
  plateToggleDisabled: {
    backgroundColor: '#F9FAFB',
  },
  plateToggleDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  plateToggleText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  plateToggleTextDisabled: {
    color: '#D1D5DB',
  },
  customPlateRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  customPlateInput: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1F2937',
  },
  customPlateButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 8,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hintText: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 8,
    textAlign: 'center',
  },
  customBarRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  customBarInput: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1F2937',
  },
  customBarApply: {
    backgroundColor: '#1F2937',
    borderRadius: 8,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  customBarApplyText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  customBarLabel: {
    fontSize: 12,
    color: '#3B82F6',
    marginTop: 8,
    fontWeight: '500',
  },
  applyButton: {
    marginHorizontal: 20,
    backgroundColor: '#3B82F6',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
