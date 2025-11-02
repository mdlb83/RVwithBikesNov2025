import React, { memo } from 'react';
import { Marker, MarkerProps } from 'react-native-maps';
import { CampgroundEntry } from '../types';

interface CampgroundMarkerProps extends Omit<MarkerProps, 'coordinate'> {
  campground: CampgroundEntry;
  isSelected?: boolean;
  onPress?: (campground: CampgroundEntry) => void;
}

export const CampgroundMarker = memo<CampgroundMarkerProps>(({
  campground,
  isSelected = false,
  onPress,
  ...markerProps
}) => {
  if (!campground.latitude || !campground.longitude) {
    return null;
  }

  const handlePress = () => {
    onPress?.(campground);
  };

  return (
    <Marker
      coordinate={{
        latitude: campground.latitude,
        longitude: campground.longitude,
      }}
      title={campground.campground.name}
      description={`${campground.city}, ${campground.state}`}
      onPress={handlePress}
      pinColor={campground.hookup_type === 'full' ? '#4CAF50' : '#FF9800'}
      tracksViewChanges={false}
      {...markerProps}
    />
  );
});

CampgroundMarker.displayName = 'CampgroundMarker';

