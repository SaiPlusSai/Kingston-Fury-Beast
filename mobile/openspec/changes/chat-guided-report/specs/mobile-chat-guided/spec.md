## Purpose

Facilitar la creación de reportes móviles mediante lenguaje natural y una secuencia accesible de preguntas.

## ADDED Requirements

### Requirement: Reporte guiado

La aplicación SHALL solicitar categoría, descripción y ubicación, y presentar una revisión antes del envío.

#### Scenario: Selección de ubicación actual

- **WHEN** el usuario completa la categoría y la descripción y elige usar su ubicación
- **THEN** la aplicación solicita el GPS y permite confirmar el pin en la revisión

### Requirement: Lenguaje natural

La aplicación SHALL aceptar una descripción completa durante el recorrido y solicitar los datos faltantes cuando corresponda.

#### Scenario: Descripción con referencia

- **WHEN** el usuario escribe el incidente y su ubicación en una sola frase
- **THEN** la aplicación prepara la revisión con los campos detectados

### Requirement: Evidencia opcional

La revisión SHALL permitir adjuntar fotos de la cámara o galería antes de confirmar el envío.

#### Scenario: Reporte con foto

- **WHEN** el usuario añade una foto y confirma el reporte
- **THEN** la aplicación incluye la evidencia en el envío existente
