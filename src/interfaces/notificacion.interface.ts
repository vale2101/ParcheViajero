import type { ObjectId } from "mongodb";

export type TipoDestinatario = "admin" | "negocio" | "registrado";

export type TipoEventoNotificacion =
  | "SERVICIO_PENDIENTE_APROBACION"
  | "NUEVA_RESENA"
  | "SERVICIO_APROBADO"
  | "SERVICIO_RECHAZADO"
  | "NUEVO_SERVICIO_CERCANO"
  | "RECORDATORIO_VIERNES";

/** Estado del envío a Expo. `entregada` significa que el recibo de Expo fue correcto, no que Android ya lo mostró. */
export type EstadoEnvio = "pendiente" | "aceptada" | "error" | "entregada";

export interface INotificacion {
  _id?: ObjectId;
  destinatario_id: ObjectId;
  tipo_destinatario: TipoDestinatario;
  tipo: TipoEventoNotificacion;
  titulo: string;
  mensaje: string;
  datos: Record<string, string>;
  leida: boolean;
  fecha_creacion: Date;
  clave_idempotencia?: string;
  estado_envio?: EstadoEnvio;
  intentos?: number;
  proximo_intento?: Date;
  reintentable?: boolean;
  ticket_id?: string;
  ultimo_error?: string;
  aceptada_en?: Date;
  consulta_recibo_en?: Date;
  reclamado_en?: Date;
  /** Token usado en el intento aceptado. No se devuelve en la API. Sirve para no borrar un token nuevo. */
  token_envio?: string;
}

export interface SolicitudNotificacion {
  destinatarioId: string;
  tipoDestinatario: TipoDestinatario;
  tipo: TipoEventoNotificacion;
  titulo: string;
  mensaje: string;
  datos: Record<string, string>;
  claveIdempotencia?: string;
}

export interface NotificacionPublica {
  _id: string;
  tipo_destinatario: TipoDestinatario;
  tipo: TipoEventoNotificacion;
  titulo: string;
  mensaje: string;
  datos: Record<string, string>;
  leida: boolean;
  fecha_creacion: Date;
}

export interface PaginaNotificaciones {
  data: NotificacionPublica[];
  total: number;
}

export type ResultadoGuardado = "creada" | "duplicada" | "error";

export interface BandejaNotificaciones {
  guardar(doc: SolicitudNotificacion): Promise<ResultadoGuardado>;
  listar(usuarioId: string, pagina: number, limite: number): Promise<PaginaNotificaciones>;
  contarNoLeidas(usuarioId: string): Promise<number>;
  marcarLeida(usuarioId: string, notificacionId: string): Promise<"ok" | "no_encontrada">;
  marcarTodas(usuarioId: string): Promise<number>;
}
