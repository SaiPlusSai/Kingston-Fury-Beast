// Approximate landmark centers from Wikidata (CC0). Users can adjust the pin.
export const laPazLandmarks = [
  {
    names: ['Plaza San Francisco', 'Plaza Mayor de San Francisco'],
    label: 'Plaza San Francisco, La Paz',
    latitude: -16.496083333333335,
    longitude: -68.13711111111111,
    source: 'https://www.wikidata.org/wiki/Q7203642',
  },
] as const;

export function canonicalLaPazReference(value: string) {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/^(?:la|el)\s+/, '')
    .replace(/\bde\s+/g, '')
    .replace(/\s+/g, ' ');
  const place = laPazLandmarks.find((item) =>
    item.names.some(
      (name) => name.toLowerCase().replace(/\bde\s+/g, '') === normalized
    )
  );
  if (!place) return value;
  return /^la\s/i.test(value)
    ? 'la ' + place.names[0][0].toLowerCase() + place.names[0].slice(1)
    : place.names[0];
}
