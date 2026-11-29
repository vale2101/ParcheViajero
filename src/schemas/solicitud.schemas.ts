import z from "zod";

const objectIdString = z
  .string()
  .nonempty("Este campo es obligatorio")
  .regex(/^[0-9a-fA-F]{24}$/, "Debe ser un ObjectId válido");

export const createSolicitudSchema = z.object({
  servicio_id: objectIdString,
});
