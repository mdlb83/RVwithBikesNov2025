import React, { useCallback, useMemo, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, BackHandler } from 'react-native';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { Ionicons } from '@expo/vector-icons';
import { CampgroundEntry } from '../types';
import { HtmlRenderer } from './HtmlRenderer';

interface CampgroundDetailsDrawerProps {
  campground: CampgroundEntry | null;
  onClose: () => void;
  snapPoints?: string[];
}

export const CampgroundDetailsDrawer: React.FC<CampgroundDetailsDrawerProps> = ({
  campground,
  onClose,
  snapPoints = ['10%', '50%', '90%'],
}) => {
  const bottomSheetRef = useRef<BottomSheet>(null);

  // Handle Android back button
  useEffect(() => {
    if (Platform.OS === 'android') {
      const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
        if (campground && bottomSheetRef.current) {
          bottomSheetRef.current.close();
          return true;
        }
        return false;
      });

      return () => backHandler.remove();
    }
  }, [campground]);

  // Open/close drawer based on campground prop
  useEffect(() => {
    if (campground) {
      bottomSheetRef.current?.snapToIndex(1); // Snap to 50%
    } else {
      bottomSheetRef.current?.close();
    }
  }, [campground]);

  const handleSheetChanges = useCallback((index: number) => {
    if (index === -1) {
      onClose();
    }
  }, [onClose]);

  const handleClose = useCallback(() => {
    bottomSheetRef.current?.close();
  }, []);

  if (!campground) {
    return null;
  }

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={-1}
      snapPoints={snapPoints}
      onChange={handleSheetChanges}
      enablePanDownToClose
      backgroundStyle={styles.bottomSheet}
      handleIndicatorStyle={styles.indicator}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
          <Ionicons name="close" size={24} color="#000" />
        </TouchableOpacity>
      </View>
      
      <BottomSheetScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <Text style={styles.title}>{campground.campground.name}</Text>
        <Text style={styles.subtitle}>{campground.campground.type}</Text>
        
        <View style={styles.locationRow}>
          <Ionicons name="location" size={16} color="#666" />
          <Text style={styles.locationText}>
            {campground.city}, {campground.state}
          </Text>
        </View>

        <View style={styles.badgeContainer}>
          <View style={[styles.badge, campground.hookup_type === 'full' ? styles.badgeFull : styles.badgePartial]}>
            <Text style={styles.badgeText}>
              {campground.hookup_type === 'full' ? 'Full Hookups' : 'Partial Hookups'}
            </Text>
          </View>
        </View>

        {campground.contributor && (
          <View style={styles.contributorBadge}>
            <Ionicons name="people" size={16} color="#007AFF" />
            <Text style={styles.contributorText}>
              Submitted by {campground.contributor.name}
              {campground.contributor.location && ` from ${campground.contributor.location}`}
            </Text>
          </View>
        )}

        {campground.exception && (
          <View style={styles.exceptionContainer}>
            <Ionicons name="information-circle" size={16} color="#FF9800" />
            <Text style={styles.exceptionText}>{campground.exception}</Text>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <HtmlRenderer html={campground.campground.info || ''} />
        </View>

        {campground.campground.notes && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <Text style={styles.notesText}>{campground.campground.notes}</Text>
          </View>
        )}

        {campground.trails.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Bike Trails</Text>
            {campground.trails.map((trail, index) => (
              <View key={index} style={styles.trailContainer}>
                {trail.name && <Text style={styles.trailName}>{trail.name}</Text>}
                <View style={styles.trailInfo}>
                  {trail.distance && (
                    <Text style={styles.trailDetail}>Distance: {trail.distance}</Text>
                  )}
                  {trail.surface && (
                    <Text style={styles.trailDetail}>Surface: {trail.surface}</Text>
                  )}
                </View>
                <HtmlRenderer html={trail.description || ''} baseStyle={styles.trailDescription} />
              </View>
            ))}
          </View>
        )}

        {campground.blog_post && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Related Blog Post</Text>
            <HtmlRenderer html={campground.blog_post} />
          </View>
        )}
      </BottomSheetScrollView>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  bottomSheet: {
    backgroundColor: '#fff',
  },
  indicator: {
    backgroundColor: '#ccc',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
    color: '#000',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 12,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  locationText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  badgeContainer: {
    marginBottom: 12,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  badgeFull: {
    backgroundColor: '#4CAF50',
  },
  badgePartial: {
    backgroundColor: '#FF9800',
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  contributorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    padding: 8,
    borderRadius: 6,
    marginBottom: 12,
  },
  contributorText: {
    fontSize: 12,
    color: '#007AFF',
    marginLeft: 6,
  },
  exceptionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    padding: 8,
    borderRadius: 6,
    marginBottom: 12,
  },
  exceptionText: {
    fontSize: 12,
    color: '#FF9800',
    marginLeft: 6,
  },
  section: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    color: '#000',
  },
  notesText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#333',
  },
  trailContainer: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  trailName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    color: '#000',
  },
  trailInfo: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 8,
  },
  trailDetail: {
    fontSize: 12,
    color: '#666',
  },
  trailDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: '#333',
  },
});

