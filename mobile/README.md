# HALO Mobile (Urban Shield)

Subproyecto móvil multiplataforma (Android e iOS) para la plataforma inteligente de gestión de emergencias e incidentes urbanos HALO.

## Arquitectura y Stack

- **Framework**: React Native 0.74.5 con Expo SDK 51 (~51.0.38)
- **Workflow**: Expo Bare Workflow (Continuous Native Generation)
- **Lenguaje**: TypeScript 5.3+ (modo estricto)
- **Tooling**: ESLint, Prettier, Metro Bundler

## Especificaciones y OpenSpec

Este subproyecto mantiene su propia raíz de OpenSpec en `mobile/openspec/`.
Para ejecutar comandos de OpenSpec sobre el proyecto móvil:

```powershell
cd mobile
openspec status --change mobile-foundation
openspec validate --all
```

## Scripts Operativos

- `npm start`: Inicia el empaquetador Metro para desarrollo con Expo Go.
- `npm run type-check`: Comprueba la validez estática de tipos con `tsc --noEmit`.
- `npm run lint`: Ejecuta el análisis estático de código con ESLint.
- `npm test`: Ejecuta las pruebas de GPS, evidencia, sincronización y chat con módulos nativos simulados.
- `npm run format`: Formatea el código con Prettier.
- `npm run prebuild`: Genera/actualiza las carpetas nativas `android/` e `ios/`.

## Flujos móviles del Sprint 3

Ejecuta `npm ci` y abre la aplicación en un dispositivo o cliente de desarrollo compatible con Expo SDK 51. Inicia sesión con una cuenta de HALO para abrir **Reporte** o **Chat**.

La aplicación usa los endpoints documentados en el README raíz. Para un entorno de pruebas, define `EXPO_PUBLIC_API_URL` (con el prefijo `/api`) y `EXPO_PUBLIC_WS_URL` (con protocolo WSS) en `mobile/.env`. Estas variables se incluyen en el paquete móvil y solo deben contener URLs.

El entorno REST debe tener el contrato actualizado de `POST /api/reports`, que recibe un `clientRequestId` opcional en formato UUID v4. Los reintentos de la misma cuenta con el mismo ID reciben el reporte existente. La app guarda los reportes en una cola cifrada y los sincroniza al recuperar conexión con la app en uso o al volver a abrirla.
