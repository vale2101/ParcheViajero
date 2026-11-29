import { timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";
import { ObjectId } from "mongodb";
import { HttpStatusCode } from "../utils/httpStatus.js";
import { registrarTokenPush } from "../services/tokenPush.service.js";
import { bandeja } from "../services/bandeja.service.js";
import { ejecutarRecordatorioViernes } from "../services/recordatorio.service.js";

function enteroQuery(valor: unknown, defecto: number, maximo?: number): number {
  if (typeof valor !== "string") return defecto;
  const n = Number(valor);
  if (!Number.isInteger(n) || n < 1) return defecto;
  return maximo !== undefined ? Math.min(n, maximo) : n;
}

function secretoValido(recibido: string | undefined, esperado: string): boolean {
  if (!recibido) return false;
  const a = Buffer.from(recibido);
  const b = Buffer.from(esperado);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function registrarTokenPushHandler(req: Request, res: Response): Promise<Response> {
  try {
    if (!req.userId) {
      return res.status(HttpStatusCode.Unauthorized).json({ message: "No autenticado" });
    }

    const token = req.body.tokenPush as string | null;
    const resultado = await registrarTokenPush(req.userId, token);

    if (resultado === "no_encontrado") {
      return res.status(HttpStatusCode.NotFound).json({ message: "Usuario no encontrado" });
    }

    return res.status(HttpStatusCode.Ok).json({
      message:
        resultado === "eliminado"
          ? "Token de notificaciones eliminado"
          : "Token de notificaciones actualizado",
    });
  } catch (error) {
    console.error(
      "Error al registrar el token push:",
      error instanceof Error ? error.message : "error interno",
    );
    return res.status(HttpStatusCode.InternalServerError).json({
      message: "Error al registrar el token de notificaciones",
    });
  }
}

export async function listarNotificaciones(req: Request, res: Response): Promise<Response> {
  try {
    if (!req.userId) {
      return res.status(HttpStatusCode.Unauthorized).json({ message: "No autenticado" });
    }

    const pagina = enteroQuery(req.query["pagina"], 1);
    const limite = enteroQuery(req.query["limite"], 20, 50);
    const { data, total } = await bandeja().listar(req.userId, pagina, limite);

    return res.status(HttpStatusCode.Ok).json({ data, pagina, limite, total });
  } catch (error) {
    console.error(
      "Error al listar notificaciones:",
      error instanceof Error ? error.message : "error interno",
    );
    return res.status(HttpStatusCode.InternalServerError).json({
      message: "Error al obtener las notificaciones",
    });
  }
}

export async function contarNoLeidas(req: Request, res: Response): Promise<Response> {
  try {
    if (!req.userId) {
      return res.status(HttpStatusCode.Unauthorized).json({ message: "No autenticado" });
    }

    const total = await bandeja().contarNoLeidas(req.userId);
    return res.status(HttpStatusCode.Ok).json({ total });
  } catch (error) {
    console.error(
      "Error al contar notificaciones:",
      error instanceof Error ? error.message : "error interno",
    );
    return res.status(HttpStatusCode.InternalServerError).json({
      message: "Error al consultar las notificaciones",
    });
  }
}

export async function marcarNotificacionLeida(req: Request, res: Response): Promise<Response> {
  try {
    if (!req.userId) {
      return res.status(HttpStatusCode.Unauthorized).json({ message: "No autenticado" });
    }

    const { id } = req.params;
    if (!id || !ObjectId.isValid(id)) {
      return res.status(HttpStatusCode.BadRequest).json({ message: "Identificador inválido" });
    }

    const resultado = await bandeja().marcarLeida(req.userId, id);
    if (resultado === "no_encontrada") {
      return res.status(HttpStatusCode.NotFound).json({ message: "Notificación no encontrada" });
    }

    return res.status(HttpStatusCode.Ok).json({ message: "Notificación marcada como leída" });
  } catch (error) {
    console.error(
      "Error al marcar la notificación:",
      error instanceof Error ? error.message : "error interno",
    );
    return res.status(HttpStatusCode.InternalServerError).json({
      message: "Error al actualizar la notificación",
    });
  }
}

export async function marcarNotificacionesLeidas(req: Request, res: Response): Promise<Response> {
  try {
    if (!req.userId) {
      return res.status(HttpStatusCode.Unauthorized).json({ message: "No autenticado" });
    }

    const actualizadas = await bandeja().marcarTodas(req.userId);
    return res.status(HttpStatusCode.Ok).json({
      message: "Notificaciones marcadas como leídas",
      actualizadas,
    });
  } catch (error) {
    console.error(
      "Error al marcar las notificaciones:",
      error instanceof Error ? error.message : "error interno",
    );
    return res.status(HttpStatusCode.InternalServerError).json({
      message: "Error al actualizar las notificaciones",
    });
  }
}

/**
 * Lo invoca el cron de Render (o un programador externo) los viernes a las 14:00 UTC,
 * que son las 9:00 en America/Bogota. No usa la sesión del usuario.
 */
export async function recordatorioViernes(req: Request, res: Response): Promise<Response> {
  try {
    const secreto = process.env["CRON_SECRET"];
    if (!secreto) {
      return res.status(HttpStatusCode.ServiceUnavailable).json({
        message: "El recordatorio no está configurado",
      });
    }

    const recibido = req.header("x-cron-secret");
    if (!secretoValido(recibido, secreto)) {
      return res.status(HttpStatusCode.Unauthorized).json({ message: "No autorizado" });
    }

    const resumen = await ejecutarRecordatorioViernes();
    return res.status(HttpStatusCode.Ok).json({
      message: resumen.ejecutado ? "Recordatorio procesado" : "Fuera de la ventana del viernes 9:00 America/Bogota",
      ...resumen,
    });
  } catch (error) {
    console.error(
      "Error al ejecutar el recordatorio:",
      error instanceof Error ? error.message : "error interno",
    );
    return res.status(HttpStatusCode.InternalServerError).json({
      message: "Error al ejecutar el recordatorio",
    });
  }
}
