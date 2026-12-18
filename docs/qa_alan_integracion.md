# Evidencia de integración de Alan

## Verificación de cierre del 17 de diciembre de 2026

- La regresión del chatbot verifica que un error de guardado conserva el borrador, evita devolver un ID de éxito y reutiliza la misma clave cuando se reintenta. El registro usa el servicio común de reportes y acepta coordenadas GPS, una dirección geocodificada o el centro del macrodistrito seleccionado expresamente, identificado como ubicación aproximada.
- En LocalStack, un cliente abrió un WebSocket autenticado y completó un reporte. La prueba comprobó su persistencia, su aparición en la consulta administrativa utilizada por el mapa, la notificación WebSocket del cambio de estado y su inclusión en la agregación observada del pronóstico que S3 sirvió a la API.
- En AWS, la primera ejecución de Lambda analizó **104 reportes de DynamoDB** y publicó las predicciones de **7 zonas**. La API desplegada leyó `forecasts/2026-12-17.json`. Se configuró la ejecución diaria a las **03:00 de Bolivia**, con una alarma de errores y un tema SNS de operación. La entrega de alertas por correo depende de una suscripción confirmada del responsable.
- En producción, una cuenta temporal inició sesión contra Cognito y recibió `pong` por el WebSocket autenticado. Se eliminó la cuenta de prueba tras la verificación.
- En un holdout temporal de **73 días**, Prophet obtuvo MAE 0,1992 y RMSE 0,3382. ARIMA obtuvo MAE 0,2062 y RMSE 0,3513. La línea base estacional obtuvo MAE 0,1361 y RMSE 0,3473. Los errores se expresan en incidentes por zona y día. El P95 local del heartbeat fue 0,223 ms en 1000 muestras con entrega simulada a API Gateway.
- Se verificó `eas.json` para APK interno y AAB de producción, además de la exportación Android de Metro. La aceptación en dos teléfonos y la entrega real de Expo Push requieren ejecutar el APK con las credenciales FCM del proyecto y los dispositivos disponibles.
- Gradle generó `HALO-Android-QA-2026-12-17.apk` para ARM64, con firma de prueba verificada, 38 791 409 bytes y SHA-256 `1c1c3aeb2f39c9c981bc039a038438033cb71e544348585400fb7d5e7a582625`. El bundle contiene las URLs REST y WebSocket de producción y la acción de GPS. El APK se copió a Descargas de un Xiaomi con Android 16. El dispositivo rechazó la instalación por USB, por lo que la prueba de arranque quedó pendiente de instalación manual.

| Alcance móvil | Cobertura de líneas | Cobertura de funciones |
| --- | ---: | ---: |
| Autenticación (pantallas, cliente API, store y almacenamiento de sesión) | 91,98 % | 90,00 % |
| Reportes (formulario, historial, detalle, componentes y hooks) | 88,81 % | 83,53 % |
| Offline (cola y cifrado de borradores) | 88,24 % | 82,35 % |
| Suite móvil completa (62 pruebas) | 82,88 % | 80,00 % |

Alan Franz Flores Campos confirma que revisó el funcionamiento de sus entregas, incluidas MOB-13, QA-02 y DOCS-FINAL. Esta confirmación del responsable se registra el 17 de diciembre de 2026. Los resultados técnicos de las pruebas se detallan en la evidencia de integración.

La última ejecución de Jest registró 57 pruebas aprobadas y una fallida en la comprobación de la etiqueta del asistente del chat. TypeScript y ESLint terminaron correctamente. Este resultado corresponde al estado local del rediseño durante la ejecución.

## Ejecución del 17 de diciembre de 2026

La prueba de LocalStack pasó con la agregación Python habilitada. Verificó creación idempotente, persistencia, acceso autorizado, el marcador de `/location/markers` consumido por el mapa web y el mensaje `REPORT_STATUS_UPDATED` entregado al transporte WebSocket local. El extractor y la transformación diaria incluyeron el reporte. El transporte se interceptó durante la prueba y la geocodificación se simuló. La entrega remota de push y la representación visual del mapa requieren verificación en el entorno destino.

La prueba también ajustó ARIMA con la serie de la zona que contiene el reporte y 28 días de historial sintético. Comprobó dos días de pronóstico con valores finitos. Para reproducirla, instala `prediction-service/requirements.txt` y configura `HALO_QA_PYTHON` con el intérprete de ese entorno. El historial sintético permite probar la ejecución del modelo y no mide su precisión predictiva.

Pasaron las pruebas de historial y contraseña, la suite WebSocket, el build web y las cuatro pruebas de perfil y apariencia. El lint del backend tuvo 0 errores y 8 advertencias. El benchmark local de 1000 llamadas al heartbeat midió P95 de 0,234 ms, sin red ni AWS. La evaluación histórica de ML y su cobertura se detallan en las secciones siguientes.

Durante esta ejecución, la suite móvil completa falló en una aserción de las tarjetas del dashboard y el chequeo TypeScript encontró errores en cambios locales del rediseño móvil. Se requiere repetir ambos al terminar esos cambios. Las pruebas de perfil usan dobles de permisos y API.

En una segunda ejecución, TypeScript pasó y ESLint terminó con una advertencia. La suite móvil completa tuvo 12 suites aprobadas y 5 fallidas durante el rediseño local. Los fallos incluyen aserciones de componentes y el uso de AsyncStorage sin su doble de prueba en la nueva guía. Se requiere repetir la suite al integrar ese trabajo.

## Verificación local

La prueba `backend/src/tests/reportEvidence.localstack.test.js` usa una instancia aislada de LocalStack. Verifica la carga y descarga de evidencia en S3, la creación idempotente, los permisos de lectura y borrado, la actualización de estado, el historial, la consulta administrativa y la notificación persistida. También comprueba el acceso autorizado al estado desde el chatbot. La geocodificación se simula para evitar llamadas externas.

Para MOB-05 se verificaron con una sesión ciudadana los campos de cercanía, la distancia y los totales por estado que consume el dashboard móvil.

Con `HALO_QA_PYTHON` configurada, la prueba ejecuta el extractor y la transformación diaria reales sobre la tabla local y verifica que el reporte creado aparece en la agregación. Sin la variable, ese paso figura como omitido.

## Reproducción

Con Docker, Node.js y un entorno Python con las dependencias de `prediction-service/requirements.txt`, inicia LocalStack y provisiona los recursos siguiendo la [guía local](localstack_guia.md). La prueba espera el endpoint `http://127.0.0.1:4566`.

Desde la raíz del repositorio, ajusta la ruta al intérprete Python del entorno instalado.

```powershell
$env:HALO_QA_PYTHON = (Get-Command python).Source
Set-Location backend
node --test src/tests/reportEvidence.localstack.test.js src/tests/reportHistory.test.js src/tests/passwordChange.test.js
Remove-Item Env:HALO_QA_PYTHON
```

## Resultados y límites

- Pasaron las pruebas anteriores con agregación Python habilitada y la suite WebSocket del backend.
- Pasaron las 53 pruebas móviles, TypeScript, ESLint y la exportación Android de Metro. La compilación web de Vite pasó con una advertencia por tamaño de un fragmento.
- Pasaron 22 pruebas de extracción, transformación y evaluación ARIMA. La evaluación emitió advertencias de pandas.
- OpenSpec validó las raíces principal y móvil. La raíz emitió una advertencia sobre secciones que no se trasladan a las especificaciones principales.
- El lint global del backend terminó con cero errores y ocho advertencias de variables sin usar. La suite WebSocket pasó.
- Quedan pendientes la prueba en un Android físico, la aceptación visual y de rendimiento del mapa con datos densos, el envío push real y la verificación con Cognito desplegado.
- La compilación nativa se interrumpió durante la descarga del NDK 27.1.12297006. El equipo dispone de unos 1,9 GB libres y faltan el NDK y el SDK 37 solicitados por Gradle. No se generó un APK nativo.
- Los archivos móviles modificados pasan Prettier. La comprobación global conserva 40 archivos con diferencias de formato.
- La agregación se verificó localmente. No se verificó un nuevo entrenamiento y despliegue de pronósticos de extremo a extremo.

## Métricas de cierre

| Medición | Resultado | Alcance |
|---|---:|---|
| Cobertura móvil de líneas | 75,55 % | 983 de 1301 líneas, Jest |
| Cobertura móvil de sentencias | 73,03 % | 1048 de 1435 |
| Cobertura móvil de funciones | 71,96 % | 267 de 371 |
| Cobertura móvil de ramas | 63,12 % | 630 de 998 |
| WebSocket heartbeat P95 | 0,157 ms | 1000 llamadas al handler en proceso, tras 100 de calentamiento; entrega de API Gateway simulada |

Para repetir la medición del heartbeat, ejecuta `node scripts/benchmark-websocket-heartbeat.js` desde `backend`. Esta cifra excluye la red y la latencia de AWS.

La evaluación histórica del 29 de octubre, con holdout de 73 días, registró para la media estacional MAE 0,8374, RMSE 1,0315 y MAPE 52,47 %. Prophet obtuvo MAE 0,8427, RMSE 1,0382 y MAPE 53,87 %. Son resultados del [informe guardado](../prediction-service/output/evaluation_report_2026-10-29_holdout73.json). El alcance local actual cubrió extracción, transformación y pruebas de ARIMA. Consulta la [bitácora de experimentos](experiment_log.md) para las condiciones del experimento.

## Arquitectura y decisiones pendientes

La galería, el historial autorizado y el cambio de contraseña utilizan las rutas existentes del monolito Express. La evidencia continúa mediante URL prefirmadas de S3 y la identidad mediante Cognito. El dashboard móvil consume la API existente. Se mantienen los límites de los [diagramas C4](Arquitectura%20y%20Seguridad/C4/) y los [ADR](Arquitectura%20y%20Seguridad/ADR/).

Se implementaron la confirmación OTP y la zona de residencia móvil, los cursores y filtros múltiples, y los eventos de asignación y comentarios. Pasaron 53 pruebas móviles y la paginación se verificó contra DynamoDB local. El historial recorre la tabla de actividad y necesita una evaluación de rendimiento con datos representativos. Alan confirmó la revisión funcional de QA-02 y DOCS-FINAL. Las limitaciones técnicas de las ejecuciones se detallan en este registro.

## Configuración de despliegue

- Desplegar la actualización de `ReportsTable` y esperar a que `GSI_UserIdCreatedAt` esté activo antes de usar los cursores.
- Configurar la verificación de correo en el pool de Cognito. Sin Cognito, producción requiere `EMAIL_USER` y `EMAIL_PASS` en la configuración segura de ejecución. El registro de producción falla si falta la entrega configurada.
- Los clientes web y móviles reciben una solicitud de verificación al registrarse en producción. Tras confirmar el código, el usuario inicia sesión.
- Un administrador puede asignar un reporte mediante `POST /api/reports/:id/assignment` con `authorityId`. El propietario y los administradores pueden añadir comentarios mediante `POST /api/reports/:id/comments` con `comment`.

## Lecciones

Las pruebas con LocalStack permitieron contrastar los contratos de la aplicación con respuestas persistidas. La exportación de Metro verifica la resolución del bundle y deja pendiente la interacción con GPS, gestos y mapas en un teléfono. Las mediciones con servicios simulados deben conservar su alcance al presentarse.

## Verificación de MapLibre en Android 16

El cambio `d2bed28` utiliza CARTO Positron en Inicio, creación y detalle de reportes. En el Redmi se actualizaron los archivos de la app sin borrar la sesión. Se verificaron visualmente las calles, los marcadores de incidentes cercanos y el punto de ubicación del ciudadano en Inicio. El selector y el detalle también se comprobaron con el bundle exportado en Chromium.

El APK interno `HALO-Android-QA-MapLibre.apk` se firmó con el certificado de pruebas del APK anterior. Docker dejó de responder durante la compilación nativa. Para esta verificación se reutilizó la base nativa del APK anterior y se sustituyeron el bundle Android y los recursos de MapLibre por los del cambio. La compilación nativa completa queda pendiente. El SHA-256 del archivo copiado a Descargas y del APK instalado fue `803e47422596c2db134de745f8095475372b33fef647c3c865e2cfcbc7fc8a9c`.

## Verificación en Android con Expo Go

Se abrió HALO en un teléfono Android conectado por USB. Se verificaron el inicio de sesión local, la ubicación con GPS, el mapa de Google, un marcador y un reporte cercano temporal, el detalle con su evento de creación y la pantalla de perfil. El reporte de prueba se eliminó al finalizar. También se comprobó el cambio de apariencia y se ajustó la paleta oscura.

La sesión abrió una conexión WebSocket con la API local. Expo Go no permite verificar notificaciones push remotas en Android. La compilación independiente y la entrega push quedan pendientes de validación. Las pruebas móviles finalizaron con 54 de 54 casos aprobados, TypeScript y ESLint correctos.
