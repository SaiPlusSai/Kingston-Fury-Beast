import React, { useEffect } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export function AssistantOrb({
  active,
  size = 76,
}: {
  active: boolean;
  size?: number;
}) {
  const scale = React.useMemo(() => new Animated.Value(1), []);
  useEffect(() => {
    let mounted = true;
    let animation: Animated.CompositeAnimation | undefined;
    const start = (reduced: boolean) => {
      if (!mounted) return;
      animation?.stop();
      scale.setValue(1);
      if (reduced || !active) return;
      animation = Animated.loop(
        Animated.sequence([
          Animated.timing(scale, {
            toValue: 1.09,
            duration: 850,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(scale, {
            toValue: 1,
            duration: 850,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ])
      );
      animation.start();
    };
    void AccessibilityInfo.isReduceMotionEnabled()
      .then(start)
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      start
    );
    return () => {
      mounted = false;
      sub.remove();
      animation?.stop();
    };
  }, [active, scale]);
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.View
        style={{
          width: size * 0.85,
          height: size * 0.85,
          borderRadius: size,
          overflow: 'hidden',
          transform: [{ scale }],
        }}
      >
        <LinearGradient
          colors={['#79D6C0', '#4585BC', '#7657AC']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={['rgba(255,255,255,0.65)', 'transparent']}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}
