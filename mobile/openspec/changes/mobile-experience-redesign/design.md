## Contexto

La aplicación usa React Navigation, mapas nativos y servicios HTTP y WebSocket existentes.

## Decisiones

- Usar superficies planas, tipografía clara y controles discretos. Reservar el vidrio para navegación.
- Consultar datos en primer plano con intervalos limitados y cancelar solicitudes al perder foco.
- Reutilizar el mapa en un modal de pantalla completa.
- Mantener la selección por pulsación y añadir arrastre a la barra.
- Guardar la guía por usuario en almacenamiento local y permitir reiniciarla desde perfil.
- Conservar contratos de envío, autenticación y WebSocket.

## Riesgos

La frecuencia de consulta aumenta el tráfico. Se limita al contenido visible y se conserva el último resultado cuando falla una consulta.
