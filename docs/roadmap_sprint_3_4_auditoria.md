# Auditoría del roadmap móvil de los sprints 3 y 4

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

**Estado** IMPLEMENTADA, pendiente de revisión humana y prueba de interacción en Android. El desarrollador confirmó ARCH-04 mediante la evidencia EC2 de Christian Kevin Coronel Condori, con alcance de andamiaje Android. Se comprobó la base Expo sin reinicializarla. `npm ci`, tipado estricto, ESLint y exportación Metro de la base pasaron. El bundle de referencia tiene 542 módulos y el archivo Hermes `index-de33038e57a01c8a704df273e9ff97ed.hbc`. La trazabilidad de esa base dentro de este repositorio está en `T-0.2` y `T-MOB-0.1–0.7`. Los identificadores `T-MOB-1.1–1.4` corresponden a la evidencia comunicada; no se encontraron en el OpenSpec local.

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

**Estado** Implementada, pendiente de revisión humana. El desarrollador aprobó MOB-01 y autorizó las tareas `T-MOB-2.4–2.6`.

- SecureStore guarda el perfil y ambos tokens. La escritura del índice ocurre después de guardar sus fragmentos. Android excluye las preferencias de SecureStore de la copia de seguridad y la transferencia.
- La app restaura el estado en Zustand. Axios lee la expiración del JWT para anticipar la renovación cinco minutos y reintenta una vez tras un 401. Las solicitudes concurrentes comparten la renovación, incluso cuando llega un 401 atrasado y el nuevo token de acceso es idéntico. El rechazo definitivo elimina la sesión y muestra el aviso en la pila pública.
- `npm run test:auth` pasó 11 de 11 pruebas con SecureStore simulado, Axios Mock Adapter y Zustand. Pasaron TypeScript, ESLint, formato de los archivos modificados y la exportación Android de Metro con 753 módulos. El autolinking identificó los módulos nativos de SecureStore y Expo Crypto.
- El entorno verificado usa Node.js 22.16.0, npm 10.9.2, Expo 51.0.39 y Expo CLI 0.18.31. El proyecto abrió Metro en modo LAN y su endpoint de estado respondió `packager-status:running`. ADB respondió con una lista de dispositivos vacía.
- `EXPO_PUBLIC_API_URL` quedó sin configurar en este entorno. Los flujos de renovación se probaron contra el adaptador simulado. La integración con una API real y la validación del almacenamiento en Android físico quedan pendientes. La tarea `T-MOB-2.8` cubre el formulario de inicio de sesión.
