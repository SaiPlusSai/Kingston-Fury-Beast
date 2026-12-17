import React, { useState } from 'react';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';
import {
  FlatList,
  Image,
  Pressable,
  Text,
  TextInput,
  View,
  StyleSheet,
} from 'react-native';
import type { Client } from '../api/client';
import { MessageBubble } from '../components/MessageBubble';
import { HaloButton } from '../components/HaloButton';
import { QuickReplies } from '../components/QuickReplies';
import { TypingIndicator } from '../components/TypingIndicator';
import { chatMascots, mascotIds } from '../components/chatMascots';
import { useMobileWebSocket } from '../hooks/useMobileWebSocket';
import { useUserLocation } from '../hooks/useUserLocation';
import { useChatStore } from '../store/useChatStore';

export function ChatScreen({
  client,
  online,
}: {
  client: Client;
  online: boolean;
}) {
  const { styles, colors, ui } = useHaloStyles(makeStyles);

  const [input, setInput] = useState('');
  const { state, typing, send } = useMobileWebSocket(client, online);
  const location = useUserLocation({ automatic: false });
  const messages = useChatStore((store) => store.messages);
  const replies = useChatStore((store) => store.replies);
  const mascot = useChatStore((store) => store.mascot);
  const selectMascot = useChatStore((store) => store.selectMascot);
  const disabled = state !== 'connected' || typing || location.loading;
  const offersLocation = replies.includes('Usar mi ubicación');

  async function sendLocation() {
    const coordinates = await location.locate();
    if (coordinates) {
      send(
        `GPS: [${coordinates.latitude.toFixed(6)}, ${coordinates.longitude.toFixed(6)}]`
      );
    }
  }

  return (
    <View style={styles.screen}>
      <View style={[ui.card, styles.assistant]}>
        <View style={styles.avatar}>
          <Image
            source={chatMascots[mascot].avatar}
            style={styles.avatarImage}
            resizeMode="contain"
          />
        </View>
        <View style={styles.assistantCopy}>
          <Text accessibilityRole="header" style={ui.section}>
            {chatMascots[mascot].name} · Asistente de HALO
          </Text>
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.status, state === 'offline' && styles.offline]}
          >
            {
              {
                connected: 'Conectado',
                connecting: 'Conectando…',
                offline: 'Sin conexión',
              }[state]
            }
          </Text>
        </View>
      </View>
      <View
        accessibilityLabel="Elige tu asistente"
        accessibilityRole="radiogroup"
        style={styles.mascots}
      >
        {mascotIds.map((id) => {
          const character = chatMascots[id];
          const selected = id === mascot;
          return (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityLabel={character.name}
              accessibilityState={{ checked: selected, disabled: typing }}
              onPress={() => selectMascot(id)}
              disabled={typing}
              style={[styles.mascotOption, selected && styles.mascotSelected]}
            >
              <Image
                source={character.avatar}
                style={styles.optionImage}
                resizeMode="contain"
              />
              <View style={styles.optionCopy}>
                <Text style={styles.optionName}>{character.name}</Text>
                <Text style={styles.optionAnimal}>{character.animal}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <FlatList
        inverted
        data={messages}
        keyExtractor={(message) => message.id}
        renderItem={({ item }) => <MessageBubble message={item} />}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.messages}
      />
      {typing && <TypingIndicator name={chatMascots[mascot].name} />}
      {offersLocation && !!location.error && (
        <Text accessibilityRole="alert" style={styles.offline}>
          {location.error}
        </Text>
      )}
      <QuickReplies
        replies={replies}
        disabled={disabled}
        onReply={(reply) => {
          if (reply === 'Usar mi ubicación') void sendLocation();
          else send(reply);
        }}
      />
      <View style={styles.actions}>
        <TextInput
          accessibilityLabel="Mensaje"
          placeholder="Escribe un mensaje"
          placeholderTextColor={colors.muted}
          maxLength={1000}
          style={styles.input}
          value={input}
          onChangeText={setInput}
          onSubmitEditing={() => {
            if (send(input)) setInput('');
          }}
        />
        <HaloButton
          title="Enviar"
          icon="send-outline"
          disabled={disabled || !input.trim()}
          onPress={() => {
            if (send(input)) setInput('');
          }}
        />
      </View>
    </View>
  );
}

function makeStyles(colors: ThemeColors, ui: ThemeUI) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      gap: 10,
      padding: 14,
      width: '100%',
      maxWidth: 720,
      alignSelf: 'center',
    },
    assistant: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 12,
      gap: 10,
    },
    assistantCopy: { flex: 1 },
    avatar: {
      width: 45,
      height: 45,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.greenTint,
    },
    status: { color: colors.forest, fontSize: 13, fontWeight: '600' },
    avatarImage: { width: 40, height: 40 },
    mascots: { flexDirection: 'row', gap: 8 },
    mascotOption: {
      flex: 1,
      minWidth: 0,
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      padding: 6,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: colors.controlBorder,
      backgroundColor: colors.surface,
    },
    mascotSelected: {
      borderColor: colors.forest,
      backgroundColor: colors.greenTint,
    },
    optionImage: { width: 32, height: 32 },
    optionCopy: { flex: 1 },
    optionName: { color: colors.forestDeep, fontWeight: '700', fontSize: 14 },
    optionAnimal: { color: colors.secondary, fontSize: 12 },
    offline: { color: colors.amber },
    messages: { paddingVertical: 5, gap: 5 },
    actions: { flexDirection: 'row', gap: 8, alignItems: 'center' },
    input: {
      flex: 1,
      minWidth: 0,
      ...ui.input,
    },
  });
}
