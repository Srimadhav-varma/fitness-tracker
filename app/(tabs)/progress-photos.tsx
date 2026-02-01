import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Image,
  Modal,
  Dimensions,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import {
  getProgressPhotos,
  saveProgressPhoto,
  deleteProgressPhoto,
  getPhotosByType,
  ProgressPhoto,
} from '@/database/bodyMeasurementService';

const { width: screenWidth } = Dimensions.get('window');
const PHOTO_SIZE = (screenWidth - 48) / 3;

type PhotoType = 'front' | 'side' | 'back';
type ViewMode = 'grid' | 'compare';

function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function ProgressPhotosScreen() {
  const router = useRouter();
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [selectedType, setSelectedType] = useState<PhotoType | 'all'>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedPhotoType, setSelectedPhotoType] = useState<PhotoType>('front');
  const [comparePhotos, setComparePhotos] = useState<[ProgressPhoto | null, ProgressPhoto | null]>([null, null]);
  const [viewingPhoto, setViewingPhoto] = useState<ProgressPhoto | null>(null);

  const photoTypes: (PhotoType | 'all')[] = ['all', 'front', 'side', 'back'];

  useFocusEffect(
    useCallback(() => {
      loadPhotos();
    }, [])
  );

  async function loadPhotos() {
    const data = await getProgressPhotos();
    setPhotos(data);
  }

  const filteredPhotos = selectedType === 'all' 
    ? photos 
    : photos.filter(p => p.type === selectedType);

  const handleTakePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      if (Platform.OS === 'web') {
        window.alert('Camera permission is required to take photos');
      } else {
        Alert.alert('Permission Required', 'Camera permission is required to take photos');
      }
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      await saveProgressPhoto({
        date: Date.now(),
        uri: result.assets[0].uri,
        type: selectedPhotoType,
      });
      setShowAddModal(false);
      loadPhotos();
    }
  };

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      if (Platform.OS === 'web') {
        window.alert('Gallery permission is required to select photos');
      } else {
        Alert.alert('Permission Required', 'Gallery permission is required to select photos');
      }
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      await saveProgressPhoto({
        date: Date.now(),
        uri: result.assets[0].uri,
        type: selectedPhotoType,
      });
      setShowAddModal(false);
      loadPhotos();
    }
  };

  const handleDeletePhoto = async (id: string) => {
    const doDelete = async () => {
      await deleteProgressPhoto(id);
      setViewingPhoto(null);
      loadPhotos();
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Delete this photo?')) {
        doDelete();
      }
    } else {
      Alert.alert('Delete Photo', 'Are you sure you want to delete this photo?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: doDelete },
      ]);
    }
  };

  const handleSelectForCompare = (photo: ProgressPhoto, slot: 0 | 1) => {
    const newCompare = [...comparePhotos] as [ProgressPhoto | null, ProgressPhoto | null];
    newCompare[slot] = photo;
    setComparePhotos(newCompare);
  };

  const getPhotosByTypeForCompare = (type: PhotoType) => {
    return photos.filter(p => p.type === type).sort((a, b) => b.date - a.date);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/(tabs)/profile')} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>Progress Photos</Text>
        <TouchableOpacity onPress={() => setShowAddModal(true)} style={styles.addButton}>
          <Ionicons name="camera" size={24} color="#3B82F6" />
        </TouchableOpacity>
      </View>

      {/* View Mode Toggle */}
      <View style={styles.viewModeContainer}>
        <TouchableOpacity
          style={[styles.viewModeButton, viewMode === 'grid' && styles.viewModeActive]}
          onPress={() => setViewMode('grid')}
        >
          <Ionicons name="grid" size={20} color={viewMode === 'grid' ? '#FFFFFF' : '#6B7280'} />
          <Text style={[styles.viewModeText, viewMode === 'grid' && styles.viewModeTextActive]}>
            Gallery
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.viewModeButton, viewMode === 'compare' && styles.viewModeActive]}
          onPress={() => setViewMode('compare')}
        >
          <Ionicons name="git-compare" size={20} color={viewMode === 'compare' ? '#FFFFFF' : '#6B7280'} />
          <Text style={[styles.viewModeText, viewMode === 'compare' && styles.viewModeTextActive]}>
            Compare
          </Text>
        </TouchableOpacity>
      </View>

      {viewMode === 'grid' ? (
        <>
          {/* Type Filter */}
          <View style={styles.typeFilter}>
            {photoTypes.map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.typeButton,
                  selectedType === type && styles.typeButtonActive,
                ]}
                onPress={() => setSelectedType(type)}
              >
                <Text
                  style={[
                    styles.typeText,
                    selectedType === type && styles.typeTextActive,
                  ]}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Photo Grid */}
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {filteredPhotos.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="images-outline" size={64} color="#D1D5DB" />
                <Text style={styles.emptyTitle}>No Progress Photos</Text>
                <Text style={styles.emptyText}>
                  Take photos regularly to track your transformation
                </Text>
                <TouchableOpacity
                  style={styles.emptyButton}
                  onPress={() => setShowAddModal(true)}
                >
                  <Ionicons name="camera" size={20} color="#FFFFFF" />
                  <Text style={styles.emptyButtonText}>Add First Photo</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.photoGrid}>
                {filteredPhotos.map((photo) => (
                  <TouchableOpacity
                    key={photo.id}
                    style={styles.photoItem}
                    onPress={() => setViewingPhoto(photo)}
                  >
                    <Image source={{ uri: photo.uri }} style={styles.photoImage} />
                    <View style={styles.photoOverlay}>
                      <Text style={styles.photoDate}>{formatDate(photo.date)}</Text>
                      <View style={styles.photoTypeBadge}>
                        <Text style={styles.photoTypeText}>{photo.type}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            <View style={{ height: 100 }} />
          </ScrollView>
        </>
      ) : (
        /* Compare View */
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.compareInstructions}>
            Select two photos of the same type to compare your progress
          </Text>

          {/* Compare Type Selector */}
          <View style={styles.compareTypeSelector}>
            {(['front', 'side', 'back'] as PhotoType[]).map((type) => {
              const typePhotos = getPhotosByTypeForCompare(type);
              return (
                <View key={type} style={styles.compareTypeSection}>
                  <Text style={styles.compareTypeTitle}>
                    {type.charAt(0).toUpperCase() + type.slice(1)} ({typePhotos.length})
                  </Text>
                  
                  {typePhotos.length >= 2 ? (
                    <View style={styles.compareSlots}>
                      {/* Before slot */}
                      <View style={styles.compareSlot}>
                        <Text style={styles.slotLabel}>Before</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                          {typePhotos.slice().reverse().map((photo) => (
                            <TouchableOpacity
                              key={photo.id}
                              style={[
                                styles.compareThumb,
                                comparePhotos[0]?.id === photo.id && styles.compareThumbSelected,
                              ]}
                              onPress={() => handleSelectForCompare(photo, 0)}
                            >
                              <Image source={{ uri: photo.uri }} style={styles.thumbImage} />
                              <Text style={styles.thumbDate}>{formatDate(photo.date)}</Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      </View>

                      {/* After slot */}
                      <View style={styles.compareSlot}>
                        <Text style={styles.slotLabel}>After</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                          {typePhotos.map((photo) => (
                            <TouchableOpacity
                              key={photo.id}
                              style={[
                                styles.compareThumb,
                                comparePhotos[1]?.id === photo.id && styles.compareThumbSelected,
                              ]}
                              onPress={() => handleSelectForCompare(photo, 1)}
                            >
                              <Image source={{ uri: photo.uri }} style={styles.thumbImage} />
                              <Text style={styles.thumbDate}>{formatDate(photo.date)}</Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      </View>
                    </View>
                  ) : (
                    <Text style={styles.notEnoughPhotos}>
                      Need at least 2 {type} photos to compare
                    </Text>
                  )}
                </View>
              );
            })}
          </View>

          {/* Comparison Display */}
          {comparePhotos[0] && comparePhotos[1] && (
            <View style={styles.comparisonDisplay}>
              <Text style={styles.comparisonTitle}>Comparison</Text>
              <View style={styles.comparisonImages}>
                <View style={styles.comparisonImage}>
                  <Image source={{ uri: comparePhotos[0].uri }} style={styles.compareImage} />
                  <Text style={styles.compareImageLabel}>
                    {formatDate(comparePhotos[0].date)}
                  </Text>
                </View>
                <View style={styles.comparisonImage}>
                  <Image source={{ uri: comparePhotos[1].uri }} style={styles.compareImage} />
                  <Text style={styles.compareImageLabel}>
                    {formatDate(comparePhotos[1].date)}
                  </Text>
                </View>
              </View>
              <Text style={styles.comparisonDays}>
                {Math.round((comparePhotos[1].date - comparePhotos[0].date) / (24 * 60 * 60 * 1000))} days apart
              </Text>
            </View>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>
      )}

      {/* Add Photo Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Progress Photo</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Photo Type</Text>
            <View style={styles.photoTypeSelector}>
              {(['front', 'side', 'back'] as PhotoType[]).map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.photoTypeOption,
                    selectedPhotoType === type && styles.photoTypeOptionActive,
                  ]}
                  onPress={() => setSelectedPhotoType(type)}
                >
                  <Text
                    style={[
                      styles.photoTypeOptionText,
                      selectedPhotoType === type && styles.photoTypeOptionTextActive,
                    ]}
                  >
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.photoOptions}>
              <TouchableOpacity style={styles.photoOption} onPress={handleTakePhoto}>
                <View style={styles.photoOptionIcon}>
                  <Ionicons name="camera" size={32} color="#3B82F6" />
                </View>
                <Text style={styles.photoOptionText}>Take Photo</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.photoOption} onPress={handlePickImage}>
                <View style={styles.photoOptionIcon}>
                  <Ionicons name="images" size={32} color="#8B5CF6" />
                </View>
                <Text style={styles.photoOptionText}>Choose from Gallery</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.tips}>
              <Text style={styles.tipsTitle}>📸 Tips for better progress photos:</Text>
              <Text style={styles.tipText}>• Use the same lighting and location</Text>
              <Text style={styles.tipText}>• Take photos at the same time of day</Text>
              <Text style={styles.tipText}>• Wear similar clothing</Text>
              <Text style={styles.tipText}>• Keep the same distance from camera</Text>
            </View>
          </View>
        </View>
      </Modal>

      {/* View Photo Modal */}
      <Modal
        visible={viewingPhoto !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setViewingPhoto(null)}
      >
        <View style={styles.viewPhotoOverlay}>
          <SafeAreaView style={styles.viewPhotoContainer}>
            <View style={styles.viewPhotoHeader}>
              <TouchableOpacity onPress={() => setViewingPhoto(null)}>
                <Ionicons name="close" size={28} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.viewPhotoDate}>
                {viewingPhoto && formatDate(viewingPhoto.date)}
              </Text>
              <TouchableOpacity onPress={() => viewingPhoto && handleDeletePhoto(viewingPhoto.id)}>
                <Ionicons name="trash-outline" size={24} color="#EF4444" />
              </TouchableOpacity>
            </View>
            {viewingPhoto && (
              <Image
                source={{ uri: viewingPhoto.uri }}
                style={styles.fullImage}
                resizeMode="contain"
              />
            )}
            {viewingPhoto && (
              <View style={styles.viewPhotoInfo}>
                <View style={styles.viewPhotoBadge}>
                  <Text style={styles.viewPhotoBadgeText}>
                    {viewingPhoto.type.toUpperCase()}
                  </Text>
                </View>
              </View>
            )}
          </SafeAreaView>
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
  viewModeContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
  },
  viewModeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    gap: 6,
  },
  viewModeActive: {
    backgroundColor: '#3B82F6',
  },
  viewModeText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  viewModeTextActive: {
    color: '#FFFFFF',
  },
  typeFilter: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 8,
  },
  typeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
  },
  typeButtonActive: {
    backgroundColor: '#3B82F6',
  },
  typeText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  typeTextActive: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 40,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3B82F6',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 24,
    gap: 8,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 16,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photoItem: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE * 1.33,
    borderRadius: 8,
    overflow: 'hidden',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  photoOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: 6,
  },
  photoDate: {
    fontSize: 10,
    color: '#FFFFFF',
  },
  photoTypeBadge: {
    position: 'absolute',
    top: -PHOTO_SIZE * 1.33 + 6,
    right: 6,
    backgroundColor: 'rgba(59, 130, 246, 0.9)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  photoTypeText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  // Compare view styles
  compareInstructions: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  compareTypeSelector: {
    gap: 20,
  },
  compareTypeSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
  },
  compareTypeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  compareSlots: {
    gap: 12,
  },
  compareSlot: {
    gap: 8,
  },
  slotLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
  },
  compareThumb: {
    width: 80,
    marginRight: 8,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  compareThumbSelected: {
    borderColor: '#3B82F6',
  },
  thumbImage: {
    width: 80,
    height: 100,
  },
  thumbDate: {
    fontSize: 10,
    color: '#6B7280',
    textAlign: 'center',
    paddingVertical: 4,
    backgroundColor: '#F3F4F6',
  },
  notEnoughPhotos: {
    fontSize: 14,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  comparisonDisplay: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginTop: 20,
  },
  comparisonTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 16,
  },
  comparisonImages: {
    flexDirection: 'row',
    gap: 12,
  },
  comparisonImage: {
    flex: 1,
  },
  compareImage: {
    width: '100%',
    aspectRatio: 3/4,
    borderRadius: 8,
  },
  compareImageLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
  },
  comparisonDays: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
    textAlign: 'center',
    marginTop: 16,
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
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 12,
  },
  photoTypeSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  photoTypeOption: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    alignItems: 'center',
  },
  photoTypeOptionActive: {
    backgroundColor: '#3B82F6',
  },
  photoTypeOptionText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  photoTypeOptionTextActive: {
    color: '#FFFFFF',
  },
  photoOptions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  photoOption: {
    flex: 1,
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
  },
  photoOptionIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  photoOptionText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    textAlign: 'center',
  },
  tips: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 16,
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#B45309',
    marginBottom: 8,
  },
  tipText: {
    fontSize: 13,
    color: '#92400E',
    marginBottom: 4,
  },
  // View photo modal
  viewPhotoOverlay: {
    flex: 1,
    backgroundColor: '#000000',
  },
  viewPhotoContainer: {
    flex: 1,
  },
  viewPhotoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  viewPhotoDate: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  fullImage: {
    flex: 1,
    width: '100%',
  },
  viewPhotoInfo: {
    padding: 16,
    alignItems: 'center',
  },
  viewPhotoBadge: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  viewPhotoBadgeText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
});
