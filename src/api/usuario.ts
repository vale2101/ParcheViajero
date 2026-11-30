import { request } from './client';
import {
  confirmaAlmacenamiento,
  confirmaDesvinculacion,
  decisionEnvioTokenPush,
} from './decisionTokenPush';

export type TipoUsuario = 'negocio' | 'registrado' | 'admin';

export interface Usuario {
  _id: string;
  tipo_usuario_id: string;
  nombre: string;
  email: string;
  telefono?: string;
  foto_perfil?: string;
  fecha_registro?: string;
}

interface LoginResponse {
  message: string;
  tipo_usuario: TipoUsuario;
  token: string;
}

interface CreateUsuarioResponse {
  message: string;
}

export async function login(
  email: string,
  contrasena: string,
): Promise<{ token: string; tipoUsuario: TipoUsuario; message: string }> {
  const data = await request<LoginResponse>('/usuarios/login', {
    email,
    contrasena,
  });
  return { token: data.token, tipoUsuario: data.tipo_usuario, message: data.message };
}

export async function register(
  nombre: string,
  email: string,
  contrasena: string,
  tipo_usuario: TipoUsuario,
  telefono?: string,
): Promise<{ message: string }> {
  return request<CreateUsuarioResponse>('/usuarios/createUsuario', {
    nombre,
    email,
    contrasena,
    tipo_usuario,
    telefono,
  });
}

export async function updateUsuario(
  id: string,
  cambios: { nombre?: string; email?: string; contrasena?: string; telefono?: string },
): Promise<{ message: string }> {
  return request<{ message: string }>(`/usuarios/updateUsuario/${id}`, cambios, 'PUT');
}

export async function deleteUsuario(id: string): Promise<{ message: string }> {
  return request<{ message: string }>(`/usuarios/delete/${id}`, undefined, 'DELETE');
}

export async function logout(): Promise<{ message: string }> {
  return request<{ message: string }>('/usuarios/logout', {}, 'POST');
}

function describirTokenPush(tokenPush: string | null): string {
  if (!tokenPush) {
    return 'null';
  }
  const coincidencia = /^Expo(?:nent)?PushToken\[([^\]]+)\]$/.exec(tokenPush);
  if (!coincidencia) {
    return 'formato-no-expo';
  }
  return `ExpoPushToken[${coincidencia[1].slice(0, 4)}…]`;
}

export async function actualizarTokenPush(
  tokenPush: string | null,
  jwt?: string,
  opciones?: { desvincular?: boolean },
): Promise<void> {
  const decision = decisionEnvioTokenPush(tokenPush, opciones?.desvincular === true);
  if (decision.accion === 'omitir') {
    console.log('[token-push] Envío omitido', { motivo: decision.motivo });
    throw new Error(
      decision.motivo === 'token-nulo'
        ? 'No se generó un Expo Push Token.'
        : 'El token obtenido no tiene formato de Expo.',
    );
  }

  const cuerpo = decision.accion === 'desvincular' ? null : decision.token;
  console.log('[token-push] Enviando PUT /auth/token-push', {
    token: describirTokenPush(cuerpo),
    conJwtExplicito: Boolean(jwt),
    operacion: decision.accion,
  });

  let respuesta: unknown;
  try {
    respuesta = await request<unknown>('/auth/token-push', { tokenPush: cuerpo }, 'PUT', jwt);
  } catch (err) {
    const statusHttp =
      err && typeof err === 'object' && 'statusHttp' in err && typeof err.statusHttp === 'number'
        ? err.statusHttp
        : 'sin-respuesta';
    console.log('[token-push] Registro rechazado', { statusHttp, operacion: decision.accion });
    throw err;
  }

  if (decision.accion === 'desvincular') {
    if (!confirmaDesvinculacion(respuesta)) {
      console.log('[token-push] Desvinculación sin confirmación');
      throw new Error('El backend no confirmó la desvinculación del token.');
    }
    console.log('[token-push] Token desvinculado');
    return;
  }

  if (!confirmaAlmacenamiento(decision.token, respuesta)) {
    console.log('[token-push] Registro sin confirmación de almacenamiento', {
      token: describirTokenPush(decision.token),
    });
    throw new Error('El backend no confirmó el almacenamiento del token.');
  }

  console.log('[token-push] Registro completado', {
    token: describirTokenPush(decision.token),
  });
}

export async function actualizarUbicacion(
  latitud: number | null,
  longitud: number | null,
  jwt?: string,
): Promise<void> {
  await request<unknown>('/usuarios/ubicacion', { latitud, longitud }, 'PUT', jwt);
}

export async function getCurrentUsuario(): Promise<{ data: Usuario & { tipo_usuario: TipoUsuario } }> {
  return request(`/usuarios/me`);
}

export async function getUsuarios(): Promise<{ data: Usuario[] }> {
  return request('/usuarios/getUsuarios');
}

export async function getUsuarioById(id: string): Promise<{ data: Usuario }> {
  return request(`/usuarios/findUsuarioById/${id}`);
}