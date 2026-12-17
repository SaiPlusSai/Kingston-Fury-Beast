## Purpose

Permitir que la ciudadanía prepare y revise un reporte localizado desde la conversación móvil.

## ADDED Requirements

### Requirement: Revisión en el chat

La aplicación SHALL mostrar un borrador editable en la conversación y solicitar confirmación antes de enviarlo.

#### Scenario: Descripción de accidente

- **WHEN** el usuario describe un accidente e indica una avenida y un punto de referencia
- **THEN** el chat completa los campos reconocidos y muestra la revisión sin cambiar de pantalla

### Requirement: Ubicación verificable

La aplicación SHALL buscar referencias en La Paz y permitir elegir un candidato o ajustar el pin.

#### Scenario: Ubicación actual

- **WHEN** el usuario indica que el incidente ocurrió en su ubicación actual
- **THEN** la aplicación solicita permiso de GPS y muestra el punto para confirmación

#### Scenario: Referencia sin resultado

- **WHEN** la búsqueda no devuelve lugares
- **THEN** la aplicación conserva la referencia y permite colocar el pin en el mapa
