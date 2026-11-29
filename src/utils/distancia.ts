const RADIO_TIERRA_KM = 6371;

/** Radio fijo de las notificaciones de un servicio recién publicado. */
export const RADIO_NOTIFICACION_KM = 10;

/** Distancia geodésica en kilómetros (fórmula de haversine). */
export function distanciaKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const aRad = (grados: number) => (grados * Math.PI) / 180;
  const dLat = aRad(lat2 - lat1);
  const dLon = aRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aRad(lat1)) * Math.cos(aRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const limitado = Math.min(1, Math.max(0, a));
  return 2 * RADIO_TIERRA_KM * Math.asin(Math.sqrt(limitado));
}

export function estaDentroDelRadio(
  origen: { latitud: number; longitud: number },
  destino: { latitud: number; longitud: number },
  radioKm = RADIO_NOTIFICACION_KM,
): boolean {
  return distanciaKm(origen.latitud, origen.longitud, destino.latitud, destino.longitud) <= radioKm;
}
