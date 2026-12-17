## Purpose

Mantener visibles los incidentes y reportes actualizados con un consumo razonable de red.

## ADDED Requirements

### Requirement: Actualización automática

La aplicación SHALL consultar los datos visibles periódicamente mientras la pantalla esté enfocada y la aplicación esté activa, conservando los datos anteriores ante fallos transitorios.

#### Scenario: La pantalla pierde el foco

- **WHEN** el usuario abandona la pantalla o la aplicación pasa a segundo plano
- **THEN** se detienen las consultas y se actualiza al regresar
