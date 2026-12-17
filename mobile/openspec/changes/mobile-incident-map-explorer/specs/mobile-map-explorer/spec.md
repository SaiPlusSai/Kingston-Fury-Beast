## Purpose

Facilitar la exploración móvil de los mismos incidentes públicos disponibles en el mapa de la web.

## ADDED Requirements

### Requirement: Exploración de incidentes

La aplicación SHALL permitir filtrar, seleccionar y consultar incidentes públicos tanto en el mapa como en una lista.

#### Scenario: Reportes agrupados

- **WHEN** la persona selecciona un grupo de marcadores
- **THEN** puede elegir cualquiera de sus incidentes para consultar sus detalles

#### Scenario: Actualización en primer plano

- **WHEN** la API devuelve nuevos marcadores durante la actualización automática
- **THEN** el mapa y la lista muestran los datos recibidos
