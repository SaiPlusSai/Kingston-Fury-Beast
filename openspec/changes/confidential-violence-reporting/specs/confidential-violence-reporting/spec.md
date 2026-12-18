## Purpose

Proporcionar orientación inmediata y un canal web confidencial que permita registrar, consultar y revisar reportes de violencia contra la mujer.

## ADDED Requirements

### Requirement: Formulario y salida rápida

La web SHALL integrar el formulario en el panel ciudadano con lenguaje claro, navegación por teclado y una salida rápida al panel.

La web SHALL permitir describir el hecho con un título, tipo de violencia, relato y relación con la persona afectada. La referencia del lugar y el contacto seguro serán opcionales.

#### Scenario: Verificación de ubicación

- **WHEN** la persona selecciona el punto con el dispositivo, el mapa o las coordenadas
- **THEN** puede revisarlo y debe confirmarlo antes del envío

#### Scenario: Cambio del punto

- **WHEN** la persona modifica la ubicación después de confirmarla
- **THEN** se solicita una nueva confirmación

#### Scenario: Consulta sin autenticación

- **WHEN** una persona abre la sección sin iniciar sesión
- **THEN** se solicita iniciar sesión antes de acceder al formulario

#### Scenario: Permiso de ubicación denegado

- **WHEN** la persona solicita usar la ubicación del dispositivo y el navegador deniega el permiso
- **THEN** se explica cómo reintentar y se impide enviar sin una ubicación válida

### Requirement: Recepción y seguimiento privados

La API SHALL validar título, tipo, relato, relación, UUID, confirmación y ubicación al recibir un reporte autenticado. Contacto y referencia son opcionales. La ubicación incluye origen y precisión positiva cuando procede del dispositivo.

El seguimiento autenticado SHALL devolver únicamente el folio, las fechas y el estado. Las respuestas SHALL enviar `Cache-Control: no-store`.

#### Scenario: Envío repetido

- **WHEN** la misma cuenta repite la misma solicitud de creación con el mismo UUID
- **THEN** recibe el folio original y persiste un solo caso

#### Scenario: Seguimiento ajeno

- **WHEN** otra cuenta solicita el estado de ese folio
- **THEN** la API responde 404

#### Scenario: Recepción desactivada

- **WHEN** falta la habilitación o la configuración de cobertura
- **THEN** los envíos se rechazan y el seguimiento de casos vigentes continúa disponible

### Requirement: Bandeja y auditoría con acceso limitado

La API SHALL limitar la bandeja a administradores con autorización específica. Solo el operador asignado puede abrir el relato, consultar el contacto o cambiar el estado. Las transiciones y lecturas del detalle SHALL registrar usuario, acción y fecha.

El mapa de la bandeja SHALL mostrar las ubicaciones de los casos de la página actual únicamente a revisores autorizados. Los casos anteriores sin ubicación SHALL seguir disponibles en la lista.

#### Scenario: Mapa de un caso recibido

- **WHEN** un revisor autorizado abre la bandeja
- **THEN** ve un punto rosa para cada reporte de la página que tenga ubicación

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

### Requirement: Seguimiento interno de la revisión

La bandeja SHALL mostrar el punto del reporte en el detalle asignado y un resumen de los casos de la página. El operador asignado SHALL poder registrar una prioridad, una próxima acción, una fecha opcional y notas internas. El sistema SHALL proteger estos datos y registrar cada cambio con control de versión.

#### Scenario: Seguimiento registrado

- **WHEN** el operador asignado guarda una revisión válida
- **THEN** la bandeja muestra la prioridad y fecha, y el detalle conserva las notas internas

#### Scenario: Revisión ajena o desactualizada

- **WHEN** otro operador intenta guardar o la versión cambió
- **THEN** la API rechaza el cambio

#### Scenario: Consulta ciudadana

- **WHEN** la persona consulta su folio
- **THEN** recibe únicamente su estado y fechas, sin notas ni plan interno

### Requirement: Aislamiento y retención

El sistema SHALL almacenar casos y auditoría en una tabla DynamoDB dedicada, con índice de cola sin narración ni contacto y TTL de retención. Los casos vencidos SHALL quedar inaccesibles. Los datos SHALL quedar excluidos del mapa general, los votos, las notificaciones, el chatbot y las predicciones.

#### Scenario: Reporte recibido

- **WHEN** un caso se registra correctamente
- **THEN** queda disponible en la bandeja confidencial y ausente de las salidas de incidentes generales
