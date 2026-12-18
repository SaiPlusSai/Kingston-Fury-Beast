## Contexto

Los reportes de incidentes exigen coordenadas y alimentan vistas geográficas y analíticas. Los casos confidenciales tienen reglas de acceso, exposición y retención propias.

```text
React web (ayuda, reporte y bandeja) --> API Gateway --> Express
                                                     |--> identidad HALO
                                                     +--> DynamoDB casos y auditoría
```

## Decisiones

- **Ruta y tabla dedicadas.** El monolito REST conserva el flujo de identidad de HALO. Una tabla DynamoDB separada impide que el mapa, las alertas y las predicciones obtengan registros sensibles desde sus repositorios actuales.
- **Bandeja con permisos explícitos.** El rol administrador y una lista operativa de IDs de usuario son necesarios para acceder a la cola y su mapa. La ubicación se lee de la tabla base mediante BatchGetItem, fuera del índice. La toma condicional habilita el detalle para el operador asignado. Se auditan lecturas del detalle y transiciones.
- **Datos mínimos.** Se conservan título, tipo, relato, relación, ubicación, cuenta y folio. La referencia y el contacto seguro son opcionales. La ubicación puede provenir del navegador o de una selección manual en el mapa o por coordenadas. La precisión se guarda cuando proviene del dispositivo. La API valida rangos, pero no puede verificar el origen físico de las coordenadas. Los registros anteriores siguen siendo legibles y las filas vencidas quedan inaccesibles incluso si DynamoDB aún no aplicó TTL.
- **Mapa privado.** Los puntos se dibujan en el cliente autorizado. El proveedor del mapa base recibe solicitudes de teselas que pueden revelar la zona visualizada. La lista paginada también permite consultar los casos sin usar el mapa.
- **Recepción configurable.** Por defecto la página ofrece orientación y el backend rechaza nuevos casos. La activación requiere receptores, horario y plazo de retención. La configuración de producción se carga desde SSM.

## Investigación aplicada

| Referencia | Patrón incorporado en HALO |
| --- | --- |
| [Police.uk](https://www.police.uk/report-domestic-abuse) | Ruta urgente antes del formulario, preferencia de contacto y comprobante en pantalla. HALO muestra el horario real configurado para su equipo. |
| [Refuge](https://refuge.org.uk/i-need-help-now/how-we-can-help-you/national-domestic-abuse-helpline/) | Opciones claras para quien vive violencia y para quien busca ayudar a otra persona. Ayuda visible sin cuenta. |
| [Mujer Segura Bolivia](https://mujersegura.org.bo/) y [Policía Boliviana](https://transparencia.policia.bo/denuncias) | Referencias locales y accesos directos al 110 y a la línea central FELCV, verificada también en el [portafolio policial](https://www.policia.bo/wp-content/uploads/2023/12/PORTAFOLIO-DE-SERVICIOS-OFICIAL-APROBADO-2023-ELVIN-1.pdf#page=21). |
| [Safety Net](https://www.techsafety.org/agency-website-safety-tips) | Salida hacia una página neutra, texto sobre el historial y formulario en memoria. |
| [UNFPA](https://www.unfpa.org/publications/safe-ethical-tech-gbv) y [guía de datos de atención](https://www.unfpa.org/publications/guidance-note-safe-and-ethical-management-analysis-and-sharing-gbv-service-data?page=1) | Consentimiento informado, datos mínimos, acceso restringido y caducidad. |

## Riesgos y mitigaciones

- Una cuenta compartida puede exponer información. El seguimiento requiere folio además de sesión y muestra únicamente el estado. La salida rápida sustituye la página y el navegador puede conservar rastros.
- La recepción de un reporte puede generar expectativas de auxilio inmediato. Se muestran los canales de emergencia, el horario del equipo y el alcance del comprobante antes de enviar.
- Un operador puede quedar indisponible con casos tomados. Puede devolver casos en revisión a la cola. La cobertura y la recuperación operativa se acuerdan antes de recibir casos reales.
- El acceso de infraestructura y el manejo de copias siguen sujetos a la política operativa. La tabla aplica TTL a casos y auditorías. DynamoDB realiza el borrado de forma asíncrona.
