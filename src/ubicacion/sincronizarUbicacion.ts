import { capturarTokenSesion } from '../api/client';
import { actualizarUbicacion, type TipoUsuario } from '../api/usuario';
import { logError } from '../utils/errorApp';
import { crearCoordinadorUbicacion } from './coordinadorUbicacion';
import {
  leerPermisoUbicacion,
  leerUbicacionActual,
  olvidarLecturaUbicacion,
  pedirPermisoUbicacion,
} from './lecturaUbicacion';

let viajeroActivo: string | null = null;

const coordinador = crearCoordinadorUbicacion({
  esViajeroRegistrado: () => viajeroActivo !== null && capturarTokenSesion() !== null,
  leerPermiso: leerPermisoUbicacion,
  pedirPermiso: pedirPermisoUbicacion,
  obtenerCoordenadas: leerUbicacionActual,
  guardarUbicacion: async (latitud, longitud, jwt) => {
    if (!jwt || capturarTokenSesion() !== jwt) {
      return;
    }
    await actualizarUbicacion(latitud, longitud, jwt);
  },
  registrarError: (contexto, err) => {
    logError(contexto, err instanceof Error ? err.message : 'error');
  },
});

export function invalidarUbicacionLocal(): void {
  viajeroActivo = null;
  olvidarLecturaUbicacion();
  coordinador.invalidar();
}

export function sincronizarUbicacionViajero(userId: string, tipo: TipoUsuario): void {
  const jwt = capturarTokenSesion();
  if (tipo !== 'registrado' || !userId || !jwt) {
    return;
  }

  viajeroActivo = userId;
  void coordinador.sincronizar(userId, jwt);
}
