import { ObjectId } from "mongodb";

export interface IUsuario {
  _id?: ObjectId;
  tipo_usuario_id: ObjectId;
  nombre: string;
  email: string;
  password_hash: string;
  telefono?: string;
  foto_perfil?: string;
  fecha_registro?: Date;
  foto_perfil_public_id?: string;
  /** ExpoPushToken del dispositivo. Ausente o null si no hay token registrado. */
  tokenPush?: string | null;
  /**
   * Última ubicación que el viajero autorizó en el dispositivo.
   * No es un rastreo continuo. Se omite en las respuestas públicas.
   */
  ubicacion?: {
    latitud: number;
    longitud: number;
    actualizada_en: Date;
  };
}

export interface IUsuarioConTipo extends IUsuario {
  tipo_usuario: string;
}

export interface ICreateUsuarioInput
  extends Omit<IUsuario, "tipo_usuario_id" | "_id" | "fecha_registro"> {
  tipo_usuario: string; 
}