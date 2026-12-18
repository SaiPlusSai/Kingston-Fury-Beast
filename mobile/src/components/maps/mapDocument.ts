import { mapSource, workerSource } from './mapAssets.generated';

// The native WebView owns this document for its entire lifetime. Map data is
// passed as JSON through the bridge and never interpolated into HTML.
const runtime = String.raw`
var map, pinMarker, userMarker, incidentMarkers = [], state, previousCenter, previousZoom;
var fallback = false, ready = false;
function send(type, data) {
  window.ReactNativeWebView.postMessage(JSON.stringify({ type: type, data: data }));
}
function lngLat(point) { return [point.longitude, point.latitude]; }
function point(value) { return { latitude: value.lat, longitude: value.lng }; }
function clearIncidents() {
  incidentMarkers.forEach(function(marker) { marker.remove(); });
  incidentMarkers = [];
}
function drawIncidents() {
  if (!map || !state) return;
  clearIncidents();
  var bounds = map.getBounds();
  var span = bounds.getNorth() - bounds.getSouth();
  var grid = Math.max(span / 13, 0.00015), groups = new Map();
  (state.incidents || []).forEach(function(item) {
    var key = span <= 0.004 ? item.reportId :
      item.category + '/' + Math.floor(item.latitude / grid) + '/' + Math.floor(item.longitude / grid);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });
  groups.forEach(function(group) {
    var item = group[0], element = document.createElement('button');
    element.className = group.length > 1 ? 'cluster' : 'incident';
    element.style.backgroundColor = item.color;
    element.textContent = group.length > 1 ? String(group.length) : '';
    element.setAttribute('aria-label', group.length > 1 ? group.length + ' incidentes' : item.title);
    element.onclick = function(event) {
      event.stopPropagation();
      if (state.canSelectIncident) send('incidents', group.map(function(i) { return i.reportId; }));
      else if (group.length > 1) map.easeTo({ center: lngLat(item), zoom: map.getZoom() + 1.6 });
      else {
        var content = document.createElement('strong');
        content.textContent = item.title;
        new maplibregl.Popup({ offset: 18 }).setLngLat(lngLat(item)).setDOMContent(content).addTo(map);
      }
    };
    incidentMarkers.push(new maplibregl.Marker({ element: element }).setLngLat(lngLat(item)).addTo(map));
  });
}
function update(next) {
  state = next;
  var centerKey = JSON.stringify(state.center);
  if (!map) {
    maplibregl.setWorkerUrl(URL.createObjectURL(new Blob([window.haloWorker], { type: 'text/javascript' })));
    map = new maplibregl.Map({
      container: 'map', center: lngLat(state.center),
      zoom: state.viewZoom == null ? (state.mode === 'incidents' ? 12 : 15) : state.viewZoom,
      style: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
      interactive: state.mode !== 'preview', dragRotate: false, pitchWithRotate: false,
      attributionControl: false
    });
    map.addControl(new maplibregl.AttributionControl({ compact: false }), 'bottom-right');
    map.on('error', function() {
      if (fallback || map.isStyleLoaded()) return;
      fallback = true;
      map.setStyle({ version: 8, sources: { osm: { type: 'raster',
        tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256,
        attribution: '© OpenStreetMap contributors' } },
        layers: [{ id: 'osm', type: 'raster', source: 'osm' }] });
    });
    map.on('idle', function() { ready = true; document.getElementById('status').hidden = true; });
    map.on('zoomend', drawIncidents);
    map.on('click', function(event) {
      if (state.mode === 'picker' && state.editable) send('select', point(event.lngLat));
    });
    setTimeout(function() {
      if (!ready) document.getElementById('status').textContent = 'No se pudo cargar el mapa.';
    }, 15000);
  } else {
    if (centerKey !== previousCenter) map.jumpTo({ center: lngLat(state.center) });
    if (state.viewZoom != null && state.viewZoom !== previousZoom) map.jumpTo({ zoom: state.viewZoom });
  }
  previousCenter = centerKey; previousZoom = state.viewZoom;
  if (pinMarker) { pinMarker.remove(); pinMarker = null; }
  if (state.pin) {
    pinMarker = new maplibregl.Marker({ color: state.pin.color, draggable: !!state.editable })
      .setLngLat(lngLat(state.pin)).addTo(map);
    pinMarker.on('dragend', function() { send('select', point(pinMarker.getLngLat())); });
  }
  if (userMarker) { userMarker.remove(); userMarker = null; }
  if (state.userPosition) {
    var dot = document.createElement('div'); dot.className = 'user-dot';
    userMarker = new maplibregl.Marker({ element: dot }).setLngLat(lngLat(state.userPosition)).addTo(map);
  }
  document.getElementById('controls').hidden = !state.showControls;
  drawIncidents();
}
window.haloUpdate = update;
window.addEventListener('error', function() {
  if (!ready) document.getElementById('status').textContent = 'No se pudo cargar el mapa.';
});
document.getElementById('plus').onclick = function() { if (map) map.zoomIn(); };
document.getElementById('minus').onclick = function() { if (map) map.zoomOut(); };
document.getElementById('center').onclick = function() {
  if (map && state) map.easeTo({ center: lngLat(state.center), zoom: 12 });
};
`;

const scriptSafe = (value: string) =>
  value.replace(/<\/script/gi, '<\\/script');
const jsonSafe = (value: string) =>
  JSON.stringify(value).replace(/</g, '\\u003c');

export const mapDocument = `<!doctype html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
html,body,#map{width:100%;height:100%;margin:0;overflow:hidden;background:#eef1ef}
.maplibregl-map{position:relative;overflow:hidden;font:12px sans-serif}
.maplibregl-canvas{position:absolute;left:0;top:0}
.maplibregl-marker{position:absolute;top:0;left:0;will-change:transform}
.maplibregl-ctrl-bottom-right{position:absolute;bottom:0;right:0}
.maplibregl-ctrl{background:white;padding:3px;color:#333}
.maplibregl-ctrl-attrib a{color:#345c4a;text-decoration:underline}
.incident,.cluster{border:2px solid white;box-shadow:0 1px 4px #4448;cursor:pointer;color:white}
.incident{width:28px;height:28px;border-radius:50% 50% 50% 4px;transform-origin:center}
.cluster{min-width:32px;height:32px;border-radius:18px;font-weight:bold}
.user-dot{width:14px;height:14px;background:#367458;border:2px solid white;border-radius:50%}
#controls,#status{position:absolute;z-index:2;background:white;border-radius:6px}
#controls{right:12px;top:12px}#controls button{display:block;width:36px;height:36px;background:white;border:1px solid #ddd;font-size:19px}
#controls[hidden],#status[hidden]{display:none}#status{top:8px;left:8px;padding:4px 8px;font:13px sans-serif}
</style></head><body><div id="map"></div><div id="status">Cargando mapa…</div>
<div id="controls" hidden><button id="plus" aria-label="Acercar mapa">+</button>
<button id="minus" aria-label="Alejar mapa">−</button><button id="center" aria-label="Centrar ubicación">◎</button></div>
<script>${scriptSafe(mapSource)}</script>
<script>window.haloWorker=${jsonSafe(workerSource)};\n${scriptSafe(runtime)}</script></body></html>`;
