import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTheme } from '../../theme';

/**
 * iOS liquid-glass tab chrome: frosted blur, light edge, soft shadow.
 * Android and web keep the solid tab bar from App.js.
 */
export function iosLiquidGlassTabBar(theme, isDark, tabBarHeight, tabBarBottomPadding) {
  if (Platform.OS !== 'ios') return null;

  return {
    tabBarBackground: () => <LiquidGlassTabBarBackground />,
    tabBarStyle: {
      position: 'absolute',
      backgroundColor: 'transparent',
      borderTopWidth: 0,
      elevation: 0,
      height: tabBarHeight,
      paddingTop: 6,
      paddingBottom: tabBarBottomPadding,
      shadowColor: '#000000',
      shadowOpacity: isDark ? 0.35 : 0.14,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: -6 },
    },
    sceneStyle: {
      paddingBottom: tabBarHeight,
      backgroundColor: theme.background.app,
    },
  };
}

function LiquidGlassTabBarBackground() {
  const { isDark } = useTheme();

  return (
    <View style={styles.shell}>
      <BlurView
        intensity={isDark ? 48 : 62}
        tint={isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[
          styles.wash,
          { backgroundColor: isDark ? 'rgba(28,27,26,0.42)' : 'rgba(255,255,255,0.38)' },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.edge,
          { backgroundColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.78)' },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  wash: {
    ...StyleSheet.absoluteFillObject,
  },
  edge: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
});
