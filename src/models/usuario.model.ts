import { ObjectId, type UpdateFilter } from "mongodb";
import { mongoConnector } from "../db/connection.js";
import { borrarImagen } from "../utils/cloudinary.js";
import { deleteServiciosDeUsuario_delete } from "./servicio.model.js";
import type { IUsuario, IUsuarioConTipo, ICreateUsuarioInput} from "../interfaces/usuario.interface.js";
import { esTokenExpoValido } from "../utils/expoToken.js";

const COLLECTION = "usuarios";

let indiceTokenPush = false;

async function asegurarIndiceTokenPush(): Promise<void> {
  if (indiceTokenPush) return;
  const db = mongoConnector.getDb();
  await db.collection<IUsuario>(COLLECTION).createIndex(
    { tokenPush: 1 },
    {
      unique: true,
      partialFilterExpression: { tokenPush: { $type: "string" } },
      name: "tokenPush_unico",
    },
  );
  indiceTokenPush = true;
}

export async function getUsuarios_get(): Promise<IUsuario[]> {
  const db = mongoConnector.getDb();
  return await db
    .collection<IUsuario>(COLLECTION)
    .find({}, { projection: { password_hash: 0, tokenPush: 0, ubicacion: 0 } })
    .toArray();
}

export async function getUsuarioById_get(id: string): Promise<IUsuario | null> {
  const db = mongoConnector.getDb();
  return await db
    .collection<IUsuario>(COLLECTION)
    .findOne({ _id: new ObjectId(id) }, { projection: { password_hash: 0, tokenPush: 0, ubicacion: 0 } });
}

export async function getUsuarioByEmail_get(email: string): Promise<IUsuario | null> {
  const db = mongoConnector.getDb();
  return await db.collection<IUsuario>(COLLECTION).findOne({ email });
}

export async function getUsuarioConTipoById_get(id: string): Promise<IUsuarioConTipo | null> {
  const db = mongoConnector.getDb();
  const resultado = await db.collection(COLLECTION).aggregate([
    { $match: { _id: new ObjectId(id) } },
    {
      $lookup: {
        from: "tipos_usuario",
        localField: "tipo_usuario_id",
        foreignField: "_id",
        as: "tipo"
      }
    },
    { $unwind: "$tipo" },
    { $addFields: { tipo_usuario: "$tipo.nombre" } },
    { $project: { tipo: 0, password_hash: 0, tokenPush: 0 } }
  ]).toArray();

  return resultado[0] as IUsuarioConTipo ?? null;
}

export async function createUsuario_post(usuario: ICreateUsuarioInput): Promise<boolean> {
  try {
    const db = mongoConnector.getDb();

    const tipoUsuarioDoc = await db
      .collection("tipos_usuario")
      .findOne({ nombre: usuario.tipo_usuario });

    if (!tipoUsuarioDoc) {
      throw new Error(`Tipo de usuario "${usuario.tipo_usuario}" no existe`);
    }

    const { tipo_usuario, ...resto } = usuario;

    const doc: IUsuario = {
      ...resto,
      tipo_usuario_id: tipoUsuarioDoc._id,
      fecha_registro: new Date(),
    };

    const response = await db.collection<IUsuario>(COLLECTION).insertOne(doc);
    return response.acknowledged;
  } catch (error: any) {
    console.error("Error al crear usuario:", error.message);
    throw error;
  }
}

export async function updateUsuario_put(id: string, usuario: Partial<IUsuario>): Promise<boolean> {
  const db = mongoConnector.getDb();

  const cambios: any = Object.fromEntries(
    Object.entries(usuario).filter(([, v]) => v !== undefined)
  );

  if (cambios.tipo_usuario_id) {
    cambios.tipo_usuario_id = new ObjectId(cambios.tipo_usuario_id);
  }

  const response = await db.collection<IUsuario>(COLLECTION).updateOne(
    { _id: new ObjectId(id) },
    { $set: cambios }
  );

  return response.matchedCount > 0;
}


export async function deleteUsuario_delete(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) {
    throw new Error("Identificador inválido");
  }

  const db = mongoConnector.getDb();
  const usuarioId = new ObjectId(id);
  const usuario = await db.collection<IUsuario>(COLLECTION).findOne({ _id: usuarioId });

  if (!usuario) return false;

  // Servicios del usuario, con imágenes, reseñas y favoritos de cada uno
  await deleteServiciosDeUsuario_delete(id);

  // Reseñas y favoritos que escribió como viajero
  await db.collection("resenas").deleteMany({
    $or: [{ usuario_id: usuarioId }, { usuario_id: id }],
  });
  await db.collection("favoritos").deleteMany({
    $or: [{ usuario_id: usuarioId }, { usuario_id: id }],
  });

  const response = await db.collection<IUsuario>(COLLECTION).deleteOne({ _id: usuarioId });

  if (response.deletedCount > 0 && usuario.foto_perfil_public_id) {
    await borrarImagen(usuario.foto_perfil_public_id);
  }

  return response.deletedCount > 0;
}

export async function setFotoPerfil_put(
  id: string,
  foto: { url: string; public_id: string } | null,
): Promise<boolean> {
  const db = mongoConnector.getDb();

  const update: UpdateFilter<IUsuario> = foto
    ? { $set: { foto_perfil: foto.url, foto_perfil_public_id: foto.public_id } }
    : { $unset: { foto_perfil: "", foto_perfil_public_id: "" } };

  const r = await db
    .collection<IUsuario>(COLLECTION)
    .updateOne({ _id: new ObjectId(id) }, update);

  return r.matchedCount > 0;
}

export async function existeUsuario_get(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  const db = mongoConnector.getDb();
  const doc = await db
    .collection<IUsuario>(COLLECTION)
    .findOne({ _id: new ObjectId(id) }, { projection: { _id: 1 } });
  return doc !== null;
}

export type BusquedaTokenPush =
  | { existe: false }
  | { existe: true; token: string | null };

export async function getTokenPush_get(id: string): Promise<BusquedaTokenPush> {
  if (!ObjectId.isValid(id)) return { existe: false };

  const db = mongoConnector.getDb();
  const doc = await db.collection<IUsuario>(COLLECTION).findOne(
    { _id: new ObjectId(id) },
    { projection: { tokenPush: 1 } },
  );

  if (!doc) return { existe: false };

  const token = typeof doc.tokenPush === "string" && doc.tokenPush.length > 0 ? doc.tokenPush : null;
  return { existe: true, token };
}

/** Quita el token de otras cuentas para que un dispositivo no quede en dos usuarios. */
export async function liberarTokenPushDeOtros_put(token: string, exceptoUsuarioId: string): Promise<void> {
  if (!ObjectId.isValid(exceptoUsuarioId)) return;

  await asegurarIndiceTokenPush();
  const db = mongoConnector.getDb();
  await db.collection<IUsuario>(COLLECTION).updateMany(
    { tokenPush: token, _id: { $ne: new ObjectId(exceptoUsuarioId) } },
    { $unset: { tokenPush: "" } },
  );
}

export async function guardarTokenPush_put(id: string, token: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;

  await asegurarIndiceTokenPush();
  const db = mongoConnector.getDb();
  const response = await db.collection<IUsuario>(COLLECTION).updateOne(
    { _id: new ObjectId(id) },
    { $set: { tokenPush: token } },
  );
  return response.matchedCount > 0;
}

export async function eliminarTokenPush_put(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;

  const db = mongoConnector.getDb();
  const response = await db.collection<IUsuario>(COLLECTION).updateOne(
    { _id: new ObjectId(id) },
    { $unset: { tokenPush: "" } },
  );
  return response.matchedCount > 0;
}

/** Borra el token solo si sigue siendo el que Expo rechazó. */
export async function eliminarTokenPushSiCoincide_put(id: string, token: string): Promise<void> {
  if (!ObjectId.isValid(id)) return;

  const db = mongoConnector.getDb();
  await db.collection<IUsuario>(COLLECTION).updateOne(
    { _id: new ObjectId(id), tokenPush: token },
    { $unset: { tokenPush: "" } },
  );
}

export async function guardarUbicacion_put(id: string, latitud: number, longitud: number): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  if (
    !Number.isFinite(latitud) ||
    !Number.isFinite(longitud) ||
    Math.abs(latitud) > 90 ||
    Math.abs(longitud) > 180
  ) {
    return false;
  }

  const db = mongoConnector.getDb();
  const response = await db.collection<IUsuario>(COLLECTION).updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        ubicacion: { latitud, longitud, actualizada_en: new Date() },
      },
    },
  );
  return response.matchedCount > 0;
}

export async function eliminarUbicacion_put(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;

  const db = mongoConnector.getDb();
  const response = await db.collection<IUsuario>(COLLECTION).updateOne(
    { _id: new ObjectId(id) },
    { $unset: { ubicacion: "" } },
  );
  return response.matchedCount > 0;
}

async function idTipoUsuario(nombre: string): Promise<ObjectId | null> {
  const tipo = await mongoConnector.getDb().collection("tipos_usuario").findOne({
    nombre: { $regex: `^${nombre}$`, $options: "i" },
  });
  return tipo?._id instanceof ObjectId ? tipo._id : null;
}

export async function getNombreTipoUsuario_get(id: string): Promise<string | null> {
  if (!ObjectId.isValid(id)) return null;

  const db = mongoConnector.getDb();
  const usuario = await db.collection<IUsuario>(COLLECTION).findOne(
    { _id: new ObjectId(id) },
    { projection: { tipo_usuario_id: 1 } },
  );
  if (!usuario?.tipo_usuario_id) return null;

  const tipo = await db.collection("tipos_usuario").findOne(
    { _id: usuario.tipo_usuario_id },
    { projection: { nombre: 1 } },
  );
  return typeof tipo?.["nombre"] === "string" ? tipo["nombre"] : null;
}

export async function listarIdsPorTipo_get(nombreTipo: string): Promise<string[]> {
  const tipoId = await idTipoUsuario(nombreTipo);
  if (!tipoId) return [];

  const docs = await mongoConnector
    .getDb()
    .collection<IUsuario>(COLLECTION)
    .find({ tipo_usuario_id: tipoId }, { projection: { _id: 1 } })
    .toArray();

  return docs.flatMap((doc) => (doc._id ? [doc._id.toString()] : []));
}

export interface ViajeroUbicado {
  id: string;
  latitud: number;
  longitud: number;
  actualizadaEn: Date;
}

function comoNumero(valor: unknown): number | null {
  if (typeof valor === "number" && Number.isFinite(valor)) return valor;
  if (valor instanceof Object && "valueOf" in valor) {
    const n = Number(valor.valueOf());
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** Viajeros con una ubicación autorizada. No devuelve el token ni se expone por HTTP. */
export async function listarViajerosConUbicacion_get(): Promise<ViajeroUbicado[]> {
  const tipoId = await idTipoUsuario("registrado");
  if (!tipoId) return [];

  const docs = await mongoConnector
    .getDb()
    .collection<IUsuario>(COLLECTION)
    .find(
      {
        tipo_usuario_id: tipoId,
        "ubicacion.latitud": { $exists: true },
        "ubicacion.longitud": { $exists: true },
        "ubicacion.actualizada_en": { $exists: true },
      },
      { projection: { ubicacion: 1 } },
    )
    .toArray();

  return docs.flatMap((doc) => {
    if (!doc._id || !doc.ubicacion) return [];
    const latitud = comoNumero(doc.ubicacion.latitud);
    const longitud = comoNumero(doc.ubicacion.longitud);
    const actualizadaEn = doc.ubicacion.actualizada_en;
    if (latitud === null || longitud === null || !(actualizadaEn instanceof Date)) return [];
    return [{ id: doc._id.toString(), latitud, longitud, actualizadaEn }];
  });
}

/** Viajeros registrados con un ExpoPushToken válido. El token no sale de esta función. */
export async function listarViajerosConToken_get(): Promise<string[]> {
  const tipoId = await idTipoUsuario("registrado");
  if (!tipoId) return [];

  const docs = await mongoConnector
    .getDb()
    .collection<IUsuario>(COLLECTION)
    .find(
      { tipo_usuario_id: tipoId, tokenPush: { $type: "string" } },
      { projection: { tokenPush: 1 } },
    )
    .toArray();

  return docs.flatMap((doc) => {
    if (!doc._id || typeof doc.tokenPush !== "string" || !esTokenExpoValido(doc.tokenPush)) return [];
    return [doc._id.toString()];
  });
}