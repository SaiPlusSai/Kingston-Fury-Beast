## Why

HALO necesita ofrecer orientación y recibir reportes de violencia contra la mujer con un flujo confidencial y con control sobre el contacto posterior.

## What Changes

- Acceso web a recursos oficiales de Bolivia, salida rápida, formulario en tres pasos y seguimiento mediante folio.
- Bandeja privada para administradores autorizados, con asignación individual, estados y auditoría.
- Almacenamiento dedicado, exclusión de los mapas y activación del envío cuando exista un equipo receptor con horario publicado.

## Capabilities

### New Capabilities

- `confidential-violence-reporting`: orientación pública y recepción, seguimiento y revisión confidencial.

## Impact

React web en `frontend/`, API Express y recursos DynamoDB en `backend/`. Se conserva el API de incidentes generales.

## Fuera de alcance

App móvil, adjuntos, coordenadas, despacho de urgencias y transmisión automática a instituciones.

## Criterios de éxito

- Un envío repetido con la misma clave devuelve el mismo folio.
- Una cuenta ajena y un administrador general reciben rechazo al intentar acceder al caso.
- Un operador autorizado puede tomar el caso, consultar el detalle y cerrar la revisión. Los registros no se incluyen en el mapa ni en el listado de incidentes.
