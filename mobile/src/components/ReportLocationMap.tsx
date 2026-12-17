import React from 'react';
import { IncidentLocationMap } from './IncidentLocationMap';

export function ReportLocationMap({
  latitude,
  longitude,
}: {
  latitude: number;
  longitude: number;
}) {
  return (
    <IncidentLocationMap
      key={`${latitude}:${longitude}`}
      mode="preview"
      value={{ latitude, longitude }}
    />
  );
}
