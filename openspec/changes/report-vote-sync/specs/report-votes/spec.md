## Purpose

Informar al cliente si puede votar y mantener coherentes los marcadores después de un voto.

## ADDED Requirements

### Requirement: Estado de voto personal

La API SHALL indicar si el reporte pertenece al usuario, si ya votó o si puede votar.

#### Scenario: Voto de otra cuenta

- **WHEN** una persona vota un reporte ajeno y vuelve a consultar los marcadores
- **THEN** recibe el estado de su voto y el conteo actualizado

### Requirement: Reportes propios en desarrollo local

La API SHALL conservar la propiedad, filtros y paginación de reportes si falla el índice local.

#### Scenario: Índice local no disponible

- **WHEN** LocalStack falla al consultar el índice de reportes propios
- **THEN** la API devuelve una página filtrada del usuario mediante una lectura local alternativa
