# Proposal

## Why

La recepción real de reportes confidenciales está desactivada porque no hay un equipo receptor y cobertura operativa configurados. Una vista pública de demostración permitirá mostrar el flujo sin crear expectativas falsas, recopilar datos sensibles ni activar el registro real.

## What Changes

- Añadir una ruta pública separada para recorrer una demostración guiada del flujo de reportes.
- Mostrar un aviso persistente y explícito de que la vista es ficticia, no recibe solicitudes y no brinda atención.
- Usar únicamente contenido sintético fijo, sin campos de texto o contacto, sin llamadas al API y sin persistencia.
- Mantener visibles los canales oficiales de emergencia y conservar intacto el flujo real, que seguirá desactivado.

## Capabilities

### New Capabilities

- `confidential-reporting-preview`: demostración pública, claramente identificada y sin captura ni transmisión de datos.

### Modified Capabilities

Ninguna. La capacidad existente de reportes confidenciales conserva su comportamiento y configuración.

## Impact

Se integra en el frontend web (`frontend/`) del repositorio monolítico `SaiPlusSai/Kingston-Fury-Beast`. No requiere cambios en el backend, API, DynamoDB, SSM ni configuración AWS; la ruta de demostración puede publicarse junto al frontend sin habilitar la recepción real.

## Fuera de Alcance

- Activar o simular la recepción de un reporte real, su seguimiento o una respuesta de un operador.
- Solicitar narraciones, nombres, contactos, ubicación u otros datos personales.
- Cambiar la configuración de producción, crear registros, enviar notificaciones o contactar instituciones.
- Modificar el flujo de reportes reales, la bandeja administrativa o la app móvil.

## Criterios de Éxito

- Una persona sin autenticación puede abrir la demostración y recorrer sus pasos.
- En cada paso se identifica de forma visible que es una demostración ficticia y que no existe atención ni registro.
- La vista no contiene campos editables para datos personales ni realiza solicitudes a endpoints de reportes confidenciales.
- El recorrido no crea datos persistentes y no modifica el estado de recepción del API de producción.
- Los canales oficiales de emergencia permanecen accesibles desde la demostración.
