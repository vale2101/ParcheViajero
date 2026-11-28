import type { TipoEventoNotificacion } from '../api/notificacion';

const ETIQUETAS: Record<TipoEventoNotificacion, string> = {
  SERVICIO_PENDIENTE_APROBACION: 'Revisión',
  NUEVA_RESENA: 'Reseña',
  SERVICIO_APROBADO: 'Aprobado',
  SERVICIO_RECHAZADO: 'Rechazado',
  NUEVO_SERVICIO_CERCANO: 'Cerca de ti',
  RECORDATORIO_VIERNES: 'Viernes',
};

export function etiquetaTipoNotificacion(tipo: string): string {
  if (tipo in ETIQUETAS) {
    return ETIQUETAS[tipo as TipoEventoNotificacion];
  }
  return 'Aviso';
}
