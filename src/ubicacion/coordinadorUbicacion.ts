export type EstadoPermisoUbicacion = 'granted' | 'denied' | 'undetermined';

export interface CoordenadasViajero {
  latitud: number;
  longitud: number;
}

export interface PuertosUbicacion {
  esViajeroRegistrado: () => boolean;
  leerPermiso: () => Promise<EstadoPermisoUbicacion>;
  pedirPermiso: () => Promise<EstadoPermisoUbicacion>;
  obtenerCoordenadas: () => Promise<CoordenadasViajero | null>;
  guardarUbicacion: (
    latitud: number | null,
    longitud: number | null,
    jwt: string,
  ) => Promise<void>;
  registrarError: (contexto: string, err: unknown) => void;
}

export interface CoordinadorUbicacion {
  sincronizar: (userId: string, jwt: string) => Promise<void>;
  invalidar: () => void;
}

export function crearCoordinadorUbicacion(puertos: PuertosUbicacion): CoordinadorUbicacion {
  let cadena: Promise<void> = Promise.resolve();
  let generacion = 0;
  let ultimo: { userId: string; clave: string } | null = null;

  function encolar(tarea: () => Promise<void>): Promise<void> {
    const ejecucion = cadena.then(tarea);
    cadena = ejecucion.then(
      () => undefined,
      () => undefined,
    );
    return ejecucion;
  }

  function invalidar(): void {
    generacion += 1;
    ultimo = null;
  }

  function sincronizar(userId: string, jwt: string): Promise<void> {
    const generacionAlIniciar = generacion;

    return encolar(async () => {
      if (!userId || !jwt || generacionAlIniciar !== generacion) {
        return;
      }
      if (!puertos.esViajeroRegistrado()) {
        return;
      }

      try {
        let permiso = await puertos.leerPermiso();
        if (generacionAlIniciar !== generacion) {
          return;
        }

        if (permiso !== 'granted' && permiso !== 'denied') {
          permiso = await puertos.pedirPermiso();
        }
        if (generacionAlIniciar !== generacion) {
          return;
        }

        if (permiso !== 'granted') {
          if (ultimo?.userId === userId && ultimo.clave === 'vacio') {
            return;
          }
          await puertos.guardarUbicacion(null, null, jwt);
          if (generacionAlIniciar !== generacion) {
            return;
          }
          ultimo = { userId, clave: 'vacio' };
          return;
        }

        if (ultimo?.userId === userId && ultimo.clave !== 'vacio') {
          return;
        }

        const coords = await puertos.obtenerCoordenadas();
        if (generacionAlIniciar !== generacion || !coords) {
          return;
        }
        if (!Number.isFinite(coords.latitud) || !Number.isFinite(coords.longitud)) {
          return;
        }

        const clave = `${coords.latitud.toFixed(4)},${coords.longitud.toFixed(4)}`;
        if (ultimo?.userId === userId && ultimo.clave === clave) {
          return;
        }

        await puertos.guardarUbicacion(coords.latitud, coords.longitud, jwt);
        if (generacionAlIniciar !== generacion) {
          return;
        }
        ultimo = { userId, clave };
      } catch (err) {
        puertos.registrarError('No se pudo actualizar la ubicación', err);
      }
    });
  }

  return { sincronizar, invalidar };
}
