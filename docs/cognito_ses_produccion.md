# Correo de verificación en producción

HALO utiliza Cognito User Pools para generar y validar códigos. Cognito entrega los mensajes mediante Amazon SES. El backend conserva los perfiles y permisos en DynamoDB. No se requiere una cuenta Gmail ni una contraseña SMTP.

## Demostración sin dominio

Para un entorno separado de demostración se puede utilizar el remitente predeterminado de Cognito, `no-reply@verificationemail.com`. AWS limita el volumen diario. Esta opción solo se aplica a etapas distintas de `production`.

```powershell
$env:HALO_MANAGE_COGNITO = 'true'
$env:HALO_COGNITO_DEFAULT_EMAIL = 'true'
$env:USE_COGNITO = 'true'
```

Antes de desplegar, confirma la cuenta, región y etapa. Si ya existe un pool que debe conservarse, configúralo desde Cognito y deja `HALO_MANAGE_COGNITO` desactivado. Crear un pool nuevo no migra usuarios. Un despliegue completo de Serverless puede crear recursos facturables y modificar una etapa existente. La cuenta estudiantil puede restringir servicios o permisos.

## Preparar AWS

1. En la región de despliegue, crea y verifica en SES una identidad de dominio que controle el equipo. Publica los registros DNS de DKIM indicados por SES. El ejemplo usa `no-reply@tu-dominio.com`.
2. Solicita acceso de producción en SES. Mientras la cuenta esté en sandbox, el envío está limitado a destinatarios verificados. Configura seguimiento de rebotes y quejas.
3. Usa la misma región para Cognito y SES cuando esté disponible. Consulta los requisitos regionales de AWS en los enlaces al final.

## Reutilizar un pool existente

En Cognito, habilita la verificación automática del correo mediante código. En la configuración de correo del pool selecciona SES, la identidad verificada y el remitente. Revisa que ningún disparador de preinscripción confirme automáticamente las cuentas.

El cliente de aplicación de HALO debe carecer de secreto y habilitar `ALLOW_ADMIN_USER_PASSWORD_AUTH` y `ALLOW_REFRESH_TOKEN_AUTH`. El atributo `name` debe ser escribible. El backend determina los permisos a partir de DynamoDB.

En el entorno de despliegue configura `COGNITO_USER_POOL_ID` y `COGNITO_CLIENT_ID` con los identificadores existentes. El pool debe estar en la misma cuenta y región que el backend. Mantén `HALO_MANAGE_COGNITO=false` o sin definir. Producción habilita Cognito automáticamente.

## Crear un pool administrado por CloudFormation

Usa esta opción únicamente si no hay un pool existente que se deba conservar. Crear otro pool no migra usuarios. Configura estas variables en el entorno de despliegue de Serverless.

```powershell
$env:HALO_MANAGE_COGNITO = 'true'
$env:HALO_SES_IDENTITY_ARN = 'arn:aws:ses:us-east-1:123456789012:identity/tu-dominio.com'
$env:HALO_SES_FROM_ADDRESS = 'no-reply@tu-dominio.com'
```

Sustituye los valores de ejemplo por los de la cuenta. El stack crea el pool y el cliente, configura SES y conecta sus identificadores al backend. Conserva esta configuración en los siguientes despliegues del mismo stack. El pool tiene política de retención. Desactivar su gestión puede eliminar el cliente de aplicación y desconectar el backend.

## Desplegar y comprobar

El responsable del entorno debe configurar los permisos de CloudFormation para crear recursos Cognito y su rol vinculado al servicio. Si se usa un pool existente, revisa que el rol de servicio de Cognito pueda enviar con la identidad SES. Configura `HALO_RUNTIME_PARAMETER` para el parámetro seguro de SSM con las claves JWT de ejecución y los permisos de lectura correspondientes.

Desde `backend`, con las credenciales y la configuración aprobadas del entorno, despliega con la versión de Serverless utilizada por el equipo.

```powershell
serverless deploy --stage production --region us-east-1
```

Comprueba el registro con una dirección nueva, la llegada del código, el rechazo de códigos inválidos, el reenvío y el inicio de sesión tras confirmar. Revisa métricas de entrega, rebotes y quejas en SES. La aplicación actual no completa desafíos MFA interactivos de Cognito. Si el pool exige MFA, hay que implementar ese flujo antes de habilitar este cliente para usuarios afectados.

## Referencias

- [Configuración de correo de Cognito](https://docs.aws.amazon.com/cognito/latest/developerguide/user-pool-email.html)
- [Acceso de producción de SES](https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html)
- [Configuración de identidades SES](https://docs.aws.amazon.com/ses/latest/dg/getting-started-sending.html)
