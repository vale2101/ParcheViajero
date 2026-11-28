import type { TipoUsuario } from '../api/usuario';
import { resolverDestinoAviso, type DestinoAviso } from './destinoAviso';

export const MENSAJE_SIN_DESTINO = 'Este aviso ya no abre una pantalla.';
export const MENSAJE_SERVICIO_ELIMINADO = 'Este servicio ya no está disponible.';
export const MENSAJE_RESENA_ELIMINADA = 'Esta reseña ya no está disponible.';

const TIPOS_CON_SERVICIO = new Set([
  'NUEVA_RESENA',
  'SERVICIO_APROBADO',
  'SERVICIO_RECHAZADO',
  'NUEVO_SERVICIO_CERCANO',
]);

export interface ConsultaApertura {
  servicioExiste: (servicioId: string) => Promise<boolean>;
  resenaExiste: (servicioId: string, resenaId: string) => Promise<boolean>;
}

export type ResultadoApertura =
  | { accion: 'navegar'; destino: DestinoAviso; aviso?: string }
  | { accion: 'aviso'; mensaje: string };

export async function resolverAperturaBandeja(
  datos: unknown,
  rol: TipoUsuario | null,
  marca: string,
  consulta: ConsultaApertura,
): Promise<ResultadoApertura> {
  const decision = resolverDestinoAviso(datos, rol, marca);
  if (decision.accion !== 'navegar') {
    return { accion: 'aviso', mensaje: MENSAJE_SIN_DESTINO };
  }

  const cuerpo = datos && typeof datos === 'object' ? (datos as Record<string, unknown>) : {};
  const tipo = typeof cuerpo.tipo === 'string' ? cuerpo.tipo : '';
  const servicioId = typeof cuerpo.servicioId === 'string' ? cuerpo.servicioId : '';
  const resenaId = typeof cuerpo.resenaId === 'string' ? cuerpo.resenaId : '';

  if (TIPOS_CON_SERVICIO.has(tipo) && servicioId) {
    const existe = await consulta.servicioExiste(servicioId);
    if (!existe) {
      return { accion: 'aviso', mensaje: MENSAJE_SERVICIO_ELIMINADO };
    }
  }

  if (tipo === 'NUEVA_RESENA' && servicioId && resenaId) {
    const existe = await consulta.resenaExiste(servicioId, resenaId);
    if (!existe) {
      return {
        accion: 'navegar',
        destino: decision.destino,
        aviso: MENSAJE_RESENA_ELIMINADA,
      };
    }
  }

  return { accion: 'navegar', destino: decision.destino };
}

export function quedaOtraPagina(recibidas: number, total: number): boolean {
  return recibidas < total;
}

export function unirPagina<T extends { _id: string }>(actuales: T[], siguientes: T[]): T[] {
  const ids = new Set(actuales.map((item) => item._id));
  return [...actuales, ...siguientes.filter((item) => !ids.has(item._id))];
}
