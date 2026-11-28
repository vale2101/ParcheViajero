import { crearRecepcionAvisos, type AvisoRecibido, type PuertosRecepcion, type SesionAviso } from './coordinadorRecepcion';
import type { DestinoAviso } from './destinoAviso';

const SERVICIO = 'aaaaaaaaaaaaaaaaaaaaaaaa';

function assert(condicion: boolean, mensaje: string): void {
  if (!condicion) throw new Error(mensaje);
}

function aviso(id: string, datos: unknown, origen: 'inicial' | 'toque'): AvisoRecibido {
  return { id, datos, origen };
}

function crearHarness(opciones?: { inicial?: AvisoRecibido | null; sesion?: SesionAviso }) {
  const navegaciones: DestinoAviso[] = [];
  const iniciales: Array<DestinoAviso | null> = [];
  const errores: string[] = [];
  let sesion = opciones?.sesion ?? { lista: true, rol: 'admin' as const };
  let recibidas = 0;
  let toques = 0;
  let limpiados = 0;
  let alRecibir: ((id: string) => void) | null = null;
  let alTocar: ((aviso: AvisoRecibido) => void) | null = null;

  const puertos: PuertosRecepcion = {
    suscribirRecibida: (cb) => {
      recibidas += 1;
      alRecibir = cb;
      return () => {
        recibidas -= 1;
        alRecibir = null;
      };
    },
    suscribirToque: (cb) => {
      toques += 1;
      alTocar = cb;
      return () => {
        toques -= 1;
        alTocar = null;
      };
    },
    leerToqueInicial: () => opciones?.inicial ?? null,
    limpiarToqueInicial: () => {
      limpiados += 1;
    },
    sesion: () => sesion,
    publicarInicial: (destino) => {
      iniciales.push(destino);
    },
    navegar: (destino) => {
      navegaciones.push(destino);
    },
    registrarError: (contexto) => {
      errores.push(contexto);
    },
    marca: () => 'marca-prueba',
  };

  return {
    recepcion: crearRecepcionAvisos(puertos),
    navegaciones,
    iniciales,
    errores,
    limpiados: () => limpiados,
    suscripciones: () => recibidas + toques,
    fijarSesion: (siguiente: SesionAviso) => {
      sesion = siguiente;
    },
    simularRecibida: (id: string) => alRecibir?.(id),
    simularToque: (evento: AvisoRecibido) => alTocar?.(evento),
  };
}

function abiertoYSegundoPlanoYCerrado(): void {
  const harness = crearHarness({
    inicial: aviso('frio-1', { tipo: 'SERVICIO_PENDIENTE_APROBACION', servicioId: SERVICIO }, 'inicial'),
  });
  harness.recepcion.iniciar();
  assert(harness.iniciales.length === 1, 'El arranque en frío publica un destino para el índice.');
  assert(harness.iniciales[0]?.pathname === '/admin/solicitudes', 'El aviso que abrió la app va a solicitudes.');
  assert(harness.navegaciones.length === 0, 'El índice hace esa primera navegación, sin un replace extra.');

  harness.simularRecibida('en-primer-plano');
  assert(harness.navegaciones.length === 0, 'Recibir el aviso con la app abierta no navega.');

  harness.simularToque(
    aviso('toque-fondo', { tipo: 'SERVICIO_PENDIENTE_APROBACION', servicioId: SERVICIO }, 'toque'),
  );
  assert(harness.navegaciones.length === 1, 'El toque en segundo plano sí navega.');
  assert(harness.navegaciones[0]?.pathname === '/admin/solicitudes', 'El toque usa la misma ruta real.');
}

function esperaLaSesionUnaSolaVez(): void {
  const harness = crearHarness({
    inicial: aviso('frio-2', { tipo: 'RECORDATORIO_VIERNES' }, 'inicial'),
    sesion: { lista: false, rol: null },
  });
  harness.recepcion.iniciar();
  assert(harness.iniciales.length === 0, 'No publica el destino mientras la sesión se restaura.');
  harness.fijarSesion({ lista: true, rol: 'registrado' });
  harness.recepcion.drenar();
  harness.recepcion.drenar();
  assert(harness.iniciales.length === 1, 'Al terminar la restauración navega una sola vez.');
  assert(harness.iniciales[0]?.pathname === '/usuario/inicio', 'El viajero cae en el inicio.');
}

function rolIncorrectoNoNavega(): void {
  const harness = crearHarness({
    inicial: aviso('frio-3', { tipo: 'SERVICIO_PENDIENTE_APROBACION', servicioId: SERVICIO }, 'inicial'),
    sesion: { lista: true, rol: 'registrado' },
  });
  harness.recepcion.iniciar();
  assert(harness.iniciales[0] === null, 'Un viajero no recibe la ruta administrativa.');
  assert(harness.navegaciones.length === 0, 'Tampoco hay navegación directa.');
}

function datosIncompletos(): void {
  const harness = crearHarness({
    inicial: aviso('frio-4', { servicioId: SERVICIO }, 'inicial'),
    sesion: { lista: true, rol: 'negocio' },
  });
  harness.recepcion.iniciar();
  assert(harness.iniciales[0] === null, 'Sin tipo no hay destino.');
  harness.simularToque(aviso('toque-raro', { tipo: 'NO_EXISTE' }, 'toque'));
  assert(harness.navegaciones.length === 0, 'Un destino inexistente no navega.');
}

function listenersUnaVez(): void {
  const harness = crearHarness();
  harness.recepcion.iniciar();
  harness.recepcion.iniciar();
  assert(harness.suscripciones() === 2, 'Solo hay un listener de recepción y uno de toque.');
  harness.recepcion.detener();
  assert(harness.suscripciones() === 0, 'Al desmontar se retiran los listeners.');
  assert(!harness.recepcion.estaActiva(), 'La recepción queda inactiva.');
}

function errorDeNavegacionNoRompe(): void {
  const errores: string[] = [];
  const puertos: PuertosRecepcion = {
    suscribirRecibida: () => () => undefined,
    suscribirToque: (cb) => {
      cb(aviso('toque-error', { tipo: 'RECORDATORIO_VIERNES' }, 'toque'));
      return () => undefined;
    },
    leerToqueInicial: () => null,
    limpiarToqueInicial: () => undefined,
    sesion: () => ({ lista: true, rol: 'registrado' }),
    publicarInicial: () => undefined,
    navegar: () => {
      throw new Error('router');
    },
    registrarError: (contexto) => {
      errores.push(contexto);
    },
    marca: () => 'marca-prueba',
  };
  const recepcion = crearRecepcionAvisos(puertos);
  recepcion.iniciar();
  assert(errores.length === 1, 'Un fallo al navegar queda registrado y no se propaga.');
}

function seisEventos(): void {
  const eventos: Array<{ datos: unknown; rol: SesionAviso['rol']; pathname: string }> = [
    {
      datos: { tipo: 'SERVICIO_PENDIENTE_APROBACION', servicioId: SERVICIO },
      rol: 'admin',
      pathname: '/admin/solicitudes',
    },
    {
      datos: { tipo: 'NUEVA_RESENA', servicioId: SERVICIO, resenaId: 'bbbbbbbbbbbbbbbbbbbbbbbb' },
      rol: 'negocio',
      pathname: '/negocio/tabs/servicios',
    },
    { datos: { tipo: 'SERVICIO_APROBADO', servicioId: SERVICIO }, rol: 'negocio', pathname: '/negocio/tabs/servicios' },
    {
      datos: { tipo: 'SERVICIO_RECHAZADO', servicioId: SERVICIO, motivo: 'Fotos borrosas' },
      rol: 'negocio',
      pathname: '/negocio/tabs/servicios',
    },
    {
      datos: { tipo: 'NUEVO_SERVICIO_CERCANO', servicioId: SERVICIO },
      rol: 'registrado',
      pathname: '/usuario/mapa',
    },
    { datos: { tipo: 'RECORDATORIO_VIERNES' }, rol: 'registrado', pathname: '/usuario/inicio' },
  ];

  for (const evento of eventos) {
    const harness = crearHarness({ sesion: { lista: true, rol: evento.rol } });
    harness.recepcion.iniciar();
    harness.simularToque(aviso(`evento-${evento.pathname}`, evento.datos, 'toque'));
    assert(
      harness.navegaciones[0]?.pathname === evento.pathname,
      `El evento ${JSON.stringify(evento.datos)} no abrió ${evento.pathname}.`,
    );
  }
}

function main(): void {
  abiertoYSegundoPlanoYCerrado();
  esperaLaSesionUnaSolaVez();
  rolIncorrectoNoNavega();
  datosIncompletos();
  listenersUnaVez();
  errorDeNavegacionNoRompe();
  seisEventos();
  console.log('pruebas-recepcion-ok');
}

main();
