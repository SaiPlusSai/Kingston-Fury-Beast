# Tareas de Implementación: Creación de Reportes y Multimedia (Sprint 4)

Esta lista conserva la numeraci?n t?cnica original. La asignaci?n por sprint del equipo se consulta en ClickUp.

---

## Fase 1: Servicios Multimedia y Subida a S3

- [x] **T-MOB-4.1:** Configurar `expo-image-picker` y `expo-image-manipulator` en `mobile/app.json` declarando permisos de cámara y galería.
  - **Verificación:** `npx expo config --type public` valida los permisos nativos configurados.

- [x] **T-MOB-4.2:** Implementar el servicio `mediaService.ts` para captura de fotos, compresión a < 1MB y redimensionamiento inteligente.
  - **Verificación:** Prueba unitaria con mock de `expo-image-picker` valida el procesamiento y retorno de URIs de archivos locales.

- [x] **T-MOB-4.3:** Implementar el cliente de carga `s3Uploader.ts` que solicita pre-signed URLs contra `POST /api/uploads/presigned-url` y ejecuta la subida PUT a S3 con reporte de progreso.
  - **Verificación:** Prueba unitaria con Axios Mock verifica la obtención de la URL y la subida binaria.

## Fase 2: Componentes del Formulario de Reporte

**MOB-07**, Sprint 3 del [roadmap](../../../../docs/roadmap_sprint_3_4_auditoria.md#sprint-3). MOB-05 y MOB-06 aportan coordenadas y capacidades de evidencia. Registrar puntos de integración pendientes. La aceptación requiere comprobar el envío autenticado real, la subida de adjuntos, el identificador devuelto y el comportamiento ante interrupciones.

- [x] **T-MOB-4.4:** Implementar el selector interactivo de categorías `CategorySelector.tsx` con soporte para las 7 categorías oficiales y estados accesibles.
  - **Verificación:** Prueba de componente en RNTL verifica la selección de categoría y actualización de estilos.

- [x] **T-MOB-4.5:** Implementar el mini-mapa interactivo `LocationPicker.tsx` con pin arrastrable y actualización reactiva de coordenadas.
  - **Verificación:** `npx tsc --noEmit` valida los tipos de coordenadas y la interfaz de cambio de posición.

- [x] **T-MOB-4.6:** Implementar el carrusel de evidencia fotográfica `EvidenceAttachments.tsx` con previsualizaciones, barra de progreso y botón de eliminación.
  - **Verificación:** Prueba de RNTL verifica que se respeta el límite máximo de 3 imágenes adjuntas.

## Fase 3: Integración de Pantalla y Envío

- [x] **T-MOB-4.7:** Integrar `CreateReportScreen.tsx` orquestando validación de campos, subida de fotos y persistencia en `POST /api/reports`.
  - **Verificación:** `npx expo export --platform android` empaqueta la pantalla de creación sin errores de compilación ni librerías faltantes.
  - **Aceptación en dispositivo pendiente:** verificar sesión ciudadana, cámara y galería de MOB-06, pin nativo, PUT real a S3 y respuesta 201 de la API autorizada. Express local verificó autenticación y validación en ambos endpoints sin crear registros.

**Evidencia de implementación:** TypeScript y ESLint sin errores. Jest pasó 29 pruebas en seis suites. La exportación Android generó 998 módulos y el bundle Hermes `index-85fc29ee4f7cf706e1942536f71cd685.hbc`. OpenSpec móvil validó 8 de 8 cambios.
