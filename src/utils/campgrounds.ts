import { CampgroundEntry, CampgroundDatabase } from '../types';

// Use require instead of import for large JSON files to avoid bundling issues
const campgroundData: CampgroundDatabase = require('../../data/campgrounds.json');

const USA_BOUNDS = {
  minLat: 24,
  maxLat: 50,
  minLng: -125,
  maxLng: -66,
};

function isValidCoordinate(lat: number | undefined, lng: number | undefined): boolean {
  if (lat === undefined || lng === undefined) {
    return false;
  }
  return (
    lat >= USA_BOUNDS.minLat &&
    lat <= USA_BOUNDS.maxLat &&
    lng >= USA_BOUNDS.minLng &&
    lng <= USA_BOUNDS.maxLng
  );
}

export function loadCampgrounds(): CampgroundEntry[] {
  try {
    console.log('Loading campground data...');
    const database = campgroundData as CampgroundDatabase;
    console.log('Database loaded, entries:', database?.entries?.length || 0);
    
    if (!database.entries || !Array.isArray(database.entries)) {
      throw new Error('Invalid campground data structure');
    }

    const validCampgrounds = database.entries.filter((entry) =>
      isValidCoordinate(entry.latitude, entry.longitude)
    );

    const invalidCount = database.entries.length - validCampgrounds.length;
    if (invalidCount > 0) {
      console.warn(`Filtered out ${invalidCount} campgrounds with invalid coordinates`);
    }

    console.log(`Successfully loaded ${validCampgrounds.length} campgrounds`);
    return validCampgrounds;
  } catch (error) {
    console.error('Error loading campgrounds:', error);
    console.error('Error details:', error instanceof Error ? error.stack : error);
    throw new Error('Failed to load campground data. Please restart the app.');
  }
}

export function getDefaultMapCenter(campgrounds: CampgroundEntry[]) {
  if (campgrounds.length === 0) {
    return { latitude: 39.8283, longitude: -98.5795 }; // USA center
  }

  const validCoords = campgrounds.filter(
    (c) => c.latitude !== undefined && c.longitude !== undefined
  );

  if (validCoords.length === 0) {
    return { latitude: 39.8283, longitude: -98.5795 };
  }

  const avgLat =
    validCoords.reduce((sum, c) => sum + (c.latitude || 0), 0) / validCoords.length;
  const avgLng =
    validCoords.reduce((sum, c) => sum + (c.longitude || 0), 0) / validCoords.length;

  return { latitude: avgLat, longitude: avgLng };
}

