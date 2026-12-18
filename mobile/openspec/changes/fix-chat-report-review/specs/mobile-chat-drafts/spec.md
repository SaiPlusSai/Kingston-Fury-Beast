## Purpose

Presentar borradores de reportes legibles con títulos descriptivos y ubicaciones verificables en el chat.

## ADDED Requirements

### Requirement: Título y ubicación del problema

La aplicación SHALL resumir el problema y separar la referencia geográfica de la descripción.

#### Scenario: Semáforo sin funcionamiento

- **WHEN** el usuario reporta un semáforo sin funcionamiento en la plaza San Francisco
- **THEN** el título describe el semáforo y la ubicación indica la plaza San Francisco

### Requirement: Revisión accesible

La aplicación SHALL mostrar el borrador en la conversación y permitir editarlo antes de enviar.

#### Scenario: Lugar sin coincidencia

- **WHEN** la búsqueda devuelve un lugar que no coincide con la referencia
- **THEN** la aplicación solicita revisar el punto en el mapa antes del envío
