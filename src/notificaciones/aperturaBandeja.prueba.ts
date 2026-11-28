import { resolverAperturaBandeja, quedaOtraPagina, unirPagina } from './aperturaBandeja';
import { etiquetaTipoNotificacion } from './etiquetaNotificacion';

const SERVICIO = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const RESENA = 'bbbbbbbbbbbbbbbbbbbbbbbb';

function assert(condicion: boolean, mensaje: string): void {
  if (!condicion) throw new Error(mensaje);
}

function etiquetas(): void {
  assert(etiquetaTipoNotificacion('SERVICIO_PENDIENTE_APROBACION') === 'Revisión', 'Pendiente.');
  assert(etiquetaTipoNotificacion('NUEVA_RESENA') === 'Reseña', 'Reseña.');
  assert(etiquetaTipoNotificacion('SERVICIO_APROBADO') === 'Aprobado', 'Aprobado.');
  assert(etiquetaTipoNotificacion('SERVICIO_RECHAZADO') === 'Rechazado', 'Rechazado.');
  assert(etiquetaTipoNotificacion('NUEVO_SERVICIO_CERCANO') === 'Cerca de ti', 'Cercano.');
  assert(etiquetaTipoNotificacion('RECORDATORIO_VIERNES') === 'Viernes', 'Viernes.');
  assert(etiquetaTipoNotificacion('SOLICITUD_NUEVA') === 'Aviso', 'Una solicitud antigua no tiene categoría propia.');
}

function paginacion(): void {
  assert(quedaOtraPagina(20, 45), 'Hay otra página si faltan elementos.');
  assert(!quedaOtraPagina(45, 45), 'No pide más al llegar al total.');
  const unida = unirPagina(
    [{ _id: '1' }, { _id: '2' }],
    [{ _id: '2' }, { _id: '3' }],
  );
  assert(unida.length === 3 && unida[2]?._id === '3', 'No duplica avisos al paginar.');
}

async function navegacionYEliminados(): Promise<void> {
  const viernes = await resolverAperturaBandeja(
    { tipo: 'RECORDATORIO_VIERNES' },
    'registrado',
    'm',
    { servicioExiste: async () => true, resenaExiste: async () => true },
  );
  assert(viernes.accion === 'navegar' && viernes.destino.pathname === '/usuario/inicio', 'El viernes abre el inicio.');

  const admin = await resolverAperturaBandeja(
    { tipo: 'SERVICIO_PENDIENTE_APROBACION', servicioId: SERVICIO },
    'admin',
    'm',
    { servicioExiste: async () => false, resenaExiste: async () => false },
  );
  assert(admin.accion === 'navegar' && admin.destino.pathname === '/admin/solicitudes', 'El admin abre solicitudes.');

  const negocio = await resolverAperturaBandeja(
    { tipo: 'SERVICIO_APROBADO', servicioId: SERVICIO },
    'negocio',
    'm',
    { servicioExiste: async () => true, resenaExiste: async () => true },
  );
  assert(
    negocio.accion === 'navegar' && negocio.destino.pathname === '/negocio/tabs/servicios',
    'El negocio abre su servicio.',
  );

  const borrado = await resolverAperturaBandeja(
    { tipo: 'NUEVO_SERVICIO_CERCANO', servicioId: SERVICIO },
    'registrado',
    'm',
    { servicioExiste: async () => false, resenaExiste: async () => true },
  );
  assert(borrado.accion === 'aviso', 'Un servicio eliminado no navega.');

  const resena = await resolverAperturaBandeja(
    { tipo: 'NUEVA_RESENA', servicioId: SERVICIO, resenaId: RESENA },
    'negocio',
    'm',
    { servicioExiste: async () => true, resenaExiste: async () => false },
  );
  assert(resena.accion === 'navegar' && Boolean(resena.aviso), 'La reseña eliminada avisa y abre el servicio.');

  const rol = await resolverAperturaBandeja(
    { tipo: 'SERVICIO_PENDIENTE_APROBACION', servicioId: SERVICIO },
    'registrado',
    'm',
    { servicioExiste: async () => true, resenaExiste: async () => true },
  );
  assert(rol.accion === 'aviso', 'Un viajero no abre la revisión administrativa.');

  const solicitud = await resolverAperturaBandeja(
    { tipo: 'SOLICITUD_NUEVA', servicioId: SERVICIO },
    'registrado',
    'm',
    { servicioExiste: async () => true, resenaExiste: async () => true },
  );
  assert(solicitud.accion === 'aviso', 'Una solicitud antigua no tiene navegación.');
}

async function main(): Promise<void> {
  etiquetas();
  paginacion();
  await navegacionYEliminados();
  console.log('pruebas-bandeja-ok');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
