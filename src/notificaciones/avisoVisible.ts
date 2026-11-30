import type { AvisoEnPantalla } from './coordinadorRecepcion';

let actual: AvisoEnPantalla | null = null;
let cola: AvisoEnPantalla[] = [];
const oyentes = new Set<() => void>();

function avisar(): void {
  oyentes.forEach((oyente) => oyente());
}

function yaEsta(id: string): boolean {
  return actual?.id === id || cola.some((aviso) => aviso.id === id);
}

export function presentarAviso(aviso: AvisoEnPantalla): void {
  if (!aviso.id || yaEsta(aviso.id)) return;
  if (!actual) {
    actual = aviso;
  } else {
    cola.push(aviso);
  }
  avisar();
}

export function cerrarAvisoVisible(id?: string): void {
  if (!actual) return;
  if (id && actual.id !== id) return;
  actual = cola.shift() ?? null;
  avisar();
}

export function leerAvisoVisible(): AvisoEnPantalla | null {
  return actual;
}

export function suscribirAvisoVisible(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

export function vaciarAvisosVisibles(): void {
  actual = null;
  cola = [];
  avisar();
}
