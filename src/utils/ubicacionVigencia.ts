/** Una semana. Si el viajero no vuelve a autorizar la ubicación, deja de recibir avisos de cercanía. */
export const VIGENCIA_UBICACION_HORAS_DEFECTO = 168;

/**
 * Horas que una ubicación autorizada sigue siendo válida.
 * Se configura con UBICACION_VIGENCIA_HORAS. Un valor ausente o inválido usa el defecto.
 */
export function vigenciaUbicacionHoras(): number {
  const crudo = process.env["UBICACION_VIGENCIA_HORAS"];
  if (crudo === undefined || crudo.trim() === "") return VIGENCIA_UBICACION_HORAS_DEFECTO;
  const horas = Number(crudo);
  if (!Number.isFinite(horas) || horas <= 0) return VIGENCIA_UBICACION_HORAS_DEFECTO;
  return horas;
}

/** La ubicación vencida no participa en notificaciones de cercanía. */
export function ubicacionVigente(actualizadaEn: Date, ahora: Date, vigenciaHoras: number): boolean {
  if (!(actualizadaEn instanceof Date) || Number.isNaN(actualizadaEn.getTime())) return false;
  if (!Number.isFinite(vigenciaHoras) || vigenciaHoras <= 0) return false;
  return ahora.getTime() - actualizadaEn.getTime() <= vigenciaHoras * 60 * 60 * 1000;
}
