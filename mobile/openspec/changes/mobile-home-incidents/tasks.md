# Tareas de Implementación: Dashboard y Mapa (Sprint 3)

Las tareas corresponden al Sprint 3. El desarrollador autorizó MOB-05 tras revisar el roadmap.

---

## Fase 1: Geolocalización y Servicios de Mapas

- [x] **T-MOB-3.1:** Configurar `expo-location` y `react-native-maps` en `mobile/app.json`, declarando permisos de ubicación en primer plano y claves de API necesarias.
  - **Verificación:** `npx expo config --type public` valida los plugins y permisos configurados sin errores.

- [x] **T-MOB-3.2:** Implementar el hook `useUserLocation.ts` para solicitar permisos y obtener la posición actual con alta precisión, gestionando errores y coordenadas por defecto.
  - **Verificación:** Prueba unitaria con mock de `expo-location` valida el flujo de permisos concedidos y denegados.
  - **Evidencia:** El [flujo recuperado tras el merge](../../../../docs/auditoria_post_merge_mob_01_a_05.md) valida ambos permisos, el respaldo urbano y el patrón manual del formulario importado. La configuración de un binario propio y la validación física siguen pendientes.

## Fase 2: Componentes del Dashboard

**MOB-05**, Sprint 3 del [roadmap](../../../../docs/roadmap_sprint_3_4_auditoria.md#sprint-3). MOB-04 aporta el contrato de ubicación y la configuración del mapa. Registrar cualquier punto pendiente y verificar el dashboard con una sesión ciudadana real y los parámetros del validador. Confirmar el contrato de los contadores antes de acreditar las tarjetas y medir rendimiento con marcadores densos.

- [x] **T-MOB-3.3:** Implementar el componente `InteractiveMap.tsx` con `react-native-maps`, renderizando marcadores coloreados por categoría y el botón flotante FAB.
  - **Verificación:** `npx tsc --noEmit` y `npm run lint` validan la interfaz del mapa y los tipos de coordenadas.

- [x] **T-MOB-3.4:** Implementar el carrusel de tarjetas de resumen `SummaryCards.tsx` con contadores de reportes activos, incidentes del día y alertas.
  - **Verificación:** Prueba de componente con React Native Testing Library confirma el renderizado correcto de estadísticas.

- [x] **T-MOB-3.5:** Implementar el feed vertical `RecentIncidentsList.tsx` mostrando los 10 incidentes más cercanos con cálculo de distancia y tiempo transcurrido.
  - **Verificación:** Prueba unitaria verifica la ordenación por proximidad y el formateo de tiempo relativo.

## Fase 3: Integración de Pantalla Principal

- [x] Compartir el mapa base web en Inicio, el selector de ubicación y el detalle de reportes mediante MapLibre GL JS y componentes DOM de Expo.

- [ ] **T-MOB-3.6:** Integrar la pantalla completa `HomeScreen.tsx` conectada al hook `useNearbyReports` y los endpoints del backend (`GET /api/reports/nearby`).
  - **Verificación:** `npx expo export --platform android` empaqueta el bundle de la HomeScreen sin errores de dependencias nativas.
  - **Evidencia:** Inicio está conectado a `useDashboard`, que usa Axios de MOB-02 para cercanía, reportes propios y alertas. Se conserva abierta hasta verificar la sesión ciudadana y el dashboard con la API real, el tiempo de carga y el comportamiento en dispositivo. Revisar también el permiso de GPS y el rendimiento con marcadores densos. [Registro de entrega](../../../../docs/roadmap_sprint_3_4_auditoria.md#entrega-de-mob-05).
  - **Verificación adicional:** La prueba con LocalStack confirma la respuesta de cercanía, distancia y totales por estado para una sesión ciudadana. La prueba física y la medición de rendimiento siguen pendientes.
