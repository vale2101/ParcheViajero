import z from "zod";
import { EXPO_PUSH_TOKEN } from "../utils/expoToken.js";

export const createUsuarioSchema = z.object({
  nombre: z
    .string()
    .nonempty("El nombre es obligatorio")
    .min(3, "Debe tener al menos 3 caracteres"),

  email: z
    .string()
    .nonempty("El correo es obligatorio")
    .email("El correo debe tener un formato válido"),

  contrasena: z
    .string()
    .nonempty("La contraseña es obligatoria")
    .min(6, "La contraseña debe tener al menos 6 caracteres"),

  tipo_usuario: z.enum(["negocio", "registrado"], {
    message: "El tipo de usuario debe ser 'negocio' o 'Viajero registrado'",
  }),
  telefono: z
    .string()
    .min(7, "El teléfono debe tener al menos 7 caracteres")
    .optional(),
});

export const updateUsuarioSchema = z.object({
  nombre: z
    .string()
    .min(3, "Debe tener al menos 3 caracteres")
    .optional(),

  email: z
    .string()
    .email("Correo inválido")
    .optional(),

  contrasena: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres")
    .optional(),

  telefono: z
    .string()
    .min(7, "El teléfono debe tener al menos 7 caracteres")
    .optional(),
});

const expoPushToken = z
  .string()
  .regex(EXPO_PUSH_TOKEN, "El token push no tiene un formato válido");

const coordenada = (min: number, max: number, mensaje: string) =>
  z.union([z.number().min(min, mensaje).max(max, mensaje), z.null()]);

export const ubicacionSchema = z.object({
  latitud: coordenada(-90, 90, "La latitud debe estar entre -90 y 90"),
  longitud: coordenada(-180, 180, "La longitud debe estar entre -180 y 180"),
});

export const tokenPushSchema = z.object({
  tokenPush: z.union([expoPushToken, z.null()]),
});

export const loginUsuarioSchema = z.object({
  email: z
    .string()
    .nonempty("El correo es obligatorio")
    .email("Debe ingresar un correo válido"),

  contrasena: z
    .string()
    .nonempty("La contraseña es obligatoria"),
});