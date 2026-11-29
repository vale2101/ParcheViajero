import type { Request, Response } from "express";
import { HttpStatusCode } from "../utils/httpStatus.js";
import {
  aceptarSolicitud_put,
  cancelarSolicitud_put,
  createSolicitud_post,
  rechazarSolicitud_put,
  type ResultadoTransicionSolicitud,
} from "../models/solicitud.model.js";
import type { ISolicitud } from "../interfaces/solicitud.interface.js";

type AccionSolicitud = "aceptar" | "rechazar" | "cancelar";

function idSolicitud(solicitud: ISolicitud): string {
  return solicitud._id?.toString() ?? "";
}

function responderTransicion(
  res: Response,
  resultado: ResultadoTransicionSolicitud,
  mensajeOk: string,
): Response {
  if (resultado.resultado === "no_encontrada") {
    return res.status(HttpStatusCode.NotFound).json({ message: "Solicitud no encontrada" });
  }
  if (resultado.resultado === "prohibido") {
    return res.status(HttpStatusCode.Forbidden).json({
      message: "No puedes modificar esta solicitud",
    });
  }
  if (resultado.resultado === "sin_cambio") {
    return res.status(HttpStatusCode.Conflict).json({
      message: "La solicitud ya se encuentra en este estado",
    });
  }
  if (resultado.resultado === "estado_invalido") {
    return res.status(HttpStatusCode.Conflict).json({
      message: "La solicitud no admite este cambio de estado",
    });
  }

  return res.status(HttpStatusCode.Ok).json({
    message: mensajeOk,
    data: { _id: idSolicitud(resultado.solicitud), estado: resultado.solicitud.estado },
  });
}

export async function createSolicitud(req: Request, res: Response): Promise<Response> {
  try {
    if (!req.userId) {
      return res.status(HttpStatusCode.Unauthorized).json({ message: "No autenticado" });
    }

    const resultado = await createSolicitud_post(req.userId, req.body.servicio_id as string);

    if (resultado.resultado === "usuario_inexistente") {
      return res.status(HttpStatusCode.NotFound).json({ message: "Usuario no encontrado" });
    }
    if (resultado.resultado === "no_es_viajero") {
      return res.status(HttpStatusCode.Forbidden).json({
        message: "Solo un viajero puede solicitar un servicio",
      });
    }
    if (resultado.resultado === "servicio_no_encontrado") {
      return res.status(HttpStatusCode.NotFound).json({ message: "Servicio no encontrado" });
    }
    if (resultado.resultado === "servicio_no_disponible") {
      return res.status(HttpStatusCode.BadRequest).json({
        message: "El servicio no está disponible para solicitudes",
      });
    }
    if (resultado.resultado === "propio_servicio") {
      return res.status(HttpStatusCode.Forbidden).json({
        message: "No puedes solicitar tu propio servicio",
      });
    }
    if (resultado.resultado === "ya_pendiente") {
      return res.status(HttpStatusCode.Conflict).json({
        message: "Ya tienes una solicitud pendiente para este servicio",
      });
    }

    return res.status(HttpStatusCode.Ok).json({
      message: "Solicitud creada",
      data: { _id: idSolicitud(resultado.solicitud), estado: "pendiente" },
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    const message = error instanceof Error ? error.message : "Error al crear la solicitud";
    if (message.includes("inválido")) {
      return res.status(HttpStatusCode.BadRequest).json({ message });
    }
    return res.status(HttpStatusCode.InternalServerError).json({
      message: "Error al crear la solicitud",
    });
  }
}

export async function aceptarSolicitud(req: Request, res: Response): Promise<Response> {
  return decidir(req, res, "aceptar", "Solicitud aceptada", aceptarSolicitud_put);
}

export async function rechazarSolicitud(req: Request, res: Response): Promise<Response> {
  return decidir(req, res, "rechazar", "Solicitud rechazada", rechazarSolicitud_put);
}

export async function cancelarSolicitud(req: Request, res: Response): Promise<Response> {
  return decidir(req, res, "cancelar", "Solicitud cancelada", cancelarSolicitud_put);
}

async function decidir(
  req: Request,
  res: Response,
  accion: AccionSolicitud,
  mensajeOk: string,
  operacion: (id: string, actorId: string) => Promise<ResultadoTransicionSolicitud>,
): Promise<Response> {
  try {
    if (!req.userId) {
      return res.status(HttpStatusCode.Unauthorized).json({ message: "No autenticado" });
    }

    const { id } = req.params;
    if (!id) {
      return res.status(HttpStatusCode.BadRequest).json({ message: "Falta el parámetro id" });
    }

    const resultado = await operacion(id, req.userId);
    return responderTransicion(res, resultado, mensajeOk);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    const message = error instanceof Error ? error.message : "Error al actualizar la solicitud";
    if (message.includes("inválido")) {
      return res.status(HttpStatusCode.BadRequest).json({ message });
    }
    return res.status(HttpStatusCode.InternalServerError).json({
      message: "Error al actualizar la solicitud",
    });
  }
}
