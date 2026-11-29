import {
  eliminarTokenPushSiCoincide_put,
  getTokenPush_get,
  type BusquedaTokenPush,
} from "../models/usuario.model.js";
import type { ResultadoGuardado, SolicitudNotificacion } from "../interfaces/notificacion.interface.js";
import { bandeja } from "./bandeja.service.js";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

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
  | { resultado: "aceptada"; ticketId?: string; persistida: true }
  | { resultado: "token_invalido"; persistida: true }
  | { resultado: "error_comunicacion"; persistida: boolean }
  | { resultado: "error_expo"; persistida: true }
  | { resultado: "error_persistencia"; persistida: false };

export interface DependenciasNotificacion {
  buscarToken: (usuarioId: string) => Promise<BusquedaTokenPush>;
  eliminarTokenInvalido: (usuarioId: string, token: string) => Promise<void>;
  guardarNotificacion: (doc: SolicitudNotificacion) => Promise<ResultadoGuardado>;
  fetchImpl: typeof fetch;
}

const dependenciasReales: DependenciasNotificacion = {
  buscarToken: getTokenPush_get,
  eliminarTokenInvalido: eliminarTokenPushSiCoincide_put,
  guardarNotificacion: (doc) => bandeja().guardar(doc),
  fetchImpl: globalThis.fetch,
};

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

interface TicketExpo {
  status?: string;
  id?: string;
  message?: string;
  details?: { error?: string };
}

function ticketDeRespuesta(cuerpo: unknown): TicketExpo | null {
  if (!cuerpo || typeof cuerpo !== "object") return null;
  const data = (cuerpo as { data?: unknown }).data;
  if (Array.isArray(data)) {
    const primero = data[0];
    return primero && typeof primero === "object" ? (primero as TicketExpo) : null;
  }
  if (data && typeof data === "object") return data as TicketExpo;
  return null;
}

/**
 * Persiste la notificación y después intenta el envío con Expo Push API.
 * No lanza: un fallo de Expo no debe deshacer la operación de negocio.
 * `aceptada` significa que Expo recibió el mensaje, no que el dispositivo lo mostró.
 * El documento queda guardado aunque Expo falle, para el centro de notificaciones.
 */
export async function enviarNotificacion(
  solicitud: SolicitudNotificacion,
  deps: DependenciasNotificacion = dependenciasReales,
): Promise<ResultadoNotificacion> {
  if (!solicitud.titulo.trim() || !solicitud.mensaje.trim() || !solicitud.destinatarioId) {
    return { resultado: "error_persistencia", persistida: false };
  }

  const limpia: SolicitudNotificacion = {
    destinatarioId: solicitud.destinatarioId,
    tipoDestinatario: solicitud.tipoDestinatario,
    tipo: solicitud.tipo,
    titulo: solicitud.titulo,
    mensaje: solicitud.mensaje,
    datos: { ...datosSeguros(solicitud.datos), tipo: solicitud.tipo },
    ...(solicitud.claveIdempotencia ? { claveIdempotencia: solicitud.claveIdempotencia } : {}),
  };

  let busqueda: BusquedaTokenPush;
  try {
    busqueda = await deps.buscarToken(solicitud.destinatarioId);
  } catch (error) {
    console.error("No se pudo consultar el token push:", textoError(error));
    return { resultado: "error_comunicacion", persistida: false };
  }

  if (!busqueda.existe) {
    return { resultado: "omitida", motivo: "usuario_inexistente", persistida: false };
  }

  let guardado: ResultadoGuardado;
  try {
    guardado = await deps.guardarNotificacion(limpia);
  } catch (error) {
    console.error("No se pudo guardar la notificación:", textoError(error));
    return { resultado: "error_persistencia", persistida: false };
  }

  if (guardado === "duplicada") {
    return { resultado: "omitida", motivo: "duplicada", persistida: false };
  }
  if (guardado === "error") {
    return { resultado: "error_persistencia", persistida: false };
  }

  if (!busqueda.token) {
    return { resultado: "omitida", motivo: "sin_token", persistida: true };
  }

  const token = busqueda.token;
  const payload: Record<string, unknown> = {
    to: token,
    title: limpia.titulo,
    body: limpia.mensaje,
    sound: "default",
    data: limpia.datos,
  };

  const cabeceras: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  const accessToken = process.env["EXPO_ACCESS_TOKEN"];
  if (accessToken) cabeceras["Authorization"] = `Bearer ${accessToken}`;

  try {
    const respuesta = await deps.fetchImpl(EXPO_PUSH_URL, {
      method: "POST",
      headers: cabeceras,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });

    if (!respuesta.ok) {
      console.error("Expo rechazó la petición HTTP:", respuesta.status);
      return { resultado: "error_comunicacion", persistida: true };
    }

    const cuerpo: unknown = await respuesta.json();
    const ticket = ticketDeRespuesta(cuerpo);

    if (ticket?.status === "ok") {
      if (typeof ticket.id === "string") {
        return { resultado: "aceptada", ticketId: ticket.id, persistida: true };
      }
      return { resultado: "aceptada", persistida: true };
    }

    if (ticket?.details?.error === "DeviceNotRegistered") {
      try {
        await deps.eliminarTokenInvalido(solicitud.destinatarioId, token);
      } catch (error) {
        console.error("No se pudo retirar el token inválido:", textoError(error));
      }
      return { resultado: "token_invalido", persistida: true };
    }

    console.error("Expo no aceptó la notificación:", ticket?.message ?? "sin detalle");
    return { resultado: "error_expo", persistida: true };
  } catch (error) {
    console.error("Error de comunicación con Expo:", textoError(error));
    return { resultado: "error_comunicacion", persistida: true };
  }
}
