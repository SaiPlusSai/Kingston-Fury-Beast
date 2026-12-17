## Context

La web y la aplicación consultan los marcadores del mismo endpoint.

## Decision

Usar scanAll para esta consulta del repositorio y conservar el comportamiento de las demás consultas.

## Risks

El coste de lectura aumenta con el tamaño de la tabla. Una colección grande requerirá un índice o paginación de respuesta.
