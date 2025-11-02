import React from 'react';
import { View, StyleSheet, Linking, TouchableOpacity } from 'react-native';
import RenderHTML from 'react-native-render-html';
import { useWindowDimensions } from 'react-native';

interface HtmlRendererProps {
  html: string;
  baseStyle?: object;
}

export const HtmlRenderer: React.FC<HtmlRendererProps> = ({ html, baseStyle }) => {
  const { width } = useWindowDimensions();
  const contentWidth = width - 40; // Account for padding

  const handleLinkPress = (url: string) => {
    Linking.openURL(url).catch((err) => {
      console.error('Error opening URL:', err);
    });
  };

  return (
    <RenderHTML
      contentWidth={contentWidth}
      source={{ html }}
      baseStyle={[styles.base, baseStyle]}
      renderersProps={{
        a: {
          onPress: (_, href) => {
            if (href) {
              handleLinkPress(href);
            }
          },
        },
      }}
      tagsStyles={{
        a: {
          color: '#007AFF',
          textDecorationLine: 'underline',
        },
      }}
    />
  );
};

const styles = StyleSheet.create({
  base: {
    fontSize: 14,
    lineHeight: 20,
    color: '#000',
  },
});

