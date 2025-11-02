import Supercluster from 'supercluster';
import { CampgroundEntry } from '../types';

export interface ClusterPoint {
  type: 'cluster' | 'marker';
  id: string;
  latitude: number;
  longitude: number;
  properties: {
    cluster?: boolean;
    cluster_id?: number;
    point_count?: number;
    campground?: CampgroundEntry;
  };
}

export function createClusterIndex(campgrounds: CampgroundEntry[]): Supercluster {
  const points: Array<[number, number, CampgroundEntry]> = campgrounds
    .filter((c) => c.latitude !== undefined && c.longitude !== undefined)
    .map((c) => [c.longitude!, c.latitude!, c]);

  return new Supercluster({
    radius: 60,
    maxZoom: 16,
    minZoom: 0,
    minPoints: 2,
  }).load(points as any);
}

export function getClusters(
  clusterIndex: Supercluster,
  bounds: [number, number, number, number], // [minLng, minLat, maxLng, maxLat]
  zoom: number
): ClusterPoint[] {
  const clusters = clusterIndex.getClusters(bounds, Math.floor(zoom));

  return clusters.map((cluster: any) => {
    const [lng, lat] = cluster.geometry.coordinates;
    
    if (cluster.properties.cluster) {
      return {
        type: 'cluster',
        id: `cluster-${cluster.properties.cluster_id}`,
        latitude: lat,
        longitude: lng,
        properties: {
          cluster: true,
          cluster_id: cluster.properties.cluster_id,
          point_count: cluster.properties.point_count,
        },
      };
    }

    return {
      type: 'marker',
      id: `marker-${cluster.properties.campground?.city}-${cluster.properties.campground?.state}`,
      latitude: lat,
      longitude: lng,
      properties: {
        cluster: false,
        campground: cluster.properties.campground,
      },
    };
  });
}

// Handle overlapping markers by applying slight offsets
export function offsetOverlappingMarkers(
  campgrounds: CampgroundEntry[]
): CampgroundEntry[] {
  console.log('[offsetOverlappingMarkers] Starting with', campgrounds.length, 'campgrounds');
  const processed: CampgroundEntry[] = [];
  const coordinateMap = new Map<string, CampgroundEntry[]>();

  // Group campgrounds by rounded coordinates (to detect overlaps)
  campgrounds.forEach((campground) => {
    if (campground.latitude && campground.longitude) {
      const key = `${Math.round(campground.latitude * 1000) / 1000},${Math.round(campground.longitude * 1000) / 1000}`;
      
      if (!coordinateMap.has(key)) {
        coordinateMap.set(key, []);
      }
      coordinateMap.get(key)!.push(campground);
    } else {
      // Include campgrounds without coordinates as-is (they'll be filtered later anyway)
      processed.push(campground);
    }
  });

  console.log('[offsetOverlappingMarkers] Grouped into', coordinateMap.size, 'coordinate groups');

  // Apply offsets for overlapping coordinates
  let offsetCount = 0;
  coordinateMap.forEach((group, key) => {
    if (group.length > 1) {
      offsetCount += group.length;
      // Multiple campgrounds at same location - apply spiral offset
      group.forEach((campground, index) => {
        if (campground.latitude && campground.longitude) {
          const angle = (index * 2 * Math.PI) / group.length;
          const radius = 0.001; // Small offset in degrees (~100m)
          const offsetLat = radius * Math.cos(angle);
          const offsetLng = radius * Math.sin(angle);
          
          processed.push({
            ...campground,
            latitude: campground.latitude + offsetLat,
            longitude: campground.longitude + offsetLng,
          });
        }
      });
    } else {
      processed.push(...group);
    }
  });

  console.log('[offsetOverlappingMarkers] Applied offsets to', offsetCount, 'campgrounds');
  console.log('[offsetOverlappingMarkers] Returning', processed.length, 'processed campgrounds');
  return processed;
}

