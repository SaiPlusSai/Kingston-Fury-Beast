## Context

El chat genera borradores locales que se revisan antes de enviarse. Algunos reportes antiguos contienen texto narrativo dentro de la dirección.

## Decisions

- Separar las cláusulas del incidente y eliminar la narrativa reconocible de la referencia.
- Aplicar la limpieza al enviar desde el chat y al presentar reportes antiguos. Conservar las coordenadas y el contenido almacenado.
- Mantener títulos escritos deliberadamente cuando no coinciden con el inicio de la descripción contaminada.

## Navigation and state

Se conserva la revisión dentro del chat y la pantalla de detalle. No se añaden dependencias, permisos ni servicios.
