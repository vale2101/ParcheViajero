import { crearCoordinadorUbicacion, type PuertosUbicacion } from './coordinadorUbicacion';

type Guardado = { latitud: number | null; longitud: number | null };

function crearHarness(opciones?: {
  viajero?: boolean;
  permisoInicial?: 'granted' | 'denied' | 'undetermined';
  permisoPedido?: 'granted' | 'denied' | 'undetermined';
  coords?: { latitud: number; longitud: number } | null | (() => Promise<{ latitud: number; longitud: number } | null>);
}) {
  const guardados: Guardado[] = [];
  const errores: string[] = [];
  let permiso = opciones?.permisoInicial ?? 'undetermined';
  const pedido = opciones?.permisoPedido ?? 'granted';
  let pedidos = 0;
  let lecturas = 0;

  const puertos: PuertosUbicacion = {
    esViajeroRegistrado: () => opciones?.viajero ?? true,
    leerPermiso: async () => permiso,
    pedirPermiso: async () => {
      pedidos += 1;
      permiso = pedido;
      return permiso;
    },
    obtenerCoordenadas: async () => {
      lecturas += 1;
      const coords = opciones?.coords ?? { latitud: 5.0678, longitud: -75.5173 };
      return typeof coords === 'function' ? coords() : coords;
    },
    guardarUbicacion: async (latitud, longitud) => {
      guardados.push({ latitud, longitud });
    },
    registrarError: (contexto) => {
      errores.push(contexto);
    },
  };

  return {
    coordinador: crearCoordinadorUbicacion(puertos),
    guardados,
    errores,
    pedidos: () => pedidos,
    lecturas: () => lecturas,
  };
}

function assert(condicion: boolean, mensaje: string): void {
  if (!condicion) {
    throw new Error(mensaje);
  }
}

async function viajeroEnviaCoordenadas(): Promise<void> {
  const harness = crearHarness();
  await harness.coordinador.sincronizar('viajero-1', 'jwt-viajero');
  assert(harness.pedidos() === 1, 'Pide permiso si todavía no está decidido.');
  assert(harness.guardados.length === 1, 'Envía la ubicación una vez.');
  assert(harness.guardados[0]?.latitud === 5.0678, 'Envía la latitud obtenida.');
  assert(harness.guardados[0]?.longitud === -75.5173, 'Envía la longitud obtenida.');

  await harness.coordinador.sincronizar('viajero-1', 'jwt-viajero');
  assert(harness.guardados.length === 1, 'No repite el envío en la misma sesión.');
  assert(harness.lecturas() === 1, 'No vuelve a leer el GPS si ya publicó coordenadas.');
}

async function permisoDenegadoLimpiaUnaVez(): Promise<void> {
  const harness = crearHarness({ permisoPedido: 'denied' });
  await harness.coordinador.sincronizar('viajero-2', 'jwt-viajero');
  await harness.coordinador.sincronizar('viajero-2', 'jwt-viajero');
  assert(harness.pedidos() === 1, 'Solo pide el permiso una vez.');
  assert(harness.guardados.length === 1, 'La revocación se envía una sola vez.');
  assert(harness.guardados[0]?.latitud === null && harness.guardados[0]?.longitud === null, 'Envía latitud y longitud nulas.');
  assert(harness.lecturas() === 0, 'Sin permiso no lee el GPS.');
  assert(harness.errores.length === 0, 'Negar el permiso no es un fallo.');
}

async function permisoYaDenegadoNoSeVuelveAPedir(): Promise<void> {
  const harness = crearHarness({ permisoInicial: 'denied' });
  await harness.coordinador.sincronizar('viajero-3', 'jwt-viajero');
  assert(harness.pedidos() === 0, 'No insiste si el permiso ya fue denegado.');
  assert(harness.guardados[0]?.latitud === null, 'Borra la ubicación guardada.');
}

async function otrosRolesNoConsultanUbicacion(): Promise<void> {
  const negocio = crearHarness({ viajero: false, permisoInicial: 'granted' });
  await negocio.coordinador.sincronizar('negocio-1', 'jwt-negocio');
  const admin = crearHarness({ viajero: false, permisoInicial: 'undetermined' });
  await admin.coordinador.sincronizar('admin-1', 'jwt-admin');
  assert(negocio.guardados.length === 0 && negocio.pedidos() === 0, 'Un negocio no pide ni envía ubicación.');
  assert(admin.guardados.length === 0 && admin.pedidos() === 0, 'Un administrador no pide ni envía ubicación.');
}

async function falloDeGpsNoBorra(): Promise<void> {
  const harness = crearHarness({
    permisoInicial: 'granted',
    coords: async () => {
      throw new Error('gps');
    },
  });
  await harness.coordinador.sincronizar('viajero-4', 'jwt-viajero');
  assert(harness.guardados.length === 0, 'Un fallo de GPS no borra la ubicación del servidor.');
  assert(harness.errores.length === 1, 'El fallo queda registrado.');
}

async function revocacionDespuesDePublicar(): Promise<void> {
  let permiso: 'granted' | 'denied' | 'undetermined' = 'granted';
  const guardados: Guardado[] = [];
  const coordinador = crearCoordinadorUbicacion({
    esViajeroRegistrado: () => true,
    leerPermiso: async () => permiso,
    pedirPermiso: async () => permiso,
    obtenerCoordenadas: async () => ({ latitud: 5.06, longitud: -75.5 }),
    guardarUbicacion: async (latitud, longitud) => {
      guardados.push({ latitud, longitud });
    },
    registrarError: () => undefined,
  });

  await coordinador.sincronizar('viajero-5', 'jwt-viajero');
  permiso = 'denied';
  await coordinador.sincronizar('viajero-5', 'jwt-viajero');
  assert(guardados.length === 2, 'Al revocar el permiso envía una actualización.');
  assert(guardados[1]?.latitud === null && guardados[1]?.longitud === null, 'La revocación limpia ambas coordenadas.');
}

async function sinJwtNoConsultaUbicacion(): Promise<void> {
  const harness = crearHarness({ permisoInicial: 'granted' });
  await harness.coordinador.sincronizar('viajero-6', '');
  assert(harness.guardados.length === 0, 'Sin sesión autenticada no envía ubicación.');
  assert(harness.pedidos() === 0, 'Sin sesión autenticada no pide permiso.');
  assert(harness.lecturas() === 0, 'Sin sesión autenticada no lee el GPS.');
}

async function main(): Promise<void> {
  await viajeroEnviaCoordenadas();
  await permisoDenegadoLimpiaUnaVez();
  await permisoYaDenegadoNoSeVuelveAPedir();
  await otrosRolesNoConsultanUbicacion();
  await falloDeGpsNoBorra();
  await revocacionDespuesDePublicar();
  await sinJwtNoConsultaUbicacion();
  console.log('pruebas-ubicacion-ok');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
