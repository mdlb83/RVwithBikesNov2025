import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { CampgroundEntry, MapRegion } from '../types';
import { loadCampgrounds, getDefaultMapCenter } from '../utils/campgrounds';
import { getCurrentLocation, getDefaultMapRegion, createMapRegion } from '../utils/location';
import { MapView } from '../components/MapView';
import { SearchBar, HookupFilter } from '../components/SearchBar';
import { UserLocationButton } from '../components/UserLocationButton';
import { CampgroundDetailsDrawer } from '../components/CampgroundDetailsDrawer';
import { offsetOverlappingMarkers } from '../utils/markerClustering';

export const MapScreen: React.FC = () => {
  const [campgrounds, setCampgrounds] = useState<CampgroundEntry[]>([]);
  const [filteredCampgrounds, setFilteredCampgrounds] = useState<CampgroundEntry[]>([]);
  const [selectedCampground, setSelectedCampground] = useState<CampgroundEntry | null>(null);
  const [initialRegion, setInitialRegion] = useState<MapRegion | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [hookupFilter, setHookupFilter] = useState<HookupFilter>('all');

  // Load campgrounds on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        console.log('[MapScreen] Starting to load campgrounds...');
        const loadedCampgrounds = loadCampgrounds();
        console.log('[MapScreen] Loaded', loadedCampgrounds.length, 'campgrounds');
        
        console.log('[MapScreen] Processing overlapping markers...');
        const processedCampgrounds = offsetOverlappingMarkers(loadedCampgrounds);
        console.log('[MapScreen] Processed', processedCampgrounds.length, 'campgrounds');
        
        setCampgrounds(processedCampgrounds);
        setFilteredCampgrounds(processedCampgrounds);

        console.log('[MapScreen] Getting user location...');
        // Get initial map region
        const userLocation = await getCurrentLocation();
        if (userLocation) {
          console.log('[MapScreen] Using user location:', userLocation);
          setInitialRegion(createMapRegion(userLocation.latitude, userLocation.longitude, 6));
        } else {
          console.log('[MapScreen] Using default region');
          const defaultCenter = getDefaultMapCenter(processedCampgrounds);
          setInitialRegion(getDefaultMapRegion());
        }
        console.log('[MapScreen] Load complete');
      } catch (error) {
        console.error('[MapScreen] Error loading campgrounds:', error);
        console.error('[MapScreen] Error stack:', error instanceof Error ? error.stack : 'No stack');
        // Set a default region even if loading fails
        setInitialRegion(getDefaultMapRegion());
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Filter campgrounds based on search and hookup filter
  useEffect(() => {
    let filtered = [...campgrounds];

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter((campground) => {
        const nameMatch = campground.campground.name.toLowerCase().includes(query);
        const cityMatch = campground.city.toLowerCase().includes(query);
        const stateMatch = campground.state.toLowerCase().includes(query);
        return nameMatch || cityMatch || stateMatch;
      });
    }

    // Apply hookup filter
    if (hookupFilter !== 'all') {
      filtered = filtered.filter((campground) => campground.hookup_type === hookupFilter);
    }

    setFilteredCampgrounds(filtered);
  }, [campgrounds, searchQuery, hookupFilter]);

  const handleMarkerPress = useCallback((campground: CampgroundEntry) => {
    setSelectedCampground(campground);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setSelectedCampground(null);
  }, []);

  const handleCenterToLocation = useCallback(async () => {
    const location = await getCurrentLocation();
    if (location) {
      setInitialRegion(createMapRegion(location.latitude, location.longitude, 14));
    }
  }, []);

  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  const handleFilterChange = useCallback((filter: HookupFilter) => {
    setHookupFilter(filter);
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading campgrounds...</Text>
      </View>
    );
  }

  if (!initialRegion) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Initializing map...</Text>
      </View>
    );
  }

  if (campgrounds.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>No campgrounds loaded</Text>
        <Text style={styles.loadingText}>Please check console for errors</Text>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={styles.mapContainer}>
        <MapView
          campgrounds={filteredCampgrounds}
          selectedCampground={selectedCampground}
          onMarkerPress={handleMarkerPress}
          initialRegion={initialRegion}
        />
        <SearchBar
          onSearchChange={handleSearchChange}
          onFilterChange={handleFilterChange}
          currentFilter={hookupFilter}
          resultCount={filteredCampgrounds.length}
          totalCount={campgrounds.length}
        />
        <UserLocationButton onPress={handleCenterToLocation} />
      </View>
      <CampgroundDetailsDrawer
        campground={selectedCampground}
        onClose={handleCloseDrawer}
      />
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  mapContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  errorText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#d32f2f',
    marginBottom: 8,
  },
});

