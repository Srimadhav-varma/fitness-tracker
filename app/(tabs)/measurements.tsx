import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TextInput,
  Modal,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import {
  getMeasurements,
  saveMeasurement,
  deleteMeasurement,
  getWeightHistory,
  getWeightGoal,
  setWeightGoal,
  getGoalProgress,
  BodyMeasurement,
  WeightGoal,
} from '@/database/bodyMeasurementService';

const { width: screenWidth } = Dimensions.get('window');

type TimeRange = '1M' | '3M' | '6M' | 'ALL';

function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatDateLong(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Simple weight chart component
function WeightChart({ 
  data, 
  goal,
  height = 150,
  weightUnit = 'lbs',
}: { 
  data: { date: number; weight: number }[];
  goal?: number;
  height?: number;
  weightUnit?: 'lbs' | 'kg';
}) {
  if (data.length === 0) {
    return (
      <View style={[chartStyles.noData, { height }]}>
        <Text style={chartStyles.noDataText}>Log your weight to see progress</Text>
      </View>
    );
  }

  const maxWeight = Math.max(...data.map(d => d.weight), goal || 0);
  const minWeight = Math.min(...data.map(d => d.weight), goal || Infinity);
  const range = (maxWeight - minWeight) || 10;
  const padding = range * 0.1;
  const adjustedMax = maxWeight + padding;
  const adjustedMin = minWeight - padding;
  const adjustedRange = adjustedMax - adjustedMin;
  const chartWidth = screenWidth - 80;

  return (
    <View style={chartStyles.container}>
      {/* Y-axis labels */}
      <View style={chartStyles.yAxis}>
        <Text style={chartStyles.yLabel}>{Math.round(adjustedMax)} {weightUnit}</Text>
        <Text style={chartStyles.yLabel}>{Math.round(adjustedMin)} {weightUnit}</Text>
      </View>
      
      {/* Chart area */}
      <View style={[chartStyles.chartArea, { height }]}>
        {/* Goal line */}
        {goal && (
          <View
            style={[
              chartStyles.goalLine,
              {
                top: ((adjustedMax - goal) / adjustedRange) * height,
              },
            ]}
          >
            <Text style={chartStyles.goalLabel}>Goal: {goal} {weightUnit}</Text>
          </View>
        )}
        
        {/* Data points and lines */}
        <View style={chartStyles.dataContainer}>
          {data.map((point, index) => {
            const x = (index / Math.max(data.length - 1, 1)) * chartWidth;
            const y = ((adjustedMax - point.weight) / adjustedRange) * (height - 20);
            
            return (
              <React.Fragment key={index}>
                {/* Line to next point */}
                {index < data.length - 1 && (
                  <View
                    style={[
                      chartStyles.line,
                      {
                        left: x,
                        top: y,
                        width: Math.sqrt(
                          Math.pow(chartWidth / Math.max(data.length - 1, 1), 2) +
                          Math.pow(
                            ((adjustedMax - data[index + 1].weight) / adjustedRange) * (height - 20) - y,
                            2
                          )
                        ),
                        transform: [
                          {
                            rotate: `${Math.atan2(
                              ((adjustedMax - data[index + 1].weight) / adjustedRange) * (height - 20) - y,
                              chartWidth / Math.max(data.length - 1, 1)
                            ) * (180 / Math.PI)}deg`,
                          },
                        ],
                      },
                    ]}
                  />
                )}
                {/* Data point */}
                <View
                  style={[
                    chartStyles.point,
                    {
                      left: x - 5,
                      top: y - 5,
                    },
                  ]}
                />
              </React.Fragment>
            );
          })}
        </View>
      </View>
      
      {/* X-axis labels */}
      <View style={chartStyles.xAxis}>
        {data.length > 0 && (
          <>
            <Text style={chartStyles.xLabel}>{formatDate(data[0].date)}</Text>
            <Text style={chartStyles.xLabel}>{formatDate(data[data.length - 1].date)}</Text>
          </>
        )}
      </View>
    </View>
  );
}

const chartStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingTop: 8,
  },
  yAxis: {
    width: 50,
    justifyContent: 'space-between',
    paddingRight: 8,
  },
  yLabel: {
    fontSize: 10,
    color: '#9CA3AF',
    textAlign: 'right',
  },
  chartArea: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  goalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
  },
  goalLabel: {
    position: 'absolute',
    right: 4,
    top: -16,
    fontSize: 10,
    color: '#10B981',
    fontWeight: '600',
  },
  dataContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  line: {
    position: 'absolute',
    height: 2,
    backgroundColor: '#3B82F6',
    transformOrigin: 'left center',
  },
  point: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#3B82F6',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  xAxis: {
    position: 'absolute',
    bottom: -20,
    left: 50,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  xLabel: {
    fontSize: 10,
    color: '#9CA3AF',
  },
  noData: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  noDataText: {
    fontSize: 14,
    color: '#9CA3AF',
  },
});

export default function MeasurementsScreen() {
  const router = useRouter();
  const weightUnit = 'lbs';
  const measurementUnit = 'in';
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [weightHistory, setWeightHistory] = useState<{ date: number; weight: number }[]>([]);
  const [goal, setGoal] = useState<WeightGoal | null>(null);
  const [goalProgress, setGoalProgress] = useState<any>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [timeRange, setTimeRange] = useState<TimeRange>('3M');
  const [expandedEntry, setExpandedEntry] = useState<string | null>(null);

  // Form state for new measurement
  const [formData, setFormData] = useState({
    weight: '',
    bodyFat: '',
    chest: '',
    waist: '',
    hips: '',
    leftBicep: '',
    rightBicep: '',
    leftThigh: '',
    rightThigh: '',
    notes: '',
  });

  const [goalData, setGoalData] = useState({
    targetWeight: '',
    startWeight: '',
  });

  const timeRanges: TimeRange[] = ['1M', '3M', '6M', 'ALL'];

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  async function loadData() {
    const [measurementData, weightData, goalData, progressData] = await Promise.all([
      getMeasurements(50),
      getWeightHistory(),
      getWeightGoal(),
      getGoalProgress(),
    ]);
    setMeasurements(measurementData);
    setWeightHistory(weightData);
    setGoal(goalData);
    setGoalProgress(progressData);
  }

  // Filter weight history by time range
  const filteredWeightHistory = useMemo(() => {
    const now = Date.now();
    const ranges: Record<TimeRange, number> = {
      '1M': 30 * 24 * 60 * 60 * 1000,
      '3M': 90 * 24 * 60 * 60 * 1000,
      '6M': 180 * 24 * 60 * 60 * 1000,
      'ALL': Infinity,
    };
    
    const cutoff = now - ranges[timeRange];
    return weightHistory.filter(w => w.date >= cutoff);
  }, [weightHistory, timeRange]);

  const handleSaveMeasurement = async () => {
    const measurement: Omit<BodyMeasurement, 'id'> = {
      date: Date.now(),
      weight: formData.weight ? parseFloat(formData.weight) : undefined,
      bodyFat: formData.bodyFat ? parseFloat(formData.bodyFat) : undefined,
      chest: formData.chest ? parseFloat(formData.chest) : undefined,
      waist: formData.waist ? parseFloat(formData.waist) : undefined,
      hips: formData.hips ? parseFloat(formData.hips) : undefined,
      leftBicep: formData.leftBicep ? parseFloat(formData.leftBicep) : undefined,
      rightBicep: formData.rightBicep ? parseFloat(formData.rightBicep) : undefined,
      leftThigh: formData.leftThigh ? parseFloat(formData.leftThigh) : undefined,
      rightThigh: formData.rightThigh ? parseFloat(formData.rightThigh) : undefined,
      notes: formData.notes || undefined,
    };

    await saveMeasurement(measurement);
    setFormData({
      weight: '', bodyFat: '', chest: '', waist: '', hips: '',
      leftBicep: '', rightBicep: '', leftThigh: '', rightThigh: '', notes: '',
    });
    setShowAddModal(false);
    loadData();
  };

  const handleSetGoal = async () => {
    if (!goalData.targetWeight) return;
    
    const latestWeight = measurements[0]?.weight || parseFloat(goalData.startWeight) || 0;
    
    await setWeightGoal({
      targetWeight: parseFloat(goalData.targetWeight),
      startWeight: parseFloat(goalData.startWeight) || latestWeight,
      startDate: Date.now(),
    });
    
    setGoalData({ targetWeight: '', startWeight: '' });
    setShowGoalModal(false);
    loadData();
  };

  const handleDeleteEntry = async (id: string) => {
    await deleteMeasurement(id);
    loadData();
  };

  const latestMeasurement = measurements[0];

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/(tabs)/profile')} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>Body Measurements</Text>
        <TouchableOpacity onPress={() => setShowAddModal(true)} style={styles.addButton}>
          <Ionicons name="add" size={24} color="#3B82F6" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Current Stats */}
        <View style={styles.currentStats}>
          <View style={styles.mainStat}>
            <Text style={styles.mainStatValue}>
              {latestMeasurement?.weight || '--'} 
              <Text style={styles.mainStatUnit}> {weightUnit}</Text>
            </Text>
            <Text style={styles.mainStatLabel}>Current Weight</Text>
          </View>
          
          {goalProgress && (
            <View style={styles.goalProgress}>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill, 
                    { width: `${Math.min(100, goalProgress.progressPercent)}%` }
                  ]} 
                />
              </View>
              <Text style={styles.goalText}>
                {goalProgress.remaining.toFixed(1)} {weightUnit} to goal ({goal?.targetWeight} {weightUnit})
              </Text>
            </View>
          )}
          
          {!goal && (
            <TouchableOpacity 
              style={styles.setGoalButton}
              onPress={() => setShowGoalModal(true)}
            >
              <Ionicons name="flag" size={16} color="#3B82F6" />
              <Text style={styles.setGoalText}>Set Weight Goal</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Quick Stats */}
        {latestMeasurement && (
          <View style={styles.quickStats}>
            {latestMeasurement.bodyFat !== undefined && (
              <View style={styles.quickStat}>
                <Text style={styles.quickStatValue}>{latestMeasurement.bodyFat}%</Text>
                <Text style={styles.quickStatLabel}>Body Fat</Text>
              </View>
            )}
            {latestMeasurement.chest !== undefined && (
              <View style={styles.quickStat}>
                <Text style={styles.quickStatValue}>{latestMeasurement.chest}"</Text>
                <Text style={styles.quickStatLabel}>Chest</Text>
              </View>
            )}
            {latestMeasurement.waist !== undefined && (
              <View style={styles.quickStat}>
                <Text style={styles.quickStatValue}>{latestMeasurement.waist}"</Text>
                <Text style={styles.quickStatLabel}>Waist</Text>
              </View>
            )}
          </View>
        )}

        {/* Time Range Selector */}
        <View style={styles.timeRangeContainer}>
          {timeRanges.map((range) => (
            <TouchableOpacity
              key={range}
              style={[
                styles.timeRangeButton,
                timeRange === range && styles.timeRangeButtonActive,
              ]}
              onPress={() => setTimeRange(range)}
            >
              <Text
                style={[
                  styles.timeRangeText,
                  timeRange === range && styles.timeRangeTextActive,
                ]}
              >
                {range}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Weight Chart */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Weight Progress</Text>
          <WeightChart 
            data={filteredWeightHistory} 
            goal={goal?.targetWeight}
            weightUnit={weightUnit}
          />
        </View>

        {/* Measurement History */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>History</Text>
          {measurements.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="body-outline" size={48} color="#D1D5DB" />
              <Text style={styles.emptyText}>No measurements logged yet</Text>
              <TouchableOpacity 
                style={styles.emptyButton}
                onPress={() => setShowAddModal(true)}
              >
                <Text style={styles.emptyButtonText}>Add First Measurement</Text>
              </TouchableOpacity>
            </View>
          ) : (
            measurements.slice(0, 10).map((entry) => (
              <TouchableOpacity
                key={entry.id}
                style={styles.historyCard}
                onPress={() => setExpandedEntry(
                  expandedEntry === entry.id ? null : entry.id
                )}
                activeOpacity={0.7}
              >
                <View style={styles.historyHeader}>
                  <View>
                    <Text style={styles.historyDate}>{formatDateLong(entry.date)}</Text>
                    {entry.weight !== undefined && (
                      <Text style={styles.historyWeight}>{entry.weight} {weightUnit}</Text>
                    )}
                  </View>
                  <Ionicons 
                    name={expandedEntry === entry.id ? 'chevron-up' : 'chevron-down'} 
                    size={20} 
                    color="#9CA3AF" 
                  />
                </View>
                
                {expandedEntry === entry.id && (
                  <View style={styles.expandedContent}>
                    {entry.bodyFat !== undefined && (
                      <View style={styles.measurementRow}>
                        <Text style={styles.measurementLabel}>Body Fat</Text>
                        <Text style={styles.measurementValue}>{entry.bodyFat}%</Text>
                      </View>
                    )}
                    {entry.chest !== undefined && (
                      <View style={styles.measurementRow}>
                        <Text style={styles.measurementLabel}>Chest</Text>
                        <Text style={styles.measurementValue}>{entry.chest}"</Text>
                      </View>
                    )}
                    {entry.waist !== undefined && (
                      <View style={styles.measurementRow}>
                        <Text style={styles.measurementLabel}>Waist</Text>
                        <Text style={styles.measurementValue}>{entry.waist}"</Text>
                      </View>
                    )}
                    {entry.hips !== undefined && (
                      <View style={styles.measurementRow}>
                        <Text style={styles.measurementLabel}>Hips</Text>
                        <Text style={styles.measurementValue}>{entry.hips}"</Text>
                      </View>
                    )}
                    {entry.leftBicep !== undefined && (
                      <View style={styles.measurementRow}>
                        <Text style={styles.measurementLabel}>Left Bicep</Text>
                        <Text style={styles.measurementValue}>{entry.leftBicep}"</Text>
                      </View>
                    )}
                    {entry.rightBicep !== undefined && (
                      <View style={styles.measurementRow}>
                        <Text style={styles.measurementLabel}>Right Bicep</Text>
                        <Text style={styles.measurementValue}>{entry.rightBicep}"</Text>
                      </View>
                    )}
                    {entry.notes && (
                      <View style={styles.notesRow}>
                        <Text style={styles.notesLabel}>Notes:</Text>
                        <Text style={styles.notesText}>{entry.notes}</Text>
                      </View>
                    )}
                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => handleDeleteEntry(entry.id)}
                    >
                      <Ionicons name="trash-outline" size={16} color="#EF4444" />
                      <Text style={styles.deleteButtonText}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </TouchableOpacity>
            ))
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Add Measurement Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Log Measurements</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.formScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.formSection}>
                <Text style={styles.formSectionTitle}>Body Composition</Text>
                <View style={styles.formRow}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Weight ({weightUnit})</Text>
                    <TextInput
                      style={styles.input}
                      value={formData.weight}
                      onChangeText={(v) => setFormData({...formData, weight: v})}
                      keyboardType="decimal-pad"
                      placeholder={weightUnit === 'lbs' ? '165' : '75'}
                    />
                  </View>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Body Fat (%)</Text>
                    <TextInput
                      style={styles.input}
                      value={formData.bodyFat}
                      onChangeText={(v) => setFormData({...formData, bodyFat: v})}
                      keyboardType="decimal-pad"
                      placeholder="15"
                    />
                  </View>
                </View>
              </View>

              <View style={styles.formSection}>
                <Text style={styles.formSectionTitle}>Measurements (inches)</Text>
                <View style={styles.formRow}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Chest</Text>
                    <TextInput
                      style={styles.input}
                      value={formData.chest}
                      onChangeText={(v) => setFormData({...formData, chest: v})}
                      keyboardType="decimal-pad"
                      placeholder="40"
                    />
                  </View>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Waist</Text>
                    <TextInput
                      style={styles.input}
                      value={formData.waist}
                      onChangeText={(v) => setFormData({...formData, waist: v})}
                      keyboardType="decimal-pad"
                      placeholder="32"
                    />
                  </View>
                </View>
                <View style={styles.formRow}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Hips</Text>
                    <TextInput
                      style={styles.input}
                      value={formData.hips}
                      onChangeText={(v) => setFormData({...formData, hips: v})}
                      keyboardType="decimal-pad"
                      placeholder="38"
                    />
                  </View>
                </View>
                <View style={styles.formRow}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Left Bicep</Text>
                    <TextInput
                      style={styles.input}
                      value={formData.leftBicep}
                      onChangeText={(v) => setFormData({...formData, leftBicep: v})}
                      keyboardType="decimal-pad"
                      placeholder="14"
                    />
                  </View>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Right Bicep</Text>
                    <TextInput
                      style={styles.input}
                      value={formData.rightBicep}
                      onChangeText={(v) => setFormData({...formData, rightBicep: v})}
                      keyboardType="decimal-pad"
                      placeholder="14"
                    />
                  </View>
                </View>
                <View style={styles.formRow}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Left Thigh</Text>
                    <TextInput
                      style={styles.input}
                      value={formData.leftThigh}
                      onChangeText={(v) => setFormData({...formData, leftThigh: v})}
                      keyboardType="decimal-pad"
                      placeholder="22"
                    />
                  </View>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Right Thigh</Text>
                    <TextInput
                      style={styles.input}
                      value={formData.rightThigh}
                      onChangeText={(v) => setFormData({...formData, rightThigh: v})}
                      keyboardType="decimal-pad"
                      placeholder="22"
                    />
                  </View>
                </View>
              </View>

              <View style={styles.formSection}>
                <Text style={styles.formSectionTitle}>Notes</Text>
                <TextInput
                  style={[styles.input, styles.notesInput]}
                  value={formData.notes}
                  onChangeText={(v) => setFormData({...formData, notes: v})}
                  placeholder="Any notes..."
                  multiline
                  numberOfLines={3}
                />
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSaveMeasurement}
            >
              <Text style={styles.saveButtonText}>Save Measurements</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Set Goal Modal */}
      <Modal
        visible={showGoalModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowGoalModal(false)}
      >
        <View style={styles.goalModalOverlay}>
          <View style={styles.goalModalContent}>
            <Text style={styles.goalModalTitle}>Set Weight Goal</Text>
            
            <View style={styles.goalInputGroup}>
              <Text style={styles.inputLabel}>Current Weight ({weightUnit})</Text>
              <TextInput
                style={styles.input}
                value={goalData.startWeight || (latestMeasurement?.weight?.toString() || '')}
                onChangeText={(v) => setGoalData({...goalData, startWeight: v})}
                keyboardType="decimal-pad"
                placeholder={latestMeasurement?.weight?.toString() || (weightUnit === 'lbs' ? '165' : '75')}
              />
            </View>
            
            <View style={styles.goalInputGroup}>
              <Text style={styles.inputLabel}>Target Weight ({weightUnit})</Text>
              <TextInput
                style={styles.input}
                value={goalData.targetWeight}
                onChangeText={(v) => setGoalData({...goalData, targetWeight: v})}
                keyboardType="decimal-pad"
                placeholder={weightUnit === 'lbs' ? '155' : '70'}
              />
            </View>

            <View style={styles.goalButtons}>
              <TouchableOpacity
                style={styles.goalCancelButton}
                onPress={() => setShowGoalModal(false)}
              >
                <Text style={styles.goalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.goalSaveButton, !goalData.targetWeight && styles.goalSaveDisabled]}
                onPress={handleSetGoal}
                disabled={!goalData.targetWeight}
              >
                <Text style={styles.goalSaveText}>Set Goal</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
    marginLeft: -8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  addButton: {
    padding: 8,
    marginRight: -8,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  currentStats: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  mainStat: {
    alignItems: 'center',
  },
  mainStatValue: {
    fontSize: 48,
    fontWeight: '700',
    color: '#1F2937',
  },
  mainStatUnit: {
    fontSize: 24,
    fontWeight: '400',
    color: '#6B7280',
  },
  mainStatLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  goalProgress: {
    width: '100%',
    marginTop: 16,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 4,
  },
  goalText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
  },
  setGoalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    gap: 6,
  },
  setGoalText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#3B82F6',
  },
  quickStats: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  quickStat: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  quickStatValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },
  quickStatLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  timeRangeContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  timeRangeButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  timeRangeButtonActive: {
    backgroundColor: '#3B82F6',
  },
  timeRangeText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  timeRangeTextActive: {
    color: '#FFFFFF',
  },
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 12,
  },
  emptyButton: {
    marginTop: 16,
    backgroundColor: '#3B82F6',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyDate: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  historyWeight: {
    fontSize: 20,
    fontWeight: '700',
    color: '#3B82F6',
    marginTop: 4,
  },
  expandedContent: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  measurementRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  measurementLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  measurementValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  notesRow: {
    paddingVertical: 8,
  },
  notesLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  notesText: {
    fontSize: 14,
    color: '#1F2937',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    paddingVertical: 8,
    gap: 6,
  },
  deleteButtonText: {
    fontSize: 14,
    color: '#EF4444',
    fontWeight: '500',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  formScroll: {
    padding: 16,
    maxHeight: 400,
  },
  formSection: {
    marginBottom: 20,
  },
  formSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 12,
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  inputGroup: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  notesInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: '#3B82F6',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  // Goal modal styles
  goalModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  goalModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 340,
  },
  goalModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 20,
  },
  goalInputGroup: {
    marginBottom: 16,
  },
  goalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  goalCancelButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  goalCancelText: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  goalSaveButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
  },
  goalSaveDisabled: {
    backgroundColor: '#93C5FD',
  },
  goalSaveText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
