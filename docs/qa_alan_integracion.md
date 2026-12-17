# Evidencia de integración de Alan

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
- Pasaron las 50 pruebas móviles, TypeScript, ESLint y la exportación Android de Metro. La compilación web de Vite pasó con una advertencia por tamaño de un fragmento.
- Pasaron 22 pruebas de extracción, transformación y evaluación ARIMA. La evaluación emitió advertencias de pandas.
- OpenSpec validó las raíces principal y móvil. La raíz emitió una advertencia sobre secciones que no se trasladan a las especificaciones principales.
- El lint global del backend conserva 15 errores `no-process-exit` en archivos existentes. El lint de los archivos modificados pasó.
- Quedan pendientes la prueba en un Android físico, la aceptación visual y de rendimiento del mapa con datos densos, el envío push real y la verificación con Cognito desplegado.
- La agregación se verificó localmente. No se verificó un nuevo entrenamiento y despliegue de pronósticos de extremo a extremo.

## Métricas de cierre

| Medición | Resultado | Alcance |
|---|---:|---|
| Cobertura móvil de líneas | 75,85 % | 955 de 1259 líneas, Jest |
| Cobertura móvil de sentencias | 73,44 % | 1018 de 1386 |
| Cobertura móvil de funciones | 71,83 % | 255 de 355 |
| Cobertura móvil de ramas | 62,11 % | 592 de 953 |
| WebSocket heartbeat P95 | 0,157 ms | 1000 llamadas al handler en proceso, tras 100 de calentamiento; entrega de API Gateway simulada |

Para repetir la medición del heartbeat, ejecuta `node scripts/benchmark-websocket-heartbeat.js` desde `backend`. Esta cifra excluye la red y la latencia de AWS.

La evaluación histórica del 29 de octubre, con holdout de 73 días, registró para la media estacional MAE 0,8374, RMSE 1,0315 y MAPE 52,47 %. Prophet obtuvo MAE 0,8427, RMSE 1,0382 y MAPE 53,87 %. Son resultados del [informe guardado](../prediction-service/output/evaluation_report_2026-10-29_holdout73.json). El alcance local actual cubrió extracción, transformación y pruebas de ARIMA. Consulta la [bitácora de experimentos](experiment_log.md) para las condiciones del experimento.

## Arquitectura y decisiones pendientes

La galería, el historial autorizado y el cambio de contraseña utilizan las rutas existentes del monolito Express. La evidencia continúa mediante URL prefirmadas de S3 y la identidad mediante Cognito. El dashboard móvil consume la API existente. Se mantienen los límites de los [diagramas C4](Arquitectura%20y%20Seguridad/C4/) y los [ADR](Arquitectura%20y%20Seguridad/ADR/).

Quedan por resolver el contrato OTP y zona de residencia, la paginación por cursor y selección múltiple, y la disponibilidad de eventos de asignación y comentarios. El historial recorre la tabla de actividad y necesita una evaluación de rendimiento con datos representativos. El cierre de QA-02 y DOCS-FINAL requiere revisión humana y las verificaciones de dispositivo y entorno indicadas arriba.

## Lecciones

Las pruebas con LocalStack permitieron contrastar los contratos de la aplicación con respuestas persistidas. La exportación de Metro verifica la resolución del bundle y deja pendiente la interacción con GPS, gestos y mapas en un teléfono. Las mediciones con servicios simulados deben conservar su alcance al presentarse.
