# Roadmap maestro móvil de los sprints 3 y 4

Actualización del 17 de diciembre de 2026. Alan confirmó la revisión funcional de sus entregas. MOB-13, QA-02 y DOCS-FINAL figuran completadas en ClickUp. La [evidencia actual](qa_alan_integracion.md) registra las pruebas y sus límites. El equipo utilizó Codex como apoyo técnico. Las tablas del corte anterior se conservan como historial.

**Corte vigente** 15 de diciembre de 2026. Revisión de `sergio` en `c0050a6` y de la referencia local `origin/chris` en `172ca00`. Los encabezados de sprint de los cambios móviles conservan la numeración técnica de OpenSpec. La asignación vigente para la entrega está en las tablas siguientes.

La [auditoría posterior a la incorporación de main](auditoria_post_merge_mob_01_a_05.md) registra el estado actualizado de MOB-01 a MOB-05, el Login recuperado y la evidencia de los contratos del backend. El inventario original de este roadmap conserva la evidencia anterior al merge.

## Base entregada

| HU | Sprint y tareas | Estado | Criterios y evidencia | Validación pendiente |
| --- | --- | --- | --- | --- |
| ARCH-04 | Base previa. `T-0.2` y `T-MOB-0.1–0.7` | **Completada** | Estructura autónoma Expo Bare, tipado estricto y andamiaje Android. Aprobación comunicada por el desarrollador y evidencia en la [entrega de MOB-01](#entrega-de-mob-01) y [OpenSpec de la base](../mobile/openspec/changes/mobile-foundation/tasks.md). | El andamiaje iOS quedó fuera del alcance aprobado y se conserva su nota histórica. |
| MOB-01 | Base previa, Sprint técnico 2. `T-MOB-2.1–2.3` | **Implementada y aprobada** | Tipos de rutas, navegación condicional por sesión y cinco pestañas. Depende de ARCH-04. [Entrega](#entrega-de-mob-01) y regresión de navegación registrada en SDK 58. | La interacción en dispositivo no quedó acreditada. Las vistas provisionales son parte del alcance entregado de navegación. |
| MOB-02 | Base previa, Sprint técnico 2. `T-MOB-2.4–2.6` | **Implementada, aprobación final no registrada** | SecureStore, estado de sesión en Zustand e interceptores Axios con Bearer, renovación anticipada y reintento tras 401. Depende de MOB-01. [Entrega](#entrega-de-mob-02) y 11 pruebas de sesión aprobadas también en SDK 58. | Prueba con API real y SecureStore en Android físico. La entrega original registró `EXPO_PUBLIC_API_URL` sin configurar. Las pantallas de autenticación funcionales figuran en tareas posteriores. |

### Mantenimiento transversal de Expo

El manifiesto de bloqueo y el proyecto Android versionado confirman Expo 58.1.3, React Native 0.88.2 y React 19.3.0 en Bare Workflow. La [evidencia de migración](project_context.md#migración-de-la-base-móvil-a-expo-sdk-58) registra Expo Doctor 19/19 comprobaciones aplicables, TypeScript, ESLint, 15 pruebas, exportación Android Hermes y respuesta HTTP 200 del bundle de Metro. Son resultados de la migración ya realizada. Quedan pendientes la compilación nativa y la interacción en dispositivo. Este mantenimiento se registra una vez y conserva el cierre de las tareas originales.

## Sprint 3

| HU | Estado y OpenSpec | Criterios de aceptación de la entrega | Dependencias, evidencia y riesgos |
| --- | --- | --- | --- |
| MOB-05 — Dashboard Ciudadano y Mapa Interactivo | **Implementada, aceptación pendiente**, [T-MOB-3.3–3.6](../mobile/openspec/changes/mobile-home-incidents/tasks.md), 3/4 verificadas | `HomeScreen.tsx`, mapa nativo con ubicación, agrupación por categoría, callout y FAB, tarjetas y diez incidentes cercanos. La app consulta los contratos existentes mediante Axios. | MOB-04. Falta prueba real con la API y en dispositivo, incluido permiso denegado, carga de 5 km en menos de 3 s y alta densidad. El FAB entrega coordenadas a la ruta de MOB-07. [Entrega](#entrega-de-mob-05). |
| MOB-07 — Formulario de Creación de Reportes | **Implementada, aceptación pendiente**, [T-MOB-4.4–4.7](../mobile/openspec/changes/mobile-reports-media/tasks.md), 4/4 de implementación | Nuevo reporte abre el formulario con siete categorías oficiales, coordenadas editables, pin arrastrable, hasta tres fotos, progreso y confirmación con el ID del backend. | Integra las coordenadas de MOB-05 y los servicios existentes de MOB-06. Pendientes la prueba física, la carga real a S3 y el HTTP 201 en un entorno autorizado. |
| MOB-10 — Chatbot Móvil WebSocket | **Pendiente**, [T-MOB-6.1–6.5](../mobile/openspec/changes/mobile-chatbot-websocket/tasks.md), 0/5 | `useMobileWebSocket.ts` con WSS autenticado, heartbeat y reconexión automática. `ChatScreen.tsx`, `MessageBubble.tsx`, `QuickReplies.tsx` y `TypingIndicator.tsx`. Verificar tráfico real y recuperación tras suspensión. | MOB-02 y RISK-07. `origin/chris` tiene chat y pruebas simuladas, con 5/5 tareas marcadas en esa rama. Falta evidencia en dispositivo y confirmar RISK-07. Riesgo de desconexión silenciosa al suspender la app. |

## Sprint 4

| Entrega | Estado y OpenSpec | Criterios de aceptación de la entrega | Dependencias y evidencia |
| --- | --- | --- | --- |
| QA-01 — Pruebas automatizadas | **Pendiente**, [T-MOB-8.1–8.2](../mobile/openspec/changes/mobile-hardening-delivery/tasks.md), 0/2 | Jest y React Native Testing Library. Dobles de SecureStore, Location, Notifications y NetInfo en pruebas aisladas. Pruebas de autenticación, reportes y sincronización offline, con cobertura superior al 80 % en componentes críticos. Verificar los flujos integrados contra el backend existente. | MOB-12. Las 15 pruebas de regresión existentes cubren navegación y sesión. Falta la cobertura, RNTL y la evidencia de reportes y sincronización en la rama de trabajo. |
| BUILD-APK — Generación y pruebas físicas | **Pendiente**, [T-MOB-8.5–8.6](../mobile/openspec/changes/mobile-hardening-delivery/tasks.md), 0/2 | `eas.json` con perfiles preview y production. APK de EAS Build, instalación y funcionamiento en dos dispositivos físicos, con capturas y logs. | QA-01. No se encontró `eas.json` versionado ni evidencia de APK EAS y pruebas físicas. El bundle Hermes es evidencia de empaquetado JavaScript. |
| DOCS-FINAL — Cierre documental | **Pendiente**, sin ID OpenSpec asignado | Actualizar `docs/project_context.md`, README, bitácora, arquitectura C4, lecciones aprendidas y declaración de IA con evidencia humana. Registrar métricas finales medidas, incluida cobertura, métricas de ML y latencia P95 de WebSocket. | QA-02. La documentación y las evidencias parciales ya existen. Falta la validación final y consolidar métricas reales. |

## Dependencias externas revisadas

| Dependencia | Estado respaldado por el repositorio | Punto de integración |
| --- | --- | --- |
| MOB-04 | Geolocalización y mapas: `T-MOB-3.1–3.2` abiertas en `sergio`. `origin/chris` marca solo 3.2 y contiene `useUserLocation.ts`. Aprobación sin verificar. | Permiso, ubicación y configuración nativa del mapa para MOB-05. |
| MOB-06 | Captura, procesamiento y subida: `T-MOB-4.1–4.3` abiertas en `sergio` y marcadas en `origin/chris`, con `mediaService.ts` y `s3Uploader.ts`. Aprobación sin verificar. | Progreso, clave de objeto y asociación de evidencia al reporte de MOB-07. |
| MOB-12 | Conectividad y sincronización: `T-MOB-7.4–7.5` abiertas en `sergio` y marcadas en `origin/chris`, con servicio de sincronización y cifrado. Aprobación sin verificar. | Escenarios de pérdida y recuperación de red para QA-01. |
| RISK-07 | Identificador y aprobación sin verificar. El [registro de riesgos](risk_register.md) identifica el heartbeat como **RISK-03** y **R-07** corresponde a Docker de ML. El backend contiene handlers y pruebas WebSocket. | Confirmar el ticket correcto y aportar aceptación del WSS desplegado para MOB-10. |
| QA-02 | Aprobación sin verificar. Las auditorías móviles de accesibilidad y PII `T-MOB-8.3–8.4` siguen abiertas. No se encontró un vínculo explícito de esos IDs con QA-02. | Confirmar el alcance de QA-02 y reunir su evidencia antes de cerrar DOCS-FINAL. |

## Decisiones y regla de ejecución

- Se trabaja una HU asignada a la vez. Una dependencia entre HU pendiente permite avanzar con interfaces compatibles y deja un punto de integración registrado. Si falta un endpoint o contrato requerido, documentar el caso concreto y pedir una decisión antes de cerrar esa integración.
- Toda pantalla funcional consume datos reales del backend existente. Revisar rutas, controladores, modelos, DTO, validadores, formatos, permisos y OpenAPI. Usar el Axios de MOB-02 en HTTP hacia la API HALO, incluida autenticación y renovación de sesión. Para chat usar el WSS existente con la misma sesión, y para evidencia el PUT directo a la URL firmada devuelta por el backend.
- Mostrar estados de carga, error, ausencia de datos y éxito. Las pruebas aisladas pueden usar dobles. La aceptación de integración requiere pruebas contra los servicios reales, sin datos estáticos, ficticios ni mocks que sustituyan al backend. Queda prohibido inventar endpoints, contratos o un backend alternativo.
- Cada entrega concluye con pruebas, registro de resultados, OpenSpec actualizado y evidencia para revisión humana. La siguiente HU requiere aprobación explícita. Este corte actualiza la planificación y conserva las casillas y evidencias existentes.

### Contratos inspeccionados y decisiones pendientes

- **MOB-02.** `POST /api/auth/refresh` está registrado en [auth.routes.js](../backend/src/routes/auth.routes.js) y el cliente lo invoca respecto de la URL base configurada. Confirmar la renovación de extremo a extremo al disponer del entorno real.
- **MOB-05.** `GET /api/reports/nearby` exige `latitude` y `longitude`, admite `radiusKm` y devuelve reportes paginados. `GET /api/reports` limita al ciudadano a sus propios reportes. El resumen presenta sus reportes activos, los incidentes cercanos del día local y las alertas de emergencia sin leer de `GET /api/notifications?unreadOnly=true`. `GET /api/reports/analytics` exige rol administrador. [Rutas](../backend/src/routes/report.routes.js), [validación](../backend/src/validators/report.validator.js) y [servicio de notificaciones](../backend/src/services/notification.service.js).
- **MOB-07.** `POST /api/reports` autenticado exige título, categoría oficial, descripción y coordenadas. Admite `imageKeys` para la evidencia y devuelve el reporte con HTTP 201. Solicitar la URL firmada a `POST /api/uploads/presigned-url` autenticado y respetar el límite de tres adjuntos de la HU. [Validador de reportes](../backend/src/validators/report.validator.js), [validador de cargas](../backend/src/validators/upload.validator.js) y [modelo](../backend/src/models/report.model.js).
- **Evidencia de MOB-07.** Express local devolvió 401 sin sesión y 422 ante cuerpos inválidos con un token de prueba en las dos rutas. Las pruebas móviles cubren selección, arrastre, límite de fotos y reintentos con el mismo identificador y claves de evidencia. El envío válido y la carga real quedaron pendientes para un entorno autorizado.
- **MOB-10.** API Gateway ya declara las rutas de conexión y mensajes. El flujo usa el token de sesión para conectarse y el handler reconoce ping/pong. Hace falta confirmar la URL WSS desplegada del entorno y verificar autenticación, intercambio y reconexión en un dispositivo. [Infraestructura](../backend/serverless.yml), [conexión](../backend/src/websocket/connect.js) y [mensajes](../backend/src/websocket/handleMessage.js).
- **Documentación de contratos.** El [OpenAPI existente](../backend/src/docs/openapi.yaml) cubre parte de la API. Para cercanía, carga de evidencia y renovación se contrastaron las rutas Express y sus validadores. [Formato de respuesta](../backend/src/utils/apiResponse.js).

### Verificación del corte documental

OpenSpec móvil validó 8 de 8 cambios. La raíz general conserva los errores previos por escenarios ausentes en `CHAT-SEC` y `PRED-SEC`. Las casillas de implementación se conservaron y las pruebas de aplicación citadas corresponden a las entregas históricas.

## Bitácora histórica

Las secciones siguientes conservan el estado y las evidencias que se registraron en sus fechas originales.

## Entrega de MOB-05

La pestaña Inicio monta el dashboard con el mapa, las tarjetas, el feed y un acceso a la ruta de nuevo reporte. El mapa agrupa por categoría y zoom, y renderiza hasta los 100 incidentes más cercanos para limitar el trabajo nativo. Las tarjetas cuentan estados activos propios, los incidentes cercanos de todas las páginas del día local y las notificaciones de emergencia sin leer. Si falta GPS, se usa el centro de La Paz que ya utiliza la web. Los estados de error permiten reintentar.

- TypeScript y ESLint pasaron. Jest pasó 20 de 20 pruebas, incluidas cinco nuevas sobre los contratos de consulta, paginación, feed y renderizado de tarjetas. Las pruebas unitarias aíslan la red y los componentes nativos.
- Expo Doctor pasó 19 de 19 comprobaciones aplicables y las dependencias nativas están alineadas con SDK 58. La exportación Android generó 955 módulos y el bundle Hermes `index-5db4fa16f0b6aa01177def6b2122cb45.hbc`. Metro respondió activo. OpenSpec móvil validó 8 de 8 cambios y la raíz conserva los errores previos de `CHAT-SEC` y `PRED-SEC`.
- La aceptación real sigue pendiente. En este equipo no hay un dispositivo conectado, no se encontró `mobile/.env.local` y Docker no tiene motor disponible para levantar la infraestructura local. Además, una instalación limpia abre el Login provisional hasta que exista una sesión persistida. Quedan por verificar el objetivo de carga, la densidad de marcadores, los permisos y el comportamiento del FAB con una sesión real.
- `T-MOB-3.1–3.2` conservan el alcance de MOB-04. MOB-05 usa la ubicación y los permisos de primer plano necesarios para su propio mapa. `T-MOB-3.6` conserva abierta la aceptación de extremo a extremo.

**Fecha** 15 de diciembre de 2026. **Base revisada** `sergio` en `4aec467`, con revisión de la referencia remota local `origin/chris` en `b682704`.

## Auditoría inicial de la dependencia de MOB-01

La [base móvil](../mobile/openspec/changes/mobile-foundation/tasks.md) existe en `sergio` y llegó a `main` mediante el [PR 10](https://github.com/SaiPlusSai/Kingston-Fury-Beast/pull/10). La tarea raíz `T-0.2` está marcada como completa, y el [ADR-007](Arquitectura%20y%20Seguridad/ADR/ADR-007-Frontend-Web-React19-Mobile-ReactNative-Expo.md) acepta React Native con Expo Bare Workflow. OpenSpec lista `mobile-foundation` con 7/7 tareas completas. Su bitácora registra tipado, lint, exportación Metro de Android y prebuild de Android realizados previamente. El escenario `RF-MOB-CORE-004` también contempla el andamiaje iOS, cuya generación quedó pendiente en Windows según `T-MOB-0.7`.

La propuesta de la base móvil identifica `T-0.2` como su origen. En las fuentes consultadas falta un registro que vincule esa evidencia con ARCH-04 y confirme qué criterios fueron aprobados. El desbloqueo requiere el ticket de ARCH-04 o la confirmación del responsable que vincule la aprobación con la evidencia y precise si el alcance aprobado exige prebuild iOS.

## Estado inicial en la rama de trabajo

| HU | Estado | Dependencias y evidencia | OpenSpec |
| --- | --- | --- | --- |
| MOB-01 | BLOQUEADA | Aprobación de ARCH-04 sin verificar. `mobile/App.tsx` muestra la bienvenida de la base Expo. `origin/chris` tiene navegación local entre Reporte y Chat. | `T-MOB-2.1–2.3`, 0/3 |
| MOB-02 | BLOQUEADA | Depende de MOB-01 validada. `origin/chris` contiene un cliente Axios y restauración de sesión con SecureStore que deben revisarse al autorizar la HU. | `T-MOB-2.4–2.6`, 0/3 |
| MOB-07 | BLOQUEADA | Aprobación de MOB-05 y MOB-06 sin verificar. `origin/chris` incluye formulario y evidencia fotográfica. Allí `T-MOB-4.4` y `T-MOB-4.5` siguen abiertas, incluido el mapa con pin arrastrable. | `T-MOB-4.4–4.7`, 0/4 en `sergio`, 2/4 en `origin/chris` |
| MOB-10 | BLOQUEADA | MOB-02 sigue bloqueada y falta verificar la aprobación de RISK-07. `origin/chris` contiene el chat y pruebas simuladas. La bitácora de esa rama deja pendiente la prueba en dispositivo. | `T-MOB-6.1–6.5`, 0/5 en `sergio`, 5/5 en `origin/chris` |
| QA-01 | BLOQUEADA | `origin/chris` contiene trabajo de MOB-12 (cola cifrada y sincronización) y pruebas de reportes y chat. Falta verificar la aprobación de MOB-12 y acreditar cobertura superior al 80 % en las áreas críticas. | `T-MOB-8.1–8.2`, 0/2 |
| BUILD-APK | BLOQUEADA | Depende de QA-01. Falta evidencia del build EAS, del APK y de la aceptación en dos dispositivos físicos. | `T-MOB-8.5–8.6`, 0/2 |
| DOCS-FINAL | BLOQUEADA | Aprobación de QA-02 sin verificar. El cierre exige evidencia de las métricas de ML, la latencia P95 de WebSocket y la cobertura de pruebas. | El roadmap no asigna un ID de tarea OpenSpec. |

Los commits de referencia en `origin/chris` son [8113d82](https://github.com/SaiPlusSai/Kingston-Fury-Beast/commit/8113d82) para GPS, evidencia y sincronización, [ca14819](https://github.com/SaiPlusSai/Kingston-Fury-Beast/commit/ca14819) para reportes y chat autenticado y [b682704](https://github.com/SaiPlusSai/Kingston-Fury-Beast/commit/b682704) para su bitácora. La auditoría revisó estos commits sin ejecutar sus pruebas.

## Alcance y validación de la auditoría inicial

- Se creó este registro y se anotó el bloqueo en [las tareas de navegación](../mobile/openspec/changes/mobile-auth-navigation/tasks.md). La [declaración de IA](declaracion_ia_evidencia_humana.md) registra el aporte. Ninguna HU se implementó ni se acreditó un criterio funcional nuevo.
- `openspec validate --all` en `mobile/` pasó 8 de 8 cambios. `mobile-auth-navigation` está listo para aplicar en OpenSpec, con 0 de 9 tareas hechas. La CLI advirtió que una regla YAML preexistente de `rules.specs` fue ignorada.
- `openspec validate --all` en la raíz falló por escenarios ausentes en `CHAT-SEC` y `PRED-SEC` de `halo-v2-expansion`. La CLI también advirtió sobre dos secciones fuera del formato de archivo.
- Las pruebas de TypeScript, lint, el bundle Android y la navegación en ejecución quedan pendientes para la implementación de MOB-01.

## Plan técnico para MOB-01

1. Una vez verificada ARCH-04, incorporar las cinco dependencias de navegación previstas en la [propuesta](../mobile/openspec/changes/mobile-auth-navigation/proposal.md), usando versiones compatibles con Expo SDK 51 y tipos estrictos para las rutas.
2. Conectar `App.tsx` a `RootNavigator` y representar los estados de carga, sesión ausente y sesión autenticada con `SplashScreen`, `AuthStack` y `MainTabs`. Mantener el manejo de credenciales y la persistencia en las tareas posteriores que los definen.
3. Verificar las cinco pestañas y la conservación de su estado, la transición según la sesión y el acceso a rutas privadas. Registrar los resultados de TypeScript, ESLint, Prettier, Metro y OpenSpec antes de cerrar `T-MOB-2.1–2.3`.

## Entrega de MOB-01

**Estado** Implementada. Alan confirmó la revisión funcional de la navegación. El desarrollador confirmó ARCH-04 mediante la evidencia EC2 de Christian Kevin Coronel Condori, con alcance de andamiaje Android. Se comprobó la base Expo sin reinicializarla. `npm ci`, tipado estricto, ESLint y exportación Metro de la base pasaron. El bundle de referencia tiene 542 módulos y el archivo Hermes `index-de33038e57a01c8a704df273e9ff97ed.hbc`. La trazabilidad de esa base dentro de este repositorio está en `T-0.2` y `T-MOB-0.1–0.7`. Los identificadores `T-MOB-1.1–1.4` corresponden a la evidencia comunicada; no se encontraron en el OpenSpec local.

### Implementación

- Archivos creados en `mobile/src/` como parte de MOB-01. `navigation/RootNavigator.tsx`, `navigation/AuthStack.tsx`, `navigation/MainTabs.tsx`, `screens/SplashScreen.tsx`, `screens/PendingScreen.tsx` y `types/navigation.ts`.
- Archivos modificados para la integración. `mobile/App.tsx`, los dos manifiestos npm, las [tareas OpenSpec de navegación](../mobile/openspec/changes/mobile-auth-navigation/tasks.md), este registro y la [declaración de IA](declaracion_ia_evidencia_humana.md).
- El árbol de navegación recibe un estado de sesión tipado. Muestra Splash durante la carga, abre Login al faltar sesión y monta las cinco pestañas privadas con sesión activa. Al pasar de un árbol a otro se recrea el contenedor para descartar el historial anterior. `VerifyEmail` exige un correo en sus parámetros.
- La barra empieza en Home y muestra Home, MyReports, CreateReport, Chat y Profile, con etiquetas accesibles e iconos activos e inactivos. Se emplean las versiones nativas que prescribe Expo SDK 51 para Screens y Safe Area. Ionicons es una dependencia directa porque el código importa su fuente e iconos.
- Durante el arranque actual, `App.tsx` precarga la fuente y abre la pila pública. Las vistas son marcadores de posición. La sesión autenticada se comprobó inyectando su estado al navegador. La restauración de credenciales y los formularios funcionales corresponden a las tareas posteriores.

### Evidencia y verificación

| Comprobación | Resultado |
| --- | --- |
| `npx tsc --noEmit` y `npm run lint` | Correctos. |
| Prettier en el código y los manifiestos modificados | Correcto. La comprobación global detectó formato preexistente en seis archivos ajenos a la HU. |
| Pruebas de navegación con Node | 5 de 5. Cubrieron Splash, entrada por Login, selección del árbol autenticado con un contenedor nuevo, configuración de cinco pestañas e iconos, y conservación del estado de ruta al cambiar de pestaña. La última usó el router real de React Navigation con la acción que emite la barra. Los componentes nativos se sustituyeron en la prueba. |
| `npx expo export --platform android` | Correcto. 740 módulos, fuente Ionicons incluida y bundle Hermes `mobile/dist/_expo/static/js/android/index-381f14d345da044e9423f05ad0f44320.hbc`. |
| `openspec validate --all` | 8 de 8 en la raíz móvil. La raíz general vuelve a reportar los escenarios ausentes de `CHAT-SEC` y `PRED-SEC`. |

SHA-256 del bundle final `b613d955df6943c8211e8e96401117c1022b3d5d04ba93fd575f19e41860b494`.

`T-MOB-2.1–2.3` están implementadas y OpenSpec confirma 3 de 9 tareas completadas en `mobile-auth-navigation`. `T-5.1` del OpenSpec raíz incluye la lectura de sesión de SecureStore y sigue abierta. Falta verificar en dispositivo la transición visual, el botón Atrás y la presentación con tamaños de fuente del sistema. Las pruebas ejecutadas no producen una cifra de cobertura. npm reportó avisos de fin de soporte en paquetes de React Navigation 6, la versión prevista por la propuesta para esta base.

## Entrega de MOB-02

**Estado** Implementada. Alan confirmó la revisión funcional de la sesión. El desarrollador aprobó MOB-01 y autorizó las tareas `T-MOB-2.4–2.6`.

- SecureStore guarda el perfil y ambos tokens. La escritura del índice ocurre después de guardar sus fragmentos. Android excluye las preferencias de SecureStore de la copia de seguridad y la transferencia.
- La app restaura el estado en Zustand. Axios lee la expiración del JWT para anticipar la renovación cinco minutos y reintenta una vez tras un 401. Las solicitudes concurrentes comparten la renovación, incluso cuando llega un 401 atrasado y el nuevo token de acceso es idéntico. El rechazo definitivo elimina la sesión y muestra el aviso en la pila pública.
- `npm run test:auth` pasó 11 de 11 pruebas con SecureStore simulado, Axios Mock Adapter y Zustand. Pasaron TypeScript, ESLint, formato de los archivos modificados y la exportación Android de Metro con 753 módulos. El autolinking identificó los módulos nativos de SecureStore y Expo Crypto.
- El entorno verificado usa Node.js 22.16.0, npm 10.9.2, Expo 51.0.39 y Expo CLI 0.18.31. El proyecto abrió Metro en modo LAN y su endpoint de estado respondió `packager-status:running`. ADB respondió con una lista de dispositivos vacía.
- `EXPO_PUBLIC_API_URL` quedó sin configurar en este entorno. Los flujos de renovación se probaron contra el adaptador simulado. La integración con una API real y la validación del almacenamiento en Android físico quedan pendientes. La tarea `T-MOB-2.8` cubre el formulario de inicio de sesión.
