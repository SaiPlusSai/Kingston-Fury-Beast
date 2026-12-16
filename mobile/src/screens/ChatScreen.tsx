import React, { useState } from 'react';
import {
  Button,
  FlatList,
  Text,
  TextInput,
  View,
  StyleSheet,
} from 'react-native';
import type { Client } from '../api/client';
import { MessageBubble } from '../components/MessageBubble';
import { QuickReplies } from '../components/QuickReplies';
import { TypingIndicator } from '../components/TypingIndicator';
import { useMobileWebSocket } from '../hooks/useMobileWebSocket';
import { useChatStore } from '../store/useChatStore';

export function ChatScreen({
  client,
  online,
}: {
  client: Client;
  online: boolean;
}) {
  const [input, setInput] = useState('');
  const { state, typing, send } = useMobileWebSocket(client, online);
  const messages = useChatStore((store) => store.messages);
  const replies = useChatStore((store) => store.replies);
  const disabled = state !== 'connected' || typing;

  return (
    <View style={styles.screen}>
      <Text accessibilityLiveRegion="polite" style={styles.status}>
        {
          {
            connected: 'Conectado',
            connecting: 'Conectando…',
            offline: 'Sin conexión',
          }[state]
        }
      </Text>
      <FlatList
        inverted
        data={messages}
        keyExtractor={(message) => message.id}
        renderItem={({ item }) => <MessageBubble message={item} />}
        keyboardShouldPersistTaps="handled"
      />
      {typing && <TypingIndicator />}
      <QuickReplies replies={replies} disabled={disabled} onReply={send} />
      <View style={styles.actions}>
        <TextInput
          accessibilityLabel="Mensaje"
          placeholder="Escribe un mensaje"
          placeholderTextColor="#a3b6cc"
          maxLength={1000}
          style={styles.input}
          value={input}
          onChangeText={setInput}
          onSubmitEditing={() => {
            if (send(input)) setInput('');
          }}
        />
        <Button
          title="Enviar"
          disabled={disabled || !input.trim()}
          onPress={() => {
            if (send(input)) setInput('');
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: 8, padding: 12 },
  status: { color: '#b4c9de' },
  actions: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    flex: 1,
    color: '#f0f6ff',
    backgroundColor: '#203149',
    minHeight: 44,
    borderRadius: 8,
    padding: 10,
  },
});
