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
