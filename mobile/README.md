# HALO Mobile (Urban Shield)

Subproyecto móvil multiplataforma (Android e iOS) para la plataforma inteligente de gestión de emergencias e incidentes urbanos HALO.

## Arquitectura y Stack

- **Framework**: Expo SDK 58, React Native 0.88.2 y React 19.3.0
- **Workflow**: Expo Bare Workflow con `android/` versionado
- **Lenguaje**: TypeScript 6 en modo estricto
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
- `npm run format`: Formatea el código con Prettier.
- `npm run prebuild`: Genera/actualiza las carpetas nativas `android/` e `ios/`.
- `npm run test:auth`: Ejecuta las pruebas de SecureStore, Zustand y renovación Axios con dobles de almacenamiento y red.
- `npm test`: Ejecuta las pruebas móviles de navegación, sesión, reportes, sincronización, chat y notificaciones.

La [referencia de Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/) detalla las versiones de Node y de las plataformas de compilación. Android usa Gradle 9.4.1 y requiere la plataforma SDK 37 para compilar. Para abrir el QR de Metro, usa Expo Go compatible con SDK 58 en la misma red.

## Sesión móvil y entorno local

Para conectar la app con un entorno autorizado, define `EXPO_PUBLIC_API_URL` en `mobile/.env.local` con la URL base de ese entorno, incluido el prefijo `/api`. Expo incluye las variables `EXPO_PUBLIC_*` en el bundle, por lo que esta variable admite únicamente una URL pública de configuración. Con `npm start -- --lan` Metro muestra el QR de desarrollo y vuelve a empaquetar al guardar cambios.

### Dashboard ciudadano

La pestaña privada **Inicio** pide ubicación en primer plano y consulta el mapa, los reportes y las alertas a través del cliente Axios. Una instalación limpia abre el formulario de Login recuperado de `main`. Para abrir Inicio, configura la URL autorizada e ingresa con una cuenta ciudadana de ese entorno. Las tareas de aceptación de las pantallas de autenticación siguen abiertas. [Auditoría posterior al merge](../docs/auditoria_post_merge_mob_01_a_05.md).

Expo Go SDK 58 incluye `react-native-maps`. Para un binario Android Bare, inyecta `HALO_ANDROID_MAPS_KEY` en el entorno de Gradle con una clave del SDK de Google Maps restringida al paquete y certificado del build. Android toma los permisos de ubicación del manifiesto versionado. [Configuración oficial del mapa en Expo](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/).

SecureStore conserva el perfil y los tokens en fragmentos cifrados. El inicio de la app restaura la sesión en Zustand. El cliente Axios comparte una renovación por sesión activa, persiste los tokens devueltos y reintenta una sola vez una petición rechazada con 401. Una revocación devuelve la app a la pila pública con un mensaje de expiración. Los errores transitorios permiten conservar las credenciales para un intento posterior.

## Entrega de Android

El perfil EAS `preview` genera un APK de instalación interna. El perfil `production` genera un AAB. Vincula la cuenta Expo del equipo al proyecto antes de ejecutar `npx eas-cli build --platform android --profile preview`.

Configura `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_WS_URL` y `EXPO_PUBLIC_EAS_PROJECT_ID` en el entorno EAS correspondiente. Para Maps, usa `GOOGLE_MAPS_ANDROID_API_KEY` con las restricciones del paquete y del certificado de la compilación. Para push, configura `GOOGLE_SERVICES_JSON` como archivo de entorno de EAS para que el proceso de build lo instale en la carpeta nativa y configura las credenciales FCM v1 del proyecto en Expo. Para un build local, el proyecto también admite `android/app/google-services.json`. Los archivos de Firebase y las claves de firma se gestionan fuera de Git. [Configuración de APK en Expo](https://docs.expo.dev/build-reference/apk/) · [Credenciales FCM v1](https://docs.expo.dev/push-notifications/fcm-credentials/)

Registra, en cada uno de los dos dispositivos físicos, modelo y versión de Android, versión instalada y resultado de inicio de sesión, GPS con permisos concedidos y denegados, foto y carga a S3, reconexión del chat, modo avión y reapertura de reportes desde una notificación.
