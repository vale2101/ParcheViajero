import {
  eliminarTokenPush_put,
  existeUsuario_get,
  guardarTokenPush_put,
  liberarTokenPushDeOtros_put,
} from "../models/usuario.model.js";

export interface RepositorioTokenPush {
  existeUsuario(id: string): Promise<boolean>;
  guardarToken(id: string, token: string): Promise<boolean>;
  eliminarToken(id: string): Promise<boolean>;
  liberarTokenDeOtros(token: string, exceptoUsuarioId: string): Promise<void>;
}

const repositorioMongo: RepositorioTokenPush = {
  existeUsuario: existeUsuario_get,
  guardarToken: guardarTokenPush_put,
  eliminarToken: eliminarTokenPush_put,
  liberarTokenDeOtros: liberarTokenPushDeOtros_put,
};

let repositorioActivo: RepositorioTokenPush = repositorioMongo;

export function configurarRepositorioTokenPush(repo: RepositorioTokenPush): void {
  repositorioActivo = repo;
}

export function restaurarRepositorioTokenPush(): void {
  repositorioActivo = repositorioMongo;
}

export type ResultadoTokenPush = "actualizado" | "eliminado" | "no_encontrado";

/**
 * Asocia, reemplaza o quita el ExpoPushToken del usuario autenticado.
 * Un mismo token no puede quedar en dos cuentas a la vez.
 */
export async function registrarTokenPush(
  usuarioId: string,
  token: string | null,
): Promise<ResultadoTokenPush> {
  const existe = await repositorioActivo.existeUsuario(usuarioId);
  if (!existe) return "no_encontrado";

  if (token === null) {
    const ok = await repositorioActivo.eliminarToken(usuarioId);
    return ok ? "eliminado" : "no_encontrado";
  }

  await repositorioActivo.liberarTokenDeOtros(token, usuarioId);
  const ok = await repositorioActivo.guardarToken(usuarioId, token);
  return ok ? "actualizado" : "no_encontrado";
}
