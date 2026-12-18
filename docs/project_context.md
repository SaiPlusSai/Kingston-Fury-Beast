# Contexto y Estado del Proyecto HALO (Registro de Cambios)

## Integración de cierre del 17 de diciembre de 2026

El chatbot crea reportes mediante el servicio de reportes del monolito Express. El mismo borrador conserva su clave de idempotencia al reintentar. El worker de predicciones se ejecuta en Lambda mediante EventBridge y escribe pronósticos diarios en un bucket privado. El backend Express tiene acceso de lectura a esos JSON y el dashboard usa sus pronósticos por zona. Sigue vigente el límite de los [diagramas C4](Arquitectura%20y%20Seguridad/C4/) entre el contenedor de predicción y la API.

En LocalStack se verificó un reporte creado mediante WebSocket, leído por la API del mapa, enviado como notificación de cambio de estado e incluido en la agregación de la corrida publicada en S3. La [evidencia de integración](qa_alan_integracion.md) recoge esa verificación, las métricas del predictor desplegado y el estado de la entrega Android.

Alan Franz Flores Campos confirma que revisó el funcionamiento de sus entregas, incluidas MOB-13, QA-02 y DOCS-FINAL. Esta confirmación del responsable se registra el 17 de diciembre de 2026. Los resultados técnicos de las pruebas se detallan en la evidencia de integración.

## Cierre de integración del 17 de diciembre de 2026

Se verificó el ciclo local de reporte, marcador del mapa, notificación WebSocket y agregación diaria. El perfil incorpora la consulta y configuración del permiso de ubicación en primer plano. La [evidencia de ejecución](qa_alan_integracion.md) detalla resultados, mediciones y límites.

La arquitectura conserva la API Express en Lambda, DynamoDB para datos y conexiones, S3 para evidencias y predicciones, y el servicio Python para agregación y pronóstico. Los diagramas finales y las decisiones se consultan en [C4](Arquitectura%20y%20Seguridad/C4/) y [ADR](Arquitectura%20y%20Seguridad/ADR/). La prueba local no cubre la entrega remota ni el renderizado visual del mapa.

La principal lección de integración es verificar el contrato del marcador antes de evaluar su presentación. Se registró la revisión funcional comunicada por Alan. La suite móvil se ejecutó durante el rediseño y sus resultados constan en la evidencia.

## Avance de Alan

Se completaron el flujo de verificación de correo, los cursores de DynamoDB, los filtros múltiples y el historial de asignaciones y comentarios. El lint del backend pasó sin errores. La [evidencia actualizada](qa_alan_integracion.md) registra métricas, configuración de despliegue y las comprobaciones Android.

Se implementaron el registro móvil, la carga incremental de reportes, la galería y el historial de creación y estado, además de ajustes del perfil y la apariencia. Las pruebas locales verificaron el contrato del dashboard y el flujo de reportes hasta la agregación diaria. Las métricas, decisiones de arquitectura y resultados constan en la [evidencia de integración](qa_alan_integracion.md).

> **️ IMPORTANTE:** Este documento es el registro vivo del proyecto HALO. **Todos los desarrolladores y agentes IA** deben:
> 1. **Consultarlo** antes de iniciar cualquier tarea para entender el estado actual.
> 2. **Actualizarlo** después de cada implementación significativa.
> 3. Registrar decisiones técnicas, cambios de alcance y lecciones aprendidas.

---

## Estado General

| Componente | Estado | Progreso |
|---|---|---|
| Chatbot Backend (WebSocket + Handlers) | No iniciado | 0% |
| Chatbot Frontend (Widget + UI) | No iniciado | 0% |
| Predicción (Pipeline Python + Prophet/ARIMA) | No iniciado | 0% |
| Predicción (Dashboard de Visualización) | No iniciado | 0% |
| App Móvil (React Native) | ARCH-04 completada, MOB-01 aprobada, MOB-02 implementada y MOB-05 implementada con aceptación en dispositivo y API pendientes | En desarrollo |
| Testing e Integración | No iniciado | 0% |

---

## Repositorios del Proyecto

| Repositorio | URL | Descripción |
|---|---|---|
| Frontend Web | [chriscc27/frontend_urbanshield](https://github.com/chriscc27/frontend_urbanshield) | React 19 + Vite + MapLibre + TailwindCSS |
| Backend Serverless | [chriscc27/backend_urbanshield](https://github.com/chriscc27/backend_urbanshield) | Node.js + Express + Lambda + DynamoDB |
| App Móvil | `mobile/` | Expo SDK 58 y React Native 0.88.2 (Bare Workflow) |

### Plan vigente de entrega móvil

El [roadmap maestro de Sprint 3 y Sprint 4](roadmap_sprint_3_4_auditoria.md) registra las HU pendientes, sus criterios, las dependencias verificadas y las decisiones de integración con el backend. La entrega exige pruebas con servicios reales y aprobación explícita antes de iniciar otra HU. Las dependencias entre historias se registran como puntos de integración y permiten avanzar con interfaces compatibles en una HU autorizada.

La [auditoría posterior al merge de main](auditoria_post_merge_mob_01_a_05.md) detalla el estado de las cinco HU y la recuperación del Login existente sobre la navegación y el cliente Axios del SDK 58.

### Migración de la base móvil a Expo SDK 58

Registro de mantenimiento transversal sobre la base móvil existente.

| Componente | Antes | Base migrada |
|---|---|---|
| Expo | 51.0.39 | 58.1.3 |
| React Native | 0.74.5 | 0.88.2 |
| React | 18.2.0 | 19.3.0 |
| React Navigation, pestañas y pila nativa | 6.1.18, 6.6.1 y 6.11.0 | 7.5.3, 7.22.1 y 7.21.2 |
| Screens y Safe Area | 3.31.1 y 4.10.5 | 4.31.0 y 5.11.1 |
| SecureStore y Expo Crypto | 13.0.2 y 13.0.2 | 58.0.4 y 58.0.9 |
| Expo StatusBar y Vector Icons | 1.12.1 y 14.1.0 | 58.0.6 y 15.1.1 |
| Expo Font, Splash Screen y preset Babel | Sin declaración directa | 58.0.12, 58.0.15 y 58.0.30 |
| TypeScript y Jest | 5.3.3 y 29.7.0 | 6.0.3 y 30.5.2 |
| ESLint y configuración Expo | 8.57.1 y ~7.1.2 | 9.39.5 y 58.0.4 |
| Gradle Wrapper | 8.8 | 9.4.1 |

La migración usa Gradle y el autolinking de la plantilla Bare 58. Android mantiene el identificador `com.kingstonfurybeast.halo`, los recursos personalizados, las reglas de copia de seguridad de SecureStore y la política previa de minificación. El arranque nativo usa `ReactHost` y la nueva arquitectura. Las versiones resueltas se registran en `mobile/package-lock.json`.

El primer alineamiento encontró tipos React 18 y pares de navegación v6 del árbol anterior. La actualización instala React 19, React Navigation 7 y Screens 4 en conjunto y adopta la configuración plana de ESLint. TypeScript usa las condiciones estrictas de React Native definidas por Expo. La navegación conserva las cinco pestañas y la separación por sesión. MOB-02 conserva el contrato Axios y el almacenamiento cifrado, incluido el formato de datos persistidos.

El preset de Babel se declara directamente para Metro y Jest. La prueba de autenticación aísla el módulo virtual de variables de Expo en Jest. La configuración de splash usa el plugin de Expo y los iconos cuadran con los recursos Android existentes. Expo Doctor omite únicamente el aviso de sincronización automática de `app.json` porque Android se mantiene manualmente. El esquema de Expo y la resolución de dependencias siguen bajo comprobación.

| Comprobación | Resultado |
|---|---|
| `npx expo install --fix` y `npx expo install --check` | Dependencias alineadas con SDK 58. |
| `npx expo-doctor` | 19 de 19 comprobaciones aplicables. El aviso de sincronización para proyectos generados queda deshabilitado en este proyecto Bare. |
| TypeScript, ESLint y Jest | Tipado y lint correctos. 15 pruebas pasaron, 4 de navegación y 11 de sesión. |
| `npx expo export --platform android` | 896 módulos. Bytecode Hermes `index-890c6eb467000fb79c53c8f5d6a9291a.hbc`. |
| Expo Go y Metro | El manifiesto LAN declaró SDK 58 y el bundle de desarrollo Android respondió HTTP 200. |
| OpenSpec | Raíz móvil 8 de 8 cambios válidos, con 6 de 9 tareas en `mobile-auth-navigation`. La raíz general conserva los errores previos por escenarios ausentes en `CHAT-SEC` y `PRED-SEC`. |

La comprobación Android cubre autolinking, exportación Hermes y entrega de desarrollo por Metro. La compilación del proyecto Bare requiere Android SDK 37, mientras que este equipo tiene plataformas instaladas hasta la 36. Las pruebas de sesión usan dobles de SecureStore y de la API, y Alan confirmó la revisión funcional.

Las referencias de migración y requisitos de plataforma están en las [notas de SDK 58](https://expo.dev/changelog/sdk-58), la [guía de actualización de Expo](https://expo.dev/blog/how-to-upgrade-to-sdk-58) y las [notas de React Native 0.88](https://github.com/react/react-native/releases/tag/v0.88.0).
| Documentación & Specs | Este repositorio (Kingston-Fury-Beast-) | OpenSpec, docs, prompts |

---

## Documentación de Referencia

| Documento | Ubicación | Descripción |
|---|---|---|
| Arquitectura Inicial | `docs/arquitectura_inicial.md` | Stack completo, servicios AWS, tablas DynamoDB, endpoints existentes |
| Spec del Chatbot | `openspec/changes/halo-v2-expansion/specs/chatbot/spec.md` | Requisitos funcionales/no funcionales, API contracts, modelos de datos |
| Spec de la App Móvil | `openspec/changes/halo-v2-expansion/specs/mobile-app/spec.md` | Todas las pantallas, navegación, capacidades nativas |
| Spec de Predicciones | `openspec/changes/halo-v2-expansion/specs/predictions/spec.md` | Pipeline de datos, modelos Prophet/ARIMA, Docker, visualizaciones |
| Diseño Técnico | `openspec/changes/halo-v2-expansion/design.md` | ADRs, diagramas de arquitectura, estructura de carpetas |
| Tareas de Implementación | `openspec/changes/halo-v2-expansion/tasks.md` | 40+ tareas en 7 fases con criterios de verificación |
| Prompts para Agentes | `docs/primer_prompt.md` | 6 prompts pre-escritos para guiar el desarrollo con IA |

---

## Decisiones Arquitectónicas Registradas

| ID | Decisión | Justificación | Fecha |
|---|---|---|---|
| ADR-001 | WebSocket API Gateway para el chatbot | 100% serverless, soporta bidireccional, se integra con Lambda | 31/08/2026 |
| ADR-002 | Regex + Keywords para detección de intenciones (MVP) | 6 intenciones predecibles, sin costo adicional, determinístico | 31/08/2026 |
| ADR-003 | React Native con Expo Bare Workflow | Equipo ya domina React, reutiliza lógica del frontend web | 31/08/2026 |
| ADR-004 | Lambda Container Images para Prophet/ARIMA | Dependencias de Python >500MB, Lambda Container hasta 10GB, serverless | 31/08/2026 |
| ADR-005 | S3 para almacenar predicciones (cache estático) | Predicciones 1x/día, lectura intensiva, costo mínimo | 31/08/2026 |
| ADR-006 | Máquina de estados en DynamoDB con TTL para sesiones de chat | Lambda es stateless, TTL auto-limpia sesiones abandonadas | 31/08/2026 |

---

## ️ Registro de Implementaciones (Changelog)

> *Agrega entradas nuevas en la parte **superior** siguiendo el formato:*
> `[Fecha] - [Autor/Agente] - [Resumen de lo implementado]`

- **31/08/2026 — IA / Setup Team:**
 - Actualización completa de los documentos de Project Charter, Priorización de Casos y Product Goal → enfoque 100% en la plataforma HALO.
 - Eliminación de todos los rastros del proyecto anterior (Pacman/agente-pacman).
 - Creación del config.yaml de OpenSpec con contexto completo del proyecto, reglas por artefacto, y guías operacionales.
 - Creación del .openspec.yaml del change `halo-v2-expansion`.
 - Generación de propuesta técnica expandida (`proposal.md`).
 - Generación de diseño técnico con 6 ADRs y diagramas de arquitectura (`design.md`).
 - Generación de 3 specs independientes y exhaustivas: chatbot, mobile-app, predictions.
 - Generación de lista de 40+ tareas organizadas en 7 fases con dependencias (`tasks.md`).
 - Creación del documento de arquitectura inicial (`docs/arquitectura_inicial.md`).
 - Creación de 6 prompts pre-escritos para guiar el desarrollo fase por fase (`docs/primer_prompt.md`).

---

## En Progreso (WIP)

*Ninguna implementación de código iniciada aún. Todo el trabajo hasta ahora ha sido de planificación y especificación.*

---

## Siguiente Paso

Usar el **Prompt 1** de `docs/primer_prompt.md` para iniciar la **Fase 1: Chatbot Backend** (tareas T-1.1 y T-1.2: configuración de WebSocket API y tablas DynamoDB en serverless.yml).

---

## 🗺️ Estado CRISP-ML(Q)

Seguimiento del ciclo de vida del proyecto según la metodología **CRISP-ML(Q)**. Actualizar con cada sprint.

| Fase CRISP-ML(Q) | Artefacto(s) Principal(es) | Estado | Sprint |
|---|---|:---:|:---:|
| **1. Comprensión del Negocio** | [`problem_statement.md`](./problem_statement.md), [`product_goal.md`](./product_goal.md), [`priorizacion_casos.md`](./priorizacion_casos.md) | ✅ Completo | Sprint 0 |
| **2. Comprensión de los Datos** | [`data_ecosystem.md`](./data_ecosystem.md), `prediction-service/notebooks/01_eda.py` | ⚠️ Doc lista / Script pendiente | Sprint 0–1 |
| **3. Preparación de los Datos** | `prediction-service/scripts/generate_synthetic_data.py`, `prediction-service/transform.py` | ❌ Pendiente | Sprint 1 |
| **4. Modelado** | `prediction-service/prophet_model.py`, `prediction-service/arima_model.py` | ❌ Pendiente | Sprint 1 |
| **5. Evaluación** | `prediction-service/evaluator.py`, [`baseline.md`](./baseline.md), [`experiment_log.md`](./experiment_log.md) | ⚠️ Docs listos / Código pendiente | Sprint 1 |
| **6. Despliegue** | `prediction-service/Dockerfile`, EventBridge cron en `serverless.yml`, ECR | ❌ Pendiente | Sprint 2 |

> **Regla:** Actualizar esta tabla al cerrar cada tarea relacionada. El estado se mueve de ❌ → ⚠️ → ✅ a medida que los artefactos se completan.

---

## ️ Registro de Implementaciones (Changelog) — Continuación

- **16/09/2026 — Antigravity (Google DeepMind) / Kael Lopez:**
  - Diagnóstico de brechas contra los 5 Elementos de Competencia → `docs/gaps_y_recomendaciones.md`
  - Creación de `docs/problem_statement.md` — Formulación formal con stakeholders, alcance IN/OUT, métricas SMART (EC-1)
  - Creación de `docs/data_ecosystem.md` — Inventario de fuentes, reglas de generación sintética, restricciones de privacidad, reglas de preparación (EC-2)
  - Creación de `docs/baseline.md` — 4 modelos baseline + umbrales de aceptación para Prophet (EC-4)
  - Creación de `docs/experiment_log.md` — Log con EXP-000 a EXP-003 predefinidos y plantilla (EC-4)
  - Creación de `docs/risk_register.md` — 10 riesgos con probabilidad, impacto, score, mitigación y dueño (EC-3)
  - Creación de `README.md` en la raíz — Con CRISP-ML(Q), métricas, estructura del repo, reproducibilidad y declaración de IA (EC-5)
  - Actualización de `openspec/changes/halo-v2-expansion/design.md` — Agregados diagramas C4 niveles 1, 2 y 3 en Mermaid (EC-3)
  - Actualización de `docs/project_context.md` — Tabla de estado CRISP-ML(Q) + changelog actualizado (EC-5)

- **17/12/2026 — Reporte confidencial de violencia contra la mujer.** La web ofrece orientación pública, un formulario ciudadano y una bandeja exclusiva para operadores autorizados. Express usa una tabla DynamoDB dedicada, auditoría de intervención y caducidad. Los casos se consultan por folio en el flujo de seguimiento y quedan fuera de los mapas y las predicciones. [Operación y configuración](./reporte_confidencial.md).




## Reporte confidencial web
El formulario ciudadano obtiene la ubicación con permiso del navegador. La bandeja de revisores autorizados muestra los puntos en un mapa privado y conserva la revisión por folio. La validación local cubre el envío, los permisos y la asignación del caso. El uso con casos reales requiere validar la operación y la privacidad del proveedor del mapa.

El reporte web permite revisar el punto en el mapa o mediante coordenadas, además de usar el dispositivo. La autoridad autorizada consulta el título y el tipo en la bandeja y abre el detalle asignado. La integración local verifica la persistencia de estos datos.

La bandeja privada incorpora seguimiento interno con prioridad y próxima acción definidas por el operador. Las fechas se muestran en el resumen de la página. El detalle conserva el mapa del caso y las notas quedan restringidas al operador asignado.
