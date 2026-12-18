# Verificación del mapa entre web y Android

## Instancia local de esta sesión

- Web de verificación: http://127.0.0.1:5176
- API de verificación: http://127.0.0.1:3008/api
- Metro existente: puerto 8081
- El túnel USB dirige el puerto 3005 del teléfono al 3008 del equipo. La app conserva su URL de desarrollo http://127.0.0.1:3005/api.

Inicia sesión de nuevo en ambas aplicaciones. Las sesiones de la instancia anterior usan otras claves locales. Crea un reporte desde la web y abre el mapa móvil. La lectura se repite cada 15 segundos mientras Inicio está activo. Para votar, utiliza otra cuenta, ya que el servidor impide votar el reporte propio o repetir un voto.

## Diagnóstico

LocalStack devolvió errores internos al consultar los índices de correo y de reportes propios. En desarrollo con un endpoint local, las consultas recurren temporalmente a lecturas paginadas de la tabla si falla el índice. En producción se conserva la consulta al índice y se propaga el error.

## Otros entornos

La web y la app deben usar la misma URL de API y base de datos. En una compilación móvil, EXPO_PUBLIC_API_URL se incorpora al paquete. Para una entrega pública hay que desplegar el backend actualizado y generar la app con la URL HTTPS del entorno correspondiente. El túnel USB solo sirve para desarrollo local.
