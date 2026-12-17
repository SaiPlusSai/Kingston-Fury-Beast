## Purpose

Mantener coherentes los incidentes públicos de la aplicación móvil con el mapa web y facilitar la evidencia al reportar.

## ADDED Requirements

### Requirement: Marcadores públicos compartidos

La aplicación SHALL consultar la fuente de marcadores públicos de la web y actualizarla en primer plano.

#### Scenario: Incidente fuera del radio del usuario

- **WHEN** la fuente pública devuelve un incidente fuera de cinco kilómetros
- **THEN** el mapa móvil incluye ese incidente y permite encontrarlo en la actividad

### Requirement: Decisión sobre evidencia

La revisión SHALL preguntar si se desea adjuntar una foto antes de confirmar el reporte.

#### Scenario: Continuar sin foto

- **WHEN** el usuario elige continuar sin foto
- **THEN** puede confirmar el reporte sin evidencia adjunta
