## Context

La web consulta marcadores públicos sin radio y el móvil consultaba incidentes a cinco kilómetros. El historial personal conserva la autorización por propietario.

## Decisions

- Consultar `/location/markers` en el inicio móvil y actualizar cada 15 segundos en primer plano.
- Mostrar inicialmente quince incidentes recientes y permitir ampliar la lista. El mapa recibe todos los marcadores devueltos.
- Preguntar por fotos en la revisión compartida y exigir una decisión antes del envío.
- Conservar los últimos marcadores ante un error e indicar que están desactualizados.
