## Purpose

Permitir la verificación de cuentas mediante Amazon Cognito y la entrega de correos de producción con Amazon SES o con el remitente predeterminado de Cognito para despliegues de bajo volumen.

## ADDED Requirements

### Requirement: Entrega de códigos mediante AWS

El registro de producción SHALL requerir confirmación de correo en Cognito. La entrega SHALL usar una identidad verificada de Amazon SES o el remitente predeterminado de Cognito cuando se habilite explícitamente.

#### Scenario: Registro de un ciudadano
- **WHEN** un ciudadano se registra en un entorno de producción configurado
- **THEN** Cognito envía el código mediante SES y la cuenta permanece pendiente hasta su confirmación

#### Scenario: Producción de bajo volumen sin identidad SES
- **WHEN** el despliegue habilita explícitamente el remitente predeterminado de Cognito
- **THEN** Cognito entrega el código con su remitente predeterminado y la cuenta permanece pendiente hasta su confirmación

#### Scenario: Cambio de proveedor con cuentas existentes
- **WHEN** producción cambia de autenticación local a Cognito
- **THEN** las cuentas activas conservan su identidad, rol y contraseña antes de que se cambie el proveedor activo

#### Scenario: Configuración incompleta
- **WHEN** el backend de producción carece de la configuración de Cognito requerida
- **THEN** el registro no habilita una cuenta sin verificar
