import React, { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { api, type ApiResponse } from '../api/client';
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
  const { reportId } = route.params;
  const [report, setReport] = useState<ReportItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorKind, setErrorKind] = useState<DetailErrorKind | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    void api
      .get<ApiResponse<ReportItem>>(`/reports/${encodeURIComponent(reportId)}`)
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
          setErrorKind('deleted');
          setErrorMessage(
            'Este reporte fue eliminado y ya no está disponible.'
          );
          setReport(null);
          return;
        }

        setReport(item);
      })
      .catch((failure: unknown) => {
        if (!active) return;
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
        <ActivityIndicator size="large" color="#38BDF8" />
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

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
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
        {report.title}
      </Text>
      <Text style={styles.category}>Categoría: {report.category}</Text>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>Descripción</Text>
        <Text style={styles.body}>{report.description}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>Ubicación</Text>
        <Text style={styles.body}>
          {report.location || report.exactZone || 'Ubicación registrada'}
        </Text>
        <Text style={styles.muted}>
          {report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}
        </Text>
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
          <ScrollView horizontal contentContainerStyle={styles.gallery}>
            {photos.map((uri, index) => (
              <Image
                key={`${uri}-${index}`}
                source={{ uri }}
                accessibilityLabel={`Evidencia ${index + 1}`}
                style={styles.photo}
              />
            ))}
          </ScrollView>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>Seguimiento</Text>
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
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: '#0F172A' },
  container: { padding: 16, gap: 14 },
  center: {
    flex: 1,
    backgroundColor: '#0F172A',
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
    color: '#CBD5E1',
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    fontSize: 12,
    fontWeight: '700',
  },
  statusBadge: {
    color: '#0F172A',
    backgroundColor: '#38BDF8',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    fontSize: 12,
    fontWeight: '700',
  },
  priorityBadge: {
    color: '#FDE68A',
    backgroundColor: '#1E293B',
    borderColor: '#F59E0B',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '800',
  },
  category: {
    color: '#7DD3FC',
    fontSize: 14,
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  sectionLabel: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  body: {
    color: '#F8FAFC',
    fontSize: 15,
    lineHeight: 22,
  },
  muted: {
    color: '#94A3B8',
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
    color: '#FCA5A5',
    fontSize: 20,
    fontWeight: '800',
  },
  errorActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  primaryBtn: {
    backgroundColor: '#38BDF8',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  primaryBtnText: {
    color: '#0F172A',
    fontWeight: '700',
  },
  secondaryBtn: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  secondaryBtnText: {
    color: '#E2E8F0',
    fontWeight: '600',
  },
});
