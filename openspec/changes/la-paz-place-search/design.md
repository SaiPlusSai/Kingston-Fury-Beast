## Decisions

La ruta existente acepta el parámetro opcional `area=la-paz`. Amazon Location recibe un rectángulo y el país BOL. El servidor vuelve a filtrar las coordenadas recibidas. El alcance es aproximado y no representa el límite municipal.

## Deployment

Configurar `LOCATION_PLACE_INDEX` con un índice disponible en la región de la API. El rol necesita `geo:SearchPlaceIndexForText` sobre el índice. Sin un índice operativo, el cliente puede recurrir al geocodificador del dispositivo.
