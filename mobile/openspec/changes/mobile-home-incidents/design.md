# Diseño Técnico: Dashboard Ciudadano y Mapa de Incidentes (Sprint 3)

## 1. Arquitectura de Componentes de la Pantalla Principal

```
HomeScreen (Layout Vertical con Scroll)
├── Header (Logotipo HALO + Saludo al Usuario)
├── MapContainer
│   ├── MapView (react-native-maps / Google Maps Provider en Android)
│   ├── UserLocationMarker (Punto azul con radio de precisión)
│   ├── IncidentMarkers (Marcadores por categoría con agrupación según el zoom)
│   └── QuickReportFAB (Botón flotante absoluto sobre la esquina inferior derecha)
├── SummaryCardsCarousel (ScrollView horizontal)
│   ├── ActiveUserReportsCard
│   ├── NearbyIncidentsTodayCard
│   └── EmergencyAlertsCard
└── RecentIncidentsList (Diez elementos ordenados por distanceKm del backend)
```

---

## 2. Decisiones Arquitectónicas Locales

### ADR-MOB-006: Estrategia de Renderizado de Mapas Nativos
- **Actualización**: El inicio, el selector y el detalle comparten un componente DOM de Expo con MapLibre GL JS y CARTO Positron, el mapa base predeterminado de la web. El GPS sigue usando `expo-location`. Los incidentes conservan sus colores y la agrupación por categoría y nivel de zoom. El mapa base usa OpenStreetMap si falla la carga del estilo vectorial.
- **Decisión original**:
- **Contexto**: Se requiere renderizado fluido a 60 FPS en Android e iOS sin dependencias de WebView que consuman batería y memoria excesivas.
- **Decisión**: Utilizar `react-native-maps` configurando `PROVIDER_GOOGLE` en Android y el mapa estándar de MapKit en iOS.
- **Consecuencias**: Android Bare resuelve la clave de Google Maps en Gradle desde `HALO_ANDROID_MAPS_KEY`. Expo Go SDK 58 incluye el módulo. El mapa muestra hasta 100 incidentes por cercanía y señala el límite cuando hay más. La agrupación espacial por categoría reduce los marcadores a bajo zoom. Falta medir el rendimiento en dispositivo.

### ADR-MOB-007: Fallback de Coordenadas Urbanas
- **Contexto**: Cuando el usuario revoca o deniega permisos de GPS, la app no debe crashear ni mostrar una pantalla en blanco (RNF-MOB-021).
- **Decisión**: Reutilizar el centro de La Paz del mapa web si el permiso se deniega o el GPS no responde. Las consultas de ese estado siguen usando datos reales alrededor de ese centro.

---

## 3. Plugins de Expo y Permisos en `app.json`

Se declaran los permisos de geolocalización en primer plano en `app.json`:
```json
{
  "expo": {
    "plugins": [
      [
        "expo-location",
        {
          "locationWhenInUsePermission": "HALO usa tu ubicación para mostrar incidentes cercanos."
        }
      ]
    ]
  }
}
```

---

## 4. Estrategia de Pruebas y Validación

1. **Pruebas Unitarias (Jest)**:
   - Consultas de `useDashboard`, parámetros API, paginación de los incidentes del día y formato de distancia y tiempo.
2. **Pruebas de Componentes (RNTL)**:
   - Renderizado de `SummaryCards` y estados de carga, error y cero.
3. **Validación Estática y de Empaquetado**:
   - `npx tsc --noEmit`
   - `npm run lint`
   - `npx expo export --platform android`
4. **Aceptación en dispositivo**:
   - Abrir Inicio con una sesión ciudadana real y validar que los datos coincidan con la API.
   - Verificar permisos de ubicación, los marcadores y sus callouts, el traspaso de coordenadas de la navegación y la carga dentro del objetivo de tres segundos.
   - El destino del FAB es la ruta existente `CreateReport` con parámetros tipados. La pantalla del formulario corresponde a MOB-07.
