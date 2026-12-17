import React, { useEffect, useMemo, useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  useAnimatedValue,
} from 'react-native';
import { useHaloTheme } from '../theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
type TargetRef = React.RefObject<React.ComponentRef<typeof View> | null>;

export const glassTabs: Record<
  string,
  { label: string; active: IconName; idle: IconName }
> = {
  Home: { label: 'Inicio', active: 'home', idle: 'home-outline' },
  MyReports: {
    label: 'Reportes',
    active: 'document-text',
    idle: 'document-text-outline',
  },
  CreateReport: {
    label: 'Reportar',
    active: 'add-circle',
    idle: 'add-circle-outline',
  },
  Chat: {
    label: 'Chat',
    active: 'chatbubble-ellipses',
    idle: 'chatbubble-ellipses-outline',
  },
  Profile: { label: 'Perfil', active: 'person', idle: 'person-outline' },
};

export function tabPosition(
  index: number,
  dx: number,
  width: number,
  count: number
) {
  if (width <= 0 || count <= 0) return index;
  return Math.max(0, Math.min(count - 1, index + dx / width));
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduced(enabled);
      })
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduced
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}

function GlassTabItem({
  name,
  focused,
  onPress,
  onLongPress,
  dark,
  reduced,
}: {
  name: string;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
  dark: boolean;
  reduced: boolean;
}) {
  const iconScale = useAnimatedValue(1);
  useEffect(() => {
    const animation = Animated.timing(iconScale, {
      toValue: focused && !reduced ? 1.08 : 1,
      duration: reduced ? 0 : 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [focused, reduced, iconScale]);
  const tab = glassTabs[name];
  const color = focused
    ? dark
      ? '#E7FFF2'
      : '#194D3C'
    : dark
      ? '#C3D3D8'
      : '#465B55';
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={tab.label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
    >
      <Animated.View style={{ transform: [{ scale: iconScale }] }}>
        <Ionicons
          name={focused ? tab.active : tab.idle}
          size={23}
          color={color}
        />
      </Animated.View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        style={[styles.label, { color }, focused && styles.selectedLabel]}
      >
        {tab.label}
      </Text>
    </Pressable>
  );
}

export function GlassTabBar({
  state,
  navigation,
  target,
  bottom,
  height,
}: BottomTabBarProps & { target: TargetRef; bottom: number; height: number }) {
  const { mode, colors } = useHaloTheme();
  const dark = mode === 'dark';
  const reduced = useReducedMotion();
  const { width } = useWindowDimensions();
  const [barWidth, setBarWidth] = useState(0);
  const position = useAnimatedValue(state.index);
  useEffect(() => {
    const animation = Animated.timing(position, {
      toValue: state.index,
      duration: reduced ? 0 : 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [state.index, reduced, position]);
  const itemWidth = Math.max(0, (barWidth - 12) / state.routes.length);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_event, gesture) =>
          itemWidth > 0 &&
          Math.abs(gesture.dx) > 10 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderGrant: () => position.stopAnimation(),
        onPanResponderMove: (_event, gesture) => {
          position.setValue(
            tabPosition(state.index, gesture.dx, itemWidth, state.routes.length)
          );
        },
        onPanResponderRelease: (_event, gesture) => {
          const index = Math.round(
            tabPosition(state.index, gesture.dx, itemWidth, state.routes.length)
          );
          const route = state.routes[index];
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (index !== state.index && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          } else {
            Animated.timing(position, {
              toValue: state.index,
              duration: reduced ? 0 : 180,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.timing(position, {
            toValue: state.index,
            duration: reduced ? 0 : 180,
            useNativeDriver: true,
          }).start();
        },
      }),
    [itemWidth, navigation, position, reduced, state.index, state.routes]
  );
  const tint = dark ? 'dark' : 'light';
  return (
    <View pointerEvents="box-none" style={[styles.position, { bottom: 0 }]}>
      <LinearGradient
        pointerEvents="none"
        colors={['transparent', colors.background]}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: bottom + 18,
        }}
      />
      <View
        {...pan.panHandlers}
        style={[
          styles.shadow,
          {
            height,
            marginBottom: bottom,
            maxWidth: 540,
            width: Math.min(width - 28, 540),
          },
          dark && styles.darkShadow,
        ]}
        onLayout={(event) => setBarWidth(event.nativeEvent.layout.width)}
      >
        <View
          style={[
            styles.glass,
            {
              borderColor: dark
                ? 'rgba(190,225,222,0.26)'
                : 'rgba(255,255,255,0.95)',
            },
          ]}
        >
          <BlurView
            key={state.routes[state.index].key}
            blurTarget={target}
            blurMethod="dimezisBlurViewSdk31Plus"
            intensity={65}
            tint={tint}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: dark
                  ? 'rgba(24,38,45,0.84)'
                  : 'rgba(244,250,247,0.86)',
              },
            ]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={
              dark
                ? [
                    'rgba(180,231,217,0.13)',
                    'rgba(100,180,170,0.02)',
                    'rgba(0,0,0,0.08)',
                  ]
                : [
                    'rgba(255,255,255,0.68)',
                    'rgba(255,255,255,0.06)',
                    'rgba(114,172,149,0.10)',
                  ]
            }
            style={StyleSheet.absoluteFill}
          />
          {itemWidth > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.indicator,
                {
                  width: itemWidth,
                  backgroundColor: dark
                    ? 'rgba(112,185,150,0.26)'
                    : 'rgba(74,139,105,0.17)',
                  borderColor: dark
                    ? 'rgba(177,235,202,0.27)'
                    : 'rgba(67,123,91,0.20)',
                  transform: [
                    { translateX: Animated.multiply(position, itemWidth) },
                  ],
                },
              ]}
            />
          )}
          {state.routes.map((route, index) => (
            <GlassTabItem
              key={route.key}
              name={route.name}
              focused={state.index === index}
              dark={dark}
              reduced={reduced}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (state.index !== index && !event.defaultPrevented)
                  navigation.navigate(route.name, route.params);
              }}
              onLongPress={() =>
                navigation.emit({ type: 'tabLongPress', target: route.key })
              }
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  position: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  shadow: {
    borderRadius: 34,
    backgroundColor: 'rgba(24,38,45,0.08)',
    shadowColor: '#15382D',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.19,
    shadowRadius: 12,
    elevation: 8,
  },
  darkShadow: { shadowColor: '#000000', shadowOpacity: 0.36 },
  glass: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    padding: 6,
    borderRadius: 34,
    borderWidth: 1,
    overflow: 'hidden',
  },
  indicator: {
    position: 'absolute',
    left: 6,
    top: 6,
    bottom: 6,
    borderRadius: 27,
    borderWidth: 1,
  },
  item: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  label: { fontSize: 12, fontWeight: '600' },
  selectedLabel: { fontWeight: '800' },
  pressed: { opacity: 0.75, transform: [{ scale: 0.97 }] },
});
