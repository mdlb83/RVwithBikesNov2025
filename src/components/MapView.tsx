import React, { useMemo, useRef, useEffect } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import RNMapView, { Region, PROVIDER_GOOGLE } from 'react-native-maps';
import { CampgroundEntry } from '../types';
import { CampgroundMarker } from './CampgroundMarker';
import { createClusterIndex, getClusters } from '../utils/markerClustering';

interface MapViewProps {
  campgrounds: CampgroundEntry[];
  selectedCampground: CampgroundEntry | null;
  onMarkerPress: (campground: CampgroundEntry) => void;
  initialRegion?: Region;
  onRegionChangeComplete?: (region: Region) => void;
}

export const MapView: React.FC<MapViewProps> = ({
  campgrounds,
  selectedCampground,
  onMarkerPress,
  initialRegion,
  onRegionChangeComplete,
}) => {
  const mapRef = useRef<RNMapView>(null);
  const [currentRegion, setCurrentRegion] = React.useState<Region | undefined>(initialRegion || undefined);
  const [zoom, setZoom] = React.useState(initialRegion?.latitudeDelta ? Math.log2(180 / initialRegion.latitudeDelta) : 4);

  // Create cluster index
  const clusterIndex = useMemo(() => {
    if (campgrounds.length === 0) return null;
    return createClusterIndex(campgrounds);
  }, [campgrounds]);

  // Initialize currentRegion from initialRegion
  useEffect(() => {
    if (initialRegion) {
      setCurrentRegion(initialRegion);
      setZoom(initialRegion.latitudeDelta ? Math.log2(180 / initialRegion.latitudeDelta) : 4);
    }
  }, [initialRegion]);

  // Get clusters or markers for current view
  const displayItems = useMemo(() => {
    console.log('[MapView] displayItems - campgrounds:', campgrounds.length, 'clusterIndex:', !!clusterIndex, 'currentRegion:', !!currentRegion);
    
    // Always show all markers initially, use clustering only when we have a valid region and zoom level
    if (!clusterIndex || !currentRegion || campgrounds.length === 0) {
      // If no clustering or no region yet, show all markers
      const items = campgrounds
        .filter((c) => c.latitude !== undefined && c.longitude !== undefined)
        .map((c) => ({
          type: 'marker' as const,
          id: `${c.city}-${c.state}-${c.campground.name}`,
          latitude: c.latitude!,
          longitude: c.longitude!,
          properties: { campground: c },
        }));
      console.log('[MapView] Showing all markers:', items.length);
      return items;
    }

    const bounds: [number, number, number, number] = [
      currentRegion.longitude - currentRegion.longitudeDelta / 2, // minLng
      currentRegion.latitude - currentRegion.latitudeDelta / 2,   // minLat
      currentRegion.longitude + currentRegion.longitudeDelta / 2, // maxLng
      currentRegion.latitude + currentRegion.latitudeDelta / 2,  // maxLat
    ];

    const clusters = getClusters(clusterIndex, bounds, zoom);
    console.log('[MapView] Clusters/markers in view:', clusters.length);
    return clusters;
  }, [clusterIndex, currentRegion, zoom, campgrounds]);

  const handleRegionChangeComplete = (region: Region) => {
    setCurrentRegion(region);
    setZoom(Math.log2(180 / region.latitudeDelta));
    onRegionChangeComplete?.(region);
  };

  // Animate to selected campground
  useEffect(() => {
    if (selectedCampground && selectedCampground.latitude && selectedCampground.longitude) {
      mapRef.current?.animateToRegion(
        {
          latitude: selectedCampground.latitude,
          longitude: selectedCampground.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        },
        500
      );
    }
  }, [selectedCampground]);

  if (!initialRegion) {
    return (
      <View style={styles.container}>
        <Text>Loading map...</Text>
      </View>
    );
  }

  return (
    <RNMapView
      ref={mapRef}
      provider={PROVIDER_GOOGLE}
      style={styles.map}
      initialRegion={initialRegion}
      onRegionChangeComplete={handleRegionChangeComplete}
      showsUserLocation={true}
      showsMyLocationButton={false}
      showsCompass={true}
      toolbarEnabled={false}
    >
      {displayItems.length > 0 ? (
        displayItems.map((item) => {
          if (item.type === 'cluster' && item.properties.cluster) {
          // Render cluster marker
          return (
            <RNMapView.Marker
              key={item.id}
              coordinate={{
                latitude: item.latitude,
                longitude: item.longitude,
              }}
              onPress={() => {
                // Zoom in when cluster is pressed
                if (mapRef.current && currentRegion) {
                  mapRef.current.animateToRegion(
                    {
                      latitude: item.latitude,
                      longitude: item.longitude,
                      latitudeDelta: currentRegion.latitudeDelta / 2,
                      longitudeDelta: currentRegion.longitudeDelta / 2,
                    },
                    300
                  );
                }
              }}
            >
              <View style={styles.clusterMarker}>
                <Text style={styles.clusterText}>{item.properties.point_count}</Text>
              </View>
            </RNMapView.Marker>
          );
        }

        const campground = item.properties.campground;
        if (!campground || !campground.latitude || !campground.longitude) return null;

        return (
          <CampgroundMarker
            key={item.id}
            campground={campground}
            isSelected={selectedCampground?.city === campground.city && selectedCampground?.state === campground.state}
            onPress={onMarkerPress}
          />
        );
        })
      ) : (
        <RNMapView.Marker
          coordinate={initialRegion}
          title="No markers"
          description="No campgrounds to display"
        />
      )}
    </RNMapView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  map: {
    flex: 1,
  },
  clusterMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  clusterText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
});

