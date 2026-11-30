type Listener = () => void;

const listeners = new Set<Listener>();

export function notificarResenasCambiadas() {
  listeners.forEach((listener) => listener());
}

export function suscribirResenasCambiadas(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
