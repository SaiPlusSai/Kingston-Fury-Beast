# Verificación de las tareas de Christian Coronel

Ejecución del 15 de diciembre de 2026 en la rama `chris`. Se revisaron las ramas remotas del equipo. El commit de navegación `0c7b825` de Sergio sigue en `origin/sergio` y está en revisión. Su entrada muestra las vistas iniciales de navegación. La verificación usó el formulario y el chat autenticado presentes en `chris`. Christian aprobó usar las pruebas locales y simuladas para el cierre de esta entrega móvil.

| Tarea | Evidencia verificada | Comprobación en el entorno destino |
| --- | --- | --- |
| [MOB-04 · Geolocalización](https://app.clickup.com/t/1dfcuabbmx1) | La configuración nativa de Expo resolvió los permisos de ubicación aproximada y precisa y la entrada de Google Maps con una clave de prueba. Jest verificó el permiso concedido y la alternativa de La Paz al denegarlo. | Confirmar la clave restringida de Maps y comprobar permisos y coordenadas en Android físico. |
| [MOB-06 · Evidencia multimedia y S3](https://app.clickup.com/t/1dfcuabbmx2) | Jest cubrió compresión y controles de adjuntos. LocalStack recibió el archivo vía PUT a la URL prefirmada y confirmó su existencia. La prueba detectó y verificó la corrección del checksum que impedía subir archivos. | Probar una foto de la cámara del dispositivo contra S3 del entorno destino. |
| [MOB-10 · Chatbot móvil](https://app.clickup.com/t/86e31yqqv) | Jest cubrió el envío autenticado, respuestas rápidas, heartbeat y reconexión conservando el historial. El backend pasó sus pruebas WebSocket y la consulta de estado verificó acceso por propietario en LocalStack. | Validar el chat y la recuperación de conexión con el dispositivo y el WSS desplegado. |
| [MOB-12 · Modo offline](https://app.clickup.com/t/1dfcuabbmx8) | Jest verificó borradores cifrados, detección de red, reintentos con espera creciente y cancelación al desconectarse. En LocalStack, dos envíos del mismo borrador obtuvieron el mismo ID de reporte. | Completar una prueba en modo avión y comprobar la recepción de un único reporte al recuperar red. |
| [OPS-01 · Observabilidad](https://app.clickup.com/t/1dfcuabbmtz) | El paquete de producción incluye el dashboard, alarmas de latencia P95 y errores HTTP/WebSocket, logs correlacionables y retención de 30 días. CloudFormation pasó la validación estática sin errores. Los umbrales iniciales HTTP son 1500 ms para P95 y 5 % de errores del servidor. | Desplegar y comprobar que llegan métricas y logs al dashboard de CloudWatch. |
| [OPS-02 · Seguridad y despliegue](https://app.clickup.com/t/1dfcuabbmu0) | LocalStack verificó el registro inicial como ciudadano, la conexión del chat con un usuario activo, los enlaces temporales de las fotos y el acceso del dueño y administrador. Las pruebas rechazaron el acceso a reportes de otra cuenta. El despliegue ya está preparado para un perfil autorizado. | Confirmar el deploy, la autenticación, S3 y WSS en la cuenta de destino. El perfil de la cuenta anterior devolvió `InvalidClientTokenId`. |

## Reproducir la integración local

```powershell
docker compose -f docker-compose.localstack.yml up -d
npm --prefix backend run localstack:init
node --test backend/src/tests/runtime.test.js backend/src/tests/reportEvidence.localstack.test.js
```

Las pruebas de integración usan credenciales de prueba, datos sintéticos y endpoints de loopback. Las verificaciones de escritorio también incluyeron TypeScript, ESLint móvil, Jest, exportación Metro para Android, compilación web y OpenSpec en ambas raíces. Serverless 3.40 empaquetó la plantilla con una advertencia porque su esquema desconoce Node.js 22. CloudFormation valida ese runtime. El lint global del backend conserva errores preexistentes en scripts y pruebas. La auditoría de dependencias del backend en producción reportó cero incidencias.

## Desplegar en otra cuenta AWS

Desde la raíz, con Node.js 22 o posterior, Python con `boto3` y un perfil AWS autorizado para HALO:

```powershell
python backend/scripts/deploy_production.py --validate-only
python backend/scripts/deploy_production.py --profile halo --region us-east-1 --admin-email admin@equipo.example
```

Usa en `--profile` el nombre configurado en el equipo, por ejemplo con `aws configure --profile halo` o `aws configure sso --profile halo`. El despliegue comprueba primero la identidad de la cuenta. El perfil de despliegue necesita permisos para CloudFormation, IAM, Lambda, API Gateway, DynamoDB, S3, SNS, SSM, CloudFront y CloudWatch.

El script crea las claves JWT en el parámetro cifrado estándar `/halo/production/runtime` y reutiliza el parámetro en despliegues sucesivos. Crea el stage `production`, publica la web, agrega las FAQ iniciales y escribe las nuevas URLs del móvil en `mobile/.env.local`. Si proporcionas `--admin-email`, solicita la contraseña inicial en una entrada oculta. Las altas públicas crean ciudadanos en producción.

El script comprueba la salud de la API, la página web y la existencia del dashboard y las tres alarmas. Para los casos de chat, GPS, evidencia y desconexión, usa una cuenta de prueba en el Android con una compilación que cargue las URLs nuevas. El mapa nativo en Android usa una clave propia restringida al paquete y a la firma de la aplicación, a través de `GOOGLE_MAPS_ANDROID_API_KEY`.

El despliegue prepara una instalación nueva. Si quieren conservar usuarios, reportes o fotos de la cuenta anterior, se necesita una migración de datos con acceso al origen. El backend sirve los resultados de predicción incluidos en el repositorio. Gemini y correo requieren credenciales de sus proveedores, que pueden agregarse al parámetro cifrado. La credencial de correo antes incluida en el código debe revocarse desde su cuenta de origen.

La disponibilidad de servicios y los créditos dependen del plan de la cuenta elegida. [Planes de AWS Free Tier](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html).
