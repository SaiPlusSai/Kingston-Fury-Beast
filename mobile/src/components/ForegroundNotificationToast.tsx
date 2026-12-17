import React from 'react';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { navigateToNotificationTarget } from '../navigation/navigationRef';
import { useAuthStore } from '../store/useAuthStore';
import { useNotificationStore } from '../store/useNotificationStore';

export function ForegroundNotificationToast() {
  const { styles, colors } = useHaloStyles(makeStyles);

  const banner = useNotificationStore((state) => state.banner);
  const dismissBanner = useNotificationStore((state) => state.dismissBanner);
  const loading = useAuthStore((state) => state.loading);
  const session = useAuthStore((state) => state.session);

  if (!banner || loading || !session) {
    return null;
  }

  const handlePress = () => {
    const target = banner.target;
    dismissBanner();
    if (target) {
      navigateToNotificationTarget(target);
    }
  };

  return (
    <View
      style={styles.wrapper}
      accessibilityLiveRegion="polite"
      testID="foreground-notification-toast"
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${banner.title}. ${banner.body}`}
        onPress={handlePress}
        style={styles.card}
      >
        <View style={styles.iconBox}>
          <Ionicons name="notifications" size={20} color={colors.primary} />
        </View>
        <View style={styles.textBox}>
          <Text style={styles.title} numberOfLines={1}>
            {banner.title}
          </Text>
          <Text style={styles.body} numberOfLines={2}>
            {banner.body}
          </Text>
          {banner.target && (
            <Text style={styles.cta}>Toca para ver el detalle</Text>
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar notificación"
          onPress={dismissBanner}
          hitSlop={10}
          style={styles.closeBtn}
        >
          <Ionicons name="close" size={18} color={colors.muted} />
        </Pressable>
      </Pressable>
    </View>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
    wrapper: {
      position: 'absolute',
      top: 12,
      left: 12,
      right: 12,
      zIndex: 50,
    },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.surface,
      borderColor: colors.primary,
      borderWidth: 1,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 12,
      shadowColor: '#000',
      shadowOpacity: 0.35,
      shadowRadius: 8,
      elevation: 6,
    },
    iconBox: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    textBox: {
      flex: 1,
      gap: 2,
    },
    title: {
      color: colors.text,
      fontWeight: '700',
      fontSize: 14,
    },
    body: {
      color: colors.secondary,
      fontSize: 13,
    },
    cta: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: '600',
      marginTop: 2,
    },
    closeBtn: {
      padding: 4,
    },
  });
}
