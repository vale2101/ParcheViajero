import { colors } from '../styles/theme';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { capturarTokenSesion } from '../api/client';
import { actualizarTokenPush } from '../api/usuario';
import { logError } from '../utils/errorApp';
import { crearCoordinadorPush, enmascararTokenPush } from './coordinadorPush';

const CANAL_AVISOS = 'default';
const PROJECT_ID_APP = '824bde74-469b-47bf-8e2f-29b851ba6c46';

function diagnosticar(paso: string, detalle?: Record<string, string>): void {
  console.log(`[token-push] ${paso}`, detalle ?? {});
}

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
  esPlataformaCompatible: () => {
    const compatible = dispositivoCompatible();
    if (!compatible) {
      diagnosticar('plataforma', {
        sistema: Platform.OS,
        dispositivoFisico: String(Device.isDevice),
      });
    }
    return compatible;
  },
  asegurarCanal: async () => {
    if (Platform.OS !== 'android') {
      return;
    }

    // Android no eleva la importancia de un canal ya creado. En un dispositivo
    // que ya tenga «Avisos», hay que borrarlo en Ajustes o reinstalar la app
    // para que HIGH (aviso emergente) sustituya a DEFAULT.
    // Sin `sound`, el canal usa el sonido predeterminado del sistema.
    await Notifications.setNotificationChannelAsync(CANAL_AVISOS, {
      name: 'Avisos',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      enableVibrate: true,
      lightColor: colors.azul,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      showBadge: true,
    });
  },
  leerPermiso: async () => {
    const permiso = await Notifications.getPermissionsAsync();
    diagnosticar('permiso-actual', {
      status: permiso.status,
      puedeVolverAPedir: String(permiso.canAskAgain),
    });
    return permiso.status;
  },
  pedirPermiso: async () => {
    const permiso = await Notifications.requestPermissionsAsync();
    diagnosticar('permiso-solicitado', {
      status: permiso.status,
      puedeVolverAPedir: String(permiso.canAskAgain),
    });
    return permiso.status;
  },
  obtenerExpoPushToken: async () => {
    const { projectId, origen } = leerProjectId();
    diagnosticar('project-id', { projectId, origen });

    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    const valor = token?.data;
    if (typeof valor !== 'string' || !/^Expo(?:nent)?PushToken\[[^\]]+\]$/.test(valor)) {
      throw new Error('No se generó un Expo Push Token.');
    }
    diagnosticar('token-generado', { token: enmascararTokenPush(valor) });
    return valor;
  },
  guardarToken: (tokenPush, jwt) =>
    actualizarTokenPush(tokenPush, jwt, tokenPush === null ? { desvincular: true } : undefined),
  registrarError: (contexto, err) => {
    logError(contexto, ocultarToken(err));
  },
  diagnosticar,
});

let usuarioActivo: string | null = null;
let listenerListo = false;

function leerProjectId(): { projectId: string; origen: string } {
  const extra = Constants.expoConfig?.extra;
  if (extra && typeof extra === 'object' && 'eas' in extra) {
    const projectId = (extra as { eas?: { projectId?: unknown } }).eas?.projectId;
    if (typeof projectId === 'string' && projectId.length > 0) {
      return { projectId, origen: 'expoConfig.extra.eas' };
    }
  }

  const projectId = Constants.easConfig?.projectId;
  if (typeof projectId === 'string' && projectId.length > 0) {
    return { projectId, origen: 'easConfig' };
  }

  return { projectId: PROJECT_ID_APP, origen: 'app.json' };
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
  if (!userId) {
    diagnosticar('registro-omitido', { motivo: 'sin-usuario' });
    return;
  }
  if (!capturarTokenSesion()) {
    diagnosticar('registro-omitido', { motivo: 'sin-jwt' });
    return;
  }

  diagnosticar('registro-iniciado', { usuario: `…${userId.slice(-4)}` });
  usuarioActivo = userId;
  asegurarListener();
  void coordinador.registrar(userId);
}

export async function eliminarTokenPush(): Promise<void> {
  const jwt = capturarTokenSesion();
  usuarioActivo = null;
  await coordinador.eliminar(jwt);
}
