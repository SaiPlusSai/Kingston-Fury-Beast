## Purpose

Garantizar que la consulta de marcadores públicos incluya todas las páginas disponibles en DynamoDB.

## ADDED Requirements

### Requirement: Lectura completa de marcadores

La API SHALL incluir los reportes públicos con coordenadas válidas de todas las páginas.

#### Scenario: Segunda página disponible

- **WHEN** DynamoDB devuelve LastEvaluatedKey
- **THEN** la API consulta las páginas siguientes y omite los reportes cancelados
