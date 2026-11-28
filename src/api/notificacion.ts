import { request } from './client';

export type TipoEventoNotificacion =
  | 'SERVICIO_PENDIENTE_APROBACION'
  | 'NUEVA_RESENA'
  | 'SERVICIO_APROBADO'
  | 'SERVICIO_RECHAZADO'
  | 'NUEVO_SERVICIO_CERCANO'
  | 'RECORDATORIO_VIERNES';

export interface Notificacion {
  _id: string;
  tipo_destinatario: 'admin' | 'negocio' | 'registrado';
  tipo: TipoEventoNotificacion | string;
  titulo: string;
  mensaje: string;
  datos: Record<string, string>;
  leida: boolean;
  fecha_creacion: string;
}

export interface PaginaNotificaciones {
  data: Notificacion[];
  pagina: number;
  limite: number;
  total: number;
}

const LIMITE = 20;

export async function listarNotificaciones(
  pagina = 1,
  limite = LIMITE,
): Promise<PaginaNotificaciones> {
  const paginaSegura = Number.isInteger(pagina) && pagina > 0 ? pagina : 1;
  const limiteSeguro = Math.min(50, Math.max(1, limite));
  return request<PaginaNotificaciones>(
    `/notificaciones?pagina=${paginaSegura}&limite=${limiteSeguro}`,
  );
}

export async function contarNoLeidas(): Promise<{ total: number }> {
  return request<{ total: number }>('/notificaciones/no-leidas');
}

export async function marcarNotificacionLeida(id: string): Promise<{ message: string }> {
  return request<{ message: string }>(`/notificaciones/${id}/leida`, {}, 'PUT');
}

export async function marcarNotificacionesLeidas(): Promise<{ message: string; actualizadas: number }> {
  return request<{ message: string; actualizadas: number }>('/notificaciones/leidas', {}, 'PUT');
}
