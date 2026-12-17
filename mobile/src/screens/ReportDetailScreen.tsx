import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useForegroundRefresh } from '../hooks/useForegroundRefresh';
import { useGlassInset } from '../navigation/GlassInsetContext';
import { useHaloStyles, type ThemeColors, type ThemeUI } from '../theme';
import { isAxiosError } from 'axios';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Pressable,
  Share,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { api, type ApiResponse } from '../api/client';
import { PhotoGallery } from '../components/PhotoGallery';
import { ActivityTimeline } from '../components/ActivityTimeline';
import { ReportLocationMap } from '../components/ReportLocationMap';
import { reportPresentation } from '../chat/reportPresentation';
import type { MyReportsStackParamList } from '../types/navigation';
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  type ReportItem,
} from '../types/report';

type DetailErrorKind = 'not-found' | 'deleted' | 'forbidden' | 'network';

export function ReportDetailScreen({
  navigation,
  route,
}: NativeStackScreenProps<MyReportsStackParamList, 'ReportDetail'>) {
  const { styles, colors } = useHaloStyles(makeStyles);
  const glassInset = useGlassInset();

  const { reportId } = route.params;
  const [report, setReport] = useState<ReportItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorKind, setErrorKind] = useState<DetailErrorKind | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const hasReport = useRef(false);
  const refresh = useCallback(() => setRetryCount((value) => value + 1), []);
  useForegroundRefresh(refresh, 45000);
  const [comment, setComment] = useState('');
  const [commentMessage, setCommentMessage] = useState('');
  const [sending, setSending] = useState(false);

  async function sendComment() {
    if (!comment.trim() || sending) return;
    setSending(true);
    setCommentMessage('');
    try {
      await api.post(`/reports/${encodeURIComponent(reportId)}/comments`, {
        comment: comment.trim(),
      });
      setComment('');
      setCommentMessage('Comentario enviado.');
      setRetryCount((value) => value + 1);
    } catch {
      setCommentMessage('No se pudo enviar el comentario.');
    } finally {
      setSending(false);
    }
  }

  useEffect(() => {
    let active = true;
    void api
      .get<ApiResponse<ReportItem>>(
        `/reports/${encodeURIComponent(reportId)}`,
        { params: { includeHistory: true } }
      )
      .then(({ data }) => {
        if (!active) return;
        const item = data.data;

        if (!item) {
          setErrorKind('not-found');
          setErrorMessage('No se encontró el reporte solicitado.');
          setReport(null);
          return;
        }

        if (item.status === 'deleted') {
          setReport(item);
          setErrorKind('deleted');
          setErrorMessage(
            'Este reporte fue eliminado y ya no está disponible.'
          );
          return;
        }

        hasReport.current = true;
        setErrorKind(null);
        setReport(item);
      })
      .catch((failure: unknown) => {
        if (!active) return;
        if (
          hasReport.current &&
          (!isAxiosError(failure) ||
            ![403, 404].includes(failure.response?.status ?? 0))
        )
          return;
        if (isAxiosError(failure)) {
          const status = failure.response?.status;
          if (status === 404) {
            setErrorKind('not-found');
            setErrorMessage('El reporte no existe o fue eliminado.');
          } else if (status === 403) {
            setErrorKind('forbidden');
            setErrorMessage(
              'No tienes autorización para consultar este reporte.'
            );
          } else {
            setErrorKind('network');
            setErrorMessage(
              'No se pudo cargar el detalle del reporte. Revisa tu conexión.'
            );
          }
        } else {
          setErrorKind('network');
          setErrorMessage('Ocurrió un error al consultar el reporte.');
        }
        setReport(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reportId, retryCount]);

  if (loading) {
    return (
      <View style={styles.center} testID="report-detail-loading">
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.muted}>Cargando detalle del reporte…</Text>
      </View>
    );
  }

  if (errorKind || !report) {
    return (
      <View style={styles.center} testID="report-detail-error">
        <Text style={styles.errorTitle}>
          {errorKind === 'forbidden'
            ? 'Acceso denegado'
            : errorKind === 'deleted'
              ? 'Reporte eliminado'
              : errorKind === 'not-found'
                ? 'Reporte no encontrado'
                : 'Error de conexión'}
        </Text>
        <Text style={styles.muted}>{errorMessage}</Text>
        {errorKind === 'deleted' && report && (
          <Text style={styles.muted}>{report.title}</Text>
        )}
        <View style={styles.errorActions}>
          {errorKind === 'network' && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reintentar carga de reporte"
              onPress={() => {
                setLoading(true);
                setErrorKind(null);
                setErrorMessage('');
                setRetryCount((n) => n + 1);
              }}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Reintentar</Text>
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver a Mis Reportes"
            onPress={() => navigation.navigate('MyReportsList')}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryBtnText}>Ir a Mis Reportes</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const photos =
    report.imageUrls && report.imageUrls.length > 0
      ? report.imageUrls
      : report.imageUrl
        ? [report.imageUrl]
        : [];
  const presentation = reportPresentation(report);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[
        styles.container,
        glassInset > 0 && { paddingBottom: glassInset + 12 },
      ]}
      testID="report-detail-content"
    >
      <View style={styles.badges}>
        <Text style={styles.idBadge}>{report.reportId}</Text>
        <Text style={styles.statusBadge}>
          {STATUS_LABELS[report.status] || report.status}
        </Text>
        <Text style={styles.priorityBadge}>
          Prioridad: {PRIORITY_LABELS[report.priority] || report.priority}
        </Text>
      </View>

      <Text accessibilityRole="header" style={styles.title}>
        {presentation.title}
      </Text>
      <Text style={styles.category}>Categoría: {report.category}</Text>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>Descripción</Text>
        <Text style={styles.body}>{report.description}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>Ubicación</Text>
        <Text style={styles.body}>
          {presentation.location || 'Ubicación registrada'}
        </Text>
        <Text style={styles.muted}>
          {report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}
        </Text>
        <ReportLocationMap
          latitude={report.latitude}
          longitude={report.longitude}
        />
      </View>

      {!!report.adminNotes && (
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Notas de atención</Text>
          <Text style={styles.body}>{report.adminNotes}</Text>
        </View>
      )}

      {photos.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Evidencia fotográfica</Text>
          <PhotoGallery photos={photos} />
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>Seguimiento</Text>
        {report.activityLog ? (
          <ActivityTimeline events={report.activityLog} />
        ) : (
          <>
            <Text style={styles.body}>
              • Creado: {new Date(report.createdAt).toLocaleString()}
            </Text>
            {!!report.updatedAt && (
              <Text style={styles.body}>
                • Última actualización:{' '}
                {new Date(report.updatedAt).toLocaleString()}
              </Text>
            )}
            {!!report.resolvedAt && (
              <Text style={styles.body}>
                • Resuelto: {new Date(report.resolvedAt).toLocaleString()}
              </Text>
            )}
          </>
        )}
      </View>
      <View style={styles.card}>
        <Text style={styles.sectionLabel}>Añadir comentario</Text>
        <TextInput
          accessibilityLabel="Comentario"
          multiline
          maxLength={1000}
          value={comment}
          onChangeText={setComment}
          style={styles.body}
        />
        <Pressable
          accessibilityRole="button"
          disabled={sending || !comment.trim()}
          style={styles.secondaryBtn}
          onPress={() => {
            void sendComment();
          }}
        >
          <Text style={styles.secondaryBtnText}>Enviar comentario</Text>
        </Pressable>
        {!!commentMessage && (
          <Text accessibilityRole="alert" style={styles.muted}>
            {commentMessage}
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          style={styles.secondaryBtn}
          onPress={() => {
            void Share.share({
              message: 'Referencia del reporte HALO: ' + reportId,
            }).catch(() => undefined);
          }}
        >
          <Text style={styles.secondaryBtnText}>Compartir referencia</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function makeStyles(colors: ThemeColors, ui: ThemeUI) {
  return StyleSheet.create({
    scroll: { flex: 1, backgroundColor: colors.background },
    container: {
      padding: 16,
      paddingBottom: 28,
      gap: 14,
      width: '100%',
      maxWidth: 690,
      alignSelf: 'center',
    },
    center: {
      flex: 1,
      backgroundColor: colors.background,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      gap: 12,
    },
    badges: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    idBadge: {
      color: colors.secondary,
      backgroundColor: colors.surface,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
      fontSize: 12,
      fontWeight: '700',
    },
    statusBadge: {
      color: colors.forestDeep,
      backgroundColor: colors.greenTint,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
      fontSize: 12,
      fontWeight: '700',
    },
    priorityBadge: {
      color: colors.amber,
      backgroundColor: colors.amberTint,
      borderColor: colors.accent,
      borderWidth: 1,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
      fontSize: 12,
      fontWeight: '600',
    },
    title: ui.title,
    category: {
      color: colors.forest,
      fontSize: 14,
      fontWeight: '600',
    },
    card: {
      ...ui.card,
      padding: 16,
      gap: 8,
    },
    sectionLabel: {
      color: colors.forestDeep,
      fontSize: 15,
      fontWeight: '700',
    },
    body: {
      color: colors.text,
      fontSize: 15,
      lineHeight: 22,
    },
    muted: {
      color: colors.muted,
      fontSize: 13,
      textAlign: 'center',
    },
    gallery: {
      gap: 10,
      paddingTop: 4,
    },
    photo: {
      width: 140,
      height: 140,
      borderRadius: 10,
    },
    errorTitle: {
      color: colors.danger,
      fontSize: 20,
      fontWeight: '800',
    },
    errorActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: 10,
      marginTop: 8,
    },
    primaryBtn: {
      backgroundColor: colors.brandSurface,
      paddingHorizontal: 18,
      paddingVertical: 10,
      borderRadius: 10,
    },
    primaryBtnText: {
      color: colors.onForest,
      fontWeight: '700',
    },
    secondaryBtn: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      paddingHorizontal: 18,
      paddingVertical: 10,
      borderRadius: 10,
    },
    secondaryBtnText: {
      color: colors.forestDeep,
      fontWeight: '600',
    },
  });
}
