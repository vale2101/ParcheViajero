export function servicioPublicado(servicio: { estado_aprobacion?: string | null }): boolean {
  return servicio.estado_aprobacion !== 'pendiente' && servicio.estado_aprobacion !== 'rechazado';
}
