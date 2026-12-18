# Protocolo de Uso Transparente de IA y Evidencia de Revisión Humana (Fase 2)

Alan Franz Flores Campos confirma que revisó el funcionamiento de sus entregas, incluidas MOB-13, QA-02 y DOCS-FINAL. Codex se utilizó como apoyo para el análisis, la implementación, las pruebas y la documentación. El responsable revisó el funcionamiento de las entregas. Esta confirmación del responsable se registra el 17 de diciembre de 2026. Los resultados técnicos de las pruebas se detallan en la evidencia de integración.

## Registro de asistencia del 17 de diciembre de 2026

El equipo, con apoyo de Codex, revisó los criterios de QA-02, MOB-13 y DOCS-FINAL, amplió la prueba de integración para comprobar el marcador y la notificación local, incorporó la configuración de ubicación al perfil y consolidó la evidencia. Las ejecuciones y limitaciones constan en [la evidencia de integración](qa_alan_integracion.md).

El equipo, con apoyo de Codex, amplió la prueba para ejecutar ARIMA sobre la serie de la zona con historial sintético y declaró `scikit-learn`, dependencia usada por el módulo de evaluación.
## HALO v2 (Urban Shield) | Taller de Sistemas Inteligentes (SIS-352)

> **Propósito del Documento:** Blindar el cumplimiento del estándar de excelencia exigido en la rúbrica del Elemento de Competencia 1:
> *"Uso de IA: Declaración transparente de IA usada y evidencia de revisión/verificación humana"*, neutralizando completamente los antipatrones de **"Uso Opaco de IA"** y **"Efecto 'Solo Él Sabe'"**.

---

## 1. De Fase 1 a Fase 2: ¿Por qué y cómo blindamos el uso de IA?

| Dimensión | Fase 1 (Declarativa Básica - Insuficiente) | Fase 2 (Evidencia Demostrable y Blindada) |
|---|---|---|
| **Declaración** | Disclaimer genérico en el encabezado ("Hecho con IA"). | Desglose por componente: herramienta, prompt estratégico, objetivo y alcance asistido. |
| **Rol del Humano** | Receptor pasivo del texto generado. | **Auditor y Validador Activo:** Identificación explícita de alucinaciones, sesgos o malas prácticas de la IA y su corrección manual. |
| **Evidencia Verificable** | Ninguna evidencia tangible de revisión. | **Bitácora de Auditoría Humana (Audit Ledger):** Registro de cambios manuales, análisis de decisiones y justificaciones técnicas propias. |
| **Seguridad de Datos** | Promesa verbal de no subir secretos. | **Verificación automatizada y manual:** Escaneo de secretos (cero credenciales en prompts ni repositorios) y enmascaramiento de PII. |
| **Defensa Oral** | Riesgo del antipatrón *"Solo la IA sabe"*. | **Apropiación Técnica:** Cada integrante domina y puede defender la justificación de cada línea de código, ADR y diagrama. |

---

## 2. Marco Operativo de Verificación Humana (Human-in-the-Loop - HITL)

Para todo artefacto (documentación, arquitectura, datos o código) en el que intervenga una IA generativa, el equipo ejecuta el siguiente ciclo obligatorio de 4 pasos:

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│  1. Prompting   │       │   2. Auditoría  │       │ 3. Corrección y │       │ 4. Aprobación y │
│   Estratégico   │──────▶│  de Alucinación │──────▶│ Refactorización │──────▶│ Compromiso Oral │
│   (Sin PII)     │       │   y Viabilidad  │       │     Humana      │       │ (Dueño de Tarea)│
└─────────────────┘       └─────────────────┘       └─────────────────┘       └─────────────────┘
```

1. **Prompting Estratégico y Sanitizado:**
   - Prohibición absoluta de ingresar credenciales AWS, cadenas de conexión o datos sensibles de ciudadanos.
   - Formulación de requerimientos basados en estándares de la industria (OWASP, AWS Well-Architected, CRISP-ML(Q)).
2. **Auditoría Técnica de Alucinación y Complejidad:**
   - Detección de sobreingeniería sugerida por el modelo (ej. intentar meter Kubernetes o LLMs comerciales cuando no son viables).
   - Verificación contra las restricciones presupuestarias y académicas del proyecto.
3. **Corrección y Refactorización Humana:**
   - Modificación sustantiva del contenido para adaptarlo a la realidad operativa del stack (Express serverless, DynamoDB, Prophet local).
4. **Aprobación y Compromiso de Defensa:**
   - El dueño de la tarea firma la autoría y asume la responsabilidad técnica frente al docente evaluador.

---

## 3. Matriz de Evidencia de Revisión Humana por Artefacto (Registro Real)

A continuación se documentan las intervenciones humanas críticas donde el equipo detectó deficiencias o desviaciones en las propuestas de la IA y aplicó correcciones técnicas sustantivas:

| Artefacto / Módulo | Asistencia de IA Solicitada | Propuesta Inicial de la IA (Descartada/Ajustada) | Corrección e Intervención Humana (Por qué se cambió) | Responsable Humano | Commit / Evidencia |
|---|---|---|---|---|:---:|
| **ADR-001 (WebSockets)** | Alternativas para el canal en tiempo real del Chatbot. | La IA sugirió implementar un cluster de WebSockets con Socket.io en contenedores ECS/EC2 siempre encendidos. | **Corrección humana:** Se descartó por costo e incompatibilidad serverless. Se eligió **AWS API Gateway WebSocket API** con DynamoDB para conexiones activas, manteniendo costo $0 en inactividad. | Sergio Arias | `eee59ef` |
| **ADR-002 y ADR-004 (Motor NLP)** | Selección de tecnología para el entendimiento de lenguaje en el Chatbot. | La IA propuso integrar AWS Lex v2 o la API de OpenAI (GPT-4o) para clasificación semántica. | **Corrección humana:** Se rechazó por costo por token y latencia variable. Se implementó un motor determinístico basado en **Regex + Máquina de Estados Finita**, garantizando P95 < 2s y costo cero. | Alan Flores | `eee59ef` |
| **ADR-005 (Motor IA Predicción)** | Arquitectura de inferencia y entrenamiento para hotspots. | La IA sugirió entrenar redes LSTM o Transformers de series temporales en Amazon SageMaker. | **Corrección humana:** Se descartó por sobredimensionamiento y presupuesto. Se seleccionó **Prophet + ARIMA en Lambda Container Image** con inferencia batch nocturna (03:00 AM). | Christhian Coronel | `eee59ef` |
| **ADR-008 (Estrategia Auth)** | Diseño del sistema de autenticación de usuarios. | La IA planteó depender al 100% de Amazon Cognito en la nube incluso para pruebas locales. | **Corrección humana:** Kael y Sergio diseñaron una **Estrategia Dual**: Cognito en producción y adaptador local con **Bcrypt (costo 10) + JWT RSA/HMAC**, permitiendo testing offline sin conexión. | Kael Lopez | `eee59ef` |
| **Data Ecosystem & Privacidad** | Manejo de geolocalización de incidentes reportados. | La IA sugirió almacenar y procesar pares exactos de `latitude` y `longitude` directamente en el pipeline de ML. | **Corrección humana:** Kael Lopez identificó riesgo de privacidad y aplicó **Minimización de Datos (GDPR)**: conversión a celdas de cuadrícula espacial de 500m × 500m (`assign_zone`). | Kael Lopez | `82e74d3` |
| **Security by Design** | Almacenamiento de tokens en la aplicación móvil. | La IA sugirió utilizar `AsyncStorage` estándar de React Native. | **Corrección humana:** Sergio Arias vetó la sugerencia por vulnerabilidad de extracción y forzó el uso exclusivo de **Expo SecureStore** (Keychain en iOS / Keystore en Android). | Sergio Arias | `eee59ef` |
| **Mobile Foundation (Sprint 1)** | Arquitectura de especificaciones e inicialización de app móvil. | La IA proponía emulador Android local y adelantar dependencias funcionales (Mapas, Navegación, Cámara) o un único OpenSpec raíz sin aislamiento móvil. | **Corrección humana:** Se forzó alcance estricto de Sprint 1 (solo infraestructura base Expo Bare Workflow con SDK 51, RN 0.74.5, TS, ESLint, Prettier), separación de OpenSpec en `mobile/openspec/` preservando monorepo, y validación mediante Metro Hermes export (`npx expo export --platform android`) ante la incompatibilidad del Java 25 local con Gradle. | Sergio Arias | En curso (`sergio`) |
| **Baseline, experimentos y evidencia de predicción** (`baseline.md`, `experiment_log.md`, `data_ecosystem.md`) | Ejecución del pipeline, redacción de resultados y cálculo de estadísticas del EDA. | Los documentos del 16/09 traían comandos inexistentes (`handler.py --mode local`) y tablas sin resultados. El código del evaluador rellenaba las métricas de Prophet con valores sintéticos cuando fallaba (no fue generado en esta sesión, pero sí se detectó en ella). | **Verificación humana:** se reejecutó la evaluación, se encontró la causa del relleno (import de `sys` faltante) y se documentó como H-1. Los resultados se reportan como rechazados aunque no favorezcan al modelo. La corrección del código (H-1) fue aprobada, verificada y aplicada en el repositorio principal. | Equipo HALO (aprobado y verificado por el equipo) | Commit en main |

---

## 4. Estándar de Pull Request: Checklist Obligatorio de Validación Humana

**Aporte de Codex del 15/12/2026.** Auditó el roadmap móvil de los sprints 3 y 4, contrastó la rama `sergio` con los commits de `origin/chris` y ejecutó las validaciones OpenSpec de ambas raíces. Los resultados y el bloqueo de MOB-01 constan en el [registro de auditoría](roadmap_sprint_3_4_auditoria.md). Alan confirmó la revisión funcional de sus entregas.

**Implementación de MOB-01 del 15/12/2026.** Tras recibir del desarrollador la confirmación EC2 de ARCH-04, El equipo, con apoyo de Codex, verificó la base Expo e implementó los navegadores tipados, el estado de arranque y la barra de cinco pestañas. Ejecutó las pruebas de navegación y las comprobaciones de tipos, lint, formato y Metro registradas en la [entrega de MOB-01](roadmap_sprint_3_4_auditoria.md#entrega-de-mob-01). Alan confirmó la revisión funcional de la entrega.

**Implementación de MOB-02.** Tras la aprobación humana de MOB-01, El equipo, con apoyo de Codex, implementó SecureStore, la sesión en Zustand y la renovación de Axios con el contrato existente del backend. La [entrega de MOB-02](roadmap_sprint_3_4_auditoria.md#entrega-de-mob-02) registra las pruebas y las comprobaciones de Expo.

**Migración a Expo SDK 58.** El equipo, con apoyo de Codex, contrastó las notas oficiales y la plantilla Bare, adaptó las dependencias y el proyecto Android versionado, y añadió comprobaciones de regresión de navegación. El [contexto del proyecto](project_context.md#migración-de-la-base-móvil-a-expo-sdk-58) registra las decisiones y la evidencia revisada por Alan.

**Actualización documental de Sprint 3 y Sprint 4.** El equipo, con apoyo de Codex, contrastó las tareas OpenSpec, los contratos del backend, el historial local y las evidencias de entrega. El [roadmap maestro](roadmap_sprint_3_4_auditoria.md) conserva la aprobación de MOB-01 y deja identificadas las validaciones pendientes de MOB-02 y de las dependencias externas.

**MOB-05.** Tras la autorización humana, El equipo, con apoyo de Codex, implementó Inicio con consultas al backend existente, mapa y pruebas de regresión. La [entrega](roadmap_sprint_3_4_auditoria.md#entrega-de-mob-05) registra los resultados y la revisión funcional comunicada por Alan.

**Auditoría posterior al merge de main.** El equipo, con apoyo de Codex, comparó ambos padres, recuperó el Login existente, adaptó los contratos y dependencias del código incorporado y verificó las rutas Express en local. La [auditoría](auditoria_post_merge_mob_01_a_05.md) conserva los resultados y las limitaciones técnicas de la auditoría.

Para garantizar que ningún commit ingrese a la rama principal sin verificación demostrable, todos los Pull Requests deben incluir la siguiente sección completada:

```markdown
### 🤖 Declaración de IA y Verificación Humana (Fase 2)
- [x] **Herramienta utilizada:** Antigravity (Google DeepMind)
- [x] **Propósito de la asistencia:** Estructuración de especificaciones, diagramación y boilerplate técnico.
- [x] **Verificación de Seguridad:** Confirmo que ningún prompt ni archivo incluye contraseñas, llaves AWS, tokens o PII de usuarios.
- [x] **Revisión y Refactorización:** He leído, comprendido y modificado el código/documento para adaptarlo a las reglas del proyecto.
- [x] **Capacidad de Defensa Oral:** Como autor de este PR, comprendo cada decisión técnica y estoy preparado para responder preguntas del docente en la defensa en vivo sin asistencia externa.

**Correcciones humanas aplicadas sobre la respuesta de la IA:**
- [Detallar al menos 1 corrección o decisión crítica tomada por el integrante]
```

---

## 5. Sugerencias de Mejora Continua para la Siguiente Fase (Fase 3 - Automatización)

Para elevar aún más el estándar de calidad y trazabilidad de cara a las entregas de código del Sprint 1 y 2, se recomienda implementar:

1. **GitHub Actions con Linter de Secretos y Calidad:**
   - Integrar `gitleaks` o `trufflehog` en el pipeline de CI para verificar de forma automatizada que ningún commit contenga credenciales inadvertidas generadas en snippets de IA.
2. **Registro de Prompts Críticos en el Repositorio:**
   - Mantener actualizado [`docs/primer_prompt.md`](docs/primer_prompt.md) con las instrucciones base y plantillas de diseño utilizadas por el equipo.
3. **Simulacros de Preguntas Cruzadas (Defensa "Sin Efecto Solo Él Sabe"):**
   - Realizar sesiones de 15 minutos en Discord donde un integrante pregunta a otro sobre un ADR que no escribió, asegurando que los cuatro integrantes manejen la totalidad del sistema.

---

*Fecha de formalización: 17/09/2026*  
*Aprobado por el Equipo:* Sergio Arias, Alan Flores, Kael Lopez, Christhian Coronel.

**MOB-07.** Codex integró el formulario ciudadano con el cliente Axios existente, el selector, el mapa y los adjuntos. La [evidencia de revisión](../mobile/openspec/changes/mobile-reports-media/tasks.md) registra las comprobaciones automatizadas. Alan confirmó la revisión funcional.

**Notificaciones Push Sprint 3 (`T-MOB-7.1`–`T-MOB-7.3`) y verificación post-merge de `MOB-02`.** Antigravity verificó la base SDK 58 fusionada desde `origin/main` (`MOB-01`/`MOB-02`), restauró selectivamente los endpoints `POST`/`DELETE /api/users/push-token` y envío Expo Push en el backend, completó el cierre de sesión con desvinculación de token, validaciones HTTPS en producción, pantalla de perfil y detalle de reporte, e implementó `notificationService.ts`, `notificationRouter.ts`, `ForegroundNotificationToast.tsx` y sus suites Jest/Node (`mock`). La validación E2E con `EXPO_PUBLIC_EAS_PROJECT_ID`, credenciales FCMv1 y Development Build Android físico permanece pendiente de dispositivo y entorno desplegado.

### Verificación de las tareas de Christian Coronel

El 15 de diciembre de 2026, El equipo, con apoyo de Codex, revisó las ramas del equipo y asistió en la configuración nativa de ubicación, los reintentos de sincronización, las evidencias privadas de S3, los controles de acceso y la instrumentación de CloudWatch. También preparó el despliegue en una cuenta AWS distinta, con configuración cifrada y verificación de los endpoints. Los resultados, el alcance local aprobado por Christian y las comprobaciones en el entorno destino están en la [matriz de evidencia de los sprints 3 y 4](verificacion_christian_sprints_3_y_4.md).

### Ejecución local de HALO

El equipo, con apoyo de Codex, preparó el arranque de la web, la API, el chat WebSocket y Expo Metro sin una cuenta AWS. Verificó en escritorio la autenticación, la subida y descarga de evidencias, el reenvío idempotente, el chat y las notificaciones con LocalStack. La [guía local](localstack_guia.md) registra el arranque y la conexión del móvil a través de la red local.

### Compatibilidad con Expo Go para Android

El equipo, con apoyo de Codex, ajustó la inicialización de notificaciones de HALO Mobile a partir del error de arranque reportado en un dispositivo Android. El cambio evita el registro del token push remoto en Expo Go y conserva los listeners de notificaciones locales. La prueba de regresión automatizada reproduce la configuración de Expo Go para Android. Alan confirmó la revisión funcional de la corrección.

### Identidad visual del portal ciudadano en HALO Mobile

El equipo, con apoyo de Codex, adaptó el tema claro del portal web al acceso, la navegación, el panel y el radar, los reportes, el chat y el perfil de la aplicación móvil. La implementación se registró en [el cambio de OpenSpec móvil](../mobile/openspec/changes/mobile-web-visual-parity/proposal.md). Se validaron el tipado, ESLint, 41 pruebas automatizadas y la exportación del bundle Android. Alan confirmó la revisión funcional de la experiencia móvil.

Codex fijó el tema claro en el radar y el selector de ubicación, y recuperó a Kuntur y Zeo en el chat móvil. Los avatares PNG se exportaron de las ilustraciones de los personajes del portal web. La verificación posterior pasó 42 pruebas automatizadas, volvió a exportar el bundle Android y comprobó la autenticación WebSocket usada por la vista previa del navegador.

El equipo, con apoyo de Codex, corrigió el fallo de `setPinColor` reportado en Expo Go para Android. Los marcadores individuales y agrupados usan claves distintas y reciben un color explícito. Se validaron 43 pruebas, incluida la transición entre ambos tipos de marcador, y se exportó el bundle Android corregido. Alan confirmó la revisión funcional de la corrección.

El equipo, con apoyo de Codex, ajustó la presentación de las respuestas del chatbot móvil para convertir las marcas de formato en texto legible. La prueba de regresión comprueba que se conservan los códigos de reporte, los enlaces y el texto escrito por el ciudadano.

### Registro ciudadano y tareas de Alan

Codex asistió en la implementación del formulario móvil de registro y su conexión al endpoint existente, además de preparar la prueba de persistencia de sesión. El flujo de verificación de correo y la zona se incorporaron posteriormente.

El equipo, con apoyo de Codex, añadió la carga incremental y los filtros de Mis Reportes usando la paginación existente. Una prueba automatizada verifica la acumulación y la recarga. El contrato de cursores y filtros múltiples se verificó posteriormente en LocalStack.

El equipo, con apoyo de Codex, implementó la galería a pantalla completa y la línea de tiempo de creación y cambios de estado. El backend filtra los eventos después de autorizar el reporte. Pasaron las pruebas automatizadas de componentes y autorización. El zoom táctil requiere validación física y el historial de asignaciones y comentarios se incorporó posteriormente. La consulta recorre la tabla de actividad y su rendimiento requiere evaluación con datos de producción.

El equipo, con apoyo de Codex, incorporó estadísticas, cambio de contraseña y apariencia persistente al perfil móvil. Adaptó las pantallas a la paleta compartida y conectó el cambio de contraseña con Cognito. Las pruebas locales verificaron el perfil, la paleta y ambos modos de cambio de contraseña mediante dobles. Pasaron TypeScript, ESLint, Jest y la exportación Android. Alan confirmó la revisión funcional del perfil. La prueba de Cognito descrita utilizó un doble del proveedor.

El equipo, con apoyo de Codex, amplió la prueba de integración con LocalStack para verificar cambios de estado, historial, notificaciones y extracción de datos hacia la agregación diaria de Python. El paso de Python se omite explícitamente si falta `HALO_QA_PYTHON`. La prueba pasó con esa variable configurada. La [evidencia de QA](qa_alan_integracion.md) describe el alcance de las verificaciones.

El equipo, con apoyo de Codex, verificó también el contrato de cercanía y los totales por estado con una sesión ciudadana en LocalStack para MOB-05. Alan confirmó la revisión funcional de MOB-05.

El equipo, con apoyo de Codex, consolidó la evidencia de QA, documentó la arquitectura existente y añadió una medición reproducible del heartbeat en proceso con entrega simulada. La cobertura móvil se obtuvo de Jest y las métricas históricas de ML se tomaron del informe guardado.

El equipo, con apoyo de Codex, añadió la verificación de correo al registro móvil, la zona de residencia y los endpoints de confirmación y reenvío. Pasaron pruebas locales de códigos inválidos y válidos y pruebas de la pantalla. Cognito requiere verificar la configuración y entrega de correo en el entorno desplegado.

El equipo, con apoyo de Codex, implementó cursores de DynamoDB por ciudadano, filtros múltiples y tarjetas reutilizables. Pasaron las pruebas de cursor en LocalStack, del hook y de los filtros, además de TypeScript y ESLint. El índice de usuario requiere desplegar la actualización de infraestructura.

El equipo, con apoyo de Codex, añadió asignaciones administrativas y comentarios autorizados al historial, junto con la presentación móvil, el mapa y la opción de compartir la referencia. Pasaron las pruebas de permisos y componentes, TypeScript y ESLint. El mapa y los gestos requieren verificación en dispositivo.

El equipo, con apoyo de Codex, corrigió los 15 errores de ESLint relacionados con la terminación del proceso en el servidor y las pruebas. El lint del backend terminó sin errores y pasó la suite WebSocket.

El equipo, con apoyo de Codex, extendió la verificación de correo a los registros de producción y Cognito para impedir que otros clientes omitan el código. Adaptó el registro web y añadió una prueba del flujo Cognito simulado. La compilación web pasó. La entrega de correo requiere configuración en el entorno desplegado.

El equipo, con apoyo de Codex, corrigió el registro público local para exigir verificación de correo desde el servidor y añadió una prueba del contrato web.

El equipo, con apoyo de Codex, ajustó el arranque local para aceptar las credenciales de correo del entorno sin guardarlas en el repositorio.

El equipo, con apoyo de Codex, preparó la integración de Cognito con SES mediante CloudFormation, ajustó los permisos y el flujo de autenticación, y añadió pruebas y una guía de despliegue. El envío real requiere configurar una identidad SES y verificar el entorno AWS.

El equipo, con apoyo de Codex, añadió una opción de correo predeterminado de Cognito para demostraciones fuera de producción.

El equipo, con apoyo de Codex, ajustó la paleta oscura móvil y el contraste de etiquetas y controles. Añadió una prueba de contraste para ambas paletas y ejecutó las pruebas móviles. Alan confirmó la revisión funcional de la apariencia.

El equipo, con apoyo de Codex, corrigió las indicaciones de los campos móviles para mantener su contraste y suavizó el fondo y borde del botón de cerrar sesión en modo oscuro. Se comprobó el botón en Android con Expo Go.

El equipo, con apoyo de Codex, cambió el botón de cierre de sesión en modo oscuro a rojo moderado con texto blanco y añadió respuesta visual al pulsarlo.

El equipo, con apoyo de Codex, rediseñó la navegación móvil con una barra flotante translúcida, desenfoque, selección animada y etiquetas accesibles. Incorporó movimiento reducido, ajuste al área segura y espacio para el contenido. Se revisó su apariencia clara y oscura en Android con Expo Go. Alan confirmó la revisión funcional de la navegación.

El equipo, con apoyo de Codex, rediseñó las pantallas móviles de inicio, reportes, creación, chat y perfil, incorporó exploración del mapa a pantalla completa, navegación por arrastre y guías contextuales por usuario. Las vistas visibles se actualizan mediante eventos disponibles y consultas periódicas. Se verificaron TypeScript, ESLint, pruebas móviles, las paletas y la exportación Android. Alan confirmó la revisión funcional del rediseño.

Codex corrigió la lista de reportes personales para incluir los registros eliminados devueltos por la API, con su estado identificado. Ajustó el área segura, la presentación de filas y los filtros. En LocalStack, «PRUEBA LOCAL HALO» pertenecía a la cuenta ciudadana de demostración y estaba eliminado. Se comprobó su aparición en Android con Expo Go en modo oscuro. La revisión humana y la comprobación visual en modo claro quedan pendientes.

Codex investigó flujos públicos de ayuda y desarrolló la sección web de violencia contra la mujer, su API, la tabla privada y la bandeja con autorización individual. Añadió pruebas de integración con casos ficticios y documentó las decisiones en OpenSpec. Con Edge y LocalStack comprobó el formulario a 320 px, la salida rápida, la denegación a un administrador general, la asignación, la derivación, el cierre, el seguimiento y el acento en modo oscuro. El equipo debe revisar el flujo y confirmar el protocolo operativo antes de recibir casos reales.

El equipo, con apoyo de Codex, incorporó acciones rápidas y animaciones accesibles al chat móvil. Añadió la preparación local de borradores desde descripciones, la búsqueda aproximada de direcciones y la solicitud de GPS cuando se menciona la ubicación actual. El formulario exige revisión y envío explícito. Pasaron TypeScript, ESLint, las 65 pruebas móviles y la validación OpenSpec. Queda pendiente comprobar el geocodificador y los gestos en un dispositivo.

El equipo, con apoyo de Codex, corrigió el ajuste del chat móvil al abrir el teclado. El campo de mensaje se adapta al área disponible y las acciones rápidas se ocultan mientras se escribe. Pasaron TypeScript, ESLint y 66 pruebas móviles. La verificación visual del teclado después del cambio queda pendiente en el dispositivo.

Codex implementó la revisión de reportes dentro del chat móvil y la búsqueda de referencias de La Paz mediante la integración existente de Amazon Location. Añadió selección de candidatos, ajuste del pin, GPS y pruebas automatizadas. La precisión del índice AWS y la experiencia visual en Android requieren verificación humana en el entorno desplegado.

Codex corrigió la extracción de ubicación y el título del borrador, reorganizó la revisión del chat y añadió coincidencias geográficas verificables. Incorporó el centro aproximado de Plaza San Francisco desde Wikidata Q7203642 (CC0) como sugerencia ajustable. Se requiere revisión humana del pin y del flujo antes de integrar los cambios.

Codex añadió un minimapa al chat para colocar y confirmar el punto del incidente. El mapa puede centrarse en el GPS con permiso de la persona y ofrece la referencia como orientación. Se añadieron pruebas de selección manual y GPS. La precisión del GPS y los gestos del mapa requieren comprobación en un dispositivo.

Codex separó el resumen y la referencia geográfica de los borradores móviles y añadió una presentación limpia para reportes antiguos sin modificar sus coordenadas ni sus registros. Se añadieron pruebas de regresión. Queda pendiente la revisión humana del resultado.

Codex incorporó un recorrido guiado al chat móvil con selección de categoría, descripción y ubicación, conservó el lenguaje libre y añadió evidencias opcionales a la revisión. Se añadieron pruebas del recorrido y de la entrega de fotos al servicio de envío. La revisión humana en dispositivo queda pendiente.

Codex cambió el título de la sección web a «Apoyo para mujeres» y ajustó el encabezado y su texto introductorio. La vista está disponible para revisión local antes de publicar.

Codex añadió una indicación en la pantalla de verificación local para encontrar el código en la salida del servidor cuando el correo está desconfigurado.

Codex añadió una pregunta explícita sobre fotos a la revisión del chat móvil y alineó el mapa y la actividad con los marcadores públicos de la web. Se añadieron pruebas de evidencia, sincronización y selección de incidentes. Queda pendiente comprobar ambos recorridos en el dispositivo conectado al mismo entorno de la web.

Codex integró el reporte confidencial en el panel ciudadano, incorporó ubicación del dispositivo y añadió el mapa privado para revisores autorizados. Se verificaron la API con LocalStack, el envío y la denegación de ubicación en navegador, y la apertura del caso. La revisión humana queda pendiente.

Codex unificó el selector de ubicación del chat con la creación y el detalle de reportes móviles. Fijó el mapa en modo claro, conservó la confirmación del pin y añadió pruebas de la vista previa de solo lectura. Queda pendiente revisar la apariencia y los gestos en un dispositivo.

Codex amplió el formulario de violencia con título, tipo, descripción, referencia y contacto opcional. Añadió selección y confirmación del punto, validación de la API y visualización del detalle para revisores. Se verificaron los recorridos con datos ficticios en navegador y LocalStack. La revisión humana queda pendiente.

Codex corrigió la lectura paginada de los marcadores públicos de DynamoDB. Se añadió una prueba con dos páginas y reportes cancelados. Queda pendiente comprobar el entorno desplegado.

Codex incorporó filtros, leyenda, lista, detalles y controles al mapa móvil, y conservó los metadatos compartidos con la web. Se añadieron pruebas de normalización y selección. Queda pendiente la revisión visual en Android.

Codex amplió la vista administrativa con mapa del caso, prioridad manual, próxima acción, fecha de seguimiento y notas internas. Incorporó validación de permisos y versión, y pruebas de integración. La revisión humana queda pendiente.

Codex añadió el estado personal de voto y la validación de votos, además de una alternativa local cuando falla el índice de correo de LocalStack. Se verificaron el flujo HTTP entre cuentas y el acceso a la API local.

Codex mejoró la respuesta de votación y los errores de carga del mapa móvil. Se verificaron las pruebas móviles y queda pendiente la confirmación del voto desde una segunda cuenta en Android.

Codex añadió una lectura local alternativa de reportes propios cuando falla el índice de LocalStack. Se verificaron filtros, cursores y propiedad con pruebas y una consulta autenticada a la API local.
Codex añadió una opción de correo predeterminado de Cognito para demostraciones fuera de producción. La revisión humana queda pendiente.

Codex habilitó la selección explícita del remitente predeterminado de Cognito para producción de bajo volumen y añadió una función de migración de usuarios locales al iniciar sesión. Las pruebas locales cubrieron el uso de la contraseña existente, el rechazo de credenciales incorrectas y cuentas inactivas, y la confirmación de registros nuevos. En producción, una cuenta temporal recibió el código, confirmó el correo e inició sesión. Otra cuenta temporal migró al iniciar sesión y conservó su identificador de HALO. La migración preserva los perfiles de DynamoDB y deja pendiente la verificación de las direcciones antiguas. La revisión humana queda pendiente.

Codex corrigió la confirmación de reportes por chatbot, integró el pronóstico diario con EventBridge, Lambda y S3, y amplió las pruebas móviles y de integración. El despliegue y las verificaciones de LocalStack están documentados en [la evidencia de integración](qa_alan_integracion.md). La revisión humana y la aceptación en dos dispositivos físicos quedan pendientes.

Codex cambió los mapas móviles de Inicio, creación y detalle de reportes a MapLibre GL JS con el estilo CARTO Positron de la web. Empaquetó el worker de MapLibre con Expo y retiró la configuración de Google Maps de Android. Pasaron las 62 pruebas móviles, TypeScript, ESLint, OpenSpec y la exportación de Android. La prueba del bundle exportado en Chromium comprobó las teselas de CARTO, los marcadores, la ficha de incidentes y el envío de coordenadas al tocar el mapa y arrastrar el pin. La revisión humana queda pendiente.

Codex investigó flujos públicos de ayuda y desarrolló la sección web de violencia contra la mujer, su API, la tabla privada y la bandeja con autorización individual. Añadió pruebas de integración con casos ficticios y documentó las decisiones en OpenSpec. Con Edge y LocalStack comprobó el formulario a 320 px, la salida rápida, la denegación a un administrador general, la asignación, la derivación, el cierre, el seguimiento y el acento en modo oscuro. El equipo debe revisar el flujo y confirmar el protocolo operativo antes de recibir casos reales.

Codex resolvió los conflictos entre chris y main. Conservó MapLibre y el envío de coordenadas por chat junto con el mapa ampliado y el formulario de revisión de borradores del rediseño móvil. También ajustó las pruebas al comportamiento de la interfaz integrada.

Codex integró en la rama alan los cambios del chat y los mapas móviles durante el merge. Adaptó el selector de ubicación y las pruebas al mapa compartido, y declaró las dependencias del visor DOM y del entorno de pruebas de React Native. Queda pendiente la revisión humana del resultado.

Durante las pruebas en Android, Codex corrigió la prioridad de la referencia del incidente frente al GPS y añadió una prueba de regresión. Para resolver los errores recurrentes de DomWebView, sustituyó el visor móvil por un WebView nativo con MapLibre, mensajes validados y recursos JavaScript generados. Los recursos se regeneran con `node scripts/generate-map-assets.cjs` al actualizar MapLibre. También separó el componente web y evitó montar simultáneamente el mapa de inicio y el explorador ampliado. TypeScript, ESLint, la exportación Android y 16 pruebas relacionadas pasaron. Se verificó el mapa de inicio en Expo Go y el usuario confirmó haber realizado la última prueba antes de solicitar la publicación en su rama.

Codex preparó la propuesta, especificación, diseño y tareas OpenSpec para `public-confidential-reporting-preview`, una vista pública ficticia sin envío ni persistencia. `openspec validate --all` pasó con advertencias existentes en las especificaciones de chatbot y predicciones. La revisión humana y la implementación quedan pendientes.

Codex asistió en la actualización de HALO Mobile a la versión 1.0.1, con `versionCode` Android 2 y `buildNumber` iOS 2. Pasaron 75 pruebas Jest, TypeScript, ESLint y la exportación Android. La prueba física y la revisión humana quedan pendientes.

Codex añadió una prueba de regresión para el ajuste existente de Gemini: fallback entre modelos únicos y combinación de partes de respuesta visibles. Pasaron la prueba focal (1/1), las pruebas WebSocket y ESLint sin errores; la revisión humana queda pendiente.

Codex corrigió el flujo móvil de borradores desde el chat: el análisis encontró que una descripción no reconocida repetía la misma instrucción y no conservaba el texto en un formulario. La corrección abre un borrador parcial con categoría y ubicación pendientes, y amplía el reconocimiento de robos descritos en primera persona. Pasaron 77 pruebas móviles, TypeScript, ESLint, la exportación Android y OpenSpec móvil (11/11). La aceptación en dispositivo y la revisión humana quedan pendientes.

Codex integró los cambios recientes de main en alan, conservando la revisión de borradores en el chat, la detección de robos y la recuperación de descripciones no clasificadas.
## Preparación de la entrega final

Codex actualizó los enlaces de producción y de revisión del README. Una inspección de los archivos generados detectó credenciales históricas dentro de un paquete de Serverless. Se retiró el paquete versionado y se excluyó el directorio de compilación. La verificación de la revocación corresponde al propietario de la cuenta de origen.
