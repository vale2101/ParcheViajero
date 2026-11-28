import { useSyncExternalStore } from 'react';
import { router, type Href } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { logError } from '../utils/errorApp';
import { crearRecepcionAvisos, type AvisoRecibido, type SesionAviso } from './coordinadorRecepcion';
import type { DestinoAviso } from './destinoAviso';

export type AvisoInicial =
  | { estado: 'espera' }
  | { estado: 'listo'; destino: DestinoAviso | null };

let avisoInicial: AvisoInicial = { estado: 'espera' };
const oyentes = new Set<() => void>();
let lecturaSesion: () => SesionAviso = () => ({ lista: false, rol: null });
let recepcion: ReturnType<typeof crearRecepcionAvisos> | null = null;
let conectada = false;

function publicar(destino: DestinoAviso | null): void {
  if (avisoInicial.estado === 'listo') return;
  avisoInicial = { estado: 'listo', destino };
  oyentes.forEach((oyente) => oyente());
}

export function fijarSesionAvisos(lectura: () => SesionAviso): void {
  lecturaSesion = lectura;
}

export function drenarRecepcionAvisos(): void {
  recepcion?.drenar();
}

export function useAvisoInicial(): AvisoInicial {
  return useSyncExternalStore(
    (oyente) => {
      oyentes.add(oyente);
      return () => oyentes.delete(oyente);
    },
    () => avisoInicial,
    () => avisoInicial,
  );
}

export function hrefDeAviso(destino: DestinoAviso): Href {
  if (destino.params) {
    return { pathname: destino.pathname, params: destino.params } as Href;
  }
  return destino.pathname;
}

export function olvidarAvisoInicialSiLlegamos(path: string): void {
  if (avisoInicial.estado !== 'listo' || !avisoInicial.destino) return;
  const esperado = avisoInicial.destino.pathname;
  if (path !== esperado && !path.startsWith(`${esperado}/`)) return;
  avisoInicial = { estado: 'listo', destino: null };
  oyentes.forEach((oyente) => oyente());
}

export function conectarRecepcionAvisos(): () => void {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') {
    publicar(null);
    return () => undefined;
  }

  if (!recepcion) {
    recepcion = crearRecepcionAvisos({
      suscribirRecibida: (alRecibir) => {
        const sub = Notifications.addNotificationReceivedListener((aviso) => {
          alRecibir(aviso.request.identifier);
        });
        return () => sub.remove();
      },
      suscribirToque: (alTocar) => {
        const sub = Notifications.addNotificationResponseReceivedListener((respuesta) => {
          const aviso = avisoDesdeRespuesta(respuesta, 'toque');
          if (aviso) alTocar(aviso);
        });
        return () => sub.remove();
      },
      leerToqueInicial: () => {
        try {
          const respuesta = Notifications.getLastNotificationResponse();
          return respuesta ? avisoDesdeRespuesta(respuesta, 'inicial') : null;
        } catch (err) {
          logError('No se pudo leer la notificación inicial', err instanceof Error ? err.message : 'error');
          return null;
        }
      },
      limpiarToqueInicial: () => {
        try {
          Notifications.clearLastNotificationResponse();
        } catch (err) {
          logError('No se pudo limpiar la notificación inicial', err instanceof Error ? err.message : 'error');
        }
      },
      sesion: () => lecturaSesion(),
      publicarInicial: publicar,
      navegar: (destino) => {
        router.replace(hrefDeAviso(destino));
      },
      registrarError: (contexto, err) => {
        logError(contexto, err instanceof Error ? err.message : 'error');
      },
      marca: () => String(Date.now()),
    });
  }

  if (!conectada) {
    recepcion.iniciar();
    conectada = true;
  }

  return () => {
    recepcion?.detener();
    conectada = false;
  };
}

function avisoDesdeRespuesta(
  respuesta: Notifications.NotificationResponse,
  origen: 'inicial' | 'toque',
): AvisoRecibido | null {
  const id = respuesta.notification?.request?.identifier;
  if (!id) return null;
  return {
    id: `${id}:${respuesta.actionIdentifier ?? ''}`,
    datos: respuesta.notification.request.content.data ?? {},
    origen,
  };
}
