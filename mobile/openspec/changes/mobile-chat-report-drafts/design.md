## Diseño

La aplicación reconoce descripciones de incidentes mediante reglas locales y prepara un borrador para el formulario. Las preguntas continúan hacia el asistente. La búsqueda de direcciones usa el geocodificador del dispositivo y sus resultados requieren revisión del pin. La ubicación actual se solicita cuando el usuario la menciona explícitamente. Ningún borrador se envía automáticamente.

Si el usuario inició explícitamente un reporte y las reglas locales no pueden clasificar su descripción, la aplicación conserva el texto en un borrador parcial y abre el formulario con categoría y ubicación pendientes de selección. Así evita perder la descripción o repetir una instrucción sin salida.

El formulario conserva la opción de ajustar el mapa, editar los campos y adjuntar evidencia. Si ya existe un borrador, se solicita confirmación antes de reemplazarlo. Las animaciones respetan la preferencia de movimiento reducido.
