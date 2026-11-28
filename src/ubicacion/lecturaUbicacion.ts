import * as Location from 'expo-location';
import { logError } from '../utils/errorApp';
import type { CoordenadasViajero, EstadoPermisoUbicacion } from './coordinadorUbicacion';

const CACHE_MS = 60_000;

let permisoEnCurso: Promise<EstadoPermisoUbicacion> | null = null;
let lecturaEnCurso: Promise<CoordenadasViajero | null> | null = null;
let cache: { coords: CoordenadasViajero; expira: number } | null = null;

function normalizar(status: Location.PermissionStatus): EstadoPermisoUbicacion {
  if (status === Location.PermissionStatus.GRANTED) {
    return 'granted';
  }
  if (status === Location.PermissionStatus.DENIED) {
    return 'denied';
  }
  return 'undetermined';
}

export function olvidarLecturaUbicacion(): void {
  cache = null;
}

export async function leerPermisoUbicacion(): Promise<EstadoPermisoUbicacion> {
  if (permisoEnCurso) {
    return permisoEnCurso;
  }

  const actual = await Location.getForegroundPermissionsAsync();
  return normalizar(actual.status);
}

export function pedirPermisoUbicacion(): Promise<EstadoPermisoUbicacion> {
  if (!permisoEnCurso) {
    permisoEnCurso = Location.requestForegroundPermissionsAsync()
      .then((resultado) => normalizar(resultado.status))
      .finally(() => {
        permisoEnCurso = null;
      });
  }

  return permisoEnCurso;
}

async function leer(): Promise<CoordenadasViajero | null> {
  try {
    let permiso = await leerPermisoUbicacion();
    if (permiso !== 'granted' && permiso !== 'denied') {
      permiso = await pedirPermisoUbicacion();
    }
    if (permiso !== 'granted') {
      return null;
    }

    const reciente = await Location.getLastKnownPositionAsync();
    if (reciente && Date.now() - reciente.timestamp < 5 * 60 * 1000) {
      return {
        latitud: reciente.coords.latitude,
        longitud: reciente.coords.longitude,
      };
    }

    const posicion = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      latitud: posicion.coords.latitude,
      longitud: posicion.coords.longitude,
    };
  } catch (err) {
    logError(
      'No se pudo obtener la ubicación',
      err instanceof Error ? err.name : 'error',
    );
    return null;
  }
}

export function leerUbicacionActual(): Promise<CoordenadasViajero | null> {
  if (cache && cache.expira > Date.now()) {
    return Promise.resolve(cache.coords);
  }

  if (!lecturaEnCurso) {
    lecturaEnCurso = leer()
      .then((coords) => {
        if (coords) {
          cache = { coords, expira: Date.now() + CACHE_MS };
        }
        return coords;
      })
      .finally(() => {
        lecturaEnCurso = null;
      });
  }

  return lecturaEnCurso;
}
