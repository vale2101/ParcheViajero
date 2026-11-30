import type { EstadoAprobacion } from "../interfaces/servicio.interface.js";
import type { SolicitudNotificacion } from "../interfaces/notificacion.interface.js";
import { getPropietarioServicio_get } from "../models/servicio.model.js";
import {
  getNombreTipoUsuario_get,
  listarIdsPorTipo_get,
  listarViajerosConUbicacion_get,
  type ViajeroUbicado,
} from "../models/usuario.model.js";
import { RADIO_NOTIFICACION_KM, estaDentroDelRadio } from "../utils/distancia.js";
import { ubicacionVigente, vigenciaUbicacionHoras } from "../utils/ubicacionVigencia.js";
import { encolarNotificacion, type ResultadoNotificacion } from "./notificacion.service.js";

export interface DependenciasEventos {
  enviar: (solicitud: SolicitudNotificacion) => Promise<ResultadoNotificacion>;
  listarAdmins: () => Promise<string[]>;
  contextoResena: (
    autorId: string,
    servicioId: string,
  ) => Promise<{ propietarioId: string; autorEsViajero: boolean } | null>;
  listarViajerosUbicados: () => Promise<ViajeroUbicado[]>;
  ahora: () => Date;
  vigenciaHoras: number;
}

export type ResumenEvento =
  | { resultado: "omitida"; motivo: "sin_cambio" | "no_aplica" }
  | { resultado: "procesada"; envios: number };

const dependenciasReales = (): DependenciasEventos => ({
  enviar: (solicitud) => encolarNotificacion(solicitud),
  listarAdmins: () => listarIdsPorTipo_get("admin"),
  contextoResena: async (autorId, servicioId) => {
    const [propietarioId, tipo] = await Promise.all([
      getPropietarioServicio_get(servicioId),
      getNombreTipoUsuario_get(autorId),
    ]);
    if (!propietarioId) return null;
    return { propietarioId, autorEsViajero: tipo?.toLowerCase() === "registrado" };
  },
  listarViajerosUbicados: listarViajerosConUbicacion_get,
  ahora: () => new Date(),
  vigenciaHoras: vigenciaUbicacionHoras(),
});

let override: Partial<DependenciasEventos> = {};

export function configurarDependenciasEventos(parcial: Partial<DependenciasEventos>): void {
  override = parcial;
}

export function restaurarDependenciasEventos(): void {
  override = {};
}

function resolver(parcial?: Partial<DependenciasEventos>): DependenciasEventos {
  return { ...dependenciasReales(), ...override, ...parcial };
}

function textoError(error: unknown): string {
  return error instanceof Error ? error.message : "error desconocido";
}

export async function dispararNotificacion(tarea: Promise<unknown>): Promise<void> {
  try {
    await tarea;
  } catch (error) {
    console.error("La notificación no interrumpe la operación:", textoError(error));
  }
}

/**
 * Hay aviso solo cuando el servicio entra a pendiente desde otro estado
 * (alta nueva o reedición que vuelve a revisión). Un pendiente que sigue pendiente no avisa.
 * No existe estado borrador: guardar cambios que no exigen revisión no llama este camino.
 */
export function debeNotificarPendiente(
  estadoAnterior: EstadoAprobacion | null,
  requiereNuevaRevision: boolean,
): boolean {
  return requiereNuevaRevision && estadoAnterior !== "pendiente";
}

export function debeNotificarRevision(
  estadoAnterior: string,
  estadoNuevo: string,
): "aprobado" | "rechazado" | null {
  if (estadoAnterior === estadoNuevo) return null;
  if (estadoAnterior !== "pendiente") return null;
  if (estadoNuevo === "aprobado" || estadoNuevo === "rechazado") return estadoNuevo;
  return null;
}

export function seleccionarViajerosCercanos(
  servicio: { latitud: number; longitud: number },
  viajeros: ViajeroUbicado[],
  ahora: Date,
  vigenciaHoras: number,
): ViajeroUbicado[] {
  if (!Number.isFinite(servicio.latitud) || !Number.isFinite(servicio.longitud)) return [];
  if (Math.abs(servicio.latitud) > 90 || Math.abs(servicio.longitud) > 180) return [];

  return viajeros.filter((viajero) => {
    if (!Number.isFinite(viajero.latitud) || !Number.isFinite(viajero.longitud)) return false;
    if (!ubicacionVigente(viajero.actualizadaEn, ahora, vigenciaHoras)) return false;
    return estaDentroDelRadio(
      { latitud: servicio.latitud, longitud: servicio.longitud },
      { latitud: viajero.latitud, longitud: viajero.longitud },
      RADIO_NOTIFICACION_KM,
    );
  });
}

async function enviarSilencioso(
  deps: DependenciasEventos,
  solicitud: SolicitudNotificacion,
): Promise<ResultadoNotificacion> {
  try {
    return await deps.enviar(solicitud);
  } catch (error) {
    console.error("Fallo al enviar la notificación:", textoError(error));
    return { resultado: "error_comunicacion", persistida: false, codigo: "conexion" };
  }
}

export async function notificarServicioPendiente(
  entrada: {
    servicioId: string;
    estadoAnterior: EstadoAprobacion | null;
    requiereNuevaRevision: boolean;
  },
  parcial?: Partial<DependenciasEventos>,
): Promise<ResumenEvento> {
  try {
    if (!debeNotificarPendiente(entrada.estadoAnterior, entrada.requiereNuevaRevision)) {
      return { resultado: "omitida", motivo: "sin_cambio" };
    }

    const deps = resolver(parcial);
    const admins = await deps.listarAdmins();
    let envios = 0;

    for (const adminId of admins) {
      const resultado = await enviarSilencioso(deps, {
        destinatarioId: adminId,
        tipoDestinatario: "admin",
        tipo: "SERVICIO_PENDIENTE_APROBACION",
        titulo: "Nuevo servicio pendiente de aprobación.",
        mensaje: "Hay un nuevo servicio esperando revisión.",
        datos: {
          tipo: "SERVICIO_PENDIENTE_APROBACION",
          servicioId: entrada.servicioId,
        },
      });
      if (resultado.resultado !== "omitida" || resultado.motivo !== "duplicada") envios += 1;
    }

    return { resultado: "procesada", envios };
  } catch (error) {
    console.error("Fallo al notificar el servicio pendiente:", textoError(error));
    return { resultado: "omitida", motivo: "no_aplica" };
  }
}

export async function notificarNuevaResena(
  entrada: { resenaId: string; servicioId: string; autorId: string },
  parcial?: Partial<DependenciasEventos>,
): Promise<ResumenEvento> {
  try {
    const deps = resolver(parcial);
    const contexto = await deps.contextoResena(entrada.autorId, entrada.servicioId);
    if (!contexto || !contexto.autorEsViajero) {
      return { resultado: "omitida", motivo: "no_aplica" };
    }
    if (contexto.propietarioId === entrada.autorId) {
      return { resultado: "omitida", motivo: "no_aplica" };
    }

    await enviarSilencioso(deps, {
      destinatarioId: contexto.propietarioId,
      tipoDestinatario: "negocio",
      tipo: "NUEVA_RESENA",
      titulo: "Nueva reseña recibida.",
      mensaje: "Uno de tus servicios ha recibido una nueva reseña.",
      datos: {
        tipo: "NUEVA_RESENA",
        servicioId: entrada.servicioId,
        resenaId: entrada.resenaId,
      },
      claveIdempotencia: `${contexto.propietarioId}|NUEVA_RESENA|${entrada.resenaId}`,
    });

    return { resultado: "procesada", envios: 1 };
  } catch (error) {
    console.error("Fallo al notificar la reseña:", textoError(error));
    return { resultado: "omitida", motivo: "no_aplica" };
  }
}

export async function notificarCambioAprobacion(
  entrada: {
    servicioId: string;
    propietarioId: string;
    estadoAnterior: string;
    estadoNuevo: string;
    latitud: number | null;
    longitud: number | null;
    motivo?: string;
  },
  parcial?: Partial<DependenciasEventos>,
): Promise<ResumenEvento> {
  try {
    const decision = debeNotificarRevision(entrada.estadoAnterior, entrada.estadoNuevo);
    if (!decision || !entrada.propietarioId) {
      return { resultado: "omitida", motivo: "sin_cambio" };
    }

    const deps = resolver(parcial);
    const motivo = entrada.motivo?.trim();
    const datos: Record<string, string> = {
      tipo: decision === "aprobado" ? "SERVICIO_APROBADO" : "SERVICIO_RECHAZADO",
      servicioId: entrada.servicioId,
    };
    if (decision === "rechazado" && motivo) datos["motivo"] = motivo.slice(0, 500);

    await enviarSilencioso(deps, {
      destinatarioId: entrada.propietarioId,
      tipoDestinatario: "negocio",
      tipo: decision === "aprobado" ? "SERVICIO_APROBADO" : "SERVICIO_RECHAZADO",
      titulo: decision === "aprobado" ? "¡Tu servicio fue aprobado!" : "Tu servicio necesita ajustes.",
      mensaje:
        decision === "aprobado"
          ? "Tu servicio ya fue aprobado y está disponible para los viajeros."
          : "Tu servicio fue rechazado. Revisa las observaciones del administrador.",
      datos,
    });

    if (decision !== "aprobado" || entrada.latitud === null || entrada.longitud === null) {
      return { resultado: "procesada", envios: 1 };
    }

    let viajeros: ViajeroUbicado[] = [];
    try {
      viajeros = await deps.listarViajerosUbicados();
    } catch (error) {
      console.error("No se pudieron buscar viajeros cercanos:", textoError(error));
      return { resultado: "procesada", envios: 1 };
    }

    const cercanos = seleccionarViajerosCercanos(
      { latitud: entrada.latitud, longitud: entrada.longitud },
      viajeros,
      deps.ahora(),
      deps.vigenciaHoras,
    );

    let envios = 1;
    for (const viajero of cercanos) {
      if (viajero.id === entrada.propietarioId) continue;
      const resultado = await enviarSilencioso(deps, {
        destinatarioId: viajero.id,
        tipoDestinatario: "registrado",
        tipo: "NUEVO_SERVICIO_CERCANO",
        titulo: "¡Hay un nuevo parche cerca de ti!",
        mensaje: "Se acaba de publicar un nuevo servicio cerca de tu ubicación. ¡Descúbrelo!",
        datos: {
          tipo: "NUEVO_SERVICIO_CERCANO",
          servicioId: entrada.servicioId,
        },
        claveIdempotencia: `${viajero.id}|NUEVO_SERVICIO_CERCANO|${entrada.servicioId}`,
      });
      if (!(resultado.resultado === "omitida" && resultado.motivo === "duplicada")) envios += 1;
    }

    return { resultado: "procesada", envios };
  } catch (error) {
    console.error("Fallo al notificar la revisión del servicio:", textoError(error));
    return { resultado: "omitida", motivo: "no_aplica" };
  }
}
