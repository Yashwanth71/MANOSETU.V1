import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { MOTION, USE_NATIVE_DRIVER, useReducedMotion } from '../../utils/motion';

/**
 * Soft entrance for pushed screens. Opacity only — no horizontal shift —
 * so web, where native-stack fades are limited, still settles without a jump.
 */
export default function ScreenFade({ children, style }) {
  const reduced = useReducedMotion();
  const opacity = useRef(new Animated.Value(reduced ? 1 : 0)).current;

  useEffect(() => {
    if (reduced) {
      opacity.setValue(1);
      return undefined;
    }
    opacity.setValue(0);
    const anim = Animated.timing(opacity, {
      toValue: 1,
      duration: MOTION.enter,
      easing: MOTION.easeOut,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    anim.start();
    return () => anim.stop();
  }, [opacity, reduced]);

  return <Animated.View style={[styles.fill, style, { opacity }]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
