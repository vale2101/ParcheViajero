
import { Double, ObjectId } from "mongodb";
import type { Document } from "mongodb";
import { borrarImagen } from "../utils/cloudinary.js";
import { deleteImagenesByServicio_delete } from "./imagen.model.js";
import { mongoConnector } from "../db/connection.js";
import type {
  IServicio,
  ICreateServicioInput,
} from "../interfaces/servicio.interface.js";
import type { EstadoAprobacion } from "../interfaces/servicio.interface.js";
import type { IRevisionServicio } from "../interfaces/revision.interface.js";

const COLLECTION = "servicios";
const REVISIONES = "revisiones_servicio";

// El validador de MongoDB exige bsonType double. Un número entero de JavaScript
// se guarda como int32 y el esquema lo rechaza, así que se fuerza el tipo double.
function comoDouble(valor: number, campo: string): Double {
  if (!Number.isFinite(valor)) {
    throw new Error(`${campo} debe ser un número válido`);
  }
  return new Double(valor);
}

const LOOKUP_IMAGENES: Document = {
  $lookup: {
    from: "imagenes_servicio",
    let: { sid: "$_id" },
    pipeline: [
      { $match: { $expr: { $eq: ["$servicio_id", "$$sid"] } } },
      { $sort: { orden: 1 } },
      { $project: { _id: 1, url_imagen: 1 } },
    ],
    as: "imagenes",
  },
};

export type EstadoRevision = "aprobado" | "rechazado";

export async function getServicios_get(): Promise<IServicio[]> {
  const db = mongoConnector.getDb();

  const docs = await db
    .collection(COLLECTION)
    .aggregate([{ $match: { estado_aprobacion: "aprobado" } }, LOOKUP_IMAGENES])
    .toArray();

  return docs as unknown as IServicio[];
}

export async function getServicioById_get(id: string): Promise<IServicio | null> {
  if (!ObjectId.isValid(id)) {
    throw new Error("Identificador de servicio inválido");
  }

  const db = mongoConnector.getDb();

  const [servicio] = await db
    .collection(COLLECTION)
    .aggregate([{ $match: { _id: new ObjectId(id) } }, LOOKUP_IMAGENES])
    .toArray();

  return (servicio as unknown as IServicio | undefined) ?? null;
}

// POST: crear servicio como pendiente
export async function createServicio_post(
  servicio: ICreateServicioInput,
): Promise<string | null> {
  try {
    const db = mongoConnector.getDb();

    if (
      !ObjectId.isValid(servicio.usuario_id) ||
      !ObjectId.isValid(servicio.categoria_id) ||
      !ObjectId.isValid(servicio.municipio_id)
    ) {
      throw new Error("Uno de los identificadores no es válido");
    }

    const usuarioDoc = await db
      .collection("usuarios")
      .findOne({ _id: new ObjectId(servicio.usuario_id) });

    if (!usuarioDoc) {
      throw new Error("El usuario dueño del servicio no existe");
    }

    const tipoUsuarioDoc = await db
      .collection("tipos_usuario")
      .findOne({ _id: usuarioDoc.tipo_usuario_id });

    if (!tipoUsuarioDoc || tipoUsuarioDoc.nombre !== "negocio") {
      throw new Error(
        "El usuario dueño del servicio debe ser de tipo 'negocio'",
      );
    }

    const categoriaDoc = await db
      .collection("categorias")
      .findOne({ _id: new ObjectId(servicio.categoria_id) });

    if (!categoriaDoc) {
      throw new Error("La categoría indicada no existe");
    }

    const municipioDoc = await db
      .collection("municipios")
      .findOne({ _id: new ObjectId(servicio.municipio_id) });

    if (!municipioDoc) {
      throw new Error("El municipio indicado no existe");
    }

    if (
      !Number.isFinite(servicio.latitud) ||
      !Number.isFinite(servicio.longitud) ||
      Math.abs(servicio.latitud) > 90 ||
      Math.abs(servicio.longitud) > 180
    ) {
      throw new Error("Las coordenadas no son válidas");
    }

    if (
      servicio.precio !== undefined &&
      (typeof servicio.precio !== "number" ||
        !Number.isFinite(servicio.precio) ||
        servicio.precio <= 0)
    ) {
      throw new Error("El precio debe ser un número válido");
    }

    const doc: IServicio = {
      usuario_id: new ObjectId(servicio.usuario_id),
      categoria_id: new ObjectId(servicio.categoria_id),
      municipio_id: new ObjectId(servicio.municipio_id),
      nombre: servicio.nombre,
      latitud: comoDouble(servicio.latitud, "La latitud") as unknown as number,
      longitud: comoDouble(servicio.longitud, "La longitud") as unknown as number,

      ubicacion: {
        type: "Point",
        coordinates: [servicio.longitud, servicio.latitud],
      },

      fecha_creacion: new Date(),
      estado_aprobacion: "pendiente",

      ...(servicio.descripcion !== undefined && {
        descripcion: servicio.descripcion,
      }),
      ...(servicio.direccion !== undefined && {
        direccion: servicio.direccion,
      }),
      ...(servicio.telefono !== undefined && {
        telefono: servicio.telefono,
      }),
      ...(servicio.horario_atencion !== undefined && {
        horario_atencion: servicio.horario_atencion,
      }),
      ...(servicio.precio !== undefined && {
        precio: comoDouble(servicio.precio, "El precio") as unknown as number,
      }),
    };

    const response = await db
      .collection<IServicio>(COLLECTION)
      .insertOne(doc);

    return response.acknowledged ? response.insertedId.toString() : null;

  } catch (error: unknown) {
    console.error("Error al crear servicio:", error);
    throw error;
  }
}

// PUT: editar un servicio propio
// Los campos de aprobación no pueden ser modificados por el propietario.
// Solo se vuelve a enviar a revisión si cambia el nombre, la categoría o la ubicación.
export async function updateServicio_put(
  id: string,
  cambios: Partial<
    Omit<
      IServicio,
      | "_id"
      | "usuario_id"
      | "ubicacion"
      | "estado_aprobacion"
      | "fecha_revision"
      | "revisado_por"
      | "observacion_revision"
    >
  > & {
    categoria_id?: string;
    municipio_id?: string;
  },
  usuarioIdAutenticado: string,
): Promise<ResultadoEdicionServicio> {
  if (!ObjectId.isValid(id) || !ObjectId.isValid(usuarioIdAutenticado)) {
    throw new Error("Identificador inválido");
  }

  const db = mongoConnector.getDb();
  const coleccion = db.collection<IServicio>(COLLECTION);
  const servicioExistente = await coleccion.findOne({
    _id: new ObjectId(id),
  });

  if (!servicioExistente) {
    return { encontrado: false };
  }

  if (servicioExistente.usuario_id.toString() !== usuarioIdAutenticado) {
    throw new Error("No tienes permiso para editar este servicio");
  }

  const estadoAnterior = servicioExistente.estado_aprobacion ?? null;

  const camposProtegidos = [
    "_id",
    "usuario_id",
    "ubicacion",
    "estado_aprobacion",
    "fecha_revision",
    "revisado_por",
    "observacion_revision",
  ];

  const datos: Record<string, unknown> = Object.fromEntries(
    Object.entries(cambios).filter(
      ([clave, valor]) =>
        valor !== undefined && !camposProtegidos.includes(clave),
    ),
  );

  if (datos.categoria_id !== undefined) {
    if (
      typeof datos.categoria_id !== "string" ||
      !ObjectId.isValid(datos.categoria_id)
    ) {
      throw new Error("Identificador de categoría inválido");
    }

    const categoriaDoc = await db.collection("categorias").findOne({
      _id: new ObjectId(datos.categoria_id),
    });

    if (!categoriaDoc) {
      throw new Error("La categoría indicada no existe");
    }

    datos.categoria_id = new ObjectId(datos.categoria_id);
  }

  if (datos.municipio_id !== undefined) {
    if (
      typeof datos.municipio_id !== "string" ||
      !ObjectId.isValid(datos.municipio_id)
    ) {
      throw new Error("Identificador de municipio inválido");
    }

    const municipioDoc = await db.collection("municipios").findOne({
      _id: new ObjectId(datos.municipio_id),
    });

    if (!municipioDoc) {
      throw new Error("El municipio indicado no existe");
    }

    datos.municipio_id = new ObjectId(datos.municipio_id);
  }

  if (datos.latitud !== undefined || datos.longitud !== undefined) {
    const nuevaLat =
      datos.latitud ?? servicioExistente.latitud;
    const nuevaLng =
      datos.longitud ?? servicioExistente.longitud;

    if (
      typeof nuevaLat !== "number" ||
      typeof nuevaLng !== "number" ||
      !Number.isFinite(nuevaLat) ||
      !Number.isFinite(nuevaLng) ||
      Math.abs(nuevaLat) > 90 ||
      Math.abs(nuevaLng) > 180
    ) {
      throw new Error("Las coordenadas no son válidas");
    }

    datos.latitud = nuevaLat;
    datos.longitud = nuevaLng;
    datos.ubicacion = {
      type: "Point",
      coordinates: [nuevaLng, nuevaLat],
    };
  }

  if (typeof datos.precio === "number") {
    if (!Number.isFinite(datos.precio) || datos.precio <= 0) {
      throw new Error("El precio debe ser un número válido");
    }
  } else if (datos.precio !== undefined) {
    throw new Error("El precio debe ser un número válido");
  }

  if (Object.keys(datos).length === 0) {
    return { encontrado: true, requiereRevision: false, estadoAnterior };
  }

  // Solo se vuelve a revisar si cambió el nombre, la categoría o la ubicación.
  const nombreCambio =
    typeof datos.nombre === "string" &&
    datos.nombre.trim() !== servicioExistente.nombre.trim();

  const categoriaCambio =
    datos.categoria_id instanceof ObjectId &&
    !datos.categoria_id.equals(servicioExistente.categoria_id);

  const ubicacionCambio =
    (datos.municipio_id instanceof ObjectId &&
      !datos.municipio_id.equals(servicioExistente.municipio_id)) ||
    (datos.direccion !== undefined &&
      datos.direccion !== (servicioExistente.direccion ?? "")) ||
    (datos.latitud !== undefined && datos.latitud !== servicioExistente.latitud) ||
    (datos.longitud !== undefined && datos.longitud !== servicioExistente.longitud);

  const requiereRevision = nombreCambio || categoriaCambio || ubicacionCambio;

  if (typeof datos.latitud === "number") {
    datos.latitud = comoDouble(datos.latitud, "La latitud");
  }
  if (typeof datos.longitud === "number") {
    datos.longitud = comoDouble(datos.longitud, "La longitud");
  }
  if (typeof datos.precio === "number") {
    datos.precio = comoDouble(datos.precio, "El precio");
  }

  const response = await coleccion.updateOne(
    { _id: new ObjectId(id) },
    requiereRevision
      ? {
          $set: { ...datos, estado_aprobacion: "pendiente" },
          $unset: {
            fecha_revision: "",
            revisado_por: "",
            observacion_revision: "",
          },
        }
      : { $set: datos },
  );

  if (response.matchedCount === 0) return { encontrado: false };
  return { encontrado: true, requiereRevision, estadoAnterior };
}

export type ResultadoEdicionServicio =
  | { encontrado: false }
  | {
      encontrado: true;
      requiereRevision: boolean;
      estadoAnterior: EstadoAprobacion | null;
    };

// PUT: aprobar o rechazar un servicio.
// adminId debe proceder del token de un administrador autorizado.
export type ResultadoRevision =
  | {
      resultado: "ok";
      propietarioId: string;
      latitud: number | null;
      longitud: number | null;
    }
  | { resultado: "no_encontrado" }
  | { resultado: "estado_cambiado"; estadoActual: EstadoAprobacion | undefined };

function numeroCoord(valor: unknown): number | null {
  if (typeof valor === "number" && Number.isFinite(valor)) return valor;
  if (valor instanceof Double) return valor.valueOf();
  return null;
}

// PUT: aprobar o rechazar un servicio pendiente y registrar el evento en el historial.
// adminId debe proceder del token de un administrador autorizado.
export async function revisarServicio_put(
  id: string,
  adminId: string,
  estado: EstadoRevision,
  observacion?: string,
): Promise<ResultadoRevision> {
  if (!ObjectId.isValid(id) || !ObjectId.isValid(adminId)) {
    throw new Error("Identificador inválido");
  }

  if (estado !== "aprobado" && estado !== "rechazado") {
    throw new Error("Estado de revisión inválido");
  }

  const comentario = observacion?.trim();

  if (comentario && comentario.length > 500) {
    throw new Error("La observación supera los 500 caracteres. Reduce el texto.");
  }

  if (estado === "rechazado" && !comentario) {
    throw new Error("Debes indicar el motivo del rechazo");
  }

  const db = mongoConnector.getDb();
  const servicios = db.collection<IServicio>(COLLECTION);
  const revisiones = db.collection<IRevisionServicio>(REVISIONES);
  const servicioId = new ObjectId(id);
  const adminOid = new ObjectId(adminId);

  const previo = await servicios.findOne({ _id: servicioId });

  if (!previo) return { resultado: "no_encontrado" };

  if (previo.usuario_id.equals(adminOid)) {
    throw new Error("No puedes revisar tus propios servicios");
  }

  if (previo.estado_aprobacion !== "pendiente") {
    return { resultado: "estado_cambiado", estadoActual: previo.estado_aprobacion };
  }

  const fecha = new Date();

  // El filtro por "pendiente" evita decisiones contradictorias entre dos sesiones
  const actualizado = await servicios.updateOne(
    { _id: servicioId, estado_aprobacion: "pendiente" },
    {
      $set: {
        estado_aprobacion: estado,
        fecha_revision: fecha,
        revisado_por: adminOid,
        ...(estado === "rechazado" && comentario
          ? { observacion_revision: comentario }
          : {}),
      },
      ...(estado === "aprobado"
        ? { $unset: { observacion_revision: "" } }
        : {}),
    },
  );

  if (actualizado.modifiedCount === 0) {
    const actual = await servicios.findOne(
      { _id: servicioId },
      { projection: { estado_aprobacion: 1 } },
    );
    return actual
      ? { resultado: "estado_cambiado", estadoActual: actual.estado_aprobacion }
      : { resultado: "no_encontrado" };
  }

  try {
    await revisiones.insertOne({
      servicio_id: servicioId,
      admin_id: adminOid,
      estado_anterior: "pendiente",
      estado_nuevo: estado,
      fecha,
      ...(comentario ? { observacion: comentario } : {}),
    });
  } catch (error) {
    // Sin registro de historial no se deja la decisión a medias: se revierte
    await servicios.updateOne(
      { _id: servicioId, estado_aprobacion: estado, revisado_por: adminOid },
      {
        $set: { estado_aprobacion: "pendiente" },
        $unset: { fecha_revision: "", revisado_por: "", observacion_revision: "" },
      },
    );
    throw error;
  }

  return {
    resultado: "ok",
    propietarioId: previo.usuario_id.toString(),
    latitud: numeroCoord(previo.latitud),
    longitud: numeroCoord(previo.longitud),
  };
}

// DELETE: eliminar un servicio propio. esAdmin omite la comprobación de dueño.
export async function deleteServicio_delete(
  id: string,
  usuarioIdAutenticado: string,
  esAdmin = false,
): Promise<boolean> {
  if (!ObjectId.isValid(id) || (!esAdmin && !ObjectId.isValid(usuarioIdAutenticado))) {
    throw new Error("Identificador inválido");
  }

  const db = mongoConnector.getDb();
  const coleccion = db.collection<IServicio>(COLLECTION);

  const servicioExistente = await coleccion.findOne({
    _id: new ObjectId(id),
  });

  if (!servicioExistente) {
    return false;
  }

  if (!esAdmin && servicioExistente.usuario_id.toString() !== usuarioIdAutenticado) {
    throw new Error("No tienes permiso para eliminar este servicio");
  }

  return eliminarServicioYArchivos(servicioExistente);
}

async function eliminarServicioYArchivos(servicio: IServicio): Promise<boolean> {
  if (!servicio._id) return false;

  const db = mongoConnector.getDb();
  const response = await db.collection<IServicio>(COLLECTION).deleteOne({ _id: servicio._id });

  if (response.deletedCount > 0) {
    const publicIds = await deleteImagenesByServicio_delete(servicio._id);
    await Promise.all(publicIds.map((publicId) => borrarImagen(publicId)));
    await db.collection("resenas").deleteMany({
      $or: [{ servicio_id: servicio._id }, { servicio_id: servicio._id.toHexString() }],
    });
    await db.collection("favoritos").deleteMany({
      $or: [{ servicio_id: servicio._id }, { servicio_id: servicio._id.toHexString() }],
    });
  }

  return response.deletedCount > 0;
}

// DELETE de administrador: el mismo borrado del servicio, sin exigir ser el dueño.
export async function deleteServicioAdmin_delete(id: string): Promise<boolean> {
  return deleteServicio_delete(id, "", true);
}

// Servicios cuyo propietario es la cuenta que se elimina, con imágenes, reseñas y favoritos.
export async function deleteServiciosDeUsuario_delete(usuarioId: string): Promise<number> {
  if (!ObjectId.isValid(usuarioId)) {
    throw new Error("Identificador inválido");
  }

  const servicios = await mongoConnector
    .getDb()
    .collection<IServicio>(COLLECTION)
    .find({ usuario_id: new ObjectId(usuarioId) })
    .toArray();

  let eliminados = 0;
  for (const servicio of servicios) {
    if (await eliminarServicioYArchivos(servicio)) eliminados += 1;
  }
  return eliminados;
}

// GET: todos los servicios del propietario autenticado, con sus estados
export async function getServiciosByUsuarioId_get(
  usuarioId: string,
): Promise<IServicio[]> {
  if (!ObjectId.isValid(usuarioId)) {
    throw new Error("Identificador de usuario inválido");
  }

  const db = mongoConnector.getDb();

  const docs = await db
    .collection(COLLECTION)
    .aggregate([{ $match: { usuario_id: new ObjectId(usuarioId) } }, LOOKUP_IMAGENES])
    .toArray();

  return docs as unknown as IServicio[];
}

export async function getPropietarioServicio_get(id: string): Promise<string | null> {
  if (!ObjectId.isValid(id)) return null;

  const doc = await mongoConnector
    .getDb()
    .collection<IServicio>(COLLECTION)
    .findOne({ _id: new ObjectId(id) }, { projection: { usuario_id: 1 } });

  return doc?.usuario_id ? doc.usuario_id.toString() : null;
}