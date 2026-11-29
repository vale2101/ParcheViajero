import { ObjectId } from "mongodb";
import { mongoConnector } from "../db/connection.js";
import type { EstadoSolicitud, ISolicitud } from "../interfaces/solicitud.interface.js";
import { getUsuarioConTipoById_get } from "./usuario.model.js";

const COLLECTION = "solicitudes";

let indicesListos = false;

async function asegurarIndices(): Promise<void> {
  if (indicesListos) return;
  const db = mongoConnector.getDb();
  await db.collection<ISolicitud>(COLLECTION).createIndex(
    { usuario_id: 1, servicio_id: 1 },
    {
      unique: true,
      partialFilterExpression: { estado: "pendiente" },
      name: "una_pendiente_por_usuario_servicio",
    },
  );
  indicesListos = true;
}

export type ResultadoCreacionSolicitud =
  | { resultado: "creada"; solicitud: ISolicitud }
  | { resultado: "ya_pendiente"; solicitud: ISolicitud }
  | { resultado: "servicio_no_encontrado" }
  | { resultado: "servicio_no_disponible" }
  | { resultado: "no_es_viajero" }
  | { resultado: "usuario_inexistente" }
  | { resultado: "propio_servicio" };

export type ResultadoTransicionSolicitud =
  | { resultado: "actualizada"; solicitud: ISolicitud; estadoAnterior: EstadoSolicitud }
  | { resultado: "sin_cambio"; solicitud: ISolicitud }
  | { resultado: "no_encontrada" }
  | { resultado: "prohibido" }
  | { resultado: "estado_invalido"; estadoActual: EstadoSolicitud };

async function servicioPublicado(servicioId: string) {
  if (!ObjectId.isValid(servicioId)) return null;
  const db = mongoConnector.getDb();
  return db.collection("servicios").findOne(
    { _id: new ObjectId(servicioId) },
    { projection: { usuario_id: 1, estado_aprobacion: 1 } },
  );
}

export async function createSolicitud_post(
  usuarioId: string,
  servicioId: string,
): Promise<ResultadoCreacionSolicitud> {
  if (!ObjectId.isValid(usuarioId) || !ObjectId.isValid(servicioId)) {
    throw new Error("Identificador inválido");
  }

  const viajero = await getUsuarioConTipoById_get(usuarioId);
  if (!viajero) return { resultado: "usuario_inexistente" };
  if (viajero.tipo_usuario?.toLowerCase() !== "registrado") {
    return { resultado: "no_es_viajero" };
  }

  const servicio = await servicioPublicado(servicioId);
  if (!servicio) return { resultado: "servicio_no_encontrado" };
  if (servicio["estado_aprobacion"] !== "aprobado") {
    return { resultado: "servicio_no_disponible" };
  }

  const negocioId = servicio["usuario_id"] as ObjectId;
  if (negocioId.equals(viajero._id)) return { resultado: "propio_servicio" };

  const db = mongoConnector.getDb();
  await asegurarIndices();
  const coleccion = db.collection<ISolicitud>(COLLECTION);

  const pendiente = await coleccion.findOne({
    usuario_id: new ObjectId(usuarioId),
    servicio_id: new ObjectId(servicioId),
    estado: "pendiente",
  });
  if (pendiente) return { resultado: "ya_pendiente", solicitud: pendiente };

  const doc: ISolicitud = {
    servicio_id: new ObjectId(servicioId),
    usuario_id: new ObjectId(usuarioId),
    negocio_id: negocioId,
    estado: "pendiente",
    fecha_creacion: new Date(),
  };

  try {
    const response = await coleccion.insertOne(doc);
    return { resultado: "creada", solicitud: { ...doc, _id: response.insertedId } };
  } catch (error: unknown) {
    const codigo = (error as { code?: number }).code;
    if (codigo === 11000) {
      const existente = await coleccion.findOne({
        usuario_id: new ObjectId(usuarioId),
        servicio_id: new ObjectId(servicioId),
        estado: "pendiente",
      });
      if (existente) return { resultado: "ya_pendiente", solicitud: existente };
    }
    throw error;
  }
}

async function prepararDecision(
  id: string,
  actorId: string,
  exigeNegocio: boolean,
): Promise<
  | { ok: true; solicitud: ISolicitud }
  | { ok: false; resultado: ResultadoTransicionSolicitud }
> {
  if (!ObjectId.isValid(id) || !ObjectId.isValid(actorId)) {
    throw new Error("Identificador inválido");
  }

  const db = mongoConnector.getDb();
  const solicitud = await db.collection<ISolicitud>(COLLECTION).findOne({ _id: new ObjectId(id) });
  if (!solicitud) return { ok: false, resultado: { resultado: "no_encontrada" } };

  if (exigeNegocio) {
    const servicio = await servicioPublicado(solicitud.servicio_id.toString());
    const duenoActual = servicio?.["usuario_id"] as ObjectId | undefined;
    if (!duenoActual || !duenoActual.equals(solicitud.negocio_id)) {
      return { ok: false, resultado: { resultado: "prohibido" } };
    }
  }

  const actor = await getUsuarioConTipoById_get(actorId);
  if (!actor) return { ok: false, resultado: { resultado: "prohibido" } };

  if (exigeNegocio) {
    const esDueno = actorId === solicitud.negocio_id.toString();
    const esNegocio = actor.tipo_usuario?.toLowerCase() === "negocio";
    if (!esDueno || !esNegocio) {
      return { ok: false, resultado: { resultado: "prohibido" } };
    }
  } else {
    const esParte =
      actorId === solicitud.usuario_id.toString() || actorId === solicitud.negocio_id.toString();
    if (!esParte) return { ok: false, resultado: { resultado: "prohibido" } };
  }

  return { ok: true, solicitud };
}

async function transicionar(
  solicitud: ISolicitud,
  estadoNuevo: "aceptada" | "rechazada" | "cancelada",
  filtroExtra: Record<string, unknown>,
): Promise<ResultadoTransicionSolicitud> {
  if (!solicitud._id) return { resultado: "no_encontrada" };
  if (solicitud.estado === estadoNuevo) return { resultado: "sin_cambio", solicitud };

  const solicitudId = solicitud._id;
  const origenPermitido =
    estadoNuevo === "cancelada"
      ? solicitud.estado === "pendiente" || solicitud.estado === "aceptada"
      : solicitud.estado === "pendiente";

  if (!origenPermitido) {
    return { resultado: "estado_invalido", estadoActual: solicitud.estado };
  }

  const db = mongoConnector.getDb();
  const estadoAnterior = solicitud.estado;
  const actualizado = await db.collection<ISolicitud>(COLLECTION).updateOne(
    { _id: solicitudId, estado: estadoAnterior, ...filtroExtra },
    { $set: { estado: estadoNuevo, fecha_actualizacion: new Date() } },
  );

  if (actualizado.modifiedCount === 1) {
    return {
      resultado: "actualizada",
      estadoAnterior,
      solicitud: { ...solicitud, estado: estadoNuevo },
    };
  }

  const actual = await db.collection<ISolicitud>(COLLECTION).findOne({ _id: solicitudId });
  if (!actual) return { resultado: "no_encontrada" };
  if (actual.estado === estadoNuevo) return { resultado: "sin_cambio", solicitud: actual };
  return { resultado: "estado_invalido", estadoActual: actual.estado };
}

export async function aceptarSolicitud_put(
  id: string,
  actorId: string,
): Promise<ResultadoTransicionSolicitud> {
  const preparado = await prepararDecision(id, actorId, true);
  if (!preparado.ok) return preparado.resultado;
  return transicionar(preparado.solicitud, "aceptada", {
    negocio_id: new ObjectId(actorId),
  });
}

export async function rechazarSolicitud_put(
  id: string,
  actorId: string,
): Promise<ResultadoTransicionSolicitud> {
  const preparado = await prepararDecision(id, actorId, true);
  if (!preparado.ok) return preparado.resultado;
  return transicionar(preparado.solicitud, "rechazada", {
    negocio_id: new ObjectId(actorId),
  });
}

export async function cancelarSolicitud_put(
  id: string,
  actorId: string,
): Promise<ResultadoTransicionSolicitud> {
  const preparado = await prepararDecision(id, actorId, false);
  if (!preparado.ok) return preparado.resultado;
  return transicionar(preparado.solicitud, "cancelada", {
    $or: [{ usuario_id: new ObjectId(actorId) }, { negocio_id: new ObjectId(actorId) }],
  });
}
