import { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, MapPin } from 'lucide-react';
import AwsLocationMap from '../../components/common/AwsLocationMap';
import MapAvailabilityBoundary from '../../components/common/MapAvailabilityBoundary';
import Button from '../../components/ui/Button';

const LA_PAZ = [-68.135, -16.498];

function locationError(error) {
  if (error.code === 1)
    return 'El navegador no tiene permiso de ubicación. Habilítalo para HALO o elige un punto en el mapa.';
  if (error.code === 3)
    return 'La ubicación tardó demasiado. Intenta de nuevo o elige un punto en el mapa.';
  return 'No se pudo obtener la ubicación. Revisa la señal o elige un punto en el mapa.';
}

export default function ConfidentialLocationPicker({ value, onChange, disabled }) {
  const [center, setCenter] = useState(LA_PAZ);
  const [coordinates, setCoordinates] = useState({
    latitude: '',
    longitude: '',
  });
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const generation = useRef(0);
  useEffect(
    () => () => {
      generation.current += 1;
    },
    [],
  );

  const selectPoint = useCallback(
    (point, source = 'map') => {
      const latitude = Number(point.latitude.toFixed(6));
      const longitude = Number(point.longitude.toFixed(6));
      setCoordinates({
        latitude: String(latitude),
        longitude: String(longitude),
      });
      setError('');
      onChange({
        latitude,
        longitude,
        source,
        ...(source === 'device' && { accuracy: point.accuracy }),
      });
    },
    [onChange],
  );

  const mapClick = useCallback(
    (point) => {
      if (disabled || locating) return;
      selectPoint(point);
    },
    [selectPoint, disabled, locating],
  );

  // The shared map registers its click handler on mount. Keep its callback current.
  const mapClickRef = useRef(mapClick);
  mapClickRef.current = mapClick;
  const handleMapClick = useCallback((point) => mapClickRef.current(point), []);

  function locate() {
    if (disabled || locating) return;
    setError('');
    onChange(null);
    if (!window.isSecureContext || !navigator.geolocation) {
      setError(
        'La ubicación del dispositivo requiere HTTPS o localhost. También puedes elegir un punto en el mapa.',
      );
      return;
    }
    const current = ++generation.current;
    setLocating(true);
    const fail = (message) => {
      if (current !== generation.current) return;
      setLocating(false);
      setError(message);
    };
    try {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (current !== generation.current) return;
          setLocating(false);
          const { latitude, longitude, accuracy } = coords;
          if (
            ![latitude, longitude, accuracy].every(Number.isFinite) ||
            Math.abs(latitude) > 90 ||
            Math.abs(longitude) > 180 ||
            accuracy <= 0
          ) {
            setError('El dispositivo devolvió una ubicación inválida.');
            return;
          }
          selectPoint({ latitude, longitude, accuracy }, 'device');
          setCenter([longitude, Math.max(-85.0511, Math.min(85.0511, latitude))]);
        },
        (failure) => fail(locationError(failure)),
        { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
      );
    } catch {
      fail('No se pudo solicitar la ubicación. Elige un punto en el mapa.');
    }
  }

  function edit(event) {
    const next = { ...coordinates, [event.target.name]: event.target.value };
    setCoordinates(next);
    const latitude = Number(next.latitude);
    const longitude = Number(next.longitude);
    if (
      !next.latitude.trim() ||
      !next.longitude.trim() ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    ) {
      onChange(null);
      setError('Introduce una latitud entre -90 y 90 y una longitud entre -180 y 180.');
      return;
    }
    setError('');
    onChange({ latitude, longitude, source: 'map' });
  }

  function centerOnSelection() {
    if (value) setCenter([value.longitude, Math.max(-85.0511, Math.min(85.0511, value.latitude))]);
  }

  const markers = value
    ? [
        {
          latitude: Math.max(-85.0511, Math.min(85.0511, value.latitude)),
          longitude: value.longitude,
          color: '#a32c67',
        },
      ]
    : [];

  return (
    <div className="cr-flow">
      <p>
        Indica dónde ocurrió el hecho. Puedes usar el dispositivo o seleccionar el punto
        directamente en el mapa.
      </p>
      <Button
        type="button"
        variant="secondary"
        className="cr-fit"
        leftIcon={<Crosshair size={18} />}
        disabled={disabled || locating}
        onClick={locate}
      >
        {locating ? 'Obteniendo ubicación…' : 'Usar ubicación del dispositivo'}
      </Button>
      <div
        className="h-80 overflow-hidden rounded-xl border border-border"
        aria-label="Seleccionar ubicación en el mapa"
      >
        <MapAvailabilityBoundary
          fallback={
            <p role="alert">
              El mapa no está disponible. Puedes usar el dispositivo o introducir coordenadas.
            </p>
          }
        >
          <AwsLocationMap
            center={center}
            zoom={15}
            markers={markers}
            centerOnUserLocation={false}
            showUserLocationMarker={false}
            onMapClick={handleMapClick}
          />
        </MapAvailabilityBoundary>
      </div>
      <p className="text-sm">
        Pulsa el mapa para mover el punto. Acércalo con los controles si necesitas más detalle.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {['latitude', 'longitude'].map((name) => (
          <label key={name} className="cr-field">
            {name === 'latitude' ? 'Latitud' : 'Longitud'}
            <input
              type="number"
              name={name}
              step="any"
              min={name === 'latitude' ? -90 : -180}
              max={name === 'latitude' ? 90 : 180}
              value={coordinates[name]}
              onChange={edit}
              onBlur={centerOnSelection}
              disabled={disabled || locating}
            />
          </label>
        ))}
      </div>
      {value && (
        <div className="cr-summary" role="status">
          <strong className="flex items-center gap-2">
            <MapPin size={18} /> Punto seleccionado
          </strong>
          <p>
            {value.source === 'device'
              ? 'Ubicación del dispositivo'
              : 'Punto ajustado en el mapa o por coordenadas'}
            {value.source === 'device' &&
              ' · precisión estimada de ' + Math.round(value.accuracy) + ' m'}
          </p>
        </div>
      )}
      {error && (
        <p role="alert" className="cr-error">
          {error}
        </p>
      )}
    </div>
  );
}
