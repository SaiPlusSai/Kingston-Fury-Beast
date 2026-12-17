import React, { useEffect } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useHaloTheme } from '../theme';

export function ChatAction({
  label,
  index,
  onPress,
}: {
  label: string;
  index: number;
  onPress: () => void;
}) {
  const { colors } = useHaloTheme();
  const progress = React.useMemo(() => new Animated.Value(0), []);
  useEffect(() => {
    let mounted = true;
    let animation: Animated.CompositeAnimation | undefined;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (!mounted) return;
        if (reduced) {
          progress.setValue(1);
          return;
        }
        animation = Animated.timing(progress, {
          toValue: 1,
          duration: 220,
          delay: Math.min(index, 4) * 35,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        });
        animation.start();
      })
      .catch(() => {
        if (mounted) progress.setValue(1);
      });
    return () => {
      mounted = false;
      animation?.stop();
    };
  }, [index, progress]);
  const icon = /reportar|formulario/i.test(label)
    ? 'create-outline'
    : /mis reportes/i.test(label)
      ? 'document-text-outline'
      : /emergencia/i.test(label)
        ? 'call-outline'
        : /ayuda/i.test(label)
          ? 'help-circle-outline'
          : 'arrow-forward-outline';
  return (
    <Animated.View
      style={{
        opacity: progress,
        transform: [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [8, 0],
            }),
          },
        ],
      }}
    >
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          styles.action,
          {
            borderColor: colors.controlBorder,
            backgroundColor: colors.surface,
          },
          pressed && { opacity: 0.7, transform: [{ scale: 0.97 }] },
        ]}
      >
        <Ionicons name={icon} size={18} color={colors.forestDeep} />
        <Text
          style={{ color: colors.forestDeep, fontWeight: '600', fontSize: 14 }}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  action: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
});
