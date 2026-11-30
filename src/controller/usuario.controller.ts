import type { Request, Response } from "express";
import { ObjectId } from "mongodb";
import { HttpStatusCode } from "../utils/httpStatus.js";
import {
  getUsuarios_get,
  getUsuarioById_get,
  getUsuarioByEmail_get,
  getUsuarioConTipoById_get,
  createUsuario_post,
  updateUsuario_put,
  deleteUsuario_delete,
  setFotoPerfil_put
} from "../models/usuario.model.js";
import type { ICreateUsuarioInput, IUsuario } from "../interfaces/usuario.interface.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { subirImagen, borrarImagen } from "../utils/cloudinary.js";
import { actualizarUbicacionUsuario } from "../services/ubicacion.service.js";
import { registrarTokenPush } from "../services/tokenPush.service.js";

const secretKey: string = process.env.JWT_SECRET ?? "";

if (!secretKey) {
  throw new Error("La variable JWT_SECRET no esta configurada");
}

// 🔹 LOGIN
export async function loginUsuario(req: Request, res: Response): Promise<Response> {
  try {
    const { email, contrasena } = req.body;

    const usuario = await getUsuarioByEmail_get(email);

    if (!usuario) {
      return res.status(HttpStatusCode.Unauthorized).json({ message: "Usuario no encontrado" });
    }

    const validPassword = await bcrypt.compare(contrasena, usuario.password_hash);

    if (!validPassword) {
      return res.status(HttpStatusCode.Unauthorized).json({ message: "Contraseña incorrecta" });
    }

    const usuarioConTipo = await getUsuarioConTipoById_get(usuario._id!.toString());

    const token = jwt.sign(
      {
        userId: usuario._id,
        tipo_usuario: usuarioConTipo?.tipo_usuario,
      },
      secretKey,
      { expiresIn: "1h" }
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 3600000,
      path: "/",
    });

    return res.status(HttpStatusCode.Ok).json({
      message: "Login exitoso",
      tipo_usuario: usuarioConTipo?.tipo_usuario,
      token,
    });
  } catch (error) {
    console.error(error);
    return res.status(HttpStatusCode.InternalServerError).json({ message: "Error en el servidor" });
  }
}

// 🔹 GET all
export async function getUsuarios(req: Request, res: Response): Promise<Response> {
  try {
    const usuarios = await getUsuarios_get();
    return res.status(HttpStatusCode.Ok).json({ data: usuarios });
  } catch (error) {
    return res.status(HttpStatusCode.InternalServerError).json({ message: "Error al obtener usuarios" });
  }
}

// 🔹 GET /me

export async function getCurrentUsuario(
  req: Request,
  res: Response,
): Promise<Response> {
  try {
    const token =
      req.headers.authorization?.replace(/^Bearer\s+/i, '') ||
      req.cookies?.token;

    if (!token) {
      return res.status(HttpStatusCode.Unauthorized).json({
        message: 'No autenticado',
      });
    }

    const decoded = jwt.verify(token, secretKey) as jwt.JwtPayload;

    if (typeof decoded.userId !== 'string' && typeof decoded.userId !== 'object') {
      return res.status(HttpStatusCode.Unauthorized).json({
        message: 'Token invalido',
      });
    }

    const usuario = await getUsuarioConTipoById_get(
      String(decoded.userId),
    );

    if (!usuario) {
      return res.status(HttpStatusCode.NotFound).json({
        message: 'Usuario no encontrado',
      });
    }

    return res.status(HttpStatusCode.Ok).json({
      data: usuario,
    });
  } catch (error) {
    if (
      error instanceof jwt.TokenExpiredError ||
      error instanceof jwt.JsonWebTokenError
    ) {
      return res.status(HttpStatusCode.Unauthorized).json({
        message: 'Sesion invalida o expirada',
      });
    }

    console.error(error);

    return res.status(HttpStatusCode.InternalServerError).json({
      message: 'Error al verificar sesion',
    });
  }
}


// 🔹 GET by ID
export async function getUsuarioById(req: Request, res: Response): Promise<Response> {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(HttpStatusCode.BadRequest).json({ message: "Falta el parámetro id" });
    }

    const usuario = await getUsuarioById_get(id);

    if (!usuario) {
      return res.status(HttpStatusCode.NotFound).json({ message: "Usuario no encontrado" });
    }

    return res.status(HttpStatusCode.Ok).json({ data: usuario });
  } catch (error) {
    return res.status(HttpStatusCode.InternalServerError).json({ message: "Error en el servidor" });
  }
}

// 🔹 POST create
export async function createUsuario(req: Request, res: Response): Promise<Response> {
  try {
    const { nombre, email, contrasena, tipo_usuario, telefono } = req.body;

    if (!nombre || !email || !contrasena || !tipo_usuario) {
      return res.status(HttpStatusCode.BadRequest).json({ message: "Faltan campos requeridos" });
    }

    const password_hash = bcrypt.hashSync(contrasena, 10);

    const success = await createUsuario_post({
      nombre,
      email,
      password_hash,
      tipo_usuario,
      telefono,
    } satisfies ICreateUsuarioInput);

    if (!success) {
      return res.status(HttpStatusCode.BadRequest).json({ message: "No se pudo crear el usuario" });
    }

    return res.status(HttpStatusCode.Ok).json({ message: "Usuario creado correctamente" });
  } catch (error: any) {
    console.error(error);

    if (error.message?.includes("no existe")) {
      return res.status(HttpStatusCode.BadRequest).json({ message: error.message });
    }

    if (error.code === 11000) {
      return res.status(HttpStatusCode.BadRequest).json({ message: "Ese correo ya está registrado" });
    }

    return res.status(HttpStatusCode.InternalServerError).json({ message: "Error en el servidor" });
  }
}

// 🔹 PUT update
export async function updateUsuario(req: Request, res: Response): Promise<Response> {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(HttpStatusCode.BadRequest).json({ message: "Falta el parámetro id" });
    }

    // Un usuario solo puede modificar su propia cuenta (la identidad sale del token)
    if (req.userId !== id) {
      return res
        .status(HttpStatusCode.Forbidden)
        .json({ message: "No puedes modificar los datos de otro usuario" });
    }

    // Solo se toman los campos permitidos: nunca tipo_usuario_id ni campos de rol
    const { nombre, email, contrasena, telefono } = req.body;

    const cambios: Partial<IUsuario> = {
      ...(nombre !== undefined && { nombre }),
      ...(email !== undefined && { email }),
      ...(telefono !== undefined && { telefono }),
      ...(contrasena && { password_hash: bcrypt.hashSync(contrasena, 10) }),
    };

    const success = await updateUsuario_put(id, cambios);

    if (!success) {
      return res.status(HttpStatusCode.BadRequest).json({ message: "No se pudo actualizar el usuario" });
    }

    return res.status(HttpStatusCode.Ok).json({ message: "Usuario actualizado correctamente" });
  } catch (error: any) {
    console.error(error);

    if (error.code === 11000) {
      return res.status(HttpStatusCode.BadRequest).json({ message: "Ese correo ya está registrado" });
    }

    return res.status(HttpStatusCode.InternalServerError).json({ message: "Error en el servidor" });
  }
}
// 🔹 DELETE
export async function deleteUsuario(req: Request, res: Response): Promise<Response> {
  try {
    const { id } = req.params;

    if (!id || !ObjectId.isValid(id)) {
      return res.status(HttpStatusCode.BadRequest).json({ message: "Identificador de usuario inválido" });
    }

    const esAdmin = req.tipoUsuario?.toLowerCase() === "admin";
    const esPropio = req.userId === id;

    if (!esPropio && !esAdmin) {
      return res
        .status(HttpStatusCode.Forbidden)
        .json({ message: "No puedes eliminar la cuenta de otro usuario" });
    }

    const usuario = await getUsuarioConTipoById_get(id);

    if (!usuario) {
      return res.status(HttpStatusCode.NotFound).json({ message: "Usuario no encontrado" });
    }

    // Un admin solo puede borrar su propia cuenta de administrador, no la de otro admin
    if (usuario.tipo_usuario?.toLowerCase() === "admin" && !esPropio) {
      return res
        .status(HttpStatusCode.Forbidden)
        .json({ message: "No puedes eliminar otra cuenta de administrador" });
    }

    const success = await deleteUsuario_delete(id);

    if (!success) {
      return res.status(HttpStatusCode.NotFound).json({ message: "Usuario no encontrado" });
    }

    return res.status(HttpStatusCode.Ok).json({ message: "Usuario eliminado correctamente" });
  } catch (error) {
    console.error(error);
    return res.status(HttpStatusCode.InternalServerError).json({ message: "Error en el servidor" });
  }
}

// 🔹 LOGOUT
export async function actualizarUbicacion(req: Request, res: Response): Promise<Response> {
  try {
    if (!req.userId) {
      return res.status(HttpStatusCode.Unauthorized).json({ message: "No autenticado" });
    }

    const { latitud, longitud } = req.body as {
      latitud: number | null;
      longitud: number | null;
    };

    let coords: { latitud: number; longitud: number } | null;
    if (latitud === null && longitud === null) {
      coords = null;
    } else if (typeof latitud === "number" && typeof longitud === "number") {
      coords = { latitud, longitud };
    } else {
      return res.status(HttpStatusCode.BadRequest).json({
        message: "Debes enviar ambas coordenadas o ninguna para revocar el permiso",
      });
    }

    const resultado = await actualizarUbicacionUsuario(req.userId, coords);
    if (resultado === "no_encontrado") {
      return res.status(HttpStatusCode.NotFound).json({ message: "Usuario no encontrado" });
    }

    return res.status(HttpStatusCode.Ok).json({
      message: resultado === "eliminada" ? "Ubicación eliminada" : "Ubicación actualizada",
    });
  } catch (error) {
    console.error(
      "Error al actualizar la ubicación:",
      error instanceof Error ? error.message : "error interno",
    );
    const message = error instanceof Error ? error.message : "Error al actualizar la ubicación";
    if (message.includes("coordenadas")) {
      return res.status(HttpStatusCode.BadRequest).json({ message });
    }
    return res.status(HttpStatusCode.InternalServerError).json({
      message: "Error al actualizar la ubicación",
    });
  }
}

function userIdDeSesion(req: Request): string | null {
  if (req.userId) return req.userId;
  const crudo = req.cookies?.token ?? req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!crudo) return null;
  try {
    const decoded = jwt.verify(crudo, secretKey);
    if (typeof decoded === "string" || typeof decoded.userId !== "string") return null;
    return decoded.userId;
  } catch {
    return null;
  }
}

export async function logoutUsuario(req: Request, res: Response): Promise<Response> {
  try {
    const userId = userIdDeSesion(req);
    if (userId) {
      await registrarTokenPush(userId, null);
    }

    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      path: "/",
    });

    return res.status(HttpStatusCode.Ok).json({ message: "Logout exitoso" });
  } catch (error) {
    console.error(
      "Error al cerrar sesión:",
      error instanceof Error ? error.message : "error interno",
    );
    return res.status(HttpStatusCode.InternalServerError).json({ message: "Error al cerrar sesión" });
  }
}
// 🔹 PUT foto de perfil
export async function updateFotoPerfil(req: Request, res: Response): Promise<Response> {
  try {
    const { id } = req.params;

    if (!id || req.userId !== id) {
      return res
        .status(HttpStatusCode.Forbidden)
        .json({ message: "No puedes modificar la foto de otro usuario" });
    }
    if (!req.file) {
      return res
        .status(HttpStatusCode.BadRequest)
        .json({ message: "Falta la imagen (campo 'foto')" });
    }

    const anterior = await getUsuarioById_get(id);
    const subida = await subirImagen(req.file.buffer, "usuarios");

    try {
      await setFotoPerfil_put(id, subida);
    } catch (e) {
      await borrarImagen(subida.public_id); // evita huérfanos si falla la BD
      throw e;
    }

    if (anterior?.foto_perfil_public_id) {
      await borrarImagen(anterior.foto_perfil_public_id);
    }

    return res
      .status(HttpStatusCode.Ok)
      .json({ message: "Foto actualizada", foto_perfil: subida.url });
  } catch (error) {
    console.error(error);
    return res
      .status(HttpStatusCode.InternalServerError)
      .json({ message: "Error al subir la foto" });
  }
}

// 🔹 DELETE foto de perfil
export async function deleteFotoPerfil(req: Request, res: Response): Promise<Response> {
  try {
    const { id } = req.params;

    if (!id || req.userId !== id) {
      return res
        .status(HttpStatusCode.Forbidden)
        .json({ message: "No puedes modificar la foto de otro usuario" });
    }

    const anterior = await getUsuarioById_get(id);
    await setFotoPerfil_put(id, null);

    if (anterior?.foto_perfil_public_id) {
      await borrarImagen(anterior.foto_perfil_public_id);
    }

    return res.status(HttpStatusCode.Ok).json({ message: "Foto eliminada" });
  } catch (error) {
    console.error(error);
    return res
      .status(HttpStatusCode.InternalServerError)
      .json({ message: "Error al eliminar la foto" });
  }
}