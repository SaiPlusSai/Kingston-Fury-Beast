declare module 'maplibre-gl/dist/maplibre-gl.css';

declare module 'maplibre-gl/dist/maplibre-gl-csp' {
  export const Map: typeof import('maplibre-gl').Map;
  export const Marker: typeof import('maplibre-gl').Marker;
  export const Popup: typeof import('maplibre-gl').Popup;
  export const setWorkerUrl: typeof import('maplibre-gl').setWorkerUrl;
}

declare module 'maplibre-gl/dist/maplibre-gl-csp-worker' {
  const source: string;
  export default source;
}
