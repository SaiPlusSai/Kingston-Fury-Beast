import React, { useContext, useEffect, useRef, useState } from 'react';
import { NavigationContext } from '@react-navigation/native';
import { HeaderHeightContext } from '@react-navigation/elements';
import { randomUUID } from 'expo-crypto';
import {
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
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
import { useUserLocation } from '../hooks/useUserLocation';
import { useChatStore, type ChatMessage } from '../store/useChatStore';
import { useGlassInset } from '../navigation/GlassInsetContext';
import { useSectionGuide } from '../guidance/GuideProvider';
import { useHaloTheme } from '../theme';
import {
  extractLocationReference,
  mentionsCurrentLocation,
  parseReportDraft,
  type TextReportDraft,
} from '../chat/reportDraft';
import { ChatAction } from '../components/ChatAction';
import { ChatReportReview } from '../components/ChatReportReview';
import {
  advanceGuided,
  guidedPrompt,
  type GuidedReport,
} from '../chat/guidedReport';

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
  const navigation = useContext(NavigationContext);
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const inset = useGlassInset();
  useSectionGuide('chat');
  const [input, setInput] = useState('');
  const [choosing, setChoosing] = useState(false);
  const [composingReport, setComposingReport] = useState(false);
  const [draft, setDraft] = useState<TextReportDraft | null>(null);
  const [guided, setGuided] = useState<GuidedReport | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const [reference, setReference] = useState('');
  const [notice, setNotice] = useState('');
  const [keyboardOpen, setKeyboardOpen] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setKeyboardOpen(true)
    );
    const hide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardOpen(false)
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const { state, typing, send } = connection;
  const location = useUserLocation({ automatic: false });
  const messages = useChatStore((s) => s.messages);
  const replies = useChatStore((s) => s.replies);
  const mascot = useChatStore((s) => s.mascot);
  const select = useChatStore((s) => s.selectMascot);
  const disabled = state !== 'connected' || typing;
  const welcome = messages.length === 1 && messages[0].sender === 'bot';
  const actions = draft
    ? []
    : guided
      ? guidedPrompt(guided).actions
      : composingReport
        ? ['Cancelar']
        : replies.length
          ? [
              ...new Set(
                replies.map((reply) =>
                  reply === 'Abrir formulario' ? 'Reportar incidente' : reply
                )
              ),
            ]
          : ['Reportar incidente', 'Mis reportes', 'Ayuda'];
  async function sendLocation() {
    const point = await location.locate();
    if (point)
      send(
        `GPS: [${point.latitude.toFixed(6)}, ${point.longitude.toFixed(6)}]`
      );
    else setNotice(location.error ?? 'No se pudo obtener tu ubicación.');
  }
  function preparePartialReport(value: string) {
    const useCurrentLocation =
      mentionsCurrentLocation(value) || reference === 'Mi ubicación actual';
    setDraft({
      id: randomUUID(),
      title: value.slice(0, 80),
      description: value.slice(0, 1000),
      location: useCurrentLocation
        ? ''
        : extractLocationReference(value) || reference,
      useCurrentLocation,
    });
    setReference('');
    setGuided(null);
    setComposingReport(false);
    useChatStore
      .getState()
      .append(
        'Preparé un borrador con tu descripción. Completa la categoría, confirma la ubicación y decide si quieres adjuntar una foto.',
        'bot',
        []
      );
    Keyboard.dismiss();
  }
  function submit(text: string) {
    const value = text.trim();
    if (!value || typing) return;
    setNotice('');
    if (value === 'Usar mi ubicación' && !disabled) {
      void sendLocation();
      return;
    }
    if (draft && /^cancelar( reporte)?$/i.test(value)) {
      setDraft(null);
      setInput('');
      useChatStore
        .getState()
        .append('Borrador cancelado.', 'bot', [
          'Reportar incidente',
          'Mis reportes',
          'Ayuda',
        ]);
      return;
    }
    if (
      guided &&
      /^(men[uú]( principal)?|mis reportes|ver mis reportes|ayuda)$/i.test(
        value
      )
    ) {
      setGuided(null);
      setComposingReport(false);
      setReference('');
    } else if (guided) {
      if (/^atr[aá]s$/i.test(value) && guided.step !== 'category') {
        const previous: GuidedReport =
          guided.step === 'location'
            ? { step: 'description', category: guided.category }
            : { step: 'category' };
        setGuided(previous);
        setInput(guided.step === 'location' ? guided.description : '');
        const prompt = guidedPrompt(previous);
        useChatStore.getState().append(value, 'user');
        useChatStore.getState().append(prompt.text, 'bot', prompt.actions);
        Keyboard.dismiss();
        return;
      }
      if (/^cancelar( reporte)?$/i.test(value)) {
        setGuided(null);
        setComposingReport(false);
        setReference('');
        setInput('');
        useChatStore.getState().append(value, 'user');
        useChatStore
          .getState()
          .append('Borrador cancelado.', 'bot', [
            'Reportar incidente',
            'Mis reportes',
            'Ayuda',
          ]);
        return;
      }
      if (/^escribir libremente$/i.test(value)) {
        setGuided(null);
        setInput('');
        useChatStore.getState().append(value, 'user');
        useChatStore
          .getState()
          .append(
            'Describe el incidente y su ubicación con tus palabras.',
            'bot',
            ['Cancelar']
          );
        return;
      }
      const natural = parseReportDraft(value, randomUUID());
      // A complete description can interrupt the guided flow at any step.
      if (!natural || (!natural.location && !natural.useCurrentLocation)) {
        const result = advanceGuided(guided, value, randomUUID());
        useChatStore.getState().append(value, 'user');
        setInput('');
        if (
          result.kind === 'retry' &&
          guided.step === 'category' &&
          value.length >= 20 &&
          !natural
        ) {
          preparePartialReport(value);
        } else if (result.kind === 'retry') {
          useChatStore
            .getState()
            .append(result.message, 'bot', guidedPrompt(guided).actions);
        } else if (result.kind === 'next') {
          setGuided(result.flow);
          const prompt = guidedPrompt(result.flow);
          useChatStore.getState().append(prompt.text, 'bot', prompt.actions);
          Keyboard.dismiss();
        } else {
          setGuided(null);
          setComposingReport(false);
          setDraft(result.draft);
          useChatStore
            .getState()
            .append(
              'Paso 4 de 4 · Decide si quieres adjuntar una foto y confirma el pin antes de enviar.',
              'bot',
              []
            );
          Keyboard.dismiss();
        }
        return;
      }
      setGuided(null);
    }
    const location = extractLocationReference(value, true);
    const currentLocation = mentionsCurrentLocation(value);
    if (
      draft &&
      (location || currentLocation) &&
      !parseReportDraft(value, randomUUID())
    ) {
      useChatStore.getState().append(value, 'user');
      setDraft({
        ...draft,
        location: currentLocation ? '' : location,
        useCurrentLocation: currentLocation,
      });
      useChatStore
        .getState()
        .append(
          'Actualicé la ubicación del borrador. Revisa el pin.',
          'bot',
          []
        );
      setInput('');
      return;
    }
    const parsed = parseReportDraft(value, randomUUID(), composingReport);
    if (parsed && !draft) {
      if (!parsed.location && !parsed.useCurrentLocation && !reference) {
        const onlyIntent =
          /^(?:(?:quiero|necesito|deseo)\s+)?(?:reportar|registrar|denunciar)\s+(?:un|una)\s+\S+[.!]?$/i.test(
            value
          );
        const next: GuidedReport =
          onlyIntent || parsed.description.length < 20
            ? { step: 'description', category: parsed.category }
            : {
                step: 'location',
                category: parsed.category,
                description: parsed.description,
              };
        setGuided(next);
        setComposingReport(true);
        setInput('');
        useChatStore.getState().append(value, 'user');
        const prompt = guidedPrompt(next);
        useChatStore.getState().append(prompt.text, 'bot', prompt.actions);
        Keyboard.dismiss();
        return;
      }
      setGuided(null);
      const next =
        reference && !parsed.location && !parsed.useCurrentLocation
          ? reference === 'Mi ubicación actual'
            ? { ...parsed, useCurrentLocation: true }
            : {
                ...parsed,
                location: reference,
                description: (parsed.description + ' en ' + reference).slice(
                  0,
                  1000
                ),
              }
          : parsed;
      useChatStore.getState().append(value, 'user');
      useChatStore
        .getState()
        .append(
          'Preparé el reporte. Revisa los datos, decide si quieres adjuntar una foto y confirma el pin antes de enviarlo.',
          'bot',
          []
        );
      setDraft(next);
      setReference('');
      setInput('');
      setComposingReport(false);
      Keyboard.dismiss();
      return;
    }
    if (
      /^(reportar|reportar incidente|reportar un incidente|reportar otro caso|quiero reportar|crear reporte|quiero crear un reporte|abrir formulario)$/i.test(
        value
      )
    ) {
      useChatStore.getState().append(value, 'user');
      const first: GuidedReport = { step: 'category' };
      const prompt = guidedPrompt(first);
      useChatStore.getState().append(prompt.text, 'bot', prompt.actions);
      setGuided(first);
      setComposingReport(true);
      setReference('');
      setInput('');
      return;
    }
    if (!draft && (location || currentLocation) && !composingReport) {
      useChatStore.getState().append(value, 'user');
      setReference(currentLocation ? 'Mi ubicación actual' : location);
      setComposingReport(true);
      useChatStore
        .getState()
        .append('Tengo la ubicación. ¿Qué incidente ocurrió?', 'bot', [
          'Cancelar',
        ]);
      setInput('');
      return;
    }
    if (/^(mis reportes|ver mis reportes)$/i.test(value) && navigation) {
      setGuided(null);
      setComposingReport(false);
      navigation.navigate('MyReports');
      return;
    }
    if (composingReport && /^cancelar$/i.test(value)) {
      setComposingReport(false);
      setReference('');
      useChatStore
        .getState()
        .append('Borrador cancelado.', 'bot', [
          'Reportar incidente',
          'Mis reportes',
          'Ayuda',
        ]);
      setInput('');
      return;
    }
    if (/^(men[uú]( principal)?|menu)$/i.test(value)) {
      setGuided(null);
      setComposingReport(false);
      useChatStore
        .getState()
        .append('¿En qué puedo ayudarte?', 'bot', [
          'Reportar incidente',
          'Mis reportes',
          'Números de emergencia',
          'Ayuda',
        ]);
      setInput('');
      return;
    }
    if (
      /^(ayuda|n[uú]meros de emergencia|ver emergencias|preguntas frecuentes)$/i.test(
        value
      )
    )
      setComposingReport(false);
    else if (composingReport) {
      useChatStore.getState().append(value, 'user');
      if (location || currentLocation) {
        setReference(currentLocation ? 'Mi ubicación actual' : location);
        useChatStore
          .getState()
          .append('Ya tengo la referencia. ¿Qué incidente ocurrió?', 'bot', [
            'Cancelar',
          ]);
      } else {
        preparePartialReport(value);
      }
      setInput('');
      return;
    }
    if (!disabled && send(value)) setInput('');
    else
      setNotice(
        'Sin conexión al asistente. Puedes preparar un reporte desde aquí.'
      );
  }
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={headerHeight}
      style={[styles.screen, { backgroundColor: colors.background }]}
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
        <View style={[styles.welcome, keyboardOpen && styles.welcomeEditing]}>
          {!keyboardOpen && <AssistantOrb active size={76} />}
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
          ref={listRef}
          inverted
          style={{ flex: 1 }}
          onContentSizeChange={() => {
            if (draft)
              listRef.current?.scrollToOffset({ offset: 0, animated: false });
          }}
          data={messages}
          keyExtractor={(message) => message.id}
          renderItem={({ item }) => <MessageBubble message={item} />}
          contentContainerStyle={{ paddingVertical: 12 }}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            draft ? (
              <ChatReportReview
                key={draft.id}
                draft={draft}
                onCancel={() => {
                  setDraft(null);
                  useChatStore
                    .getState()
                    .append('Borrador cancelado.', 'bot', [
                      'Reportar incidente',
                      'Mis reportes',
                      'Ayuda',
                    ]);
                }}
                onFinish={(message) => {
                  setDraft(null);
                  useChatStore
                    .getState()
                    .append(message, 'bot', [
                      'Reportar incidente',
                      'Mis reportes',
                      'Ayuda',
                    ]);
                }}
              />
            ) : undefined
          }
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
      {!typing && !keyboardOpen && (
        <View style={styles.replies}>
          {actions.map((reply, index) => (
            <ChatAction
              key={reply}
              label={reply}
              index={index}
              onPress={() => submit(reply)}
            />
          ))}
        </View>
      )}
      {!!notice && (
        <Text accessibilityRole="alert" style={{ color: colors.secondary }}>
          {notice}
        </Text>
      )}
      <View
        style={[
          styles.composer,
          {
            marginBottom: keyboardOpen ? 8 : inset + 10,
            backgroundColor: colors.surface,
            borderColor: colors.controlBorder,
          },
        ]}
      >
        <TextInput
          accessibilityLabel="Mensaje"
          placeholder={
            composingReport
              ? guided?.step === 'location'
                ? 'Escribe la ubicación…'
                : 'Describe qué ocurrió y dónde…'
              : 'Escribe tu pregunta o describe un incidente…'
          }
          placeholderTextColor={colors.muted}
          value={input}
          onFocus={() => setKeyboardOpen(true)}
          onBlur={() => setKeyboardOpen(false)}
          onChangeText={setInput}
          maxLength={1000}
          multiline
          style={[styles.input, { color: colors.text }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Enviar mensaje"
          disabled={typing || !input.trim()}
          onPress={() => submit(input)}
          style={[
            styles.send,
            { backgroundColor: colors.brandSurface },
            (typing || !input.trim()) && { opacity: 0.5 },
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
    </KeyboardAvoidingView>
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
  welcomeEditing: { justifyContent: 'flex-start', paddingVertical: 12 },
  welcomeTitle: {
    fontSize: 27,
    fontWeight: '700',
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  replies: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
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
