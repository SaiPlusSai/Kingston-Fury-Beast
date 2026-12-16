import React from 'react';
import { colors } from '../theme';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { ChatMessage } from '../store/useChatStore';
import { chatMascots } from './chatMascots';

export function MessageBubble({ message }: { message: ChatMessage }) {
  const character = message.mascot ? chatMascots[message.mascot] : undefined;
  const name =
    character?.name ??
    { user: 'Tú', bot: 'Asistente', system: 'Sistema' }[message.sender];
  return (
    <View style={[styles.bubble, message.sender === 'user' && styles.own]}>
      <View style={styles.author}>
        {character && (
          <Image
            source={character.avatar}
            style={styles.avatar}
            resizeMode="contain"
          />
        )}
        <Text style={styles.name}>{name}</Text>
      </View>
      <Text selectable style={styles.text}>
        {message.text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    borderRadius: 14,
    maxWidth: '86%',
    marginVertical: 4,
  },
  own: {
    alignSelf: 'flex-end',
    backgroundColor: colors.greenTint,
    borderColor: colors.controlBorder,
  },
  author: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 3,
  },
  avatar: { width: 22, height: 22 },
  name: {
    color: colors.forest,
    fontSize: 12,
    fontWeight: '700',
  },
  text: { color: colors.text, lineHeight: 21 },
});
