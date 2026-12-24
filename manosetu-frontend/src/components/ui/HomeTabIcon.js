import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../theme';

const HOUSE =
  'M5.4 19.5 V11.2 C5.4 9.6 6.3 8.5 7.6 7.5 L10.7 5.1 C11.5 4.5 12.5 4.5 13.3 5.1 L16.4 7.5 C17.7 8.5 18.6 9.6 18.6 11.2 V19.5 Z';
const DOOR =
  'M9.5 19.5 V14.5 C9.5 13.1 10.6 12.1 12 12.1 C13.4 12.1 14.5 13.1 14.5 14.5 V19.5 Z';

/**
 * Home tab mark: house in a charcoal capsule.
 * Selected fills the house; idle stays an outline. The doorway stays open.
 */
export default function HomeTabIcon({ focused }) {
  const { theme } = useTheme();
  const pill = theme.isDark ? '#4A4744' : '#2C2A28';
  // Near-black disappeared into the charcoal capsule at tab-bar size.
  const fill = theme.isDark ? '#D5D1CB' : '#FFFFFF';

  return (
    <View
      style={[styles.pill, { backgroundColor: pill, opacity: focused ? 1 : 0.88 }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={18} height={16} viewBox="0 0 24 22">
        {focused ? (
          <Path d={`${HOUSE} ${DOOR}`} fill={fill} fillRule="evenodd" />
        ) : null}
        <Path
          d="M5.4 19.5 V11.2 C5.4 9.6 6.3 8.5 7.6 7.5 L10.7 5.1 C11.5 4.5 12.5 4.5 13.3 5.1 L16.4 7.5 C17.7 8.5 18.6 9.6 18.6 11.2 V19.5"
          stroke="#FFFFFF"
          strokeWidth={1.7}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <Path
          d="M9.5 19.5 V14.5 C9.5 13.1 10.6 12.1 12 12.1 C13.4 12.1 14.5 13.1 14.5 14.5 V19.5"
          stroke="#FFFFFF"
          strokeWidth={1.7}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    width: 42,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
