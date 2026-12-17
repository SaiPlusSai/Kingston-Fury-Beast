## Purpose

Facilitar la preparación de reportes desde el chat móvil mediante acciones claras y revisión de los datos sugeridos.

## ADDED Requirements

### Requirement: Acciones rápidas

La aplicación SHALL mostrar acciones rápidas accesibles en el chat y respetar la preferencia de movimiento reducido.

#### Scenario: Abrir reportes

- **WHEN** el usuario pulsa Mis reportes
- **THEN** la aplicación abre su historial personal

### Requirement: Borrador desde una descripción

La aplicación SHALL preparar un borrador editable cuando reconozca una descripción de incidente y requerir confirmación explícita para enviarlo.

#### Scenario: Ubicación actual

- **WHEN** el usuario describe un accidente en su ubicación actual
- **THEN** la aplicación solicita ubicación, completa el formulario y permite revisar el pin antes del envío

#### Scenario: Dirección sin resultado

- **WHEN** el geocodificador no encuentra la dirección indicada
- **THEN** la aplicación conserva la referencia y permite seleccionar un punto en el mapa

#### Scenario: Descripción que no se puede clasificar con certeza

- **WHEN** el usuario inicia un reporte desde el chat y describe un incidente que las reglas locales no pueden clasificar
- **THEN** la aplicación conserva la descripción en un borrador editable, deja la categoría y ubicación por confirmar y no repite la misma instrucción

### Requirement: Entrada visible con teclado

La aplicación SHALL mantener el campo de mensaje y su acción de envío visibles al abrir el teclado.

#### Scenario: El usuario escribe en el chat

- **WHEN** el campo recibe el foco y aparece el teclado
- **THEN** el chat ajusta su altura y oculta temporalmente las acciones rápidas para dejar espacio al mensaje
