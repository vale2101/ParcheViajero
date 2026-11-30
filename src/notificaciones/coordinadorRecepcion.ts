import type { TipoUsuario } from '../api/usuario';
import { resolverDestinoAviso, type DestinoAviso } from './destinoAviso';

export interface AvisoRecibido {
  id: string;
  datos: unknown;
  origen: 'inicial' | 'toque';
}

export interface AvisoEnPantalla {
  id: string;
  titulo: string;
  mensaje: string;
  datos: unknown;
  tipo: string | null;
  servicioId: string | null;
  resenaId: string | null;
}

export interface SesionAviso {
  lista: boolean;
  rol: TipoUsuario | null;
}

export interface PuertosRecepcion {
  suscribirRecibida: (alRecibir: (aviso: AvisoEnPantalla) => void) => () => void;
  suscribirToque: (alTocar: (aviso: AvisoRecibido) => void) => () => void;
  leerToqueInicial: () => AvisoRecibido | null;
  limpiarToqueInicial: () => void;
  sesion: () => SesionAviso;
  publicarInicial: (destino: DestinoAviso | null) => void;
  presentar: (aviso: AvisoEnPantalla) => void;
  actualizarContador: () => void;
  navegar: (destino: DestinoAviso) => void;
  registrarError: (contexto: string, err: unknown) => void;
  marca: () => string;
}

export interface RecepcionAvisos {
  iniciar: () => void;
  detener: () => void;
  drenar: () => void;
  estaActiva: () => boolean;
}

export function crearRecepcionAvisos(puertos: PuertosRecepcion): RecepcionAvisos {
  let activa = false;
  let bajas: Array<() => void> = [];
  let cola: AvisoRecibido[] = [];
  let inicialPublicado = false;
  const procesados = new Set<string>();

  function iniciar(): void {
    if (activa) return;
    activa = true;

    const inicial = puertos.leerToqueInicial();
    if (inicial) encolar({ ...inicial, origen: 'inicial' });

    bajas.push(
      puertos.suscribirRecibida((aviso) => {
        const clave = `recibida:${aviso.id}`;
        if (!aviso.id || procesados.has(clave)) return;
        procesados.add(clave);
        try {
          puertos.presentar(aviso);
        } catch (err) {
          puertos.registrarError('No se pudo mostrar la notificación', err);
        }
        try {
          puertos.actualizarContador();
        } catch (err) {
          puertos.registrarError('No se pudo actualizar el contador', err);
        }
      }),
    );
    bajas.push(
      puertos.suscribirToque((aviso) => {
        encolar(aviso);
        drenar();
      }),
    );

    drenar();
  }

  function detener(): void {
    bajas.forEach((baja) => baja());
    bajas = [];
    activa = false;
  }

  function encolar(aviso: AvisoRecibido): void {
    if (!aviso.id || procesados.has(aviso.id)) return;
    if (cola.some((item) => item.id === aviso.id)) return;
    cola.push(aviso);
  }

  function drenar(): void {
    const sesion = puertos.sesion();
    if (!sesion.lista) return;

    if (!inicialPublicado) {
      const indice = cola.findIndex((aviso) => aviso.origen === 'inicial');
      const inicial = indice >= 0 ? cola[indice] : null;
      if (inicial) {
        cola.splice(indice, 1);
        procesados.add(inicial.id);
      }

      try {
        puertos.publicarInicial(inicial ? decidir(inicial, sesion.rol) : null);
        if (inicial) puertos.limpiarToqueInicial();
      } catch (err) {
        puertos.registrarError('No se pudo preparar la notificación inicial', err);
        try {
          puertos.publicarInicial(null);
        } catch {
          // La app sigue en su ruta habitual.
        }
      }
      inicialPublicado = true;
    }

    const pendientes = cola.splice(0);
    for (const aviso of pendientes) {
      if (procesados.has(aviso.id)) continue;
      procesados.add(aviso.id);
      const destino = decidir(aviso, sesion.rol);
      if (!destino) continue;
      try {
        puertos.navegar(destino);
        puertos.limpiarToqueInicial();
      } catch (err) {
        puertos.registrarError('No se pudo abrir la notificación', err);
      }
    }
  }

  function decidir(aviso: AvisoRecibido, rol: TipoUsuario | null): DestinoAviso | null {
    const decision = resolverDestinoAviso(aviso.datos, rol, puertos.marca());
    return decision.accion === 'navegar' ? decision.destino : null;
  }

  return {
    iniciar,
    detener,
    drenar,
    estaActiva: () => activa,
  };
}
