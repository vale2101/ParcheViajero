import { ObjectId } from "mongodb";

export type EstadoSolicitud = "pendiente" | "aceptada" | "rechazada" | "cancelada";

export interface ISolicitud {
  _id?: ObjectId;
  servicio_id: ObjectId;
  usuario_id: ObjectId;
  negocio_id: ObjectId;
  estado: EstadoSolicitud;
  fecha_creacion: Date;
  fecha_actualizacion?: Date;
}
