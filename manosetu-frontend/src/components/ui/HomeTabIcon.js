import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const HOUSE =
  'M5.4 19.5 V11.2 C5.4 9.6 6.3 8.5 7.6 7.5 L10.7 5.1 C11.5 4.5 12.5 4.5 13.3 5.1 L16.4 7.5 C17.7 8.5 18.6 9.6 18.6 11.2 V19.5 Z';
const DOOR =
  'M9.5 19.5 V14.5 C9.5 13.1 10.6 12.1 12 12.1 C13.4 12.1 14.5 13.1 14.5 14.5 V19.5 Z';

/**
 * Home tab mark: house only. Both the fill and the outline stay mounted so a
 * tab change does not remount the icon. Selected uses the same accent color
 * the tab bar passes to the other tabs. The doorway stays open.
 */
export default function HomeTabIcon({ focused, color }) {
  return (
    <View
      style={styles.mark}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg
        width={22}
        height={20}
        viewBox="0 0 24 22"
        style={[styles.layer, { opacity: focused ? 0 : 1 }]}
      >
        <Path
          d="M5.4 19.5 V11.2 C5.4 9.6 6.3 8.5 7.6 7.5 L10.7 5.1 C11.5 4.5 12.5 4.5 13.3 5.1 L16.4 7.5 C17.7 8.5 18.6 9.6 18.6 11.2 V19.5"
          stroke={color}
          strokeWidth={1.7}
          strokeLinecap="butt"
          strokeLinejoin="round"
          fill="none"
        />
        <Path
          d="M9.5 19.5 V14.5 C9.5 13.1 10.6 12.1 12 12.1 C13.4 12.1 14.5 13.1 14.5 14.5 V19.5"
          stroke={color}
          strokeWidth={1.7}
          strokeLinecap="butt"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
      <Svg
        width={22}
        height={20}
        viewBox="0 0 24 22"
        style={[styles.layer, { opacity: focused ? 1 : 0 }]}
      >
        <Path d={`${HOUSE} ${DOOR}`} fill={color} fillRule="evenodd" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    width: 28,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  layer: {
    position: 'absolute',
  },
});
