# Auditoría posterior al merge de main

**Base auditada** `56cb02a` en `sergio`. Primer padre `46aab8f` (MOB-05), segundo padre `172ca00` (`main`), ancestro común `4aec467`.

## Git y resolución

- El índice inició limpio, sin `MERGE_HEAD`, entradas no fusionadas ni marcadores de conflicto en los archivos de trabajo revisados. El merge ya estaba confirmado. La comparación con el primer padre registró **28 archivos** (17 altas, 11 modificaciones y ninguna baja). Entraron cambios de idempotencia en backend, servicios y pruebas móviles de evidencia, GPS, cola y chat, y documentación/evidencias de otros componentes.
- Trece rutas se habían modificado en ambos lados desde el ancestro común. Las más relevantes son `mobile/App.tsx`, los manifiestos npm, `app.json`, el manifiesto Android, `src/api/client.ts`, `src/hooks/useUserLocation.ts` y las tareas de mapa, reportes y chat. El merge retuvo Expo 58, las cinco pestañas, el cliente central y el hook del dashboard de Sergio. Frente a `main`, la baja registrada de `.eslintrc.cjs` corresponde al reemplazo intencional por la configuración plana `eslint.config.js`.
- El Login funcional de `main` quedó fuera al conservarse el `App.tsx` de Sergio. El código incorporado de `main` también quedó con dependencias ausentes y firmas del cliente y GPS anteriores. La exportación inicial pasó porque React Navigation no importaba las pantallas de reportes y chat, mientras que TypeScript y dos suites de Jest sí detectaron incompatibilidades.
- Se recuperó el formulario existente de Login en la pila pública, conectado a `POST /api/auth/login` mediante Axios central y a SecureStore mediante Zustand. Se conserva la estructura privada de cinco pestañas. La antigua shell de dos pestañas de `main` también contenía un botón de cierre de sesión y orquestaba reportes y chat. Esas piezas no están conectadas al navegador actual. Las pantallas y servicios importados se conservan en el árbol.
- Se concilió el contrato del GPS automático de Inicio con el GPS manual del formulario importado y se recuperaron las dependencias de los archivos fusionados en versiones compatibles con Expo 58. Los servicios importados usan la ruta `expo-file-system/legacy` para sus llamadas existentes. Se restauró la configuración declarativa de permisos de imagen y el preset de Jest para el SDK actual. El código WebSocket importado lee `EXPO_PUBLIC_WS_URL` sin usar una URL de respaldo. Ninguna vista importada de reporte o chat se habilitó en producción en este corte.

## Resultado por historia

| HU | Referencia y estado | Criterios acreditados | Pendientes y dependencias |
| --- | --- | --- | --- |
| MOB-01 | [T-MOB-2.1–2.3](../mobile/openspec/changes/mobile-auth-navigation/tasks.md), **3/3, aprobada previamente** | Tipado, splash inicial, separación por sesión y cinco pestañas con iconos. Regresión automatizada de las rutas y descarte del historial al cambiar de sesión. | Depende de ARCH-04, aprobada. Falta interacción física, conservación de estado y botón Atrás en dispositivo. |
| MOB-02 | [T-MOB-2.4–2.6](../mobile/openspec/changes/mobile-auth-navigation/tasks.md), **3/3 de implementación automatizada** | SecureStore segmentado y exclusiones de Android, Zustand y renovación Axios anticipada o tras 401. Manejo de renovación concurrente y de expiración definitiva verificado con dobles. | Depende de MOB-01. Falta una prueba con sesión real y almacenamiento en dispositivo, además de aprobación final registrada. La renovación ocurre al consumir la API. El cierre queda disponible como operación del store, sin control visible en Perfil. |
| MOB-03 | **Parcial**. Referencia técnica auditada: [T-MOB-2.7–2.9; RF-MOB-001 a 003](../mobile/openspec/changes/mobile-auth-navigation/tasks.md). Las tareas existen, pero OpenSpec no explicita el alias MOB-03. | Splash existente y Login de `main` recuperado: formulario, llamada al endpoint real, almacenamiento, error amigable y navegación por sesión. Prueba aislada de contrato y persistencia. | Depende de navegación y sesión. Las tres casillas siguen abiertas. El máximo de tres segundos y la gestión de sesión caducada al arrancar requieren validación. Registro y VerifyEmail siguen provisionales. El backend expone registro y autoconfirma el usuario en Cognito; no se encontró una ruta móvil de confirmación OTP en el router existente. Hace falta resolver esa diferencia de contrato antes de aceptar RF-MOB-002. |
| MOB-04 | [T-MOB-3.1–3.2](../mobile/openspec/changes/mobile-home-incidents/tasks.md), **parcialmente verificada** | Paquetes Expo compatibles, permisos Android de primer plano, configuración iOS declarativa y GPS de alta precisión con respaldo urbano y manejo de errores. La suite recuperada cubre permiso denegado y concedido. | Verificar la clave de Google Maps y un binario Android propio, además de permisos y GPS físicos. |
| MOB-05 | [T-MOB-3.3–3.6; RF-MOB-006](../mobile/openspec/changes/mobile-home-incidents/tasks.md), **3/4, aceptación pendiente** | Inicio privado, mapa, agrupación, resumen, diez incidentes y acción que envía coordenadas a la ruta existente. Contratos de consulta, tarjetas y empaquetado verificados. | Depende de MOB-04 y sesión ciudadana real. Faltan la API autenticada en dispositivo, la carga inicial de 5 km en menos de 3 s, callouts/rendimiento, y consumo de coordenadas en el futuro destino del FAB. |

## Superficies y contratos del backend

| Superficie | Contrato presente | Evidencia y límite |
| --- | --- | --- |
| Login | `POST /api/auth/login`; respuesta `data: { user, tokens }` | Validación real de cuerpo vacío en Express (422). Prueba aislada del envío y la persistencia. En este equipo no hay URL de API móvil configurada ni sesión ciudadana de prueba para validar el flujo completo. |
| Renovación | `POST /api/auth/refresh` con `refreshToken` | Validación real de cuerpo vacío en Express (422). La renovación exitosa y la concurrencia están cubiertas en pruebas aisladas. Cognito y JWT local emiten los tokens según su proveedor; el modo local no promete `idToken`. |
| Inicio | `GET /api/reports/nearby` con `latitude`, `longitude`, `radiusKm`, `page` y `limit`; `GET /api/reports` filtrado por estado; `GET /api/notifications?unreadOnly=true` | Express devuelve 401 en las tres rutas sin token, como corresponde. Los controladores y validadores coinciden con las llamadas de Axios. No se acreditó una respuesta autenticada con datos de un entorno real. |
| Rutas provisionales | Registro, VerifyEmail, Mis reportes, Nuevo reporte, Chat y Perfil | El navegador monta marcadores de posición. El código importado de reporte y chat tiene llamadas a servicios existentes, pero queda fuera de la ruta ejecutada por el usuario en este corte. |

Las verificaciones HTTP se ejecutaron sobre Express en loopback y no escribieron datos. El respaldo de GPS es una coordenada de referencia de La Paz, no un reporte ficticio. Los dobles se limitan a las suites automatizadas.

## Verificación final

| Comprobación | Resultado |
| --- | --- |
| TypeScript y ESLint | Correctos. El primer pase detectó 149 errores de TypeScript en diez archivos, además de errores de lint y dos suites que no cargaban. |
| Prettier | Los archivos modificados pasaron. La comprobación global mantiene cinco avisos previos en `AGENTS.md`, `App.tsx`, `babel.config.js`, `index.js` y `tsconfig.json`. |
| Jest y backend | 27 pruebas móviles en 6 suites. También pasó la prueba existente de idempotencia del backend y las 5 comprobaciones HTTP locales. |
| SDK y Expo Doctor | Node 22.16.0, npm 10.9.2, Expo 58.1.3, React Native 0.88.2 y React 19.3.0. Versiones Expo alineadas y Doctor pasó 19/19 comprobaciones aplicables. El chequeo de sincronización automática de app config ya estaba desactivado para Android Bare. |
| Exportación Android y Metro | Hermes con 956 módulos, `index-f8b26b97b2373155363e8cda7ad04ea6.hbc`. El manifiesto de Metro declaró SDK 58.0.0 y el bundle de desarrollo respondió HTTP 200. ADB no listó dispositivos. No se compiló un APK. |
| OpenSpec | Raíz móvil 8/8. La raíz general mantiene los errores preexistentes por falta de escenarios en `CHAT-SEC` y `PRED-SEC`. |
| Git | `git diff --check` pasó. La búsqueda no encontró marcadores y el índice no contiene entradas no fusionadas. Los cambios de auditoría están en el árbol de trabajo. |

Archivos principales de resolución: [LoginScreen.tsx](../mobile/src/screens/LoginScreen.tsx), [AuthStack.tsx](../mobile/src/navigation/AuthStack.tsx), [client.ts](../mobile/src/api/client.ts), [useUserLocation.ts](../mobile/src/hooks/useUserLocation.ts), [package.json](../mobile/package.json), [package-lock.json](../mobile/package-lock.json), [app.json](../mobile/app.json) y [pruebas](../mobile/tests/). La adaptación de los archivos de `main` abarca los consumidores de ubicación y WebSocket, los servicios de archivos y las dos suites importadas.
