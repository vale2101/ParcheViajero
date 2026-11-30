import { request } from './client';
import { notificarResenasCambiadas } from '../utils/resenasSync';

export interface Resena {
  _id: string;
  usuario_id: string;
  servicio_id: string;
  calificacion: number;
  comentario?: string;
  fecha?: string;
  autor_nombre?: string;
  usuario_nombre?: string;
}

export interface CreateResenaInput {
  usuario_id: string;
  servicio_id: string;
  calificacion: number;
  comentario?: string;
}

export type UpdateResenaInput = Partial<Pick<CreateResenaInput, 'calificacion' | 'comentario'>>;

function sinCacheGet(path: string): string {
  return `${path}?_ts=${Date.now()}`;
}

export async function getResenas(): Promise<{ data: Resena[] }> {
  return request(sinCacheGet('/resenas/getResenas'));
}

export async function getResenasByServicio(servicioId: string): Promise<{ data: Resena[] }> {
  return request(sinCacheGet(`/resenas/findResenasByServicio/${servicioId}`));
}

export async function createResena(resena: CreateResenaInput): Promise<{ message: string }> {
  const resultado = await request<{ message: string }>('/resenas/createResena', resena, 'POST');
  notificarResenasCambiadas();
  return resultado;
}

export async function updateResena(
  id: string,
  cambios: UpdateResenaInput,
): Promise<{ message: string }> {
  const resultado = await request<{ message: string }>(`/resenas/updateResena/${id}`, cambios, 'PUT');
  notificarResenasCambiadas();
  return resultado;
}

export async function deleteResena(id: string): Promise<{ message: string }> {
  const resultado = await request<{ message: string }>(`/resenas/delete/${id}`, undefined, 'DELETE');
  notificarResenasCambiadas();
  return resultado;
}
