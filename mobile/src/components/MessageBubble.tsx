import React from 'react';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { ChatMessage } from '../store/useChatStore';
import { chatMascots } from './chatMascots';

function readableReply(text: string): string {
  return text
    .replace(/^[ \t]*```[^\n]*$/gm, '')
    .replace(/^[ \t]*(?:\*{3,}|-{3,}|_{3,})[ \t]*$/gm, '')
    .replace(/^[ \t]*#{1,6}[ \t]+/gm, '')
    .replace(/^[ \t]*[-*+][ \t]+/gm, '• ')
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+|tel:[^\s)]+)\)/g, '$1 ($2)')
    .replace(/`([^`\n]+)`/g, '$1')
    .replace(/(?<![\w*])(\*+|_{1,3}|~~)(?=[^\s*])([^\n]*?\S)\1(?![\w*])/g, '$2')
    .replace(/(?<![\w*])\*{2,}(?![\w*])/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function MessageBubble({ message }: { message: ChatMessage }) {
  const { styles } = useHaloStyles(makeStyles);

  const character = message.mascot ? chatMascots[message.mascot] : undefined;
  const name =
    character?.name ??
    { user: 'Tú', bot: 'Asistente', system: 'Sistema' }[message.sender];
  return (
    <View
      style={[
        styles.bubble,
        message.sender === 'bot' && styles.assistant,
        message.sender === 'user' && styles.own,
      ]}
    >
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
        {message.sender === 'bot' ? readableReply(message.text) : message.text}
      </Text>
    </View>
  );
}

function makeStyles(colors: ThemeColors, _ui: ThemeUI) {
  return StyleSheet.create({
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
    assistant: {
      backgroundColor: 'transparent',
      borderWidth: 0,
      paddingHorizontal: 0,
      maxWidth: '96%',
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
}
