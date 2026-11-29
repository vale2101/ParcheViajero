# Notificaciones push — ParcheViajero

Sistema único de notificaciones del backend. Usa el driver nativo de MongoDB, el JWT existente y la API de Expo Push (`https://exp.host/--/api/v2/push/send`).

No hay estado `borrador` en los servicios: crear un servicio lo deja en `pendiente` y eso es el envío a revisión. Un cambio de nombre, categoría o ubicación de un servicio ya revisado lo devuelve a `pendiente` y vuelve a avisar. Si ya estaba pendiente, no se avisa otra vez.

El viajero de la aplicación es el tipo de usuario `registrado`. El negocio es `negocio`. El administrador es `admin`.

## Variables de entorno

| Variable | Obligatoria | Uso |
|---|---|---|
| `EXPO_ACCESS_TOKEN` | No | Token de acceso de Expo. Si existe, se envía como `Authorization: Bearer`. No lo pongas en el código ni en los logs. |
| `CRON_SECRET` | Sí, para el recordatorio | Secreto compartido con el cron. Sin ella, `POST /api/notificaciones/recordatorio-viernes` responde 503. |
| `UBICACION_VIGENCIA_HORAS` | No | Horas que la última ubicación autorizada sigue sirviendo para avisos de cercanía. Si falta o no es un número positivo, se usan **168 horas (7 días)**. |

El resto (`PORT`, `DB_URI`, `DBNAME`, `JWT_SECRET`, `NODE_ENV`) no cambia.

## Endpoints

Todas las rutas de usuario exigen `Authorization: Bearer <jwt>` o la cookie `token`. El identificador sale del JWT. No se acepta un id de usuario en el body.

### Token del dispositivo

`PUT /api/auth/token-push`

```json
{ "tokenPush": "ExpoPushToken[xxxxxxxxxxxxxxxxxxxxxx]" }
```

`{ "tokenPush": null }` lo elimina. El formato debe ser `ExpoPushToken[...]` o `ExponentPushToken[...]`. Un mismo token no puede quedar en dos cuentas: al registrarlo se quita de las demás. La respuesta no devuelve el token.

### Ubicación autorizada

`PUT /api/usuarios/ubicacion`

```json
{ "latitud": 5.07, "longitud": -75.52 }
```

Para revocar el permiso:

```json
{ "latitud": null, "longitud": null }
```

Latitud entre -90 y 90. Longitud entre -180 y 180. La fecha `ubicacion.actualizada_en` la pone el servidor. No hay seguimiento en segundo plano. Esta ubicación no sale en los listados públicos ni en el panel de administración. El usuario la ve solo en `GET /api/usuarios/me`.

### Centro de notificaciones

| Método | Ruta | Respuesta |
|---|---|---|
| GET | `/api/notificaciones?pagina=1&limite=20` | `{ data, pagina, limite, total }`. `limite` máximo 50. |
| GET | `/api/notificaciones/no-leidas` | `{ total }` |
| PUT | `/api/notificaciones/:id/leida` | Marca una. 404 si no es del usuario autenticado. |
| PUT | `/api/notificaciones/leidas` | Marca todas las del usuario autenticado. |

Cada documento guarda destinatario, tipo de destinatario (`admin`, `negocio` o `registrado`), tipo de evento, título, mensaje, datos, `leida` y `fecha_creacion`. No guarda el token push. Si Expo falla, el documento igual queda para consultarlo después. Que Expo acepte el envío no significa que el teléfono ya lo mostró.

### Recordatorio

`POST /api/notificaciones/recordatorio-viernes`

Cabecera: `x-cron-secret: <CRON_SECRET>`

No usa JWT. Solo corre si, en `America/Bogota`, es viernes y la hora local es 9 (de 9:00 a 9:59). Esa ventana absorbe el arranque en frío. Fuera de ella responde 200 con `ejecutado: false` y no envía nada.

## Los cinco eventos

| Tipo | Quién la recibe | Cuándo |
|---|---|---|
| `SERVICIO_PENDIENTE_APROBACION` | Cada usuario `admin` | El servicio entra a `pendiente` (alta o reedición que exige revisión). |
| `NUEVA_RESENA` | El negocio dueño del servicio | Un viajero (`registrado`) publica una reseña. No se avisa al autor ni a otros negocios. |
| `SERVICIO_APROBADO` | El negocio dueño | Un admin pasa el servicio de `pendiente` a `aprobado`. |
| `SERVICIO_RECHAZADO` | El negocio dueño | Un admin lo pasa de `pendiente` a `rechazado`. `datos.motivo` trae la observación si existe. |
| `NUEVO_SERVICIO_CERCANO` | Viajeros a 10 km o menos | Solo en el mismo momento en que el servicio queda aprobado y público. |
| `RECORDATORIO_VIERNES` | Viajeros con token válido | Viernes 9:00 America/Bogota. No va a negocios ni a admins. |

Datos que viajan en el push (sin coordenadas ni tokens):

- Pendiente: `{ "tipo": "SERVICIO_PENDIENTE_APROBACION", "servicioId" }`
- Reseña: `{ "tipo": "NUEVA_RESENA", "servicioId", "resenaId" }`
- Aprobado: `{ "tipo": "SERVICIO_APROBADO", "servicioId" }`
- Rechazado: `{ "tipo": "SERVICIO_RECHAZADO", "servicioId", "motivo" }`
- Cercano: `{ "tipo": "NUEVO_SERVICIO_CERCANO", "servicioId" }`
- Viernes: `{ "tipo": "RECORDATORIO_VIERNES" }`

Con `SERVICIO_PENDIENTE_APROBACION` el cliente abre la bandeja de servicios pendientes de aprobación. Con los demás, abre el servicio o la reseña usando los ids.

## Radio de 10 km

Al aprobar un servicio se leen sus coordenadas y los viajeros `registrado` que tengan `ubicacion.latitud`, `ubicacion.longitud` y `ubicacion.actualizada_en`. La distancia es haversine con radio terrestre de 6371 km. Entran quienes estén a **10 km o menos** y cuya ubicación no supere `UBICACION_VIGENCIA_HORAS`.

Quien no concedió permiso, o cuya ubicación ya venció, no entra. Esas coordenadas no se copian a la notificación ni se registran en los logs.

La clave única `viajeroId|NUEVO_SERVICIO_CERCANO|servicioId` (índice único parcial `idempotencia_unica`) impide un segundo aviso del mismo servicio al mismo viajero. La reseña usa `propietarioId|NUEVA_RESENA|resenaId`. El viernes usa `viajeroId|RECORDATORIO_VIERNES|YYYY-MM-DD` con la fecha de Colombia.

Aprobar o rechazar no usa una clave permanente de servicio, porque un servicio puede volver a revisión y aprobarse otra vez. Ahí manda el cambio real de estado: si el admin guarda el mismo estado, `revisarServicio` no modifica el documento y no hay aviso.

## Recordatorio de los viernes en Render

El proceso de la web service no programa el aviso con `setInterval`. Render puede dormir el servicio o tener más de una instancia, así que el reloj vive fuera.

1. En el servicio web, define `CRON_SECRET` y, si vas a usar push de producción, `EXPO_ACCESS_TOKEN`.
2. Crea un **Cron Job** en Render.
3. Horario: `0 14 * * 5`. Colombia no cambia de hora: las 14:00 UTC son las 9:00 en `America/Bogota`.
4. Comando:

```bash
curl -fsS -X POST "$BACKEND_URL/api/notificaciones/recordatorio-viernes" -H "x-cron-secret: $CRON_SECRET"
```

5. En el cron job define `BACKEND_URL` (la URL pública del backend, sin barra final) y el mismo `CRON_SECRET`.

El endpoint vuelve a comprobar el calendario de Bogotá, así que un servidor en UTC no adelanta ni atrasa el día. Si el cron se dispara dos veces el mismo viernes, el índice único deja una sola notificación por viajero y no repite el push.

La misma URL sirve para un programador externo (cron-job.org u otro) con la misma cabecera y el mismo horario. No hace falta activar los dos a la vez.

El aviso solo se genera para cuentas `registrado` con un ExpoPushToken de formato válido. Tener el token registrado es lo que cuenta como notificaciones habilitadas: no hay un interruptor aparte. No se excluye por inactividad.

## Postman

1. `POST /api/usuarios/login` con correo y contraseña. Copia `token`.
2. En Authorization elige Bearer Token.
3. `PUT /api/auth/token-push` con el token de Expo, o `null` para quitarlo.
4. Como viajero, `PUT /api/usuarios/ubicacion` con latitud y longitud.
5. `GET /api/notificaciones` y `GET /api/notificaciones/no-leidas`.
6. `PUT /api/notificaciones/{{id}}/leida` y `PUT /api/notificaciones/leidas`.
7. Para el cron, una petición `POST` sin Bearer y con la cabecera `x-cron-secret`. En un sábado (o cualquier hora que no sea el viernes a las 9 en Colombia) la respuesta trae `ejecutado: false`.

Crear un servicio (`POST /api/servicios/createServicio` como negocio) avisa a los admins. Aprobarlo (`PUT /api/servicios/{{id}}/revision` como admin, body `{ "estado_aprobacion": "aprobado" }`) avisa al negocio y a los viajeros cercanos. Rechazarlo exige `observacion`. Publicar una reseña (`POST /api/resenas/createResena` como viajero) avisa al negocio dueño.

## Qué debe hacer el frontend

- Pedir permiso de notificaciones, obtener el `ExpoPushToken` y enviarlo a `PUT /api/auth/token-push`.
- Al cerrar sesión o al desactivarlas, enviar `{ "tokenPush": null }`.
- Pedir permiso de ubicación **en primer plano**, una vez que el viajero lo acepte, y enviar las coordenadas a `PUT /api/usuarios/ubicacion`. Si lo rechaza, la app sigue funcionando y no manda coordenadas. Si más adelante lo revoca, enviar los dos campos en `null`.
- No hace falta un rastreo en segundo plano ni reenviar la ubicación en cada pantalla. Conviene actualizarla cuando el viajero abre la app y ya concedió el permiso, para que no venza a los 7 días.
- Al abrir una notificación, leer `data.tipo` y los ids. `SERVICIO_PENDIENTE_APROBACION` abre la revisión administrativa. El resto abre el servicio o la reseña.
- El centro de notificaciones consume `GET /api/notificaciones`, el contador `GET /api/notificaciones/no-leidas` y los `PUT` de lectura.
- Tratar el push como un aviso. La lista guardada en el backend es la que debe mostrarse aunque el teléfono no haya mostrado la alerta.

## Pruebas

```bash
npm test
npx tsc --noEmit
```

Las pruebas simulan Expo. No envían notificaciones reales.
