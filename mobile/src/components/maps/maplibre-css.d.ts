declare module 'maplibre-gl/dist/maplibre-gl.css';

declare module 'maplibre-gl/dist/maplibre-gl-csp' {
  export * from 'maplibre-gl';
}

declare module 'maplibre-gl/dist/maplibre-gl-csp-worker' {
  const source: string;
  export default source;
}
