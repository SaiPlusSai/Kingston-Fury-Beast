## Why

HALO necesita recibir reportes de violencia contra la mujer con la ubicación del dispositivo y permitir su revisión confidencial por autoridades autorizadas.

## What Changes

- Formulario web con título, tipo, relato, ubicación revisable, referencia y contacto opcionales, salida rápida y seguimiento mediante folio.
- Bandeja privada para administradores autorizados, con asignación individual, estados y auditoría.
- Almacenamiento dedicado, mapa privado para revisores autorizados y activación configurable del envío.

## Capabilities

### New Capabilities

- `confidential-violence-reporting`: orientación pública y recepción, seguimiento y revisión confidencial.

## Impact

React web en `frontend/`, API Express y recursos DynamoDB en `backend/`. Se conserva el API de incidentes generales.

## Fuera de alcance

App móvil, adjuntos de archivos, despacho de urgencias y transmisión automática a instituciones.

## Criterios de éxito

- Un envío repetido con la misma clave devuelve el mismo folio.
- Una cuenta ajena y un administrador general reciben rechazo al intentar acceder al caso.
- Un operador autorizado puede ver los puntos en el mapa privado, tomar el caso y cerrar la revisión. Los registros quedan fuera del mapa y del listado de incidentes generales.
