import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import WebView, { type WebViewMessageEvent } from 'react-native-webview';
import type { ComponentType, RefAttributes } from 'react';
import type { AndroidWebViewProps } from 'react-native-webview/lib/WebViewTypes';
import type { Coordinates, NearbyIncident } from '../../api/dashboard';
import { categoryFor } from '../dashboard/incidentPresentation';
import { mapDocument } from './mapDocument';
import type { MapPin } from './mapPresentation';

type Props = {
  dom?: { scrollEnabled?: boolean; nestedScrollEnabled?: boolean };
  label: string;
  center: Coordinates;
  mode: 'incidents' | 'picker' | 'preview';
  pin?: MapPin;
  incidents?: NearbyIncident[];
  userPosition?: Coordinates & { accuracy: number | null };
  editable?: boolean;
  onSelect?: (coordinate: Coordinates) => Promise<void>;
  onIncidentPress?: (reportIds: string[]) => Promise<void>;
  viewZoom?: number;
  showControls?: boolean;
};

type MapWebViewHandle = { injectJavaScript: (script: string) => void };
const NativeWebView = WebView as unknown as ComponentType<
  AndroidWebViewProps & RefAttributes<MapWebViewHandle>
>;
const documentSource = { html: mapDocument, baseUrl: 'https://halo.invalid' };

export default function HaloMap({
  dom,
  label,
  center,
  mode,
  pin,
  incidents,
  userPosition,
  editable,
  onSelect,
  onIncidentPress,
  viewZoom,
  showControls,
}: Props) {
  const webView = useRef<MapWebViewHandle>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const payload = useMemo(
    () =>
      JSON.stringify({
        center,
        mode,
        pin,
        userPosition,
        editable,
        viewZoom,
        showControls,
        canSelectIncident: Boolean(onIncidentPress),
        incidents: incidents?.map((item) => ({
          reportId: item.reportId,
          title: item.title,
          category: item.category,
          latitude: item.latitude,
          longitude: item.longitude,
          color: categoryFor(item.category).color,
        })),
      })
        .replace(/</g, '\\u003c')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029'),
    [
      center,
      mode,
      pin,
      userPosition,
      editable,
      viewZoom,
      showControls,
      onIncidentPress,
      incidents,
    ]
  );

  useEffect(() => {
    if (loaded)
      webView.current?.injectJavaScript(
        'window.haloUpdate(' + payload + '); true;'
      );
  }, [loaded, payload]);

  const receive = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const message: unknown = JSON.parse(event.nativeEvent.data);
        if (
          !message ||
          typeof message !== 'object' ||
          !('type' in message) ||
          !('data' in message)
        )
          return;
        const data = message.data;
        if (
          message.type === 'select' &&
          editable &&
          data &&
          typeof data === 'object' &&
          'latitude' in data &&
          'longitude' in data &&
          typeof data.latitude === 'number' &&
          typeof data.longitude === 'number' &&
          Number.isFinite(data.latitude) &&
          Number.isFinite(data.longitude) &&
          Math.abs(data.latitude) <= 90 &&
          Math.abs(data.longitude) <= 180
        ) {
          void onSelect?.({
            latitude: data.latitude,
            longitude: data.longitude,
          }).catch(() => undefined);
        }
        if (message.type === 'incidents' && Array.isArray(data)) {
          const ids = data.filter(
            (id): id is string =>
              typeof id === 'string' &&
              Boolean(incidents?.some((item) => item.reportId === id))
          );
          if (ids.length) void onIncidentPress?.(ids).catch(() => undefined);
        }
      } catch {
        // Ignore malformed messages from the map document.
      }
    },
    [editable, incidents, onSelect, onIncidentPress]
  );

  return (
    <View
      style={{ flex: 1, backgroundColor: '#eef1ef' }}
      accessibilityLabel={label}
    >
      <NativeWebView
        ref={webView}
        source={documentSource}
        originWhitelist={['https://*', 'about:*']}
        onShouldStartLoadWithRequest={(request) =>
          request.url === 'about:blank' ||
          request.url.startsWith('https://halo.invalid')
        }
        onLoadEnd={() => setLoaded(true)}
        onError={() => {
          setFailed(true);
          setLoaded(false);
        }}
        onMessage={receive}
        nestedScrollEnabled={dom?.nestedScrollEnabled}
        javaScriptEnabled
        style={{ flex: 1, backgroundColor: '#eef1ef' }}
      />
      {failed && (
        <Text accessibilityRole="alert">No se pudo cargar el mapa.</Text>
      )}
    </View>
  );
}
