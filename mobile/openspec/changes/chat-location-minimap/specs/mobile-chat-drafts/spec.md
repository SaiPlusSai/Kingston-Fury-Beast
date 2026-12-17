## Purpose

Permitir colocar y confirmar el punto del incidente desde un minimapa del chat móvil.

## ADDED Requirements

### Requirement: Selección del punto en minimapa

La aplicación SHALL permitir colocar un pin en el minimapa antes del envío del reporte.

#### Scenario: GPS disponible

- **WHEN** la persona abre el minimapa y concede acceso al GPS
- **THEN** el mapa muestra su ubicación y permite colocar y confirmar el punto del incidente

#### Scenario: Referencia de lugar

- **WHEN** la búsqueda encuentra una plaza o dirección
- **THEN** la aplicación ofrece esa referencia para orientar la vista y exige confirmar un pin elegido por la persona

#### Scenario: GPS no disponible

- **WHEN** la persona deniega el permiso de ubicación
- **THEN** la aplicación permite mover el mapa y colocar el pin manualmente
