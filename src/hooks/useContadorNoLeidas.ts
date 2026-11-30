import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { contarNoLeidas } from '../api/notificacion';
import { logError } from '../utils/errorApp';

let total = 0;
let generacion = 0;
let vuelo: Promise<void> | null = null;
let pendiente = false;
let escuchas = 0;
let appState: { remove: () => void } | null = null;
const oyentes = new Set<() => void>();

function avisar(): void {
  oyentes.forEach((oyente) => oyente());
}

export function reiniciarContadorNoLeidas(): void {
  generacion += 1;
  vuelo = null;
  pendiente = false;
  total = 0;
  avisar();
}

export function refrescarNoLeidas(): Promise<void> {
  if (vuelo) {
    pendiente = true;
    return vuelo;
  }

  const generacionActual = generacion;
  vuelo = contarNoLeidas()
    .then((respuesta) => {
      if (generacionActual !== generacion) return;
      total = Number.isFinite(respuesta.total) ? respuesta.total : 0;
      avisar();
    })
    .catch((err: unknown) => {
      logError('No se pudo consultar las notificaciones sin leer', err);
    })
    .finally(() => {
      if (generacionActual !== generacion) return;
      vuelo = null;
      if (!pendiente) return;
      pendiente = false;
      void refrescarNoLeidas();
    });
  return vuelo;
}

function suscribir(oyente: () => void): () => void {
  oyentes.add(oyente);
  escuchas += 1;
  if (escuchas === 1) {
    void refrescarNoLeidas();
    appState = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') void refrescarNoLeidas();
    });
  }
  return () => {
    oyentes.delete(oyente);
    escuchas -= 1;
    if (escuchas === 0) {
      appState?.remove();
      appState = null;
    }
  };
}

export function useContadorNoLeidas(): number {
  return useSyncExternalStore(suscribir, () => total, () => 0);
}
