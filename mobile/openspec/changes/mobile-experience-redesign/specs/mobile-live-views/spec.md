## Purpose

Mantener visibles los incidentes y reportes actualizados con un consumo razonable de red.

## ADDED Requirements

### Requirement: Actualización automática

La aplicación SHALL consultar los datos visibles periódicamente mientras la pantalla esté enfocada y la aplicación esté activa, conservando los datos anteriores ante fallos transitorios.

#### Scenario: La pantalla pierde el foco

- **WHEN** el usuario abandona la pantalla o la aplicación pasa a segundo plano
- **THEN** se detienen las consultas y se actualiza al regresar

### Requirement: Historial de reportes eliminados

La lista personal SHALL mostrar los reportes eliminados devueltos por la API con su estado claramente identificado.

#### Scenario: El historial contiene un reporte eliminado

- **WHEN** la API devuelve un reporte propio con estado `deleted`
- **THEN** la lista muestra su título y el estado Eliminado, y el detalle informa que ya no está disponible para seguimiento
