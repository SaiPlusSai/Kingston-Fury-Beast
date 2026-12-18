## Purpose

Mantener separados el resumen del incidente y los datos geográficos para facilitar la revisión de reportes móviles.

## ADDED Requirements

### Requirement: Separación del texto del reporte

La aplicación SHALL mostrar un título que resuma el problema y una referencia que contenga información geográfica.

#### Scenario: Descripción con dirección y bloqueo

- **WHEN** el usuario describe un bloqueo en una avenida y añade una explicación tras la dirección
- **THEN** el borrador conserva la explicación en la descripción y utiliza únicamente la dirección en la referencia

### Requirement: Presentación de reportes anteriores

La aplicación SHALL limpiar las referencias antiguas cuando incluyan una descripción reconocible, conservando las coordenadas almacenadas.

#### Scenario: Reporte anterior contaminado

- **WHEN** se abre un reporte antiguo cuyo título copia la descripción y cuya dirección contiene el incidente
- **THEN** se presenta un título resumido y una referencia limpia sin modificar el registro almacenado
