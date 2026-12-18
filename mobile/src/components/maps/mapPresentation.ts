import type { Coordinates, NearbyIncident } from '../../api/dashboard';

export type MapPin = Coordinates & { color: string };

export function groupIncidents(
  incidents: NearbyIncident[],
  latitudeSpan: number
) {
  const grid = Math.max(latitudeSpan / 13, 0.00015);
  const groups = new Map<string, NearbyIncident[]>();

  for (const incident of incidents) {
    const key =
      latitudeSpan <= 0.004
        ? incident.reportId
        : `${incident.category}/${Math.floor(incident.latitude / grid)}/${Math.floor(incident.longitude / grid)}`;
    const group = groups.get(key) ?? [];
    group.push(incident);
    groups.set(key, group);
  }

  return [...groups.values()];
}
