# Spec Delta

## Purpose

Ofrecer una demostración pública y segura del flujo de reportes confidenciales, sin recibir solicitudes ni recopilar o transmitir información personal.

## ADDED Requirements

### Requirement: Acceso público con aviso persistente

La vista previa SHALL estar disponible en `/apoyo/demo` sin autenticación y SHALL poder descubrirse desde la página pública `/apoyo`. En cada paso mostrará un aviso destacado que indique que es una demostración ficticia, no recibe ni registra reportes y no brinda atención.

#### Scenario: Acceso sin iniciar sesión
- **WHEN** una persona abre `/apoyo/demo` directamente o desde `/apoyo` sin autenticarse
- **THEN** puede recorrer la vista previa y ve el aviso de demostración en cada paso

### Requirement: Recorrido guiado con contenido sintético

La vista previa SHALL usar exclusivamente contenido ficticio definido para la demostración, sin campos editables para narraciones, nombres, contactos, ubicación ni folios. La pantalla final SHALL indicar que no se creó ni envió un reporte.

#### Scenario: Finalización del recorrido
- **WHEN** la persona avanza hasta la pantalla final
- **THEN** ve contenido identificado como ficticio y una confirmación explícita de que no hubo envío ni registro

### Requirement: Aislamiento de red y persistencia

La vista previa SHALL operar localmente en el cliente, sin llamar a endpoints de reportes confidenciales ni guardar datos en el servidor, almacenamiento local, cookies o telemetría.

#### Scenario: Recorrido sin interacción con el API
- **WHEN** la persona abre y recorre todos los pasos de la vista previa
- **THEN** no se realiza ninguna solicitud al API confidencial ni se persiste información del recorrido

### Requirement: Acceso continuo a canales de emergencia

La vista previa SHALL mantener accesibles los canales oficiales de emergencia durante todo el recorrido y SHALL dejar claro que la demostración no sustituye esos canales.

#### Scenario: Necesidad de ayuda inmediata
- **WHEN** una persona que recorre la vista previa busca ayuda urgente
- **THEN** puede acceder a los canales oficiales y ve que la demostración no proporciona atención
