# Tareas de Implementación: Autenticación y Navegación (Sprint 2)

Las fases agrupan tareas de navegación, almacenamiento y pantallas de autenticación. Cada casilla registra el avance de su tarea.

La migración a Expo SDK 58 utiliza `npm test` para verificar de nuevo el alcance de MOB-01 y MOB-02. Los resultados y versiones se registran en el [contexto del proyecto](../../../../docs/project_context.md).

---

## Fase 1: Arquitectura de Navegación y Tipos

**MOB-01 implementada y aprobada.** La aprobación de ARCH-04 se confirmó mediante la evidencia EC2 comunicada por el desarrollador. Tipado, lint, exportación Android y las cinco comprobaciones automatizadas de navegación pasaron. El [registro de entrega](../../../../docs/roadmap_sprint_3_4_auditoria.md#entrega-de-mob-01) conserva las comprobaciones originales.

- [x] **T-MOB-2.1:** Configurar dependencias de navegación (`@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`, `react-native-screens`, `react-native-safe-area-context`) e implementar el sistema de tipos de rutas (`types/navigation.ts`).
  - **Verificación:** `npx tsc --noEmit` ejecuta sin errores de resolución de tipos de rutas.

- [x] **T-MOB-2.2:** Implementar `RootNavigator.tsx` con navegación condicional basada en el estado de autenticación (`SplashScreen`, `AuthStack`, `MainTabs`).
  - **Verificación:** `npx expo export --platform android` resuelve la estructura de navegación sin errores de importación.

- [x] **T-MOB-2.3:** Implementar `MainTabs.tsx` con la barra de navegación inferior de 5 pestañas e iconos adaptativos para Home, MyReports, CreateReport, Chat y Profile.
  - **Verificación:** `npx tsc --noEmit` y `npm run lint` validan la barra de navegación sin violaciones de diseño.

## Fase 2: Almacenamiento Seguro y Cliente HTTP

- [x] **T-MOB-2.4:** Configurar `expo-secure-store` e implementar el servicio `authStorage.ts` para persistencia cifrada de `accessToken`, `refreshToken` y datos de usuario.
  - **Verificación:** Prueba unitaria de Jest con mock de `expo-secure-store` valida guardado, lectura y borrado de tokens.

- [x] **T-MOB-2.5:** Configurar cliente Axios en `api/client.ts` con interceptores de inyección de Bearer token y renovación automática contra `POST /api/auth/refresh`.
  - **Verificación:** Prueba unitaria con Axios Mock Adapter verifica que un 401 dispara el refresh y reintenta la petición original.

- [x] **T-MOB-2.6:** Implementar store de autenticación con Zustand (`store/useAuthStore.ts`) para sincronizar el estado global del usuario autenticado.
  - **Verificación:** Prueba unitaria de Zustand verifica mutaciones de estado en login, logout y carga inicial.

**MOB-02 implementada.** La [entrega de MOB-02](../../../../docs/roadmap_sprint_3_4_auditoria.md#entrega-de-mob-02) registra Jest y el entorno móvil. Quedan pendientes la aprobación final, la verificación con la API real y la interacción en dispositivo. Las tres casillas de esta fase registran la implementación y su verificación automatizada.

## Fase 3: Pantallas de Autenticación y Validación

La [auditoría posterior al merge](../../../../docs/auditoria_post_merge_mob_01_a_05.md) registra el formulario de Login recuperado desde `main` y conectado a Axios y Zustand. Quedan abiertas la validación en dispositivo, el tiempo de arranque, el registro y la confirmación OTP. El router de autenticación existente no expone una ruta de confirmación OTP y el servicio Cognito autoconfirma al registrar.

El registro móvil solicita verificación de correo y guarda la zona de residencia. El backend admite confirmación y reenvío mediante Cognito o correo local de desarrollo. El registro web conserva su contrato existente.

- [ ] **T-MOB-2.7:** Implementar `SplashScreen.tsx` con animación de bienvenida y verificación de sesión en segundo plano (máximo 3 segundos).
  - **Verificación:** Prueba de componente con React Native Testing Library confirma el flujo de redirección según el resultado del token.

- [ ] **T-MOB-2.8:** Implementar `LoginScreen.tsx` con formulario validado, llamada a `POST /api/auth/login` y manejo de errores amigables.
  - **Verificación:** Prueba de componente verifica que el botón de envío permanece deshabilitado hasta cumplir las reglas de validación.

- [x] **T-MOB-2.9:** Implementar `RegisterScreen.tsx` y `VerifyEmailScreen.tsx` con validaciones de campos (correo, contraseña segura, nombre, zona) y envío a `POST /api/auth/register`.
  - **Verificación:** `npm run lint` y `npx tsc --noEmit` ejecutan con 0 errores; prueba de RNTL valida el paso de verificación de código OTP.
  - **Evidencia:** Pruebas locales de confirmación, código inválido, reenvío y pantalla móvil. La entrega real de Cognito requiere un pool con verificación de correo habilitada.
