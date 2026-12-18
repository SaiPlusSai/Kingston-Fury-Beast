## Context

El chat abría la pantalla de creación al detectar una descripción. La revisión ahora se presenta en la conversación.

## Decisions

Se extraen categoría y referencia mediante reglas locales. La búsqueda consulta la API autenticada con alcance La Paz y usa el geocodificador del dispositivo si no hay resultados. La referencia y el pin son editables. El envío utiliza la cola cifrada existente y requiere confirmación explícita.

## Risks

Una referencia puede corresponder a varios lugares. Se muestran candidatos y el mapa para revisar el punto. El límite es un rectángulo aproximado de la zona urbana, no un límite municipal.
