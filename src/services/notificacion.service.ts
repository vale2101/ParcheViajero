import type { EstadoEnvio, INotificacion, ResultadoGuardado, SolicitudNotificacion } from "../interfaces/notificacion.interface.js";
import {
  actualizarEnvio_put,
  insertarTrabajo_post,
  reclamarClave_put,
  reclamarPendientes_get,
  reclamarRecibos_get,
  type ActualizacionEnvio,
} from "../models/notificacion.model.js";
import {
  eliminarTokenPushSiCoincide_put,
  getTokenPush_get,
  type BusquedaTokenPush,
} from "../models/usuario.model.js";
import { bandeja } from "./bandeja.service.js";
import {
  BLOQUEO_RECLAMO_MS,
  CANAL_ANDROID,
  ESPERA_RECIBO_MS,
  EXPO_PUSH_URL,
  EXPO_RECEIPTS_URL,
  INTERVALO_CONSULTA_RECIBO_MS,
  INTERVALO_ENVIO_MS,
  LOTE_ENVIOS,
  LOTE_RECIBOS,
  MAX_INTENTOS,
  RETENCION_RECIBO_MS,
  cabecerasExpo,
  clasificarRecibo,
  clasificarRespuestaEnvio,
  construirPayload,
  esperaReintentoMs,
  mapaRecibos,
  puedeReclamarse,
  type ClasificacionExpo,
} from "./expoPush.service.js";

const CLAVES_PROHIBIDAS = new Set([
  "latitud",
  "longitud",
  "ubicacion",
  "token",
  "tokenPush",
  "password",
  "password_hash",
]);

export type ResultadoNotificacion =
  | { resultado: "omitida"; motivo: "sin_token" | "usuario_inexistente" | "duplicada"; persistida: boolean }
  | { resultado: "encolada"; persistida: true }
  | { resultado: "aceptada"; ticketId?: string; persistida: true }
  | { resultado: "token_invalido"; persistida: true; codigo: "DeviceNotRegistered" }
  | { resultado: "error_comunicacion"; persistida: boolean; codigo: "conexion" | "http" | "malformada" }
  | { resultado: "error_expo"; persistida: true; codigo: string; reintentable: boolean }
  | { resultado: "error_persistencia"; persistida: false };

export interface TrabajoNotificacion {
  id: string;
  solicitud: SolicitudNotificacion;
  estado: EstadoEnvio;
  intentos: number;
  proximoIntentoMs: number;
  reintentable: boolean;
  reclamadoEnMs: number | null;
  ticketId: string | null;
  ultimoError: string | null;
  aceptadaEnMs: number | null;
  consultaReciboEnMs: number | null;
  tokenEnvio: string | null;
}

export interface ActualizacionTrabajo {
  estado: EstadoEnvio;
  intentos: number;
  proximoIntentoMs: number;
  reintentable: boolean;
  ultimoError: string | null;
  ticketId: string | null;
  aceptadaEnMs: number | null;
  consultaReciboEnMs: number | null;
  tokenEnvio: string | null;
}

export interface ColaNotificaciones {
  crear(
    solicitud: SolicitudNotificacion,
    ahoraMs: number,
    reclamar: boolean,
  ): Promise<{ resultado: "creada"; trabajo: TrabajoNotificacion } | { resultado: "duplicada" } | { resultado: "error" }>;
  reclamarPendientes(ahoraMs: number, limite: number): Promise<TrabajoNotificacion[]>;
  reclamarClave(clave: string, ahoraMs: number): Promise<TrabajoNotificacion | null>;
  actualizar(id: string, cambios: ActualizacionTrabajo): Promise<void>;
  reclamarRecibos(ahoraMs: number, limite: number): Promise<TrabajoNotificacion[]>;
}

export interface DependenciasNotificacion {
  buscarToken: (usuarioId: string) => Promise<BusquedaTokenPush>;
  eliminarTokenInvalido: (usuarioId: string, token: string) => Promise<void>;
  guardarNotificacion: (doc: SolicitudNotificacion) => Promise<ResultadoGuardado>;
  fetchImpl: typeof fetch;
  ahora?: () => number;
  cola?: ColaNotificaciones;
}

export interface ResumenCiclo {
  tomados: number;
  aceptadas: number;
  omitidas: number;
  fallidas: number;
}

export interface ResumenRecibos {
  consultados: number;
  entregadas: number;
  fallidas: number;
  pendientes: number;
}

function reloj(deps: DependenciasNotificacion): number {
  return deps.ahora ? deps.ahora() : Date.now();
}

function textoError(error: unknown): string {
  return error instanceof Error ? error.message : "error desconocido";
}

function datosSeguros(datos: Record<string, string>): Record<string, string> {
  const salida: Record<string, string> = {};
  for (const [clave, valor] of Object.entries(datos)) {
    if (CLAVES_PROHIBIDAS.has(clave)) continue;
    if (typeof valor !== "string" || valor.length === 0) continue;
    salida[clave] = valor;
  }
  return salida;
}

function preparar(solicitud: SolicitudNotificacion): SolicitudNotificacion | null {
  if (!solicitud.titulo.trim() || !solicitud.mensaje.trim() || !solicitud.destinatarioId) return null;
  return {
    destinatarioId: solicitud.destinatarioId,
    tipoDestinatario: solicitud.tipoDestinatario,
    tipo: solicitud.tipo,
    titulo: solicitud.titulo,
    mensaje: solicitud.mensaje,
    datos: { ...datosSeguros(solicitud.datos), tipo: solicitud.tipo },
    ...(solicitud.claveIdempotencia ? { claveIdempotencia: solicitud.claveIdempotencia } : {}),
  };
}

function fechaONulo(valor: Date | undefined): number | null {
  return valor instanceof Date && !Number.isNaN(valor.getTime()) ? valor.getTime() : null;
}

export function trabajoDesdeDocumento(doc: INotificacion): TrabajoNotificacion | null {
  if (!doc._id || !doc.estado_envio || !doc.tipo || !doc.titulo || !doc.mensaje) return null;
  const destinatarioId = doc.destinatario_id?.toString();
  if (!destinatarioId) return null;
  const proximo = fechaONulo(doc.proximo_intento) ?? Date.now();
  return {
    id: doc._id.toString(),
    solicitud: {
      destinatarioId,
      tipoDestinatario: doc.tipo_destinatario,
      tipo: doc.tipo,
      titulo: doc.titulo,
      mensaje: doc.mensaje,
      datos: doc.datos,
      ...(doc.clave_idempotencia ? { claveIdempotencia: doc.clave_idempotencia } : {}),
    },
    estado: doc.estado_envio,
    intentos: doc.intentos ?? 0,
    proximoIntentoMs: proximo,
    reintentable: doc.reintentable !== false,
    reclamadoEnMs: fechaONulo(doc.reclamado_en),
    ticketId: doc.ticket_id ?? null,
    ultimoError: doc.ultimo_error ?? null,
    aceptadaEnMs: fechaONulo(doc.aceptada_en),
    consultaReciboEnMs: fechaONulo(doc.consulta_recibo_en),
    tokenEnvio: doc.token_envio ?? null,
  };
}

function aActualizacionMongo(cambios: ActualizacionTrabajo): ActualizacionEnvio {
  return {
    estado: cambios.estado,
    intentos: cambios.intentos,
    proximoIntento: new Date(cambios.proximoIntentoMs),
    reintentable: cambios.reintentable,
    ultimoError: cambios.ultimoError,
    ticketId: cambios.ticketId,
    aceptadaEn: cambios.aceptadaEnMs === null ? null : new Date(cambios.aceptadaEnMs),
    tokenEnvio: cambios.tokenEnvio,
    consultaReciboEn: cambios.consultaReciboEnMs === null ? null : new Date(cambios.consultaReciboEnMs),
  };
}

const colaMongo: ColaNotificaciones = {
  async crear(solicitud, ahoraMs, reclamar) {
    const insertado = await insertarTrabajo_post(solicitud, new Date(ahoraMs), reclamar);
    if (insertado.resultado === "duplicada") return { resultado: "duplicada" };
    if (insertado.resultado === "error") return { resultado: "error" };
    const trabajo: TrabajoNotificacion = {
      id: insertado.id,
      solicitud,
      estado: "pendiente",
      intentos: 0,
      proximoIntentoMs: ahoraMs,
      reintentable: true,
      reclamadoEnMs: reclamar ? ahoraMs : null,
      ticketId: null,
      ultimoError: null,
      aceptadaEnMs: null,
      consultaReciboEnMs: null,
      tokenEnvio: null,
    };
    return { resultado: "creada", trabajo };
  },
  async reclamarPendientes(ahoraMs, limite) {
    const docs = await reclamarPendientes_get(new Date(ahoraMs), limite, BLOQUEO_RECLAMO_MS, MAX_INTENTOS);
    return docs.flatMap((doc) => {
      const trabajo = trabajoDesdeDocumento(doc);
      return trabajo ? [trabajo] : [];
    });
  },
  async reclamarClave(clave, ahoraMs) {
    const doc = await reclamarClave_put(clave, new Date(ahoraMs), BLOQUEO_RECLAMO_MS, MAX_INTENTOS);
    return doc ? trabajoDesdeDocumento(doc) : null;
  },
  async actualizar(id, cambios) {
    await actualizarEnvio_put(id, aActualizacionMongo(cambios));
  },
  async reclamarRecibos(ahoraMs, limite) {
    const docs = await reclamarRecibos_get(
      new Date(ahoraMs),
      limite,
      ESPERA_RECIBO_MS,
      RETENCION_RECIBO_MS,
      INTERVALO_CONSULTA_RECIBO_MS,
    );
    return docs.flatMap((doc) => {
      const trabajo = trabajoDesdeDocumento(doc);
      return trabajo ? [trabajo] : [];
    });
  },
};

const dependenciasReales: DependenciasNotificacion = {
  buscarToken: getTokenPush_get,
  eliminarTokenInvalido: eliminarTokenPushSiCoincide_put,
  guardarNotificacion: (doc) => bandeja().guardar(doc),
  fetchImpl: globalThis.fetch,
  ahora: () => Date.now(),
  cola: colaMongo,
};

function registrarDiagnostico(evento: string, detalle: Record<string, string | number | boolean | null>): void {
  console.error(evento, detalle);
}

async function leerCuerpo(respuesta: Response): Promise<unknown> {
  try {
    return await respuesta.json();
  } catch {
    return null;
  }
}

function cambiosBase(trabajo: TrabajoNotificacion, ahoraMs: number, intentos: number): ActualizacionTrabajo {
  return {
    estado: trabajo.estado,
    intentos,
    proximoIntentoMs: trabajo.proximoIntentoMs,
    reintentable: trabajo.reintentable,
    ultimoError: trabajo.ultimoError,
    ticketId: trabajo.ticketId,
    aceptadaEnMs: trabajo.aceptadaEnMs,
    consultaReciboEnMs: trabajo.consultaReciboEnMs,
    tokenEnvio: trabajo.tokenEnvio,
  };
}

function cambiosFallo(
  trabajo: TrabajoNotificacion,
  ahoraMs: number,
  intentos: number,
  codigo: string,
  permanente: boolean,
): ActualizacionTrabajo {
  const agotado = intentos >= MAX_INTENTOS;
  const reintentable = !permanente && !agotado;
  return {
    ...cambiosBase(trabajo, ahoraMs, intentos),
    estado: "error",
    reintentable,
    ultimoError: codigo,
    proximoIntentoMs: reintentable ? ahoraMs + esperaReintentoMs(intentos) : ahoraMs,
    tokenEnvio: null,
  };
}

async function cerrarSinToken(
  deps: DependenciasNotificacion,
  trabajo: TrabajoNotificacion,
  ahoraMs: number,
): Promise<ResultadoNotificacion> {
  if (deps.cola) {
    await deps.cola.actualizar(trabajo.id, {
      ...cambiosFallo(trabajo, ahoraMs, trabajo.intentos, "sin_token", true),
      intentos: trabajo.intentos,
    });
  }
  return { resultado: "omitida", motivo: "sin_token", persistida: true };
}

async function despachar(
  trabajo: TrabajoNotificacion,
  deps: DependenciasNotificacion,
): Promise<ResultadoNotificacion> {
  const ahoraMs = reloj(deps);
  const intentos = trabajo.intentos + 1;

  let busqueda: BusquedaTokenPush;
  try {
    busqueda = await deps.buscarToken(trabajo.solicitud.destinatarioId);
  } catch (error) {
    registrarDiagnostico("No se pudo consultar el token push", { codigo: "conexion" });
    if (deps.cola) {
      await deps.cola.actualizar(trabajo.id, cambiosFallo(trabajo, ahoraMs, intentos, "conexion", false));
    }
    console.error("No se pudo consultar el token push:", textoError(error));
    return { resultado: "error_comunicacion", persistida: true, codigo: "conexion" };
  }

  if (!busqueda.existe) {
    if (deps.cola) {
      await deps.cola.actualizar(trabajo.id, cambiosFallo(trabajo, ahoraMs, intentos, "usuario_inexistente", true));
    }
    return { resultado: "omitida", motivo: "usuario_inexistente", persistida: true };
  }

  if (!busqueda.token) return cerrarSinToken(deps, trabajo, ahoraMs);

  const token = busqueda.token;
  const payload = construirPayload(
    token,
    trabajo.solicitud.titulo,
    trabajo.solicitud.mensaje,
    trabajo.solicitud.datos,
  );

  let clasificacion: ClasificacionExpo;
  let status = 0;
  try {
    const respuesta = await deps.fetchImpl(EXPO_PUSH_URL, {
      method: "POST",
      headers: cabecerasExpo(),
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    status = respuesta.status;
    const cuerpo = await leerCuerpo(respuesta);
    clasificacion = clasificarRespuestaEnvio(status, cuerpo);
  } catch (error) {
    registrarDiagnostico("Error de comunicación con Expo", { codigo: "conexion", status });
    console.error("Error de comunicación con Expo:", textoError(error));
    if (deps.cola) {
      await deps.cola.actualizar(trabajo.id, cambiosFallo(trabajo, ahoraMs, intentos, "conexion", false));
    }
    return { resultado: "error_comunicacion", persistida: true, codigo: "conexion" };
  }

  if (clasificacion.aceptada) {
    if (deps.cola) {
      await deps.cola.actualizar(trabajo.id, {
        ...cambiosBase(trabajo, ahoraMs, intentos),
        estado: "aceptada",
        intentos,
        reintentable: false,
        ultimoError: null,
        ticketId: clasificacion.ticketId,
        aceptadaEnMs: ahoraMs,
        consultaReciboEnMs: null,
        tokenEnvio: token,
        proximoIntentoMs: ahoraMs,
      });
    }
    if (clasificacion.ticketId) {
      return { resultado: "aceptada", ticketId: clasificacion.ticketId, persistida: true };
    }
    registrarDiagnostico("Expo aceptó el ticket sin identificador", { codigo: "ok", status });
    return { resultado: "aceptada", persistida: true };
  }

  const { codigo, permanente } = clasificacion;
  registrarDiagnostico("Expo no aceptó la notificación", { codigo, status, permanente });

  if (codigo === "DeviceNotRegistered") {
    try {
      await deps.eliminarTokenInvalido(trabajo.solicitud.destinatarioId, token);
    } catch (error) {
      console.error("No se pudo retirar el token inválido:", textoError(error));
    }
    if (deps.cola) {
      await deps.cola.actualizar(trabajo.id, cambiosFallo(trabajo, ahoraMs, intentos, codigo, true));
    }
    return { resultado: "token_invalido", persistida: true, codigo: "DeviceNotRegistered" };
  }

  if (deps.cola) {
    await deps.cola.actualizar(trabajo.id, cambiosFallo(trabajo, ahoraMs, intentos, codigo, permanente));
  }

  if (codigo === "conexion" || codigo === "http" || codigo === "malformada") {
    return { resultado: "error_comunicacion", persistida: true, codigo };
  }
  return {
    resultado: "error_expo",
    persistida: true,
    codigo,
    reintentable: !permanente && intentos < MAX_INTENTOS,
  };
}

async function enviarConCola(
  solicitud: SolicitudNotificacion,
  deps: DependenciasNotificacion & { cola: ColaNotificaciones },
): Promise<ResultadoNotificacion> {
  let busqueda: BusquedaTokenPush;
  try {
    busqueda = await deps.buscarToken(solicitud.destinatarioId);
  } catch (error) {
    console.error("No se pudo consultar el token push:", textoError(error));
    return { resultado: "error_comunicacion", persistida: false, codigo: "conexion" };
  }
  if (!busqueda.existe) {
    return { resultado: "omitida", motivo: "usuario_inexistente", persistida: false };
  }

  const ahoraMs = reloj(deps);
  const creado = await deps.cola.crear(solicitud, ahoraMs, true);
  if (creado.resultado === "error") return { resultado: "error_persistencia", persistida: false };

  if (creado.resultado === "duplicada") {
    const clave = solicitud.claveIdempotencia;
    if (!clave) return { resultado: "omitida", motivo: "duplicada", persistida: false };
    const existente = await deps.cola.reclamarClave(clave, ahoraMs);
    if (!existente) return { resultado: "omitida", motivo: "duplicada", persistida: false };
    if (!busqueda.token) return cerrarSinToken(deps, existente, ahoraMs);
    return despachar(existente, deps);
  }

  if (!busqueda.token) return cerrarSinToken(deps, creado.trabajo, ahoraMs);
  return despachar(creado.trabajo, deps);
}

async function enviarDirecto(
  solicitud: SolicitudNotificacion,
  deps: DependenciasNotificacion,
): Promise<ResultadoNotificacion> {
  let busqueda: BusquedaTokenPush;
  try {
    busqueda = await deps.buscarToken(solicitud.destinatarioId);
  } catch (error) {
    console.error("No se pudo consultar el token push:", textoError(error));
    return { resultado: "error_comunicacion", persistida: false, codigo: "conexion" };
  }
  if (!busqueda.existe) {
    return { resultado: "omitida", motivo: "usuario_inexistente", persistida: false };
  }

  let guardado: ResultadoGuardado;
  try {
    guardado = await deps.guardarNotificacion(solicitud);
  } catch (error) {
    console.error("No se pudo guardar la notificación:", textoError(error));
    return { resultado: "error_persistencia", persistida: false };
  }
  if (guardado === "duplicada") return { resultado: "omitida", motivo: "duplicada", persistida: false };
  if (guardado === "error") return { resultado: "error_persistencia", persistida: false };
  if (!busqueda.token) return { resultado: "omitida", motivo: "sin_token", persistida: true };

  const trabajo: TrabajoNotificacion = {
    id: "directo",
    solicitud,
    estado: "pendiente",
    intentos: 0,
    proximoIntentoMs: reloj(deps),
    reintentable: true,
    reclamadoEnMs: reloj(deps),
    ticketId: null,
    ultimoError: null,
    aceptadaEnMs: null,
    consultaReciboEnMs: null,
    tokenEnvio: null,
  };
  return despachar(trabajo, deps);
}

/**
 * Persiste la notificación y, si hay cola, envía o reintenta el mismo documento.
 * `aceptada` significa que Expo recibió el mensaje, no que el teléfono lo mostró.
 */
export async function enviarNotificacion(
  solicitud: SolicitudNotificacion,
  deps: DependenciasNotificacion = dependenciasReales,
): Promise<ResultadoNotificacion> {
  const limpia = preparar(solicitud);
  if (!limpia) return { resultado: "error_persistencia", persistida: false };
  if (deps.cola) return enviarConCola(limpia, { ...deps, cola: deps.cola });
  return enviarDirecto(limpia, deps);
}

/** Deja el aviso en MongoDB para el centro de notificaciones y para el procesador. No llama a Expo. */
export async function encolarNotificacion(
  solicitud: SolicitudNotificacion,
  deps: DependenciasNotificacion = dependenciasReales,
): Promise<ResultadoNotificacion> {
  const limpia = preparar(solicitud);
  if (!limpia) return { resultado: "error_persistencia", persistida: false };
  if (!deps.cola) return enviarDirecto(limpia, deps);

  let busqueda: BusquedaTokenPush;
  try {
    busqueda = await deps.buscarToken(limpia.destinatarioId);
  } catch (error) {
    console.error("No se pudo consultar el token push:", textoError(error));
    return { resultado: "error_comunicacion", persistida: false, codigo: "conexion" };
  }
  if (!busqueda.existe) {
    return { resultado: "omitida", motivo: "usuario_inexistente", persistida: false };
  }

  const ahoraMs = reloj(deps);
  const creado = await deps.cola.crear(limpia, ahoraMs, false);
  if (creado.resultado === "error") return { resultado: "error_persistencia", persistida: false };
  if (creado.resultado === "duplicada") {
    return { resultado: "omitida", motivo: "duplicada", persistida: false };
  }
  if (!busqueda.token) return cerrarSinToken(deps, creado.trabajo, ahoraMs);

  solicitarCicloEnvio();
  return { resultado: "encolada", persistida: true };
}

export async function procesarEnviosPendientes(
  deps: DependenciasNotificacion = dependenciasReales,
  limite = LOTE_ENVIOS,
): Promise<ResumenCiclo> {
  const resumen: ResumenCiclo = { tomados: 0, aceptadas: 0, omitidas: 0, fallidas: 0 };
  if (!deps.cola) return resumen;

  const trabajos = await deps.cola.reclamarPendientes(reloj(deps), limite);
  resumen.tomados = trabajos.length;
  for (const trabajo of trabajos) {
    try {
      const resultado = await despachar(trabajo, deps);
      if (resultado.resultado === "aceptada") resumen.aceptadas += 1;
      else if (resultado.resultado === "omitida") resumen.omitidas += 1;
      else resumen.fallidas += 1;
    } catch (error) {
      resumen.fallidas += 1;
      console.error("Fallo al despachar una notificación:", textoError(error));
    }
  }
  return resumen;
}

export async function procesarRecibos(
  deps: DependenciasNotificacion = dependenciasReales,
  limite = LOTE_RECIBOS,
): Promise<ResumenRecibos> {
  const resumen: ResumenRecibos = { consultados: 0, entregadas: 0, fallidas: 0, pendientes: 0 };
  if (!deps.cola) return resumen;

  const trabajos = await deps.cola.reclamarRecibos(reloj(deps), limite);
  const conTicket = trabajos.filter((trabajo) => trabajo.ticketId);
  resumen.consultados = conTicket.length;
  if (conTicket.length === 0) return resumen;

  const ids = conTicket.flatMap((trabajo) => (trabajo.ticketId ? [trabajo.ticketId] : []));
  let mapa: Record<string, unknown> | null = null;
  try {
    const respuesta = await deps.fetchImpl(EXPO_RECEIPTS_URL, {
      method: "POST",
      headers: cabecerasExpo(),
      body: JSON.stringify({ ids }),
      signal: AbortSignal.timeout(8000),
    });
    const cuerpo = await leerCuerpo(respuesta);
    if (!respuesta.ok) {
      registrarDiagnostico("Expo rechazó la consulta de recibos", { codigo: "http", status: respuesta.status });
      return resumen;
    }
    mapa = mapaRecibos(cuerpo);
  } catch (error) {
    console.error("Error al consultar recibos de Expo:", textoError(error));
    return resumen;
  }

  if (!mapa) {
    registrarDiagnostico("Respuesta de recibos malformada", { codigo: "malformada", status: 200 });
    return resumen;
  }

  const ahoraMs = reloj(deps);
  for (const trabajo of conTicket) {
    const ticketId = trabajo.ticketId;
    if (!ticketId) continue;
    const clasificacion = clasificarRecibo(mapa[ticketId]);
    if ("pendiente" in clasificacion) {
      resumen.pendientes += 1;
      continue;
    }
    if (clasificacion.aceptada) {
      resumen.entregadas += 1;
      await deps.cola.actualizar(trabajo.id, {
        ...cambiosBase(trabajo, ahoraMs, trabajo.intentos),
        estado: "entregada",
        reintentable: false,
        ultimoError: null,
        tokenEnvio: null,
        consultaReciboEnMs: ahoraMs,
      });
      continue;
    }

    resumen.fallidas += 1;
    registrarDiagnostico("El recibo de Expo informó un error", {
      codigo: clasificacion.codigo,
      status: null,
    });
    if (clasificacion.codigo === "DeviceNotRegistered" && trabajo.tokenEnvio) {
      try {
        await deps.eliminarTokenInvalido(trabajo.solicitud.destinatarioId, trabajo.tokenEnvio);
      } catch (error) {
        console.error("No se pudo retirar el token inválido:", textoError(error));
      }
    }
    const permanente = clasificacion.permanente || trabajo.intentos >= MAX_INTENTOS;
    await deps.cola.actualizar(trabajo.id, {
      ...cambiosFallo(trabajo, ahoraMs, trabajo.intentos, clasificacion.codigo, permanente),
      intentos: trabajo.intentos,
      consultaReciboEnMs: ahoraMs,
    });
  }

  return resumen;
}

let iniciado = false;
let ciclo: Promise<void> | null = null;
let repetir = false;

async function ejecutarCiclo(deps: DependenciasNotificacion): Promise<void> {
  try {
    const resumen = await procesarEnviosPendientes(deps);
    if (resumen.tomados === LOTE_ENVIOS) repetir = true;
  } catch (error) {
    console.error("Fallo al procesar envíos push:", textoError(error));
  }
}

/** El trabajo ya está en MongoDB. Este ciclo solo adelanta el envío; un reinicio lo retoma. */
export function solicitarCicloEnvio(): void {
  if (!iniciado) return;
  if (ciclo) {
    repetir = true;
    return;
  }
  ciclo = ejecutarCiclo(dependenciasReales).finally(() => {
    ciclo = null;
    if (repetir) {
      repetir = false;
      solicitarCicloEnvio();
    }
  });
}

export function iniciarProcesadorNotificaciones(): void {
  if (iniciado) return;
  iniciado = true;
  const envios = setInterval(() => {
    solicitarCicloEnvio();
  }, INTERVALO_ENVIO_MS);
  const recibos = setInterval(() => {
    void procesarRecibos().catch((error: unknown) => {
      console.error("Fallo al consultar recibos de Expo:", textoError(error));
    });
  }, INTERVALO_CONSULTA_RECIBO_MS);
  envios.unref();
  recibos.unref();
  solicitarCicloEnvio();
}

export { CANAL_ANDROID, puedeReclamarse };
