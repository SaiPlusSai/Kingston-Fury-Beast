## Purpose

Ofrecer un mapa coherente para elegir y consultar la ubicación de un incidente desde el chat y los reportes.

## ADDED Requirements

### Requirement: Selección compartida

La aplicación SHALL permitir colocar y confirmar un pin mediante el mismo selector en el chat y la creación de reportes.

#### Scenario: Ajustar ubicación desde un reporte

- **WHEN** el usuario abre el selector, mueve el pin y confirma
- **THEN** el formulario recibe las coordenadas elegidas

### Requirement: Vista previa clara

La aplicación SHALL mostrar el mapa del detalle en modo claro y permitir explorar sin modificar el reporte.

#### Scenario: Consultar un reporte

- **WHEN** el usuario abre el detalle de un reporte
- **THEN** puede ampliar el mapa y el pin permanece en las coordenadas guardadas
