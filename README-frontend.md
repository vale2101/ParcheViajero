# ParcheViajero — Aplicación móvil

ParcheViajero es una aplicación multiplataforma desarrollada con React Native y Expo, diseñada para conectar viajeros con negocios y lugares de interés del departamento de Caldas, Colombia.

Permite descubrir servicios turísticos y comerciales, consultar su ubicación, publicar reseñas y administrar establecimientos. También incorpora funcionalidades de autenticación por roles y notificaciones push para mantener informados a los usuarios sobre acontecimientos relevantes de la aplicación.

La aplicación está desarrollada para Android, iOS y Web, utilizando Expo Router para la navegación y una API backend para la gestión de información.

---

## Tabla de contenido

1. [Stack tecnológico](#stack-tecnológico)
2. [Arquitectura del proyecto](#arquitectura-del-proyecto)
3. [Estructura del proyecto](#estructura-del-proyecto)
4. [Requisitos previos](#requisitos-previos)
5. [Instalación](#instalación)
6. [Variables de entorno](#variables-de-entorno)
7. [Scripts disponibles](#scripts-disponibles)
8. [Navegación y roles de usuario](#navegación-y-roles-de-usuario)
9. [Autenticación y persistencia de sesión](#autenticación-y-persistencia-de-sesión)
10. [Capa de comunicación con el backend](#capa-de-comunicación-con-el-backend)
11. [Mapas y geolocalización](#mapas-y-geolocalización)
12. [Sistema de notificaciones push](#sistema-de-notificaciones-push)
13. [Configuración de Firebase y Android](#configuración-de-firebase-y-android)
14. [Generación de APK con EAS](#generación-de-apk-con-eas)
15. [Convenciones de diseño](#convenciones-de-diseño)
16. [Funcionalidades y estado del proyecto](#funcionalidades-y-estado-del-proyecto)
17. [Solución de problemas frecuentes](#solución-de-problemas-frecuentes)

---

## 1. Stack tecnológico

| Tecnología | Versión / Uso |
|---|---|
| Expo | 58.0.25 |
| Expo Router | 58.0.31 |
| React Native | 0.88.1 |
| React | 19.3.0 |
| TypeScript | 6.0.3 |
| NativeWind | 4.2.7 |
| Tailwind CSS | 3.4.19 |
| React Hook Form | 7.87.0 |
| Expo Notifications | 58.1.9 |
| Expo Location | 58.0.22 |
| Expo Image Picker | 58.0.10 |
| React Native WebView | 14.0.1 |
| AsyncStorage | 2.2.0 |

### Servicios y herramientas adicionales

- **Google Maps JavaScript API:** visualización y selección de ubicaciones.
- **Firebase Cloud Messaging (FCM):** infraestructura de notificaciones push para Android.
- **Expo Push Notifications:** generación y gestión de tokens y recepción de notificaciones.
- **Expo Application Services (EAS):** compilación y distribución de aplicaciones móviles.
- **Node.js y npm:** entorno de ejecución y administración de dependencias.

Las versiones indicadas corresponden a las dependencias declaradas en `package.json`. Para consultar las versiones instaladas, utiliza:

```bash
npm list --depth=0
```

---

## 2. Arquitectura del proyecto

ParcheViajero utiliza una arquitectura cliente-servidor.

**Frontend:**
- Aplicación desarrollada con React Native y Expo.
- Navegación basada en archivos mediante Expo Router.
- Gestión de sesión mediante AuthContext.
- Comunicación HTTP centralizada.
- Componentes reutilizables para formularios, servicios, reseñas y notificaciones.

**Backend:**
- Proporciona los servicios de autenticación, usuarios, establecimientos, categorías, municipios y reseñas.
- Gestiona la información almacenada en MongoDB.
- Administra el registro de tokens push y el envío de notificaciones.

**Servicios externos:**
- Google Maps para funcionalidades geográficas.
- Firebase Cloud Messaging para la entrega de notificaciones en Android.
- Expo Push Service para la gestión y distribución de notificaciones push.

El frontend consume el backend mediante peticiones HTTP y no accede directamente a la base de datos.

---

## 3. Estructura del proyecto

La estructura principal del frontend se organiza de la siguiente manera:

```text
PARCHEVIAJERO/
│
├── app/
│   ├── _layout.tsx
│   ├── index.tsx
│   ├── login.tsx
│   ├── register.tsx
│   │
│   ├── usuario/
│   │   ├── _layout.tsx
│   │   ├── inicio.tsx
│   │   ├── mapa.tsx
│   │   └── perfil.tsx
│   │
│   ├── negocio/
│   │   ├── _layout.tsx
│   │   ├── mapa.tsx
│   │   ├── servicios.tsx
│   │   └── perfil.tsx
│   │
│   └── admin/
│       └── ...
│
├── src/
│   ├── api/
│   │   ├── client.ts
│   │   ├── usuario.ts
│   │   ├── servicio.ts
│   │   ├── resena.ts
│   │   ├── categoria.ts
│   │   └── municipio.ts
│   │
│   ├── context/
│   │   ├── AuthContext.tsx
│   │   └── ...
│   │
│   ├── components/
│   │   ├── Button.tsx
│   │   ├── Field.tsx
│   │   ├── PickerField.tsx
│   │   ├── Toggle.tsx
│   │   ├── StarRating.tsx
│   │   ├── ScreenHeader.tsx
│   │   ├── ServicioFormModal.tsx
│   │   ├── ServicioEditModal.tsx
│   │   ├── ServicioReviewModal.tsx
│   │   ├── ResenasSection.tsx
│   │   ├── MisResenasSection.tsx
│   │   └── FavoritosSection.tsx
│   │
│   ├── notificaciones/
│   │   ├── tokenPush.ts
│   │   ├── coordinadorPush.ts
│   │   └── ...
│   │
│   ├── hooks/
│   │   └── ...
│   │
│   ├── styles/
│   │   └── ...
│   │
│   ├── utils/
│   │   └── ...
│   │
│   ├── types.ts
│   └── global.css
│
├── android/
│   ├── app/
│   │   ├── build.gradle
│   │   └── google-services.json
│   └── build.gradle
│
├── assets/
├── scripts/
├── app.json
├── eas.json
├── package.json
├── tsconfig.json
├── babel.config.js
└── google-services.json
```

**Responsabilidades principales:**

- `app/`: contiene las rutas y pantallas de la aplicación.
- `src/api/`: centraliza las operaciones HTTP con el backend.
- `src/context/`: administra el estado global de la aplicación.
- `src/components/`: contiene componentes visuales reutilizables.
- `src/notificaciones/`: gestiona el registro y coordinación de tokens push.
- `src/hooks/`: contiene hooks reutilizables.
- `src/styles/`: centraliza estilos y elementos visuales.
- `android/`: contiene la configuración nativa de Android.
- `assets/`: almacena imágenes, iconos y recursos gráficos.

---

## 4. Requisitos previos

Para trabajar con el proyecto se requiere:

- Node.js compatible con Expo SDK 58.
- npm.
- Git.
- Java JDK 17 o superior para compilaciones Android locales con la configuración actual.
- Android Studio y Android SDK, si se desea compilar localmente.
- Expo CLI, disponible mediante `npx expo`.
- Cuenta de Expo para utilizar EAS Build.
- Una API Key de Google Maps con las restricciones correspondientes.
- Acceso al backend de ParcheViajero.

Para ejecutar y probar notificaciones push se recomienda utilizar un dispositivo físico y una compilación de desarrollo o nativa compatible.

---

## 5. Instalación

Clonar el repositorio:

```bash
git clone https://github.com/vale2101/ParcheViajero.git
```

Ingresar al proyecto:

```bash
cd ParcheViajero
```

Instalar dependencias:

```bash
npm install
```

Configurar las variables de entorno de la siguiente sección.

Iniciar el servidor de desarrollo:

```bash
npm start
```

Para ejecutar directamente una plataforma:

```bash
npm run android
```

```bash
npm run ios
```

```bash
npm run web
```

**Importante:** las funcionalidades que requieren módulos nativos, como las notificaciones push, deben probarse en una compilación de desarrollo o una compilación nativa. No debe asumirse que todas las funcionalidades están disponibles en Expo Go.

---

## 6. Variables de entorno

Crear un archivo `.env` en la raíz del proyecto.

Ejemplo:

```env
# URL base del backend
EXPO_PUBLIC_API_URL=http://localhost:3000/api

# Google Maps JavaScript API
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=TU_API_KEY
```

### Configuración según el entorno

En desarrollo local:

```env
EXPO_PUBLIC_API_URL=http://localhost:3000/api
```

En un dispositivo físico, utilizar la dirección IP de la máquina donde se ejecuta el backend:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.10:3000/api
```

Para producción, utilizar la URL pública del backend.

### Seguridad de las variables

Las variables que comienzan con `EXPO_PUBLIC_` se incorporan al código del cliente y pueden ser consultadas por los usuarios de la aplicación.

Por tanto:

- No almacenar contraseñas en estas variables.
- No incluir tokens privados.
- No incluir claves privadas de Firebase.
- Aplicar restricciones a las API Keys de Google Maps.
- No publicar credenciales de cuentas de servicio.

Las credenciales privadas de Firebase utilizadas para FCM V1 deben administrarse desde EAS y no incorporarse al código fuente.

---

## 7. Scripts disponibles

Los siguientes scripts están definidos en `package.json`:

| Comando | Descripción |
|---|---|
| `npm start` | Inicia Expo y Metro Bundler. |
| `npm run android` | Ejecuta la aplicación en Android mediante compilación local. |
| `npm run ios` | Ejecuta la aplicación en iOS mediante compilación local. |
| `npm run web` | Inicia la versión web. |
| `npm test` | Ejecuta el conjunto de pruebas definido en el proyecto. |

---

## 8. Navegación y roles de usuario

La aplicación utiliza Expo Router para gestionar la navegación.

El layout raíz:

```text
app/_layout.tsx
```

administra los proveedores globales y la navegación principal.

La aplicación contempla los siguientes perfiles:

### Viajero

Permite:

- Explorar servicios.
- Consultar información de establecimientos.
- Consultar ubicaciones.
- Publicar reseñas.
- Consultar reseñas propias.
- Acceder al perfil.
- Recibir notificaciones relacionadas con nuevos servicios cercanos y recordatorios.

### Negocio

Permite:

- Administrar los servicios asociados al negocio.
- Crear y editar establecimientos.
- Consultar reseñas recibidas.
- Gestionar el perfil.
- Recibir notificaciones sobre aprobación, rechazo y nuevas reseñas.

### Administrador

Permite acceder a las funcionalidades administrativas disponibles en el proyecto, incluyendo la gestión de solicitudes de aprobación de servicios.

Las rutas y permisos deben corresponder al rol autenticado y a las restricciones implementadas en el backend.

---

## 9. Autenticación y persistencia de sesión

La autenticación se centraliza mediante:

```text
src/context/AuthContext.tsx
```

El contexto proporciona las siguientes operaciones:

- `login()`: autentica al usuario.
- `register()`: registra al usuario y posteriormente inicia sesión.
- `logout()`: desvincula el token push cuando corresponde, cierra la sesión y limpia los datos locales.
- `refreshUser()`: actualiza la información del usuario autenticado.
- `continueAsGuest()`: permite establecer el estado de invitado.

### Persistencia de sesión

La aplicación utiliza almacenamiento persistente mediante AsyncStorage, integrado en la capa de comunicación HTTP.

Al iniciar la aplicación:

1. Se consulta el token almacenado.
2. Si existe, se solicita al backend la información del usuario actual.
3. Se restaura el estado de autenticación.
4. Se inicia el registro del token push cuando corresponde.
5. Si el token no es válido, se limpia la sesión local.

Esto permite conservar la sesión entre aperturas de la aplicación, siempre que las credenciales sigan siendo válidas.

---

## 10. Capa de comunicación con el backend

Las solicitudes HTTP se centralizan en:

```text
src/api/client.ts
```

Este módulo se encarga de:

- Construir las URL utilizando `EXPO_PUBLIC_API_URL`.
- Adjuntar el encabezado `Authorization: Bearer <token>` cuando existe una sesión.
- Administrar el almacenamiento y recuperación del token.
- Gestionar errores de comunicación.
- Normalizar las respuestas de error del backend.

Los recursos se organizan en módulos independientes dentro de `src/api/`.

Entre ellos:

- `usuario.ts`
- `servicio.ts`
- `resena.ts`
- `categoria.ts`
- `municipio.ts`

Esta separación permite mantener una comunicación organizada entre las pantallas y los servicios del backend.

---

## 11. Mapas y geolocalización

La aplicación utiliza Google Maps para las funcionalidades relacionadas con ubicaciones.

El selector de ubicación se implementa mediante componentes específicos para cada plataforma:

```text
MapPicker.native.tsx
MapPicker.web.tsx
```

### Implementación nativa

La versión nativa utiliza `react-native-webview` para mostrar Google Maps y comunicarse con React Native mediante `postMessage`.

### Implementación web

La versión web utiliza Google Maps JavaScript API directamente desde el navegador.

### Geolocalización

La aplicación utiliza `expo-location` para solicitar permisos y acceder a la ubicación del dispositivo cuando una funcionalidad lo requiere.

El acceso a la ubicación debe respetar los permisos concedidos por el usuario y las condiciones de privacidad de la aplicación.

---

## 12. Sistema de notificaciones push

ParcheViajero incorpora un sistema de notificaciones push basado en Expo Notifications y Firebase Cloud Messaging para Android.

La implementación está organizada principalmente en:

```text
src/notificaciones/
├── tokenPush.ts
├── coordinadorPush.ts
└── ...
```

### Registro de tokens

El proceso de registro contempla:

1. Comprobar que el dispositivo sea compatible.
2. Configurar el canal de notificaciones en Android.
3. Consultar y solicitar permisos.
4. Obtener el Expo Push Token utilizando el identificador del proyecto EAS.
5. Enviar el token al backend.
6. Mantener el registro asociado al usuario autenticado.

El registro se coordina para evitar solicitudes duplicadas y operaciones sobre sesiones que ya no están activas.

### Recepción de notificaciones

La aplicación configura un manejador de notificaciones para mostrar avisos cuando está en primer plano.

También contempla la interacción con las notificaciones recibidas y la navegación hacia las pantallas correspondientes.

### Eventos contemplados

Los eventos definidos para el sistema son:

| Evento | Destinatario | Acción |
|---|---|---|
| `SERVICIO_PENDIENTE_APROBACION` | Administrador | Consultar solicitudes pendientes. |
| `NUEVA_RESENA` | Negocio | Consultar reseñas del servicio. |
| `SERVICIO_APROBADO` | Negocio | Consultar sus servicios. |
| `SERVICIO_RECHAZADO` | Negocio | Consultar el servicio y el motivo del rechazo, si está disponible. |
| `NUEVO_SERVICIO_CERCANO` | Viajero | Consultar servicios cercanos. |
| `RECORDATORIO_VIERNES` | Viajero | Acceder al inicio de la aplicación. |

### Navegación al pulsar una notificación

La aplicación contempla la navegación según el tipo de evento y el rol del usuario.

Las rutas concretas deben mantenerse sincronizadas con las rutas existentes en `app/`.

### Consideraciones

- El usuario debe conceder permisos para recibir notificaciones.
- El token push debe estar registrado correctamente en el backend.
- La configuración de Firebase debe corresponder al identificador de paquete Android de la aplicación.
- Las credenciales FCM V1 deben estar configuradas en EAS.
- La recepción de notificaciones push debe verificarse en dispositivos físicos.

---

## 13. Configuración de Firebase y Android

Para habilitar las notificaciones push en Android se utiliza Firebase Cloud Messaging.

### Configuración inicial

1. Crear un proyecto en Firebase Console.
2. Registrar una aplicación Android.
3. Utilizar el identificador de paquete:

```text
com.valeh2101steam.parcheviajero
```

4. Descargar el archivo `google-services.json`.
5. Configurarlo en la raíz del proyecto y en la ubicación nativa correspondiente:

```text
google-services.json
android/app/google-services.json
```

6. Verificar que `app.json` contenga la configuración:

```json
{
  "expo": {
    "android": {
      "package": "com.valeh2101steam.parcheviajero",
      "googleServicesFile": "./google-services.json"
    }
  }
}
```

7. Verificar la configuración del plugin Google Services en Gradle.

En `android/build.gradle`:

```gradle
classpath('com.google.gms:google-services:4.4.4')
```

En `android/app/build.gradle`:

```gradle
apply plugin: "com.google.gms.google-services"
```

El plugin debe aplicarse una sola vez.

### Credenciales FCM V1

Para enviar notificaciones push mediante Firebase, también es necesario configurar las credenciales de Google Service Account en EAS.

Esta configuración se realiza desde:

```bash
npx eas-cli credentials -p android
```

Seleccionar la configuración de credenciales para notificaciones push FCM V1 y cargar la clave de cuenta de servicio correspondiente.

**Importante:** el archivo de cuenta de servicio de Firebase Admin SDK contiene credenciales privadas. Nunca debe subirse al repositorio ni compartirse públicamente.

---

## 14. Generación de APK con EAS

El proyecto utiliza Expo Application Services para generar compilaciones Android.

La configuración se encuentra en:

```text
eas.json
```

### Perfil preview

El perfil `preview` está configurado para generar un APK instalable:

```json
{
  "build": {
    "preview": {
      "android": {
        "buildType": "apk"
      }
    }
  }
}
```

### Generar APK

Instalar o utilizar EAS CLI:

```bash
npx eas-cli
```

Iniciar sesión:

```bash
npx eas-cli login
```

Generar la compilación:

```bash
npx eas-cli build --platform android --profile preview
```

Para limpiar la caché de compilación:

```bash
npx eas-cli build --platform android --profile preview --clear-cache
```

### Consultar el proceso

Las compilaciones pueden consultarse desde:

https://expo.dev/

Dentro del proyecto se encuentra la sección **Builds**, donde se pueden revisar:

- Estado de la compilación.
- Etapas del proceso.
- Registros de Gradle.
- Errores de compilación.
- Descarga del APK cuando el proceso termina correctamente.

### Perfil production

El perfil `production` está configurado para generar un Android App Bundle (`.aab`), destinado a procesos de distribución que utilicen ese formato.

---

## 15. Convenciones de diseño

ParcheViajero utiliza una identidad visual inspirada en los viajes, la exploración y el turismo regional.

### Paleta principal

| Elemento | Color |
|---|---|
| Azul principal | `#1E3A8A` |
| Azul secundario | `#0147B9` |
| Dorado | `#F5B700` |
| Dorado secundario | `#FEBA03` |
| Fondo crema | `#FDFBF6` |
| Fondo alternativo | `#FAF4E4` |

### Convenciones

- Los componentes visuales deben ser reutilizables.
- Los estilos se organizan principalmente mediante `StyleSheet.create`.
- NativeWind se utiliza junto con estilos de React Native.
- Los formularios utilizan React Hook Form cuando corresponde.
- Los mensajes visibles al usuario deben estar en español.
- Los componentes deben conservar la identidad visual de la aplicación.
- Las fotografías reales de establecimientos deben conservar su apariencia original.

---

## 16. Funcionalidades y estado del proyecto

El siguiente listado resume las áreas funcionales del proyecto. La presencia de un componente o pantalla no implica necesariamente que todas sus operaciones estén terminadas.

### Módulos implementados

- Estructura multiplataforma con Expo.
- Navegación mediante Expo Router.
- Autenticación y gestión de sesión.
- Separación de funcionalidades por roles.
- Comunicación centralizada con el backend.
- Formularios para administración de servicios.
- Edición de servicios.
- Gestión de reseñas.
- Selector de ubicación.
- Configuración de notificaciones push.
- Registro y desvinculación de tokens push.
- Configuración de Firebase para Android.
- Configuración de compilación mediante EAS.



### Reiniciar Metro Bundler

Si se presentan problemas con la caché de desarrollo:

```bash
npx expo start --clear
```

---

## Licencia

Proyecto académico y de desarrollo de ParcheViajero.

Para información adicional sobre el backend y sus endpoints, consultar la documentación correspondiente del repositorio del servidor.