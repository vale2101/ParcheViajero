import type { SolicitudNotificacion } from "../interfaces/notificacion.interface.js";
import { listarViajerosConToken_get } from "../models/usuario.model.js";
import { esTokenExpoValido } from "../utils/expoToken.js";
import { enviarNotificacion, type ResultadoNotificacion } from "./notificacion.service.js";

const MENSAJES = [
  {
    titulo: "¡Llegó el viernes!",
    mensaje: "¿Ya tienes parche para este fin de semana? Explora nuevos lugares y experiencias.",
  },
  {
    titulo: "¡Llegó el viernes!",
    mensaje: "El fin de semana está aquí. Descubre un lugar nuevo para tu próximo parche.",
  },
  {
    titulo: "¡Feliz viernes!",
    mensaje: "¿Ya tienes parche para este fin de semana? Hay experiencias esperándote.",
  },
] as const;

export interface FechaBogota {
  fecha: string;
  weekday: string;
  hour: number;
}

/** Calendario de Colombia, independiente de la zona horaria del servidor. */
export function fechaEnBogota(fecha: Date): FechaBogota {
  const formato = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Bogota",
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  });
  const partes = Object.fromEntries(formato.formatToParts(fecha).map((parte) => [parte.type, parte.value]));
  let hour = Number(partes["hour"]);
  if (hour === 24) hour = 0;

  return {
    fecha: `${partes["year"]}-${partes["month"]}-${partes["day"]}`,
    weekday: partes["weekday"] ?? "",
    hour: Number.isFinite(hour) ? hour : -1,
  };
}

/**
 * Ventana de envío: viernes entre las 9:00 y las 9:59 de America/Bogota.
 * Cubre el arranque en frío de Render si el cron dispara a las 9:00.
 */
export function esVentanaRecordatorio(fecha: Date): boolean {
  const local = fechaEnBogota(fecha);
  return local.weekday === "Fri" && local.hour === 9;
}

export function esElegibleRecordatorio(usuario: { tipo: string; token: string | null }): boolean {
  if (usuario.tipo.toLowerCase() !== "registrado") return false;
  if (!usuario.token) return false;
  return esTokenExpoValido(usuario.token);
}

function variacion(usuarioId: string, fecha: string): (typeof MENSAJES)[number] {
  let hash = 0;
  const semilla = `${usuarioId}|${fecha}`;
  for (let i = 0; i < semilla.length; i += 1) {
    hash = (hash + semilla.charCodeAt(i)) % MENSAJES.length;
  }
  return MENSAJES[hash] ?? MENSAJES[0];
}

export interface ResumenRecordatorio {
  ejecutado: boolean;
  motivo?: "fuera_de_horario";
  aceptadas: number;
  omitidas: number;
  fallidas: number;
}

interface EjecucionConfigurable {
  ahora: () => Date;
  listarViajeros: () => Promise<string[]>;
  enviar: (solicitud: SolicitudNotificacion) => Promise<ResultadoNotificacion>;
}

const ejecucionReal = (): EjecucionConfigurable => ({
  ahora: () => new Date(),
  listarViajeros: listarViajerosConToken_get,
  enviar: (solicitud) => enviarNotificacion(solicitud),
});

let ejecucionOverride: Partial<EjecucionConfigurable> = {};

export function configurarEjecucionRecordatorio(parcial: Partial<EjecucionConfigurable>): void {
  ejecucionOverride = parcial;
}

export function restaurarEjecucionRecordatorio(): void {
  ejecucionOverride = {};
}

function textoError(error: unknown): string {
  return error instanceof Error ? error.message : "error desconocido";
}

/**
 * Recordatorio semanal. La hora la decide el cron externo;
 * esta función vuelve a comprobar que, en Colombia, sea viernes a las 9.
 * La clave usuario + fecha local impide un segundo envío el mismo viernes.
 */
export async function ejecutarRecordatorioViernes(): Promise<ResumenRecordatorio> {
  const deps: EjecucionConfigurable = { ...ejecucionReal(), ...ejecucionOverride };
  const ahora = deps.ahora();

  if (!esVentanaRecordatorio(ahora)) {
    return { ejecutado: false, motivo: "fuera_de_horario", aceptadas: 0, omitidas: 0, fallidas: 0 };
  }

  const fecha = fechaEnBogota(ahora).fecha;
  let viajeros: string[] = [];
  try {
    viajeros = await deps.listarViajeros();
  } catch (error) {
    console.error("No se pudieron listar los viajeros del recordatorio:", textoError(error));
    return { ejecutado: true, aceptadas: 0, omitidas: 0, fallidas: 0 };
  }

  let aceptadas = 0;
  let omitidas = 0;
  let fallidas = 0;

  for (const viajeroId of viajeros) {
    const mensaje = variacion(viajeroId, fecha);
    try {
      const resultado = await deps.enviar({
        destinatarioId: viajeroId,
        tipoDestinatario: "registrado",
        tipo: "RECORDATORIO_VIERNES",
        titulo: mensaje.titulo,
        mensaje: mensaje.mensaje,
        datos: { tipo: "RECORDATORIO_VIERNES" },
        claveIdempotencia: `${viajeroId}|RECORDATORIO_VIERNES|${fecha}`,
      });
      if (resultado.resultado === "aceptada") aceptadas += 1;
      else if (resultado.resultado === "omitida") omitidas += 1;
      else fallidas += 1;
    } catch (error) {
      fallidas += 1;
      console.error("Fallo el recordatorio de un viajero:", textoError(error));
    }
  }

  return { ejecutado: true, aceptadas, omitidas, fallidas };
}
