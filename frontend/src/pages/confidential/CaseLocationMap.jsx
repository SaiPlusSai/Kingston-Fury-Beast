import { useMemo } from 'react';
import AwsLocationMap from '../../components/common/AwsLocationMap';
import MapAvailabilityBoundary from '../../components/common/MapAvailabilityBoundary';

export default function CaseLocationMap({ location, reference }) {
  const center = useMemo(
    () =>
      location
        ? [location.longitude, Math.max(-85.0511, Math.min(85.0511, location.latitude))]
        : null,
    [location],
  );
  const markers = useMemo(
    () => (center ? [{ longitude: center[0], latitude: center[1], color: '#a32c67' }] : []),
    [center],
  );

  return (
    <section className="cr-panel cr-flow" aria-label="Ubicación del reporte">
      <h3>Ubicación del hecho</h3>
      {location ? (
        <>
          <div className="h-72 overflow-hidden rounded-xl border border-border-light">
            <MapAvailabilityBoundary
              fallback={<p role="alert">El mapa no está disponible. Consulta las coordenadas.</p>}
            >
              <AwsLocationMap
                center={center}
                zoom={15}
                markers={markers}
                centerOnUserLocation={false}
                showUserLocationMarker={false}
              />
            </MapAvailabilityBoundary>
          </div>
          <p>
            {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
            {location.accuracy != null &&
              ' · precisión estimada ' + Math.round(location.accuracy) + ' m'}
          </p>
          {reference && <p>Referencia del lugar · {reference}</p>}
        </>
      ) : (
        <p>Este reporte no tiene una ubicación registrada.</p>
      )}
    </section>
  );
}
