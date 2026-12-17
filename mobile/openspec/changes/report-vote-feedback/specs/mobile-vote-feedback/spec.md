## Purpose

Permitir que la persona entienda el resultado del voto y los errores del mapa móvil.

## ADDED Requirements

### Requirement: Respuesta de votación

La aplicación SHALL mostrar el estado personal del voto y actualizar el reporte tras la confirmación.

#### Scenario: Reporte propio

- **WHEN** la persona abre un reporte propio
- **THEN** la aplicación explica que no puede votarlo

#### Scenario: Voto confirmado

- **WHEN** la API confirma el voto
- **THEN** la aplicación actualiza el marcador y solicita una nueva lectura
