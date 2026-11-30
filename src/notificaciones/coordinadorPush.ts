export interface PuertosPush {
  esPlataformaCompatible: () => boolean;
  asegurarCanal: () => Promise<void>;
  leerPermiso: () => Promise<string>;
  pedirPermiso: () => Promise<string>;
  obtenerExpoPushToken: () => Promise<string | null>;
  guardarToken: (tokenPush: string | null, jwt?: string) => Promise<void>;
  registrarError: (contexto: string, err: unknown) => void;
  diagnosticar?: (paso: string, detalle?: Record<string, string>) => void;
}

export interface CoordinadorPush {
  registrar: (userId: string) => Promise<void>;
  eliminar: (jwt: string | null) => Promise<void>;
  invalidar: () => void;
}

const TOKEN_EXPO = /^Expo(nent)?PushToken\[[^\]]+\]$/;

export function enmascararTokenPush(token: string): string {
  const coincidencia = /^Expo(?:nent)?PushToken\[([^\]]+)\]$/.exec(token);
  if (!coincidencia) {
    return 'formato-no-expo';
  }
  return `ExpoPushToken[${coincidencia[1].slice(0, 4)}…]`;
}

export function crearCoordinadorPush(puertos: PuertosPush): CoordinadorPush {
  let cadena: Promise<void> = Promise.resolve();
  let generacion = 0;
  let ultimo: { userId: string; token: string } | null = null;
  let permisoDescartado = false;

  function informar(paso: string, detalle?: Record<string, string>): void {
    puertos.diagnosticar?.(paso, detalle);
  }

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
    permisoDescartado = false;
  }

  function registrar(userId: string): Promise<void> {
    const generacionAlIniciar = generacion;

    return encolar(async () => {
      if (!userId || generacionAlIniciar !== generacion) {
        return;
      }
      if (!puertos.esPlataformaCompatible()) {
        informar('plataforma-no-compatible');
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

        // En Android, getPermissionsAsync devuelve "denied" antes del primer
        // aviso. Hay que llamar a requestPermissionsAsync salvo que esta sesión
        // ya lo haya pedido y el permiso siga sin concederse.
        if (permiso !== 'granted') {
          if (permisoDescartado) {
            informar('permiso-no-concedido', { status: permiso, solicitud: 'omitida' });
            return;
          }

          permiso = await puertos.pedirPermiso();
          if (generacionAlIniciar !== generacion) {
            return;
          }
          if (permiso !== 'granted') {
            permisoDescartado = true;
            informar('permiso-no-concedido', { status: permiso, solicitud: 'realizada' });
            return;
          }
        }

        const obtenido = await puertos.obtenerExpoPushToken();
        if (generacionAlIniciar !== generacion) {
          return;
        }
        const token = typeof obtenido === 'string' ? obtenido.trim() : '';
        if (!TOKEN_EXPO.test(token)) {
          puertos.registrarError(
            'No se pudo registrar el token push',
            new Error(
              obtenido == null
                ? 'No se generó un Expo Push Token.'
                : 'El token obtenido no tiene formato de Expo.',
            ),
          );
          return;
        }
        if (ultimo?.userId === userId && ultimo.token === token) {
          informar('token-ya-registrado', { token: enmascararTokenPush(token) });
          return;
        }

        informar('envio-token', { token: enmascararTokenPush(token) });
        await puertos.guardarToken(token);
        if (generacionAlIniciar !== generacion) {
          return;
        }
        ultimo = { userId, token };
        informar('registro-aceptado', { token: enmascararTokenPush(token) });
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
