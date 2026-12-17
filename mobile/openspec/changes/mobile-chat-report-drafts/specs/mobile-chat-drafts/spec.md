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
