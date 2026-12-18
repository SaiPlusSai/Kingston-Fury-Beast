## Why

El chat móvil necesita localizar referencias urbanas de La Paz usando la integración existente de Amazon Location.

## What Changes

- Añadir un alcance opcional de búsqueda para La Paz al endpoint autenticado de lugares.
- Filtrar las coordenadas devueltas dentro del área de búsqueda.

## Impact

Ruta de ubicación del monolito y cliente móvil. La búsqueda utiliza el índice de lugares configurado en AWS.
