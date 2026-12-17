# Tareas de Implementación: Push, Offline y Perfil (Sprint 7)

Esta lista conserva la numeración técnica original. La asignación por sprint del equipo se consulta en ClickUp (`MOB-02` como dependencia declarada para las notificaciones push del Sprint 3).

---

## Fase 1: Notificaciones Push

- [x] **T-MOB-7.1:** Configurar `expo-notifications` en `mobile/app.json` declarando canales de Android y manejadores de interacción.
  - **Verificación:** `npx expo config --type public` y `npx expo export --platform android` validan el plugin `expo-notifications`, esquema `com.kingstonfurybeast.halo`, permisos Android (`POST_NOTIFICATIONS`, `VIBRATE`) y canales (`halo-report-updates`, `halo-emergency-alerts`, `halo-support-messages`) sin referenciar recursos locales inexistentes (`./assets/notification-icon.png` / `./assets/alert.wav`).
  - **Pendiente:** Compilación e instalación de Development Build Android real y pruebas manuales en dispositivo físico.

- [x] **T-MOB-7.2:** Implementar el servicio `notificationService.ts` para solicitar permisos, obtener el push token y registrarlo en `POST /api/users/push-token`.
  - **Verificación:** Pruebas unitarias en `mobile/src/__tests__/notificationFlow.test.ts` (mock de `expo-notifications`, `expo-device`, `expo-constants` y `axios-mock-adapter`) y pruebas HTTP/unitarias backend en `backend/src/tests/pushToken.api.test.js` (`POST`/`DELETE /api/users/push-token`, `POST /api/auth/logout`, `sendExpoPushToUser`).
  - **Pendiente:** Validación E2E contra AWS API Gateway / DynamoDB con `EXPO_PUBLIC_EAS_PROJECT_ID` y credenciales FCMv1 reales en dispositivo Android físico.

- [x] **T-MOB-7.3:** Implementar el enrutador de notificaciones (deep linking) para navegar directamente al detalle de un reporte al tocar una notificación.
  - **Verificación:** Pruebas en `mobile/src/__tests__/notificationDeepLink.test.tsx` (mapeo de `metadata.reportId`, `data.reportId` y esquema `com.kingstonfurybeast.halo://reports/:id`, rechazo de payloads/esquemas inválidos, deduplicación, diferimiento pre-login, limpieza en logout y renderizado de `ReportDetailScreen` ante respuestas `200`, `403`, `404` y `status: 'deleted'`).
  - **Pendiente:** Prueba manual de apertura desde bandeja del sistema en background y app cerrada sobre Development Build Android.

## Fase 2: Resiliencia Offline

- [x] **T-MOB-7.4:** Configurar `@react-native-community/netinfo` e implementar el hook `useNetworkStatus.ts` para detectar conectividad en tiempo real.
  - **Verificación:** Prueba unitaria con mock de NetInfo verifica la detección de estados online/offline.

- [x] **T-MOB-7.5:** Implementar el gestor de borradores `offlineSyncService.ts` con almacenamiento cifrado en `AsyncStorage` y sincronización automática.
  - **Verificación:** Prueba unitaria simula la transición offline-online y el vaciado exitoso de la cola de reportes pendientes.

## Fase 3: Pantalla de Perfil

- [x] **T-MOB-7.6:** Implementar `ProfileScreen.tsx` con datos del usuario, estadísticas, preferencias de tema/notificaciones, cambio de contraseña y logout.
  - **Avance parcial:** Implementada `mobile/src/screens/ProfileScreen.tsx` conectada a la pestaña `Profile` de `MainTabs` con lectura/edición (`GET/PUT /api/auth/me`), estado y sincronización manual de push, nota de restricciones de batería OEM Android y botón de cierre de sesión (`logout()`). Quedan pendientes estadísticas de usuario, selector de tema y formulario de cambio de contraseña.
  - **Verificación:** `npx tsc --noEmit`, `npm run lint` y `npx expo export --platform android` ejecutados sin errores.

El perfil ahora consulta totales, permite elegir tema claro u oscuro y cambiar la contraseña mediante la API. La preferencia se guarda en el dispositivo y los mapas conservan su tema claro. Las pruebas locales cubren el perfil y la paleta. El cambio de contraseña de Cognito se verificó con un doble del proveedor.
