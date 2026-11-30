import { useSyncExternalStore } from 'react';
import { router, type Href } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { refrescarNoLeidas } from '../hooks/useContadorNoLeidas';
import { logError } from '../utils/errorApp';
import { presentarAviso } from './avisoVisible';
import {
  crearRecepcionAvisos,
  type AvisoEnPantalla,
  type AvisoRecibido,
  type SesionAviso,
} from './coordinadorRecepcion';
import { identificarAviso, type DestinoAviso } from './destinoAviso';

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
          const visible = avisoEnPantalla(aviso);
          if (visible) alRecibir(visible);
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
      presentar: presentarAviso,
      actualizarContador: () => {
        void refrescarNoLeidas();
      },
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

function avisoEnPantalla(aviso: Notifications.Notification): AvisoEnPantalla | null {
  const id = aviso.request?.identifier;
  if (!id) return null;
  const contenido = aviso.request.content;
  const datos = contenido?.data ?? {};
  const identidad = identificarAviso(datos);
  return {
    id,
    titulo: textoVisible(contenido?.title, 'ParcheViajero'),
    mensaje: textoVisible(contenido?.body, 'Tienes un aviso nuevo.'),
    datos,
    tipo: identidad.tipo,
    servicioId: identidad.servicioId,
    resenaId: identidad.resenaId,
  };
}

function textoVisible(valor: unknown, respaldo: string): string {
  return typeof valor === 'string' && valor.trim() ? valor.trim() : respaldo;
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
