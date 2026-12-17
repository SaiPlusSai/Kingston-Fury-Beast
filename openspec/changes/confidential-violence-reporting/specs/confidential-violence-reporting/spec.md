## Purpose

Proporcionar orientación inmediata y un canal web confidencial que permita registrar, consultar y revisar reportes de violencia contra la mujer.

## ADDED Requirements

### Requirement: Orientación y salida rápida

La web SHALL ofrecer ayuda pública, lenguaje claro, navegación por teclado y un acceso visible para salir a una página neutra. El formulario SHALL mantener su borrador en memoria.

#### Scenario: Consulta sin autenticación

- **WHEN** una persona abre la sección sin iniciar sesión
- **THEN** encuentra los canales oficiales y la opción de salida rápida

### Requirement: Recepción y seguimiento privados

La API SHALL exponer `GET /api/confidential-reports/settings`, `POST /api/confidential-reports` y `POST /api/confidential-reports/status`. El envío autenticado de una cuenta ciudadana valida `requestId` UUID, `relationship`, `description`, confirmación de lectura `acknowledged` y campos opcionales de municipio y contacto seguro. El seguimiento autenticado recibe `folio` y devuelve únicamente el folio, las fechas y el estado. Las respuestas SHALL enviar `Cache-Control: no-store`.

#### Scenario: Envío repetido

- **WHEN** la misma cuenta repite la misma solicitud de creación con el mismo UUID
- **THEN** recibe el folio original y persiste un solo caso

#### Scenario: Seguimiento ajeno

- **WHEN** otra cuenta solicita el estado de ese folio
- **THEN** la API responde 404

#### Scenario: Recepción desactivada

- **WHEN** falta la habilitación o la configuración de cobertura
- **THEN** los envíos se rechazan y la orientación sigue disponible

### Requirement: Bandeja y auditoría con acceso limitado

La API SHALL limitar la bandeja a administradores con autorización específica. Solo el operador asignado puede abrir el relato, consultar el contacto o cambiar el estado. Las transiciones y lecturas del detalle SHALL registrar usuario, acción y fecha.

#### Scenario: Administración general

- **WHEN** un administrador sin permiso específico intenta abrir la bandeja
- **THEN** la API responde 403

#### Scenario: Asignación simultánea

- **WHEN** dos operadores autorizados intentan tomar el mismo reporte
- **THEN** solo uno recibe la asignación y puede abrir el detalle

### Requirement: Contrato de operación de la bandeja

La API SHALL ofrecer `GET /api/confidential-reports/reviewer` con el permiso de interfaz, `GET /api/confidential-reports/cases` con paginación y `GET/PATCH /api/confidential-reports/cases/:folio` para detalle y acciones. Los estados son `received`, `reviewing`, `referred` y `closed`.

#### Scenario: Derivación confirmada

- **WHEN** el operador asignado envía `action: refer` con `confirmed: true` en un caso en revisión
- **THEN** HALO registra el estado como derivado sin transmitir el contenido a terceros

### Requirement: Aislamiento y retención

El sistema SHALL almacenar casos y auditoría en una tabla DynamoDB dedicada, con índice de cola sin narración ni contacto y TTL de retención. Los casos vencidos SHALL quedar inaccesibles. Los datos SHALL quedar excluidos del mapa general, los votos, las notificaciones, el chatbot y las predicciones.

#### Scenario: Reporte recibido

- **WHEN** un caso se registra correctamente
- **THEN** queda disponible en la bandeja confidencial y ausente de las salidas de incidentes generales
