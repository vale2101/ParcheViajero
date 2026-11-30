import { crearCoordinadorPush, type PuertosPush } from './coordinadorPush';

type Guardado = { tokenPush: string | null; jwt?: string };

function diferido<T>() {
  let resolver: (valor: T) => void = () => undefined;
  let rechazar: (error: unknown) => void = () => undefined;
  const promesa = new Promise<T>((resolve, reject) => {
    resolver = resolve;
    rechazar = reject;
  });
  return { promesa, resolver, rechazar };
}

function crearHarness(opciones?: {
  plataforma?: boolean;
  permisoInicial?: string;
  permisoPedido?: string;
  token?: string | null | (() => Promise<string | null>);
}) {
  const guardados: Guardado[] = [];
  const errores: string[] = [];
  let permiso = opciones?.permisoInicial ?? 'undetermined';
  const pedido = opciones?.permisoPedido ?? 'granted';
  let pedidos = 0;

  const puertos: PuertosPush = {
    esPlataformaCompatible: () => opciones?.plataforma ?? true,
    asegurarCanal: async () => undefined,
    leerPermiso: async () => permiso,
    pedirPermiso: async () => {
      pedidos += 1;
      permiso = pedido;
      return permiso;
    },
    obtenerExpoPushToken: async () => {
      if (!opciones || !Object.prototype.hasOwnProperty.call(opciones, 'token')) {
        return 'ExpoPushToken[aaaaaaaaaaaaaaaaaaaa]';
      }
      const token = opciones.token ?? null;
      return typeof token === 'function' ? token() : token;
    },
    guardarToken: async (tokenPush, jwt) => {
      guardados.push({ tokenPush, jwt });
    },
    registrarError: (contexto) => {
      errores.push(contexto);
    },
  };

  return {
    coordinador: crearCoordinadorPush(puertos),
    guardados,
    errores,
    pedidos: () => pedidos,
  };
}

function assert(condicion: boolean, mensaje: string): void {
  if (!condicion) {
    throw new Error(mensaje);
  }
}

async function permisosYRegistro(): Promise<void> {
  const harness = crearHarness();
  await harness.coordinador.registrar('viajero-registrado');
  assert(harness.pedidos() === 1, 'Debe solicitar permiso si aún no está concedido.');
  assert(harness.guardados.length === 1, 'Debe registrar el token una vez.');
  assert(
    harness.guardados[0]?.tokenPush === 'ExpoPushToken[aaaaaaaaaaaaaaaaaaaa]',
    'Debe enviar el ExpoPushToken.',
  );

  await harness.coordinador.registrar('viajero-registrado');
  assert(harness.guardados.length === 1, 'No debe repetir el mismo token del mismo usuario.');
}

async function permisoDenegado(): Promise<void> {
  const harness = crearHarness({ permisoPedido: 'denied' });
  await harness.coordinador.registrar('negocio-1');
  assert(harness.pedidos() === 1, 'Debe pedir permiso.');
  assert(harness.guardados.length === 0, 'Permiso denegado no registra token.');
  assert(harness.errores.length === 0, 'Denegar permiso no es un error de registro.');
}

async function permisoYaDenegado(): Promise<void> {
  const harness = crearHarness({ permisoInicial: 'denied', permisoPedido: 'denied' });
  await harness.coordinador.registrar('registrado-denegado');
  await harness.coordinador.registrar('registrado-denegado');
  assert(
    harness.pedidos() === 1,
    'Si Android informa denied antes del primer aviso, se solicita el permiso una vez.',
  );
  assert(harness.guardados.length === 0, 'Sin permiso no registra token.');

  harness.coordinador.invalidar();
  await harness.coordinador.registrar('registrado-denegado');
  assert(
    harness.pedidos() === 2,
    'Una sesión nueva vuelve a solicitar el permiso si sigue sin estar concedido.',
  );
}

async function tresTiposDeCuenta(): Promise<void> {
  const harness = crearHarness({ permisoInicial: 'granted' });
  await harness.coordinador.registrar('registrado');
  await harness.coordinador.registrar('negocio');
  await harness.coordinador.registrar('admin');
  assert(harness.guardados.length === 3, 'Registrado, negocio y administrador registran su token.');
}

async function permisoYaConcedido(): Promise<void> {
  const harness = crearHarness({ permisoInicial: 'granted' });
  await harness.coordinador.registrar('negocio-2');
  assert(harness.pedidos() === 0, 'No debe volver a pedir un permiso concedido.');
  assert(harness.guardados.length === 1, 'Con permiso concedido obtiene y envía el token.');
}

async function errorDeConexionNoRompe(): Promise<void> {
  const harness = crearHarness({
    permisoInicial: 'granted',
    token: async () => {
      throw new Error('sin red');
    },
  });
  await harness.coordinador.registrar('registrado-1');
  assert(harness.guardados.length === 0, 'Un fallo al obtener el token no lo envía.');
  assert(harness.errores.length === 1, 'El fallo de conexión queda registrado.');
}

async function falloAlGuardarNoRompe(): Promise<void> {
  const guardados: Guardado[] = [];
  const errores: string[] = [];
  const pasos: string[] = [];
  const coordinador = crearCoordinadorPush({
    esPlataformaCompatible: () => true,
    asegurarCanal: async () => undefined,
    leerPermiso: async () => 'granted',
    pedirPermiso: async () => 'granted',
    obtenerExpoPushToken: async () => 'ExponentPushToken[bbbbbbbbbbbbbbbbbbbb]',
    guardarToken: async () => {
      guardados.push({ tokenPush: 'intento' });
      throw new Error('backend');
    },
    registrarError: (contexto) => {
      errores.push(contexto);
    },
    diagnosticar: (paso) => {
      pasos.push(paso);
    },
  });
  await coordinador.registrar('registrado-2');
  assert(guardados.length === 1, 'Intenta guardar el token con formato ExponentPushToken.');
  assert(errores.length === 1, 'Si el backend rechaza el registro, el error queda visible.');
  assert(!pasos.includes('registro-aceptado'), 'Un rechazo del backend no se marca como completado.');
}

async function eliminaAlCerrarSesion(): Promise<void> {
  const harness = crearHarness({ permisoInicial: 'granted' });
  await harness.coordinador.registrar('negocio-3');
  await harness.coordinador.eliminar('jwt-negocio');
  assert(harness.guardados.length === 2, 'Tras registrar, el cierre envía otra actualización.');
  assert(harness.guardados[1]?.tokenPush === null, 'El cierre envía tokenPush null.');
  assert(harness.guardados[1]?.jwt === 'jwt-negocio', 'El cierre usa el JWT capturado de esa sesión.');
}

async function noMezclaCuentas(): Promise<void> {
  const token = diferido<string>();
  const harness = crearHarness({
    permisoInicial: 'granted',
    token: () => token.promesa,
  });

  const registro = harness.coordinador.registrar('cuenta-a');
  await Promise.resolve();
  harness.coordinador.invalidar();
  const siguiente = harness.coordinador.registrar('cuenta-b');
  token.resolver('ExpoPushToken[cccccccccccccccccccc]');
  await registro;
  await siguiente;

  assert(
    harness.guardados.length === 1 && harness.guardados[0]?.tokenPush === 'ExpoPushToken[cccccccccccccccccccc]',
    'El token pedido por la cuenta anterior no se envía; solo se registra la cuenta vigente.',
  );
}

async function cierreDuranteLaObtencion(): Promise<void> {
  const token = diferido<string>();
  const harness = crearHarness({
    permisoInicial: 'granted',
    token: () => token.promesa,
  });

  const registro = harness.coordinador.registrar('cuenta-a');
  await Promise.resolve();
  const cierre = harness.coordinador.eliminar('jwt-a');
  token.resolver('ExpoPushToken[dddddddddddddddddddd]');
  await registro;
  await cierre;

  assert(harness.guardados.length === 1, 'No registra el token si la sesión ya se está cerrando.');
  assert(harness.guardados[0]?.tokenPush === null, 'El cierre pendiente envía null.');
  assert(harness.guardados[0]?.jwt === 'jwt-a', 'El null sale con el JWT de la sesión que cierra.');
}

async function falloFirebaseNoLlamaAlEndpoint(): Promise<void> {
  let intentos = 0;
  const guardados: Guardado[] = [];
  const errores: string[] = [];
  const coordinador = crearCoordinadorPush({
    esPlataformaCompatible: () => true,
    asegurarCanal: async () => undefined,
    leerPermiso: async () => 'granted',
    pedirPermiso: async () => 'granted',
    obtenerExpoPushToken: async () => {
      intentos += 1;
      if (intentos === 1) {
        throw new Error('Default FirebaseApp is not initialized');
      }
      return 'ExpoPushToken[eeeeeeeeeeeeeeeeeeee]';
    },
    guardarToken: async (tokenPush, jwt) => {
      guardados.push({ tokenPush, jwt });
    },
    registrarError: (contexto) => {
      errores.push(contexto);
    },
  });

  await coordinador.registrar('viajero-firebase');
  assert(guardados.length === 0, 'Si Firebase falla, no se llama al endpoint.');
  assert(errores.length === 1, 'El fallo de Firebase queda visible.');

  await coordinador.registrar('viajero-firebase');
  assert(guardados.length === 1, 'Cuando Firebase ya entrega un token, el reintento sí lo envía.');
  assert(
    guardados[0]?.tokenPush === 'ExpoPushToken[eeeeeeeeeeeeeeeeeeee]',
    'El reintento envía el Expo Push Token real.',
  );
}

async function tokenNullNoSeEnvia(): Promise<void> {
  const harness = crearHarness({
    permisoInicial: 'granted',
    token: null,
  });
  await harness.coordinador.registrar('viajero-null');
  assert(harness.guardados.length === 0, 'Si el token es null, no se envía.');
  assert(harness.errores.length === 1, 'La ausencia de token queda visible.');
}

async function tokenInvalido(): Promise<void> {
  const harness = crearHarness({
    permisoInicial: 'granted',
    token: 'fcm-nativo-sin-formato-expo',
  });
  await harness.coordinador.registrar('registrado-3');
  assert(harness.guardados.length === 0, 'No envía un token que no es de Expo.');
  assert(harness.errores.length === 1, 'Informa el formato inválido.');
}

async function plataformaNoCompatible(): Promise<void> {
  const harness = crearHarness({ plataforma: false, permisoInicial: 'granted' });
  await harness.coordinador.registrar('registrado-web');
  await harness.coordinador.eliminar('jwt-web');
  assert(harness.guardados.length === 1, 'En web no pide token, pero el cierre igual limpia el backend.');
  assert(harness.guardados[0]?.tokenPush === null, 'La limpieza envía null.');
  assert(harness.pedidos() === 0, 'En web no solicita permisos.');
}

async function main(): Promise<void> {
  await permisosYRegistro();
  await permisoDenegado();
  await permisoYaDenegado();
  await tresTiposDeCuenta();
  await permisoYaConcedido();
  await errorDeConexionNoRompe();
  await falloFirebaseNoLlamaAlEndpoint();
  await tokenNullNoSeEnvia();
  await falloAlGuardarNoRompe();
  await eliminaAlCerrarSesion();
  await noMezclaCuentas();
  await cierreDuranteLaObtencion();
  await tokenInvalido();
  await plataformaNoCompatible();
  console.log('pruebas-push-ok');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
