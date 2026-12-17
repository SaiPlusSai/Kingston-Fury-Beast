import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useScreenActive } from '../hooks/useScreenActive';
import { useHaloTheme } from '../theme';

const guides = {
  home: {
    title: 'Inicio y mapa',
    steps: [
      [
        'Tu resumen',
        'Consulta tus reportes activos, los incidentes cercanos de hoy y las alertas sin leer. Los datos se actualizan mientras visitas Inicio.',
      ],
      [
        'Explora el mapa',
        'Pulsa Ampliar para ver el mapa a pantalla completa. Acerca o aleja con dos dedos y toca un marcador para conocer el incidente.',
      ],
      [
        'Crea un reporte',
        'Pulsa Crear reporte o desliza la barra inferior hasta Reportar para comenzar.',
      ],
    ],
  },
  reports: {
    title: 'Mis reportes',
    steps: [
      [
        'Seguimiento',
        'Aquí aparecen tus reportes y su estado actual. La lista se actualiza automáticamente mientras la consultas.',
      ],
      [
        'Filtra la lista',
        'Abre Filtros para elegir estados y categorías. Puedes combinar varias opciones y limpiar los filtros.',
      ],
      [
        'Abre un reporte',
        'Toca una fila para ver su detalle, evidencias y actividad disponible.',
      ],
    ],
  },
  create: {
    title: 'Crear reporte',
    steps: [
      [
        'Describe lo ocurrido',
        'Escribe un título breve y una descripción de al menos 20 caracteres. Elige la categoría que mejor corresponda.',
      ],
      [
        'Ubica el incidente',
        'Usa tu ubicación o toca el mapa para colocar el punto. Puedes arrastrar el marcador para ajustarlo.',
      ],
      [
        'Revisa y envía',
        'Adjunta fotos si las tienes. Revisa los datos antes de enviar. Sin conexión puedes guardar para enviar después.',
      ],
    ],
  },
  chat: {
    title: 'Asistente',
    steps: [
      [
        'Conversa con HALO',
        'Escribe una pregunta sobre reportes o incidentes. El asistente responde a través de la conexión en tiempo real.',
      ],
      [
        'Respuestas rápidas',
        'Cuando aparezcan sugerencias, tócalas para enviar una respuesta. También puedes escribir con tus propias palabras.',
      ],
      [
        'Cambia de asistente',
        'Abre la opción de asistente en la cabecera para elegir otro personaje. Si se pierde la conexión, la app intentará recuperarla.',
      ],
    ],
  },
  profile: {
    title: 'Perfil',
    steps: [
      [
        'Datos personales',
        'Consulta y edita tu nombre y teléfono. Tu correo identifica tu cuenta.',
      ],
      [
        'Preferencias',
        'Cambia entre apariencia clara y oscura. Desde aquí también puedes revisar los permisos y las notificaciones.',
      ],
      [
        'Ayuda disponible',
        'Abre Guía de uso para repetir cualquier sección de esta guía. Puedes cerrar sesión al final de tu perfil.',
      ],
    ],
  },
} as const;
export type GuideSection = keyof typeof guides;
type GuideContextValue = {
  ready: boolean;
  seen: Partial<Record<GuideSection, boolean>>;
  open: (section: GuideSection | 'menu') => void;
};
const GuideContext = createContext<GuideContextValue | null>(null);

export function GuideProvider({
  userId,
  children,
}: {
  userId: string;
  children: React.ReactNode;
}) {
  const { colors } = useHaloTheme();
  const [seen, setSeen] = useState<Partial<Record<GuideSection, boolean>>>({});
  const [ready, setReady] = useState(false);
  const [current, setCurrent] = useState<GuideSection | 'menu' | null>(null);
  const [step, setStep] = useState(0);
  const storageKey = 'halo.mobile.guides.' + userId;
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (active && raw) {
          try {
            setSeen(JSON.parse(raw) as Partial<Record<GuideSection, boolean>>);
          } catch {
            /* start fresh */
          }
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [storageKey]);
  const open = useCallback((section: GuideSection | 'menu') => {
    setStep(0);
    setCurrent(section);
  }, []);
  function close() {
    if (current && current !== 'menu') {
      const next = { ...seen, [current]: true };
      setSeen(next);
      void AsyncStorage.setItem(storageKey, JSON.stringify(next)).catch(
        () => undefined
      );
    }
    setCurrent(null);
  }
  const guide = current && current !== 'menu' ? guides[current] : null;
  return (
    <GuideContext.Provider value={{ ready, seen, open }}>
      {children}
      <Modal
        visible={current !== null}
        transparent
        animationType="fade"
        onRequestClose={close}
      >
        <View style={styles.overlay}>
          <SafeAreaView
            edges={['bottom']}
            style={[styles.sheet, { backgroundColor: colors.surface }]}
          >
            {current === 'menu' ? (
              <>
                <Text
                  accessibilityRole="header"
                  style={[styles.title, { color: colors.text }]}
                >
                  Guía de uso
                </Text>
                <Text style={{ color: colors.secondary }}>
                  Elige una sección para volver a verla.
                </Text>
                {(Object.keys(guides) as GuideSection[]).map((key) => (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    style={[styles.menuRow, { borderColor: colors.border }]}
                    onPress={() => open(key)}
                  >
                    <Text style={{ color: colors.text, fontSize: 16 }}>
                      {guides[key].title}
                    </Text>
                  </Pressable>
                ))}
                <Pressable
                  accessibilityRole="button"
                  onPress={close}
                  style={styles.button}
                >
                  <Text style={{ color: colors.forestDeep }}>Cerrar</Text>
                </Pressable>
              </>
            ) : (
              guide && (
                <>
                  <Text style={{ color: colors.secondary, fontSize: 13 }}>
                    {guide.title} · {step + 1} de {guide.steps.length}
                  </Text>
                  <Text
                    accessibilityRole="header"
                    style={[styles.title, { color: colors.text }]}
                  >
                    {guide.steps[step][0]}
                  </Text>
                  <Text style={[styles.body, { color: colors.secondary }]}>
                    {guide.steps[step][1]}
                  </Text>
                  <View style={styles.actions}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={close}
                      style={styles.button}
                    >
                      <Text
                        style={{ color: colors.forestDeep, fontWeight: '600' }}
                      >
                        Omitir
                      </Text>
                    </Pressable>
                    {step > 0 && (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => setStep(step - 1)}
                        style={styles.button}
                      >
                        <Text style={{ color: colors.forestDeep }}>Atrás</Text>
                      </Pressable>
                    )}
                    <Pressable
                      accessibilityRole="button"
                      onPress={() =>
                        step + 1 < guide.steps.length
                          ? setStep(step + 1)
                          : close()
                      }
                      style={[
                        styles.button,
                        {
                          backgroundColor: colors.brandSurface,
                          borderRadius: 12,
                        },
                      ]}
                    >
                      <Text
                        style={{ color: colors.onForest, fontWeight: '700' }}
                      >
                        {step + 1 === guide.steps.length
                          ? 'Terminar'
                          : 'Siguiente'}
                      </Text>
                    </Pressable>
                  </View>
                </>
              )
            )}
          </SafeAreaView>
        </View>
      </Modal>
    </GuideContext.Provider>
  );
}
export function useGuideMenu() {
  return useContext(GuideContext)?.open;
}
export function useSectionGuide(section: GuideSection) {
  const guide = useContext(GuideContext);
  const active = useScreenActive();
  const ready = guide?.ready;
  const seen = guide?.seen[section];
  const open = guide?.open;
  useEffect(() => {
    if (active && ready && !seen && open) open(section);
  }, [active, ready, seen, section, open]);
}
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.38)',
  },
  sheet: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 12,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    gap: 12,
  },
  title: { fontSize: 25, fontWeight: '700', letterSpacing: -0.5 },
  body: { fontSize: 17, lineHeight: 25 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 8,
  },
  button: {
    minHeight: 48,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuRow: { minHeight: 48, justifyContent: 'center', borderBottomWidth: 1 },
});
