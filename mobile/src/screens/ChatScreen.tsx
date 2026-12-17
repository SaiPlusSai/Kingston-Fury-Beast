import React, { useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { Client } from '../api/client';
import { AssistantOrb } from '../components/AssistantOrb';
import { MessageBubble } from '../components/MessageBubble';
import { chatMascots, mascotIds } from '../components/chatMascots';
import { useChatConnection } from '../chat/ChatConnectionProvider';
import { useMobileWebSocket } from '../hooks/useMobileWebSocket';
import { useChatStore } from '../store/useChatStore';
import { useGlassInset } from '../navigation/GlassInsetContext';
import { useSectionGuide } from '../guidance/GuideProvider';
import { useHaloTheme } from '../theme';

export function ChatScreen(props: { client?: Client; online?: boolean }) {
  const connection = useChatConnection();
  if (connection) return <ChatView connection={connection} />;
  if (props.client)
    return (
      <StandaloneChat client={props.client} online={props.online ?? false} />
    );
  return null;
}
function StandaloneChat({
  client,
  online,
}: {
  client: Client;
  online: boolean;
}) {
  const connection = useMobileWebSocket(client, online);
  return <ChatView connection={connection} />;
}
function ChatView({
  connection,
}: {
  connection: ReturnType<typeof useMobileWebSocket>;
}) {
  const { colors } = useHaloTheme();
  const inset = useGlassInset();
  useSectionGuide('chat');
  const [input, setInput] = useState('');
  const [choosing, setChoosing] = useState(false);
  const { state, typing, send } = connection;
  const messages = useChatStore((s) => s.messages);
  const replies = useChatStore((s) => s.replies);
  const mascot = useChatStore((s) => s.mascot);
  const select = useChatStore((s) => s.selectMascot);
  const disabled = state !== 'connected' || typing;
  const welcome = messages.length === 1 && messages[0].sender === 'bot';
  function submit(text: string) {
    if (!disabled && text.trim() && send(text)) setInput('');
  }
  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: colors.background, paddingBottom: inset + 10 },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Elegir asistente"
        onPress={() => setChoosing(true)}
        style={[styles.header, { borderColor: colors.border }]}
      >
        <Image source={chatMascots[mascot].avatar} style={styles.avatar} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>
            {chatMascots[mascot].name}
          </Text>
          <Text
            accessibilityLiveRegion="polite"
            style={{ color: colors.secondary, fontSize: 13 }}
          >
            {state === 'connected'
              ? 'Asistente conectado'
              : state === 'connecting'
                ? 'Conectando…'
                : 'Sin conexión'}
          </Text>
        </View>
        <Text style={{ color: colors.forestDeep, fontWeight: '600' }}>
          Cambiar
        </Text>
      </Pressable>
      {welcome ? (
        <View style={styles.welcome}>
          <AssistantOrb active={typing} size={92} />
          <Text
            accessibilityRole="header"
            style={[styles.welcomeTitle, { color: colors.text }]}
          >
            ¿En qué puedo ayudarte?
          </Text>
          <Text
            style={{
              color: colors.secondary,
              fontSize: 16,
              textAlign: 'center',
            }}
          >
            Pregunta sobre incidentes y el estado de tus reportes.
          </Text>
        </View>
      ) : (
        <FlatList
          inverted
          data={messages}
          keyExtractor={(message) => message.id}
          renderItem={({ item }) => <MessageBubble message={item} />}
          contentContainerStyle={{ paddingVertical: 12 }}
          keyboardShouldPersistTaps="handled"
        />
      )}
      {typing && (
        <View style={styles.typing}>
          <AssistantOrb active size={32} />
          <Text
            accessibilityLiveRegion="polite"
            style={{ color: colors.secondary }}
          >
            {chatMascots[mascot].name} está escribiendo…
          </Text>
        </View>
      )}
      {!!replies.length && !typing && (
        <View style={styles.replies}>
          {replies.slice(0, welcome ? 3 : 2).map((reply) => (
            <Pressable
              key={reply}
              accessibilityRole="button"
              disabled={disabled}
              onPress={() => submit(reply)}
              style={[styles.reply, { borderColor: colors.border }]}
            >
              <Text style={{ color: colors.forestDeep, fontSize: 15 }}>
                {reply}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <View
        style={[
          styles.composer,
          {
            backgroundColor: colors.surface,
            borderColor: colors.controlBorder,
          },
        ]}
      >
        <TextInput
          accessibilityLabel="Mensaje"
          placeholder="Escribe tu pregunta…"
          placeholderTextColor={colors.muted}
          value={input}
          onChangeText={setInput}
          maxLength={1000}
          multiline
          style={[styles.input, { color: colors.text }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Enviar mensaje"
          disabled={disabled || !input.trim()}
          onPress={() => submit(input)}
          style={[
            styles.send,
            { backgroundColor: colors.brandSurface },
            (disabled || !input.trim()) && { opacity: 0.5 },
          ]}
        >
          <Ionicons name="arrow-up" size={22} color={colors.onForest} />
        </Pressable>
      </View>
      <Modal
        visible={choosing}
        animationType="slide"
        onRequestClose={() => setChoosing(false)}
      >
        <SafeAreaView
          style={{
            flex: 1,
            padding: 20,
            gap: 12,
            backgroundColor: colors.background,
          }}
        >
          <Text
            accessibilityRole="header"
            style={[styles.welcomeTitle, { color: colors.text }]}
          >
            Elegir asistente
          </Text>
          {mascotIds.map((id) => (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityLabel={chatMascots[id].name}
              accessibilityState={{ checked: id === mascot, disabled: typing }}
              disabled={typing}
              onPress={() => {
                select(id);
                setChoosing(false);
              }}
              style={[styles.header, { borderColor: colors.border }]}
            >
              <Image source={chatMascots[id].avatar} style={styles.avatar} />
              <Text style={{ color: colors.text, fontSize: 17 }}>
                {chatMascots[id].name}
                {id === mascot ? ' · Seleccionado' : ''}
              </Text>
            </Pressable>
          ))}
          <Pressable
            accessibilityRole="button"
            onPress={() => setChoosing(false)}
            style={styles.reply}
          >
            <Text style={{ color: colors.forestDeep }}>Cerrar</Text>
          </Pressable>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 20,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    minHeight: 58,
  },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  welcome: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
  },
  welcomeTitle: {
    fontSize: 27,
    fontWeight: '700',
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  replies: { gap: 2, marginBottom: 8 },
  reply: {
    minHeight: 44,
    justifyContent: 'center',
    borderBottomWidth: 1,
    paddingHorizontal: 4,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 24,
    borderWidth: 1,
    padding: 6,
    paddingLeft: 15,
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    fontSize: 16,
    paddingVertical: 8,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typing: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
