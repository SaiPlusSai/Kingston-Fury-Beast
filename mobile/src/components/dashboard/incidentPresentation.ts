import type { NearbyIncident } from '../../api/dashboard';

const categories: Record<string, { label: string; color: string }> = {
  incendio: { label: 'Incendio', color: '#C2410C' },
  inundacion: { label: 'Inundación', color: '#0369A1' },
  delito: { label: 'Delito', color: '#B91C1C' },
  accidente: { label: 'Accidente', color: '#7E22CE' },
  bloqueo: { label: 'Bloqueo vial', color: '#854D0E' },
  infraestructura: { label: 'Infraestructura', color: '#0F766E' },
  otros: { label: 'Otros', color: '#475569' },
};

export function categoryFor(value: string) {
  return Object.hasOwn(categories, value)
    ? categories[value]
    : categories.otros;
}

export const mapCategories = Object.keys(categories);

export type MapFilter =
  'all' | 'critical' | 'verified' | 'pending' | 'resolved';

export function isVerified(incident: NearbyIncident) {
  return incident.status === 'verified' || (incident.upvotesCount ?? 0) >= 3;
}

export function filterMapIncidents(
  incidents: NearbyIncident[],
  category: string,
  filter: MapFilter
) {
  return incidents.filter((incident) => {
    if (incident.status === 'cancelled' || incident.status === 'deleted')
      return false;
    if (category !== 'all' && incident.category !== category) return false;
    if (filter === 'critical')
      return incident.priority === 'critical' && incident.status !== 'resolved';
    if (filter === 'resolved') return incident.status === 'resolved';
    if (filter === 'verified')
      return isVerified(incident) && incident.status !== 'resolved';
    if (filter === 'pending')
      return !isVerified(incident) && incident.status !== 'resolved';
    return true;
  });
}

export function mapStatus(incident: NearbyIncident) {
  if (incident.status === 'resolved') return 'Resuelto';
  if (isVerified(incident)) return 'Verificado por la comunidad';
  if (incident.status === 'dispatched') return 'Despachado';
  if (incident.status === 'in_progress') return 'En progreso';
  return 'Por validar';
}

export function closestIncidents(incidents: NearbyIncident[]) {
  return [...incidents]
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 10);
}

export function recentIncidents(incidents: NearbyIncident[], limit = 15) {
  return [...incidents]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, limit);
}

export function formatDistance(km: number) {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

export function elapsedTime(createdAt: string, now = Date.now()) {
  const minutes = Math.max(
    0,
    Math.floor((now - Date.parse(createdAt)) / 60000)
  );
  if (!Number.isFinite(minutes)) return 'Hora no disponible';
  if (minutes < 1) return 'Hace un momento';
  if (minutes < 60) return `Hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `Hace ${days} ${days === 1 ? 'día' : 'días'}`;
}
