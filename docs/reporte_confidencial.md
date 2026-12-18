# Reporte confidencial de violencia contra la mujer

La web integra el reporte desde `/apoyo` en el panel ciudadano. La persona escribe el título y la descripción, selecciona el tipo de violencia y puede añadir una referencia o contacto seguro. Puede obtener la ubicación del dispositivo, elegir un punto en el mapa o introducir coordenadas. Cada cambio requiere confirmar de nuevo el punto. El estado se consulta con el folio. La bandeja `/admin/confidential-cases` requiere rol administrativo y permiso individual. Su mapa privado muestra los puntos de la página actual. Los casos anteriores sin ubicación siguen disponibles en la lista.

## Configuración

El formulario se habilita cuando existen estos valores en el entorno local o, en AWS, como cadenas dentro del JSON del parámetro SSM SecureString `/halo/<stage>/runtime`.

| Clave | Valor |
| --- | --- |
| `CONFIDENTIAL_REPORTS_ENABLED` | `true` habilita los nuevos envíos con los demás valores completos. |
| `CONFIDENTIAL_REPORTS_REVIEWERS` | IDs internos de usuarios HALO con rol `admin`, separados por comas. |
| `CONFIDENTIAL_REPORTS_HOURS` | Horario de cobertura real, con zona horaria. La persona lo ve antes de enviar. |
| `CONFIDENTIAL_REPORTS_RETENTION_DAYS` | Plazo de 1 a 365 días, según la política aprobada para el servicio. |

La tabla de DynamoDB se crea con Serverless Framework. `npm run localstack:init --prefix backend` prepara la tabla local y configura la caducidad. La inicialización de Lambda lee el parámetro SSM una vez por entorno de ejecución. Para aplicar cambios de cobertura o permisos en AWS, renueva los entornos de ejecución mediante el despliegue ya establecido y verifica el resultado con una cuenta autorizada y otra sin permiso.

## Operación

El operador asignado ve el mapa del reporte y puede registrar una prioridad, próxima acción, fecha de seguimiento y notas internas. La bandeja resume los casos de la página actual y señala los seguimientos para hoy o vencidos según la hora de La Paz. Las fechas se consultan en la bandeja. HALO no envía recordatorios ni realiza contactos o derivaciones automáticamente. Las notas quedan disponibles para el operador asignado y los cambios se auditan con control de versión.

- Para un piloto con casos reales, el equipo receptor debe definir la cobertura, el manejo de casos de menores, el protocolo de contacto y derivación, y el plazo de conservación. Antes de marcar un caso como derivado, el operador confirma la recepción de la institución y el cumplimiento del protocolo de consentimiento.
- El operador puede devolver un caso en revisión a la bandeja para que otra persona autorizada lo tome. Retirar permisos a una cuenta impide nuevas lecturas desde esa cuenta. Si quedan casos asignados, planifica su traspaso antes de la baja. La recuperación excepcional requiere personal autorizado de infraestructura y registro de la intervención.
- El vencimiento se calcula al recibir el caso. La API oculta registros vencidos hasta que DynamoDB complete su eliminación. Las filas de auditoría registran el folio, ID del operador, acción y fecha con el mismo vencimiento. El acceso operativo a DynamoDB y a copias de datos se gestiona con IAM.
- Desactivar la recepción conserva el seguimiento y la revisión de casos vigentes.
- La geolocalización requiere HTTPS o localhost y permiso del navegador. La precisión depende del dispositivo y la señal. La API valida rangos de coordenadas, pero no puede confirmar que procedan del GPS físico.
- El mapa general no recibe estos casos. El proveedor de teselas del mapa privado puede conocer la zona visualizada. Revisa la configuración del proveedor y la política de privacidad antes de usar casos reales.

## Validación local

Con el contenedor LocalStack activo, ejecuta `node --test backend/src/tests/confidentialReport.api.localstack.test.js` desde la raíz. La prueba usa una tabla temporal y reportes ficticios.

Para recorrer la interfaz con datos ficticios, configura esas cuatro variables antes de iniciar HALO local, usando el ID interno de un administrador local, un horario rotulado como prueba y un plazo breve. Abre primero `/apoyo` con una cuenta ciudadana y luego **Casos confidenciales** con la cuenta autorizada. La [investigación de diseño](../openspec/changes/confidential-violence-reporting/design.md) conserva las referencias del diseño inicial.
