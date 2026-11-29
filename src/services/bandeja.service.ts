import type { BandejaNotificaciones } from "../interfaces/notificacion.interface.js";
import {
  contarNoLeidas_get,
  guardarNotificacion_post,
  listarNotificaciones_get,
  marcarNotificacionLeida_put,
  marcarNotificacionesLeidas_put,
} from "../models/notificacion.model.js";

const bandejaMongo: BandejaNotificaciones = {
  guardar: guardarNotificacion_post,
  listar: listarNotificaciones_get,
  contarNoLeidas: contarNoLeidas_get,
  marcarLeida: marcarNotificacionLeida_put,
  marcarTodas: marcarNotificacionesLeidas_put,
};

let bandejaActiva: BandejaNotificaciones = bandejaMongo;

export function bandeja(): BandejaNotificaciones {
  return bandejaActiva;
}

export function configurarBandeja(repo: BandejaNotificaciones): void {
  bandejaActiva = repo;
}

export function restaurarBandeja(): void {
  bandejaActiva = bandejaMongo;
}
