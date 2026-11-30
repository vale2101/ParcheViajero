import { identificarAviso, resolverDestinoAviso, servicioDelAviso, type DecisionAviso } from './destinoAviso';

const SERVICIO = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const RESENA = 'bbbbbbbbbbbbbbbbbbbbbbbb';
const MARCA = 'marca-1';

function assert(condicion: boolean, mensaje: string): void {
  if (!condicion) throw new Error(mensaje);
}

function destino(decision: DecisionAviso) {
  assert(decision.accion === 'navegar', 'Debía navegar.');
  if (decision.accion !== 'navegar') throw new Error('sin destino');
  return decision.destino;
}

function pendienteAdmin(): void {
  const decision = resolverDestinoAviso(
    { tipo: 'SERVICIO_PENDIENTE_APROBACION', servicioId: SERVICIO },
    'admin',
    MARCA,
  );
  const ruta = destino(decision);
  assert(ruta.pathname === '/admin/solicitudes', 'El admin abre la cola de solicitudes.');
  assert(ruta.params?.estado === 'pendiente', 'La cola queda en pendientes.');
  assert(ruta.params?.destino === MARCA, 'La marca permite aplicar el filtro una vez.');
  assert(ruta.rol === 'admin', 'La ruta es exclusiva del administrador.');
}

function resenaNegocio(): void {
  const decision = resolverDestinoAviso(
    { tipo: 'NUEVA_RESENA', servicioId: SERVICIO, resenaId: RESENA },
    'negocio',
    MARCA,
  );
  const ruta = destino(decision);
  assert(ruta.pathname === '/negocio/tabs/servicios', 'La reseña abre Mis servicios.');
  assert(ruta.params?.servicioId === SERVICIO, 'Incluye el servicio.');
  assert(ruta.params?.resenaId === RESENA, 'Incluye la reseña.');
}

function servicioAprobadoYRechazado(): void {
  const aprobado = destino(
    resolverDestinoAviso({ tipo: 'SERVICIO_APROBADO', servicioId: SERVICIO }, 'negocio', MARCA),
  );
  const rechazado = destino(
    resolverDestinoAviso(
      { tipo: 'SERVICIO_RECHAZADO', servicioId: SERVICIO, motivo: 'Falta la dirección' },
      'negocio',
      MARCA,
    ),
  );
  assert(aprobado.pathname === '/negocio/tabs/servicios', 'El aprobado abre el servicio del negocio.');
  assert(rechazado.pathname === '/negocio/tabs/servicios', 'El rechazado abre el servicio del negocio.');
  assert(aprobado.params?.servicioId === SERVICIO && rechazado.params?.servicioId === SERVICIO, 'Ambos llevan el servicio.');
  assert(!rechazado.params?.motivo, 'El motivo no viaja en la ruta; sale del servicio guardado.');
}

function servicioCercano(): void {
  const decision = destino(
    resolverDestinoAviso({ tipo: 'NUEVO_SERVICIO_CERCANO', servicioId: SERVICIO }, 'registrado', MARCA),
  );
  assert(decision.pathname === '/usuario/mapa', 'El servicio cercano abre el mapa del viajero.');
  assert(decision.params?.servicioId === SERVICIO, 'El mapa recibe el servicio.');
}

function recordatorioViernes(): void {
  const decision = destino(resolverDestinoAviso({ tipo: 'RECORDATORIO_VIERNES' }, 'registrado', MARCA));
  assert(decision.pathname === '/usuario/inicio', 'El recordatorio abre el inicio para explorar.');
  assert(!decision.params, 'El recordatorio no necesita identificadores.');
}

function rolIncorrecto(): void {
  const casos: Array<[unknown, 'registrado' | 'negocio' | 'admin']> = [
    [{ tipo: 'SERVICIO_PENDIENTE_APROBACION', servicioId: SERVICIO }, 'registrado'],
    [{ tipo: 'SERVICIO_PENDIENTE_APROBACION', servicioId: SERVICIO }, 'negocio'],
    [{ tipo: 'NUEVA_RESENA', servicioId: SERVICIO, resenaId: RESENA }, 'registrado'],
    [{ tipo: 'SERVICIO_APROBADO', servicioId: SERVICIO }, 'admin'],
    [{ tipo: 'NUEVO_SERVICIO_CERCANO', servicioId: SERVICIO }, 'negocio'],
    [{ tipo: 'RECORDATORIO_VIERNES' }, 'admin'],
  ];
  for (const [datos, rol] of casos) {
    const decision = resolverDestinoAviso(datos, rol, MARCA);
    assert(decision.accion === 'ignorar', `El rol ${rol} no debe abrir ${JSON.stringify(datos)}.`);
  }
}

function sinSesion(): void {
  const decision = resolverDestinoAviso({ tipo: 'RECORDATORIO_VIERNES' }, null, MARCA);
  assert(decision.accion === 'ignorar', 'Sin sesión no hay destino protegido.');
}

function datosIncompletos(): void {
  assert(resolverDestinoAviso(null, 'admin', MARCA).accion === 'ignorar', 'Sin datos no navega.');
  assert(resolverDestinoAviso({}, 'admin', MARCA).accion === 'ignorar', 'Sin tipo no navega.');
  assert(
    resolverDestinoAviso({ tipo: 'OTRO_EVENTO', servicioId: SERVICIO }, 'admin', MARCA).accion === 'ignorar',
    'Un tipo desconocido no inventa una ruta.',
  );
  assert(
    resolverDestinoAviso({ tipo: 'SERVICIO_APROBADO', servicioId: '../admin/inicio' }, 'negocio', MARCA).accion ===
      'navegar',
    'Un id inválido no bloquea la app.',
  );
  const sinId = destino(
    resolverDestinoAviso({ tipo: 'SERVICIO_APROBADO', servicioId: '../admin/inicio' }, 'negocio', MARCA),
  );
  assert(!sinId.params?.servicioId, 'Un id inválido no entra en la ruta.');

  const cercano = destino(resolverDestinoAviso({ tipo: 'NUEVO_SERVICIO_CERCANO' }, 'registrado', MARCA));
  assert(cercano.pathname === '/usuario/mapa' && !cercano.params, 'Sin servicio abre el mapa, no una ficha inventada.');
}

function identidadDelPush(): void {
  const identidad = identificarAviso({
    tipo: 'NUEVA_RESENA',
    servicioId: SERVICIO,
    resenaId: RESENA,
  });
  assert(identidad.tipo === 'NUEVA_RESENA', 'Conserva el tipo del push.');
  assert(identidad.servicioId === SERVICIO, 'Conserva el servicio.');
  assert(identidad.resenaId === RESENA, 'Conserva la reseña.');
  const invalida = identificarAviso({ tipo: 'NUEVA_RESENA', servicioId: '../x', resenaId: 'id con espacio' });
  assert(invalida.tipo === 'NUEVA_RESENA' && !invalida.servicioId && !invalida.resenaId, 'Descarta identificadores inválidos.');
}

function servicioEliminado(): void {
  const lista = [{ _id: SERVICIO, nombre: 'Café' }];
  assert(servicioDelAviso(lista, SERVICIO)?.nombre === 'Café', 'Encuentra el servicio existente.');
  assert(servicioDelAviso(lista, 'cccccccccccccccccccccccc') === null, 'Un servicio eliminado no tiene ficha.');
  assert(servicioDelAviso(lista, undefined) === null, 'Sin identificador no selecciona nada.');
}

function main(): void {
  pendienteAdmin();
  resenaNegocio();
  servicioAprobadoYRechazado();
  servicioCercano();
  recordatorioViernes();
  rolIncorrecto();
  sinSesion();
  datosIncompletos();
  identidadDelPush();
  servicioEliminado();
  console.log('pruebas-destino-ok');
}

main();
