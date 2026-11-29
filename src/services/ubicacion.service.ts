import {
  eliminarUbicacion_put,
  existeUsuario_get,
  guardarUbicacion_put,
} from "../models/usuario.model.js";

export interface RepositorioUbicacion {
  existeUsuario(id: string): Promise<boolean>;
  guardar(id: string, latitud: number, longitud: number): Promise<boolean>;
  eliminar(id: string): Promise<boolean>;
}

const repositorioMongo: RepositorioUbicacion = {
  existeUsuario: existeUsuario_get,
  guardar: guardarUbicacion_put,
  eliminar: eliminarUbicacion_put,
};

let repositorioActivo: RepositorioUbicacion = repositorioMongo;

export function configurarRepositorioUbicacion(repo: RepositorioUbicacion): void {
  repositorioActivo = repo;
}

export function restaurarRepositorioUbicacion(): void {
  repositorioActivo = repositorioMongo;
}

export type ResultadoUbicacion = "actualizada" | "eliminada" | "no_encontrado";

/** Guarda o revoca la última ubicación autorizada del usuario autenticado. */
export async function actualizarUbicacionUsuario(
  usuarioId: string,
  coords: { latitud: number; longitud: number } | null,
): Promise<ResultadoUbicacion> {
  const existe = await repositorioActivo.existeUsuario(usuarioId);
  if (!existe) return "no_encontrado";

  if (coords === null) {
    const ok = await repositorioActivo.eliminar(usuarioId);
    return ok ? "eliminada" : "no_encontrado";
  }

  if (
    !Number.isFinite(coords.latitud) ||
    !Number.isFinite(coords.longitud) ||
    Math.abs(coords.latitud) > 90 ||
    Math.abs(coords.longitud) > 180
  ) {
    throw new Error("Las coordenadas no son válidas");
  }

  const ok = await repositorioActivo.guardar(usuarioId, coords.latitud, coords.longitud);
  return ok ? "actualizada" : "no_encontrado";
}
