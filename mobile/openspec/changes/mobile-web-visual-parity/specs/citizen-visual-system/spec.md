## Purpose

Unificar la experiencia visual de HALO en Expo con la identidad del portal ciudadano y adaptar su jerarquía a pantallas táctiles.

## ADDED Requirements

### Requirement: Identidad visual compartida

HALO Mobile SHALL aplicar la marca, las superficies, los colores semánticos y la jerarquía visual del portal ciudadano a las pantallas móviles existentes.

#### Scenario: Entrada desde Expo Go
- **WHEN** una persona abre HALO en Expo Go
- **THEN** ve la identidad de HALO y un formulario accesible con campos rotulados, opción de mostrar la contraseña y feedback al iniciar sesión.

#### Scenario: Navegación ciudadana
- **WHEN** una persona navega por Inicio, reportes, chat y perfil
- **THEN** las vistas comparten encabezados, tarjetas, controles y colores y conservan la navegación y el comportamiento de sus flujos.

### Requirement: Panel adaptado al celular

HALO Mobile SHALL presentar el resumen y el radar ciudadano con una acción visible de nuevo reporte y sin desbordamiento horizontal de la página.

#### Scenario: Consulta del panel
- **WHEN** una persona inicia sesión y abre Inicio
- **THEN** puede ver el resumen, abrir un reporte y desplazarse hasta el mapa y la actividad cercana, incluyendo los estados de carga y permisos de ubicación.

#### Scenario: Mapa con tema claro
- **WHEN** una persona abre el radar o el selector de ubicación con el sistema en modo oscuro
- **THEN** el mapa usa el tema claro de HALO y conserva marcadores y controles.

#### Scenario: El radar cambia entre incidentes y grupos
- **WHEN** el radar recibe nuevos datos o cambia el nivel de zoom en Android
- **THEN** los marcadores individuales y agrupados se actualizan y conservan un color válido.

### Requirement: Personajes del asistente ciudadano

El chat móvil SHALL ofrecer a Kuntur y Zeo con la identidad visual y el saludo de cada personaje.

#### Scenario: Cambio de personaje en el chat
- **WHEN** una persona selecciona a Zeo o Kuntur
- **THEN** el chat identifica al personaje activo y sus respuestas, conserva el historial e indica cuándo se puede cambiar durante una conversación.
