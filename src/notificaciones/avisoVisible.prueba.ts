import {
  cerrarAvisoVisible,
  leerAvisoVisible,
  presentarAviso,
  vaciarAvisosVisibles,
} from './avisoVisible';
import type { AvisoEnPantalla } from './coordinadorRecepcion';

function assert(condicion: boolean, mensaje: string): void {
  if (!condicion) throw new Error(mensaje);
}

function aviso(id: string): AvisoEnPantalla {
  return {
    id,
    titulo: `Título ${id}`,
    mensaje: `Mensaje ${id}`,
    datos: { tipo: 'NUEVA_RESENA' },
    tipo: 'NUEVA_RESENA',
    servicioId: 'aaaaaaaaaaaaaaaaaaaaaaaa',
    resenaId: null,
  };
}

function colaOrdenada(): void {
  vaciarAvisosVisibles();
  presentarAviso(aviso('a'));
  presentarAviso(aviso('b'));
  presentarAviso(aviso('a'));
  assert(leerAvisoVisible()?.id === 'a', 'Solo se muestra el primer aviso.');
  cerrarAvisoVisible('a');
  assert(leerAvisoVisible()?.id === 'b', 'Al cerrarlo aparece el siguiente, sin solaparse.');
  cerrarAvisoVisible('otro');
  assert(leerAvisoVisible()?.id === 'b', 'Un cierre ajeno no descarta el aviso visible.');
  cerrarAvisoVisible('b');
  assert(leerAvisoVisible() === null, 'La cola queda vacía.');
}

function main(): void {
  colaOrdenada();
  console.log('pruebas-aviso-visible-ok');
}

main();
