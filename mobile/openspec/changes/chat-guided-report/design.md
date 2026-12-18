## Context

El chat prepara reportes localmente y usa WebSocket para las demás consultas.

## Decisions

- Mantener el estado del recorrido en la pantalla de chat y validar los pasos con funciones locales.
- Abrir la revisión compartida con el pin confirmado antes del envío. El GPS requiere permiso.
- Mantener las fotos temporales hasta el envío o la cancelación y limpiarlas al cerrar la revisión.
