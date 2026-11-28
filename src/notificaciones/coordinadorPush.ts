export interface PuertosPush {
  esPlataformaCompatible: () => boolean;
  asegurarCanal: () => Promise<void>;
  leerPermiso: () => Promise<string>;
  pedirPermiso: () => Promise<string>;
  obtenerExpoPushToken: () => Promise<string>;
  guardarToken: (tokenPush: string | null, jwt?: string) => Promise<void>;
  registrarError: (contexto: string, err: unknown) => void;
}

export interface CoordinadorPush {
  registrar: (userId: string) => Promise<void>;
  eliminar: (jwt: string | null) => Promise<void>;
  invalidar: () => void;
}

const TOKEN_EXPO = /^Expo(nent)?PushToken\[[^\]]+\]$/;

export function crearCoordinadorPush(puertos: PuertosPush): CoordinadorPush {
  let cadena: Promise<void> = Promise.resolve();
  let generacion = 0;
  let ultimo: { userId: string; token: string } | null = null;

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

  function registrar(userId: string): Promise<void> {
    const generacionAlIniciar = generacion;

    return encolar(async () => {
      if (!userId || generacionAlIniciar !== generacion) {
        return;
      }
      if (!puertos.esPlataformaCompatible()) {
        return;
      }

      try {
        await puertos.asegurarCanal();
        if (generacionAlIniciar !== generacion) {
          return;
        }

        let permiso = await puertos.leerPermiso();
        if (generacionAlIniciar !== generacion) {
          return;
        }

        if (permiso === 'denied') {
          return;
        }

        if (permiso !== 'granted') {
          permiso = await puertos.pedirPermiso();
        }
        if (generacionAlIniciar !== generacion || permiso !== 'granted') {
          return;
        }

        const token = (await puertos.obtenerExpoPushToken()).trim();
        if (generacionAlIniciar !== generacion) {
          return;
        }
        if (!TOKEN_EXPO.test(token)) {
          puertos.registrarError(
            'No se pudo registrar el token push',
            new Error('El token obtenido no tiene formato de Expo.'),
          );
          return;
        }
        if (ultimo?.userId === userId && ultimo.token === token) {
          return;
        }

        await puertos.guardarToken(token);
        if (generacionAlIniciar !== generacion) {
          return;
        }
        ultimo = { userId, token };
      } catch (err) {
        puertos.registrarError('No se pudo registrar el token push', err);
      }
    });
  }

  function eliminar(jwt: string | null): Promise<void> {
    invalidar();

    return encolar(async () => {
      if (!jwt) {
        return;
      }

      try {
        await puertos.guardarToken(null, jwt);
      } catch (err) {
        puertos.registrarError('No se pudo eliminar el token push', err);
      }
    });
  }

  return { registrar, eliminar, invalidar };
}
