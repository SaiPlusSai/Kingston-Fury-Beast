'use dom';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Map as MapLibreMap,
  Marker,
  Popup,
  setWorkerUrl,
} from 'maplibre-gl/dist/maplibre-gl-csp';
import type {
  LngLat,
  LngLatLike,
  StyleSpecification,
  Map as MapLibreMapInstance,
  Marker as MarkerInstance,
} from 'maplibre-gl';
import mapWorker from 'maplibre-gl/dist/maplibre-gl-csp-worker';
import type { DOMProps } from 'expo/dom';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Coordinates, NearbyIncident } from '../../api/dashboard';
import { categoryFor, formatDistance } from '../dashboard/incidentPresentation';
import { groupIncidents, type MapPin } from './mapPresentation';

// Same default basemap as the HALO web client.
const baseStyle =
  'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';
if (typeof window !== 'undefined') {
  setWorkerUrl(
    URL.createObjectURL(new Blob([mapWorker], { type: 'text/javascript' }))
  );
}
const fallbackStyle: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    },
  },
  layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
};

type Props = {
  dom?: DOMProps;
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

function lngLat({ longitude, latitude }: Coordinates): LngLatLike {
  return [longitude, latitude];
}

function coordinates({ lng, lat }: LngLat): Coordinates {
  return { longitude: lng, latitude: lat };
}

function addIncidentMarker(
  map: MapLibreMapInstance,
  group: NearbyIncident[],
  onPress?: (reportIds: string[]) => Promise<void>
) {
  const [incident] = group;
  const { label, color } = categoryFor(incident.category);
  if (group.length === 1) {
    const content = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = incident.title;
    content.append(
      title,
      document.createElement('br'),
      `${label} · ${formatDistance(incident.distanceKm)}`
    );
    const marker = new Marker({ color })
      .setLngLat(lngLat(incident))
      .setPopup(new Popup({ offset: 30 }).setDOMContent(content))
      .addTo(map);
    marker.getElement().setAttribute('aria-label', incident.title);
    if (onPress) {
      marker.getElement().addEventListener('click', (event) => {
        event.stopPropagation();
        void onPress([incident.reportId]);
      });
    }
    return marker;
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = String(group.length);
  button.setAttribute('aria-label', `${group.length} incidentes: ${label}`);
  Object.assign(button.style, {
    backgroundColor: color,
    border: '2px solid white',
    borderRadius: '18px',
    minWidth: '32px',
    padding: '6px',
    color: 'white',
    fontWeight: 'bold',
    cursor: 'pointer',
  });
  button.onclick = (event) => {
    event.stopPropagation();
    if (onPress) {
      void onPress(group.map((item) => item.reportId));
      return;
    }
    map.easeTo({ center: lngLat(incident), zoom: map.getZoom() + 1.6 });
  };
  return new Marker({ element: button }).setLngLat(lngLat(incident)).addTo(map);
}

export default function HaloMap({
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
  const initialCenter = useRef(center);
  const zoom = mode === 'incidents' ? 12 : 15;
  const [map, setMap] = useState<MapLibreMapInstance>();
  const [status, setStatus] = useState('Cargando mapa…');
  const { latitude, longitude } = center;

  const attachMap = useCallback(
    (container: HTMLDivElement | null) => {
      if (!container) return;
      let instance: MapLibreMapInstance;
      try {
        instance = new MapLibreMap({
          container,
          style: baseStyle,
          center: lngLat(initialCenter.current),
          zoom,
          maxZoom: 20,
          interactive: mode !== 'preview',
          dragRotate: false,
          pitchWithRotate: false,
          attributionControl: { compact: true },
        });
      } catch {
        setStatus('Mapa no disponible en este dispositivo.');
        return;
      }

      let fallback = false;
      let ready = false;
      let fallbackTimeout: ReturnType<typeof setTimeout> | undefined;
      const startFallback = () => {
        if (fallback) return;
        fallback = true;
        instance.setStyle(fallbackStyle);
        fallbackTimeout = setTimeout(() => {
          if (!ready) setStatus('No se pudo cargar el mapa.');
        }, 9000);
      };
      const timeout = setTimeout(() => {
        if (!ready) startFallback();
      }, 9000);
      instance.on('error', () => {
        if (instance.isStyleLoaded()) return;
        if (fallback) setStatus('No se pudo cargar el mapa.');
        else startFallback();
      });
      instance.on('idle', () => {
        ready = true;
        clearTimeout(timeout);
        clearTimeout(fallbackTimeout);
        setStatus('');
      });
      const resize = new ResizeObserver(() => instance.resize());
      resize.observe(container);
      setMap(instance);
      return () => {
        clearTimeout(timeout);
        clearTimeout(fallbackTimeout);
        resize.disconnect();
        instance.remove();
      };
    },
    [mode, zoom]
  );

  useEffect(() => {
    map?.jumpTo({ center: [longitude, latitude] });
  }, [map, latitude, longitude]);

  useEffect(() => {
    if (map && viewZoom !== undefined) map.jumpTo({ zoom: viewZoom });
  }, [map, viewZoom]);

  useEffect(() => {
    if (!map || mode !== 'picker') return;
    const enable = Boolean(editable);
    for (const handler of [
      map.dragPan,
      map.doubleClickZoom,
      map.scrollZoom,
      map.touchZoomRotate,
      map.keyboard,
      map.boxZoom,
    ]) {
      if (enable) handler.enable();
      else handler.disable();
    }
    const click = map.on('click', (event) => {
      if (enable) void onSelect?.(coordinates(event.lngLat));
    });
    return () => click.unsubscribe();
  }, [map, mode, editable, onSelect]);

  useEffect(() => {
    if (!map || !pin) return;
    const marker = new Marker({
      color: pin.color,
      draggable: Boolean(editable),
    })
      .setLngLat(lngLat(pin))
      .addTo(map);
    marker.getElement().setAttribute('aria-label', 'Ubicación del incidente');
    marker.on('dragend', () => {
      if (editable) void onSelect?.(coordinates(marker.getLngLat()));
    });
    return () => {
      marker.remove();
    };
  }, [map, pin, editable, onSelect]);

  useEffect(() => {
    if (!map || !incidents?.length) return;
    let markers: MarkerInstance[] = [];
    const draw = () => {
      markers.forEach((marker) => marker.remove());
      const bounds = map.getBounds();
      markers = groupIncidents(
        incidents,
        bounds.getNorth() - bounds.getSouth()
      ).map((group) => addIncidentMarker(map, group, onIncidentPress));
    };
    draw();
    const zoomEnd = map.on('zoomend', draw);
    return () => {
      zoomEnd.unsubscribe();
      markers.forEach((marker) => marker.remove());
    };
  }, [map, incidents, onIncidentPress]);

  useEffect(() => {
    if (!map || !userPosition) return;
    const element = document.createElement('div');
    element.setAttribute('role', 'img');
    element.setAttribute('aria-label', 'Tu ubicación');
    const dot = document.createElement('div');
    Object.assign(dot.style, {
      width: '14px',
      height: '14px',
      backgroundColor: '#367458',
      border: '2px solid white',
      borderRadius: '50%',
      position: 'absolute',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
    });
    element.append(dot);
    const marker = new Marker({ element })
      .setLngLat(lngLat(userPosition))
      .addTo(map);
    const updateAccuracy = () => {
      const groundWidth =
        40075017 * Math.cos((userPosition.latitude * Math.PI) / 180);
      const pixels =
        (512 * 2 ** map.getZoom() * (userPosition.accuracy ?? 0)) / groundWidth;
      const diameter = Math.max(16, Math.min(pixels * 2, 2048));
      Object.assign(element.style, {
        width: `${diameter}px`,
        height: `${diameter}px`,
        borderRadius: '50%',
        backgroundColor: '#4C9F7022',
        border: '1px solid #4C9F7066',
        pointerEvents: 'none',
      });
    };
    updateAccuracy();
    const zoomChange = map.on('zoom', updateAccuracy);
    return () => {
      zoomChange.unsubscribe();
      marker.remove();
    };
  }, [map, userPosition]);

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#eef1ef' }}>
      <div
        ref={attachMap}
        aria-label={label}
        style={{ position: 'absolute', inset: 0 }}
      />
      {status && (
        <div
          role="status"
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            padding: '4px 8px',
            background: 'white',
            borderRadius: 6,
            font: '13px sans-serif',
            pointerEvents: 'none',
          }}
        >
          {status}
        </div>
      )}
      {showControls && map && (
        <div
          className="maplibregl-ctrl-group"
          style={{ position: 'absolute', top: 12, right: 12 }}
        >
          <button
            type="button"
            aria-label="Acercar mapa"
            onClick={() => map.zoomIn()}
          >
            +
          </button>
          <button
            type="button"
            aria-label="Alejar mapa"
            onClick={() => map.zoomOut()}
          >
            −
          </button>
          <button
            type="button"
            aria-label="Centrar ubicación"
            onClick={() =>
              map.easeTo({ center: lngLat({ latitude, longitude }), zoom })
            }
          >
            ◎
          </button>
        </div>
      )}
    </div>
  );
}
