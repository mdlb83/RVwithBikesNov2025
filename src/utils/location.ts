import * as Location from 'expo-location';
import { UserLocation, MapRegion } from '../types';

const DEFAULT_REGION: MapRegion = {
  latitude: 39.8283, // USA geographic center
  longitude: -98.5795,
  latitudeDelta: 50,
  longitudeDelta: 50,
};

export async function requestLocationPermission(): Promise<boolean> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Error requesting location permission:', error);
    return false;
  }
}

export async function getCurrentLocation(): Promise<UserLocation | null> {
  try {
    const hasPermission = await requestLocationPermission();
    
    if (!hasPermission) {
      console.warn('Location permission denied');
      return null;
    }

    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
    };
  } catch (error) {
    console.error('Error getting current location:', error);
    return null;
  }
}

export function getDefaultMapRegion(): MapRegion {
  return DEFAULT_REGION;
}

export function createMapRegion(
  latitude: number,
  longitude: number,
  zoom: number = 14
): MapRegion {
  // Calculate delta based on zoom level
  // Lower zoom = larger area (bigger deltas)
  const baseDelta = 180 / Math.pow(2, zoom);
  
  return {
    latitude,
    longitude,
    latitudeDelta: baseDelta,
    longitudeDelta: baseDelta,
  };
}

