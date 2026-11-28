import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { capturarTokenSesion } from '../api/client';
import { actualizarTokenPush } from '../api/usuario';
import { logError } from '../utils/errorApp';
import { crearCoordinadorPush } from './coordinadorPush';

const CANAL_AVISOS = 'default';

function dispositivoCompatible(): boolean {
  return (Platform.OS === 'ios' || Platform.OS === 'android') && Device.isDevice;
}

if (dispositivoCompatible()) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

function ocultarToken(err: unknown): string {
  const texto = err instanceof Error ? err.message : 'No se pudo completar el registro.';
  return texto.replace(/Expo(nent)?PushToken\[[^\]]*\]/g, 'ExpoPushToken[oculto]');
}

const coordinador = crearCoordinadorPush({
  esPlataformaCompatible: dispositivoCompatible,
  asegurarCanal: async () => {
    if (Platform.OS !== 'android') {
      return;
    }

    await Notifications.setNotificationChannelAsync(CANAL_AVISOS, {
      name: 'Avisos',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  },
  leerPermiso: async () => {
    const { status } = await Notifications.getPermissionsAsync();
    return status;
  },
  pedirPermiso: async () => {
    const { status } = await Notifications.requestPermissionsAsync();
    return status;
  },
  obtenerExpoPushToken: async () => {
    const projectId = leerProjectId();
    if (!projectId) {
      throw new Error('No se encontró el projectId de Expo.');
    }

    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    return token.data;
  },
  guardarToken: (tokenPush, jwt) => actualizarTokenPush(tokenPush, jwt),
  registrarError: (contexto, err) => {
    logError(contexto, ocultarToken(err));
  },
});

let usuarioActivo: string | null = null;
let listenerListo = false;

function leerProjectId(): string | null {
  const extra = Constants.expoConfig?.extra;
  if (extra && typeof extra === 'object' && 'eas' in extra) {
    const projectId = (extra as { eas?: { projectId?: unknown } }).eas?.projectId;
    if (typeof projectId === 'string' && projectId.length > 0) {
      return projectId;
    }
  }

  const projectId = Constants.easConfig?.projectId;
  return typeof projectId === 'string' && projectId.length > 0 ? projectId : null;
}

function asegurarListener(): void {
  if (listenerListo || !dispositivoCompatible()) {
    return;
  }

  listenerListo = true;
  Notifications.addPushTokenListener(() => {
    const userId = usuarioActivo;
    if (!userId || !capturarTokenSesion()) {
      return;
    }
    void coordinador.registrar(userId);
  });
}

export function invalidarTokenPushLocal(): void {
  usuarioActivo = null;
  coordinador.invalidar();
}

export function registrarTokenPush(userId: string): void {
  if (!userId || !capturarTokenSesion()) {
    return;
  }

  usuarioActivo = userId;
  asegurarListener();
  void coordinador.registrar(userId);
}

export async function eliminarTokenPush(): Promise<void> {
  const jwt = capturarTokenSesion();
  usuarioActivo = null;
  await coordinador.eliminar(jwt);
}
