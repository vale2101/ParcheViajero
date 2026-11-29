import { MongoServerError, ObjectId } from "mongodb";
import { mongoConnector } from "../db/connection.js";
import type {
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

export async function guardarNotificacion_post(entrada: SolicitudNotificacion): Promise<ResultadoGuardado> {
  if (!ObjectId.isValid(entrada.destinatarioId)) return "error";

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
      fecha_creacion: new Date(),
      ...(entrada.claveIdempotencia ? { clave_idempotencia: entrada.claveIdempotencia } : {}),
    };

    await mongoConnector.getDb().collection<INotificacion>(COLLECTION).insertOne(doc);
    return "creada";
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) return "duplicada";
    console.error(
      "No se pudo guardar la notificación:",
      error instanceof Error ? error.message : "error desconocido",
    );
    return "error";
  }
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
