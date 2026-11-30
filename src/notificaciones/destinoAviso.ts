import type { TipoUsuario } from '../api/usuario';

const ID_VALIDO = /^[A-Za-z0-9_-]{1,64}$/;

const ROL_POR_TIPO = {
  SERVICIO_PENDIENTE_APROBACION: 'admin',
  NUEVA_RESENA: 'negocio',
  SERVICIO_APROBADO: 'negocio',
  SERVICIO_RECHAZADO: 'negocio',
  NUEVO_SERVICIO_CERCANO: 'registrado',
  RECORDATORIO_VIERNES: 'registrado',
} as const;

export type TipoAviso = keyof typeof ROL_POR_TIPO;

export interface DestinoAviso {
  pathname: '/admin/solicitudes' | '/negocio/tabs/servicios' | '/usuario/mapa' | '/usuario/inicio';
  params?: Record<string, string>;
  rol: TipoUsuario;
}

export type DecisionAviso = { accion: 'ignorar' } | { accion: 'navegar'; destino: DestinoAviso };

export interface IdentidadAviso {
  tipo: string | null;
  servicioId: string | null;
  resenaId: string | null;
}

export function identificarAviso(datos: unknown): IdentidadAviso {
  const cuerpo = leerCuerpo(datos);
  if (!cuerpo) {
    return { tipo: null, servicioId: null, resenaId: null };
  }

  const tipo = typeof cuerpo.tipo === 'string' ? cuerpo.tipo.trim() : '';
  return {
    tipo: tipo || null,
    servicioId: leerId(cuerpo.servicioId),
    resenaId: leerId(cuerpo.resenaId),
  };
}

export function resolverDestinoAviso(
  datos: unknown,
  rol: TipoUsuario | null,
  marca: string,
): DecisionAviso {
  if (!rol) {
    return { accion: 'ignorar' };
  }

  const cuerpo = leerCuerpo(datos);
  if (!cuerpo) {
    return { accion: 'ignorar' };
  }

  const tipo = typeof cuerpo.tipo === 'string' ? cuerpo.tipo.trim() : '';
  if (!esTipoAviso(tipo) || ROL_POR_TIPO[tipo] !== rol) {
    return { accion: 'ignorar' };
  }

  const servicioId = leerId(cuerpo.servicioId);
  const resenaId = leerId(cuerpo.resenaId);

  if (tipo === 'SERVICIO_PENDIENTE_APROBACION') {
    return {
      accion: 'navegar',
      destino: {
        pathname: '/admin/solicitudes',
        params: { estado: 'pendiente', destino: marca || 'aviso' },
        rol,
      },
    };
  }

  if (tipo === 'RECORDATORIO_VIERNES') {
    return { accion: 'navegar', destino: { pathname: '/usuario/inicio', rol } };
  }

  if (tipo === 'NUEVO_SERVICIO_CERCANO') {
    return {
      accion: 'navegar',
      destino: {
        pathname: '/usuario/mapa',
        ...(servicioId ? { params: { servicioId } } : {}),
        rol,
      },
    };
  }

  const params: Record<string, string> = {};
  if (servicioId) params.servicioId = servicioId;
  if (tipo === 'NUEVA_RESENA' && resenaId) params.resenaId = resenaId;

  return {
    accion: 'navegar',
    destino: {
      pathname: '/negocio/tabs/servicios',
      ...(Object.keys(params).length > 0 ? { params } : {}),
      rol,
    },
  };
}

export function servicioDelAviso<T extends { _id: string }>(
  lista: T[],
  servicioId: string | string[] | undefined,
): T | null {
  const id = textoParam(servicioId);
  if (!id) return null;
  return lista.find((item) => item._id === id) ?? null;
}

function leerCuerpo(datos: unknown): Record<string, unknown> | null {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    return null;
  }
  return datos as Record<string, unknown>;
}

function leerId(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const limpio = valor.trim();
  return ID_VALIDO.test(limpio) ? limpio : null;
}

function esTipoAviso(tipo: string): tipo is TipoAviso {
  return Object.prototype.hasOwnProperty.call(ROL_POR_TIPO, tipo);
}

function textoParam(valor: string | string[] | undefined): string | undefined {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return texto || undefined;
}
