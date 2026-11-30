export const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
export const EXPO_RECEIPTS_URL = "https://exp.host/--/api/v2/push/getReceipts";
export const CANAL_ANDROID = "default";
export const MAX_INTENTOS = 5;
export const ESPERA_RECIBO_MS = 15 * 60 * 1000;
export const INTERVALO_CONSULTA_RECIBO_MS = 15 * 60 * 1000;
export const RETENCION_RECIBO_MS = 24 * 60 * 60 * 1000;
export const BLOQUEO_RECLAMO_MS = 2 * 60 * 1000;
export const INTERVALO_ENVIO_MS = 10 * 1000;
export const LOTE_ENVIOS = 20;
export const LOTE_RECIBOS = 100;

export type CodigoExpo =
  | "DeviceNotRegistered"
  | "InvalidCredentials"
  | "MessageTooBig"
  | "MessageRateExceeded"
  | "http"
  | "conexion"
  | "malformada"
  | "desconocido";

export type ClasificacionExpo =
  | { aceptada: true; ticketId: string | null }
  | { aceptada: false; codigo: CodigoExpo; permanente: boolean };

const CODIGOS_TICKET = new Set<CodigoExpo>([
  "DeviceNotRegistered",
  "InvalidCredentials",
  "MessageTooBig",
  "MessageRateExceeded",
]);

const PASOS_REINTENTO_MS = [30_000, 120_000, 480_000, 1_920_000];

export function esperaReintentoMs(intento: number): number {
  const indice = Math.min(Math.max(intento, 1), PASOS_REINTENTO_MS.length) - 1;
  return PASOS_REINTENTO_MS[indice] ?? PASOS_REINTENTO_MS[PASOS_REINTENTO_MS.length - 1] ?? 1_920_000;
}

export function puedeReclamarse(
  trabajo: {
    estado: string;
    reintentable: boolean;
    intentos: number;
    proximoIntentoMs: number;
    reclamadoEnMs: number | null;
  },
  ahoraMs: number,
): boolean {
  if (trabajo.estado !== "pendiente" && trabajo.estado !== "error") return false;
  if (!trabajo.reintentable) return false;
  if (trabajo.intentos >= MAX_INTENTOS) return false;
  if (trabajo.proximoIntentoMs > ahoraMs) return false;
  if (trabajo.reclamadoEnMs !== null && ahoraMs - trabajo.reclamadoEnMs < BLOQUEO_RECLAMO_MS) return false;
  return true;
}

export function construirPayload(
  token: string,
  titulo: string,
  mensaje: string,
  datos: Record<string, string>,
): Record<string, unknown> {
  return {
    to: token,
    title: titulo,
    body: mensaje,
    data: datos,
    sound: "default",
    channelId: CANAL_ANDROID,
    priority: "high",
  };
}

export function cabecerasExpo(): Record<string, string> {
  const cabeceras: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  const accessToken = process.env["EXPO_ACCESS_TOKEN"];
  if (accessToken) cabeceras["Authorization"] = `Bearer ${accessToken}`;
  return cabeceras;
}

interface TicketExpo {
  status?: string;
  id?: string;
  message?: string;
  details?: { error?: string };
}

function esTicket(valor: unknown): valor is TicketExpo {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return false;
  const status = (valor as { status?: unknown }).status;
  return status === "ok" || status === "error";
}

function primerTicket(cuerpo: unknown): TicketExpo | null {
  if (!cuerpo || typeof cuerpo !== "object") return null;
  const data = (cuerpo as { data?: unknown }).data;
  if (Array.isArray(data)) {
    const primero = data[0];
    return esTicket(primero) ? primero : null;
  }
  return esTicket(data) ? data : null;
}

function codigoConocido(valor: string): CodigoExpo | null {
  return CODIGOS_TICKET.has(valor as CodigoExpo) ? (valor as CodigoExpo) : null;
}

function clasificarCodigo(codigo: CodigoExpo): ClasificacionExpo {
  const permanente =
    codigo === "DeviceNotRegistered" || codigo === "InvalidCredentials" || codigo === "MessageTooBig";
  return { aceptada: false, codigo, permanente };
}

function codigoDeTicket(ticket: TicketExpo): CodigoExpo {
  const detalle = ticket.details?.error;
  if (typeof detalle === "string") {
    return codigoConocido(detalle) ?? "desconocido";
  }
  return "desconocido";
}

export function clasificarRespuestaEnvio(status: number, cuerpo: unknown): ClasificacionExpo {
  if (status === 401 || status === 403) return clasificarCodigo("InvalidCredentials");
  if (status === 429) return clasificarCodigo("MessageRateExceeded");
  if (status < 200 || status >= 300) return clasificarCodigo("http");

  const ticket = primerTicket(cuerpo);
  if (!ticket) return clasificarCodigo("malformada");
  if (ticket.status === "ok") {
    return { aceptada: true, ticketId: typeof ticket.id === "string" && ticket.id.length > 0 ? ticket.id : null };
  }
  return clasificarCodigo(codigoDeTicket(ticket));
}

export function clasificarRecibo(entrada: unknown): ClasificacionExpo | { pendiente: true } {
  if (entrada === undefined || entrada === null) return { pendiente: true };
  if (!esTicket(entrada)) return clasificarCodigo("malformada");
  if (entrada.status === "ok") return { aceptada: true, ticketId: null };
  return clasificarCodigo(codigoDeTicket(entrada));
}

export function mapaRecibos(cuerpo: unknown): Record<string, unknown> | null {
  if (!cuerpo || typeof cuerpo !== "object") return null;
  const data = (cuerpo as { data?: unknown }).data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  return data as Record<string, unknown>;
}
