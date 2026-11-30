import { MongoServerError, ObjectId, type Filter } from "mongodb";
import { mongoConnector } from "../db/connection.js";
import type {
  EstadoEnvio,
  INotificacion,
  NotificacionPublica,
  PaginaNotificaciones,
  ResultadoGuardado,
  SolicitudNotificacion,
} from "../interfaces/notificacion.interface.js";

const COLLECTION = "notificaciones";

let indicesListos = false;

export async function asegurarIndicesNotificaciones(): Promise<void> {
  if (indicesListos) return;
  const coleccion = mongoConnector.getDb().collection<INotificacion>(COLLECTION);

  await coleccion.createIndex(
    { destinatario_id: 1, fecha_creacion: -1 },
    { name: "destinatario_fecha" },
  );
  await coleccion.createIndex(
    { destinatario_id: 1, leida: 1 },
    { name: "destinatario_leida" },
  );
  await coleccion.createIndex(
    { clave_idempotencia: 1 },
    {
      unique: true,
      name: "idempotencia_unica",
      partialFilterExpression: { clave_idempotencia: { $type: "string" } },
    },
  );
  await coleccion.createIndex(
    { estado_envio: 1, proximo_intento: 1 },
    { name: "envio_pendiente" },
  );
  await coleccion.createIndex(
    { estado_envio: 1, aceptada_en: 1 },
    { name: "recibo_pendiente" },
  );

  indicesListos = true;
}

function publicar(doc: INotificacion): NotificacionPublica | null {
  if (!doc._id) return null;
  return {
    _id: doc._id.toString(),
    tipo_destinatario: doc.tipo_destinatario,
    tipo: doc.tipo,
    titulo: doc.titulo,
    mensaje: doc.mensaje,
    datos: doc.datos,
    leida: doc.leida,
    fecha_creacion: doc.fecha_creacion,
  };
}

export type InsercionTrabajo =
  | { resultado: "creada"; id: string }
  | { resultado: "duplicada" }
  | { resultado: "error" };

export interface ActualizacionEnvio {
  estado: EstadoEnvio;
  intentos: number;
  proximoIntento: Date;
  reintentable: boolean;
  ultimoError: string | null;
  ticketId: string | null;
  aceptadaEn: Date | null;
  tokenEnvio: string | null;
  consultaReciboEn: Date | null;
}

function coleccionNotificaciones() {
  return mongoConnector.getDb().collection<INotificacion>(COLLECTION);
}

export async function insertarTrabajo_post(
  entrada: SolicitudNotificacion,
  ahora: Date,
  reclamar: boolean,
): Promise<InsercionTrabajo> {
  if (!ObjectId.isValid(entrada.destinatarioId)) return { resultado: "error" };

  try {
    await asegurarIndicesNotificaciones();
    const doc: INotificacion = {
      destinatario_id: new ObjectId(entrada.destinatarioId),
      tipo_destinatario: entrada.tipoDestinatario,
      tipo: entrada.tipo,
      titulo: entrada.titulo,
      mensaje: entrada.mensaje,
      datos: entrada.datos,
      leida: false,
      fecha_creacion: ahora,
      estado_envio: "pendiente",
      intentos: 0,
      proximo_intento: ahora,
      reintentable: true,
      ...(entrada.claveIdempotencia ? { clave_idempotencia: entrada.claveIdempotencia } : {}),
      ...(reclamar ? { reclamado_en: ahora } : {}),
    };

    const insertado = await coleccionNotificaciones().insertOne(doc);
    return { resultado: "creada", id: insertado.insertedId.toString() };
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) return { resultado: "duplicada" };
    console.error(
      "No se pudo guardar la notificación:",
      error instanceof Error ? error.message : "error desconocido",
    );
    return { resultado: "error" };
  }
}

export async function guardarNotificacion_post(entrada: SolicitudNotificacion): Promise<ResultadoGuardado> {
  const resultado = await insertarTrabajo_post(entrada, new Date(), false);
  return resultado.resultado;
}

function filtroReclamable(ahora: Date, bloqueoMs: number, maxIntentos: number): Filter<INotificacion> {
  return {
    estado_envio: { $in: ["pendiente", "error"] },
    reintentable: { $ne: false },
    intentos: { $lt: maxIntentos },
    proximo_intento: { $lte: ahora },
    $or: [
      { reclamado_en: { $exists: false } },
      { reclamado_en: { $lte: new Date(ahora.getTime() - bloqueoMs) } },
    ],
  };
}

function documentoReclamado(resultado: unknown): INotificacion | null {
  if (!resultado || typeof resultado !== "object") return null;
  if ("value" in resultado) {
    const value = (resultado as { value?: unknown }).value;
    return value && typeof value === "object" ? (value as INotificacion) : null;
  }
  return "_id" in resultado ? (resultado as INotificacion) : null;
}

async function reclamarUno(filtro: Filter<INotificacion>, ahora: Date): Promise<INotificacion | null> {
  const resultado: unknown = await coleccionNotificaciones().findOneAndUpdate(
    filtro,
    { $set: { reclamado_en: ahora } },
    { sort: { proximo_intento: 1 }, returnDocument: "after" },
  );
  return documentoReclamado(resultado);
}

export async function reclamarPendientes_get(
  ahora: Date,
  limite: number,
  bloqueoMs: number,
  maxIntentos: number,
): Promise<INotificacion[]> {
  const trabajos: INotificacion[] = [];
  const filtro = filtroReclamable(ahora, bloqueoMs, maxIntentos);
  for (let i = 0; i < limite; i += 1) {
    const doc = await reclamarUno(filtro, ahora);
    if (!doc) break;
    trabajos.push(doc);
  }
  return trabajos;
}

export async function reclamarClave_put(
  clave: string,
  ahora: Date,
  bloqueoMs: number,
  maxIntentos: number,
): Promise<INotificacion | null> {
  return reclamarUno({ ...filtroReclamable(ahora, bloqueoMs, maxIntentos), clave_idempotencia: clave }, ahora);
}

export async function actualizarEnvio_put(id: string, cambios: ActualizacionEnvio): Promise<void> {
  if (!ObjectId.isValid(id)) return;

  const set: Partial<INotificacion> = {
    estado_envio: cambios.estado,
    intentos: cambios.intentos,
    proximo_intento: cambios.proximoIntento,
    reintentable: cambios.reintentable,
  };
  const unset: Record<string, ""> = { reclamado_en: "" };

  if (cambios.ultimoError === null) unset["ultimo_error"] = "";
  else set.ultimo_error = cambios.ultimoError;
  if (cambios.ticketId === null) unset["ticket_id"] = "";
  else set.ticket_id = cambios.ticketId;
  if (cambios.aceptadaEn === null) unset["aceptada_en"] = "";
  else set.aceptada_en = cambios.aceptadaEn;
  if (cambios.tokenEnvio === null) unset["token_envio"] = "";
  else set.token_envio = cambios.tokenEnvio;
  if (cambios.consultaReciboEn === null) unset["consulta_recibo_en"] = "";
  else set.consulta_recibo_en = cambios.consultaReciboEn;

  await coleccionNotificaciones().updateOne({ _id: new ObjectId(id) }, { $set: set, $unset: unset });
}

export async function reclamarRecibos_get(
  ahora: Date,
  limite: number,
  esperaMs: number,
  retencionMs: number,
  intervaloMs: number,
): Promise<INotificacion[]> {
  const filtro: Filter<INotificacion> = {
    estado_envio: "aceptada",
    ticket_id: { $type: "string" },
    aceptada_en: {
      $lte: new Date(ahora.getTime() - esperaMs),
      $gte: new Date(ahora.getTime() - retencionMs),
    },
    $or: [
      { consulta_recibo_en: { $exists: false } },
      { consulta_recibo_en: { $lte: new Date(ahora.getTime() - intervaloMs) } },
    ],
  };

  const trabajos: INotificacion[] = [];
  for (let i = 0; i < limite; i += 1) {
    const resultado: unknown = await coleccionNotificaciones().findOneAndUpdate(
      filtro,
      { $set: { consulta_recibo_en: ahora } },
      { sort: { aceptada_en: 1 }, returnDocument: "after" },
    );
    const doc = documentoReclamado(resultado);
    if (!doc) break;
    trabajos.push(doc);
  }
  return trabajos;
}

export async function listarNotificaciones_get(
  usuarioId: string,
  pagina: number,
  limite: number,
): Promise<PaginaNotificaciones> {
  if (!ObjectId.isValid(usuarioId)) return { data: [], total: 0 };

  const filtro = { destinatario_id: new ObjectId(usuarioId) };
  const coleccion = mongoConnector.getDb().collection<INotificacion>(COLLECTION);
  const total = await coleccion.countDocuments(filtro);
  const docs = await coleccion
    .find(filtro)
    .sort({ fecha_creacion: -1, _id: -1 })
    .skip((pagina - 1) * limite)
    .limit(limite)
    .toArray();

  return {
    data: docs.flatMap((doc) => {
      const publica = publicar(doc);
      return publica ? [publica] : [];
    }),
    total,
  };
}

export async function contarNoLeidas_get(usuarioId: string): Promise<number> {
  if (!ObjectId.isValid(usuarioId)) return 0;
  return mongoConnector
    .getDb()
    .collection<INotificacion>(COLLECTION)
    .countDocuments({ destinatario_id: new ObjectId(usuarioId), leida: false });
}

export async function marcarNotificacionLeida_put(
  usuarioId: string,
  notificacionId: string,
): Promise<"ok" | "no_encontrada"> {
  if (!ObjectId.isValid(usuarioId) || !ObjectId.isValid(notificacionId)) return "no_encontrada";

  const coleccion = mongoConnector.getDb().collection<INotificacion>(COLLECTION);
  const filtro = {
    _id: new ObjectId(notificacionId),
    destinatario_id: new ObjectId(usuarioId),
  };

  const actualizada = await coleccion.updateOne(filtro, { $set: { leida: true } });
  if (actualizada.matchedCount > 0) return "ok";

  const existe = await coleccion.findOne(filtro, { projection: { _id: 1 } });
  return existe ? "ok" : "no_encontrada";
}

export async function marcarNotificacionesLeidas_put(usuarioId: string): Promise<number> {
  if (!ObjectId.isValid(usuarioId)) return 0;
  const resultado = await mongoConnector
    .getDb()
    .collection<INotificacion>(COLLECTION)
    .updateMany(
      { destinatario_id: new ObjectId(usuarioId), leida: false },
      { $set: { leida: true } },
    );
  return resultado.modifiedCount;
}
