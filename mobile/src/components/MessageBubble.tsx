import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ChatMessage } from '../store/useChatStore';

export function MessageBubble({ message }: { message: ChatMessage }) {
  const name = { user: 'Tú', bot: 'HALO', system: 'Sistema' }[message.sender];
  return (
    <View style={[styles.bubble, message.sender === 'user' && styles.own]}>
      <Text style={styles.name}>{name}</Text>
      <Text selectable style={styles.text}>
        {message.text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#203149',
    padding: 12,
    borderRadius: 14,
    maxWidth: '86%',
    marginVertical: 4,
  },
  own: { alignSelf: 'flex-end', backgroundColor: '#15456d' },
  name: { color: '#91dafa', fontSize: 12, fontWeight: '700', marginBottom: 3 },
  text: { color: '#f0f6ff', lineHeight: 21 },
});
