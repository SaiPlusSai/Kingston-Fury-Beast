# Design

## Context

La ruta pública `/apoyo` ya contiene el flujo de ayuda y consulta de disponibilidad del servicio; cuando está habilitado, sus formularios usan `confidentialReportsApi.js`. La ruta debe conservarse sin cambios funcionales. Los requisitos nuevos están definidos en `specs/confidential-reporting-preview/spec.md`.

```text
Navegador
  ├── /apoyo       → flujo confidencial existente → API (sin cambios)
  └── /apoyo/demo  → componente de vista previa → contenido local fijo
                                                └→ enlaces telefónicos oficiales
```

La vista previa se integrará en el frontend web de `SaiPlusSai/Kingston-Fury-Beast`, dentro de `frontend/`. No necesita un servicio nuevo ni cambios de infraestructura.

## Goals / Non-Goals

**Goals:**

- Separar claramente la demostración del canal real y hacerla accesible sin cuenta.
- Hacer imposible enviar datos personales desde la vista previa mediante sus controles.
- Mantener los canales oficiales visibles y accesibles durante el recorrido.

**Non-Goals:**

- Cambiar la disponibilidad, autenticación, API o almacenamiento del reporte confidencial real.
- Presentar un folio, estado de caso o resultado que pueda confundirse con un evento real.
- Añadir telemetría, almacenamiento de borradores o dependencias de ejecución.

## Decisions

1. **Ruta y componente independientes.** Añadir `/apoyo/demo` como ruta pública top-level y enlazarla desde `/apoyo`. Se elige una ruta separada frente a un modo dentro del formulario real para evitar compartir estado, componentes de envío o lógica de API; la ruta existente mantiene su contrato.
2. **Contenido estático y controles de navegación solamente.** El flujo usa textos y escenarios sintéticos definidos localmente, sin inputs editables. La pantalla final explica que no se envió ni registró nada. Se elige esto frente a un formulario de prueba cuyos campos podrían inducir a compartir información real.
3. **Sin efectos de red ni almacenamiento.** El componente no importará el cliente API ni ejecutará llamadas de red, telemetría, cookies, `localStorage` o `sessionStorage`. Se elige contenido local frente a respuestas mock de backend para que la demostración no dependa de AWS y no pueda alterar registros.
4. **Aviso y recursos persistentes.** El aviso de ficción/no atención y el acceso a canales oficiales deben estar presentes en cada paso, incluido el final. Se reutilizará el contenido oficial que ya muestra el flujo público; se evitará inventar nuevos teléfonos o descripciones.
5. **Ubicación pública en el router.** La ruta nueva se mantendrá fuera de los grupos `ProtectedRoute` y del layout de administración/ciudadanía, como `/apoyo`. Se comprobará la carga directa de la URL además de la navegación desde la página actual.
6. **Pruebas frontend enfocadas.** Como `frontend/package.json` no define un runner de pruebas, añadir una configuración de pruebas de componentes solo para desarrollo, compatible con Vite, que cubra la navegación, el aviso, los recursos y la ausencia de solicitudes o escrituras. No se añadirán dependencias al bundle de producción.

## Risks / Trade-offs

- [La demostración puede confundirse con un canal de ayuda real] → Aviso destacado repetido en cada paso y estado final explícito que niega envío y registro.
- [Los canales oficiales pueden quedar desactualizados] → Reutilizar las referencias actuales del módulo público y validar los enlaces en la revisión.
- [Una ruta directa podría fallar al recargar en CloudFront] → Validar el acceso directo y refresh en el despliegue web; ajustar el fallback SPA solo si la configuración existente no lo cubre.
- [La ruta real puede alterarse al añadir el enlace] → Mantener cambios acotados al router y a la navegación pública; ejecutar pruebas de regresión de reportes confidenciales.

## Migration Plan

No hay migración de datos ni cambio de backend. Incorporar la ruta y la página en el bundle web y desplegar mediante el proceso habitual del frontend, sin modificar parámetros SSM ni habilitar la recepción real. Verificar la carga directa, los avisos, los recursos de emergencia y la ausencia de solicitudes del flujo de demostración. Si falla la validación, retirar la ruta y el enlace mediante el rollback del frontend; la API y sus datos no requieren restauración.
