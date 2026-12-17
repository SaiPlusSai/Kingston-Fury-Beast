## Purpose

Permitir la verificación de cuentas mediante Amazon Cognito y la entrega de correos de producción con Amazon SES.

## ADDED Requirements

### Requirement: Entrega de códigos mediante AWS

El registro de producción SHALL requerir confirmación de correo en Cognito y utilizar una identidad verificada de Amazon SES para la entrega.

#### Scenario: Registro de un ciudadano
- **WHEN** un ciudadano se registra en un entorno de producción configurado
- **THEN** Cognito envía el código mediante SES y la cuenta permanece pendiente hasta su confirmación

#### Scenario: Configuración incompleta
- **WHEN** el backend de producción carece de la configuración de Cognito requerida
- **THEN** el registro no habilita una cuenta sin verificar
