import { etiquetaHorario, evaluarHorario, relojBogota } from './horarioAtencion';

function assert(condicion: boolean, mensaje: string): void {
  if (!condicion) throw new Error(mensaje);
}

function enBogota(isoUtc: string) {
  return new Date(isoUtc);
}

function abierto(horario: string, isoUtc: string): boolean {
  const estado = evaluarHorario(horario, enBogota(isoUtc));
  assert(estado.disponible, `«${horario}» debía interpretarse en ${isoUtc}.`);
  return estado.disponible && estado.abierto;
}

function jornadaCompleta(): void {
  const horario = 'Lun a dom, 8am - 8pm';
  assert(abierto(horario, '2026-11-25T15:00:00.000Z'), 'Miércoles 10:00 en Bogotá está abierto.');
  assert(!abierto(horario, '2026-11-26T01:00:00.000Z'), 'Miércoles 20:00 en Bogotá ya cerró.');
  assert(abierto(horario, '2026-11-26T00:59:00.000Z'), 'Miércoles 19:59 en Bogotá sigue abierto.');
  assert(etiquetaHorario(evaluarHorario(horario, enBogota('2026-11-25T15:00:00.000Z'))) === 'ABIERTO', 'El letrero dice ABIERTO.');
  assert(etiquetaHorario(evaluarHorario(horario, enBogota('2026-11-26T01:00:00.000Z'))) === 'CERRADO', 'El letrero dice CERRADO.');
}

function soloEntreSemana(): void {
  const horario = 'Lunes a viernes 8:00 - 18:00';
  assert(abierto(horario, '2026-11-27T15:00:00.000Z'), 'Viernes 10:00 está abierto.');
  assert(!abierto(horario, '2026-11-28T15:00:00.000Z'), 'Sábado 10:00 está cerrado.');
}

function siempreAbierto(): void {
  const estado = evaluarHorario('Abierto 24 horas', enBogota('2026-11-29T08:30:00.000Z'));
  assert(estado.disponible && estado.abierto, '24 horas permanece abierto el domingo.');
}

function dobleJornada(): void {
  const horario = 'Lun-Vie 9:00-12:00 y 14:00-18:00';
  assert(!abierto(horario, '2026-11-25T18:00:00.000Z'), 'Miércoles 13:00 está entre turnos.');
  assert(abierto(horario, '2026-11-25T20:00:00.000Z'), 'Miércoles 15:00 está en el segundo turno.');
}

function cruzaMedianoche(): void {
  const horario = 'Vie 8pm - 2am';
  assert(abierto(horario, '2026-11-28T02:00:00.000Z'), 'Viernes 21:00 está abierto.');
  assert(abierto(horario, '2026-11-28T06:00:00.000Z'), 'Sábado 01:00 sigue abierto por el turno del viernes.');
  assert(!abierto(horario, '2026-11-28T08:00:00.000Z'), 'Sábado 03:00 ya cerró.');
  assert(!abierto(horario, '2026-11-26T21:00:00.000Z'), 'Jueves no atiende ese turno.');
}

function diaCerrado(): void {
  const horario = 'Lun a dom 10:00 - 20:00. Cerrado los lunes';
  assert(!abierto(horario, '2026-11-23T16:00:00.000Z'), 'El lunes permanece cerrado.');
  assert(abierto(horario, '2026-11-24T16:00:00.000Z'), 'El martes 11:00 está abierto.');
}

function horarioColoquial(): void {
  assert(abierto('de 8 a 5, lunes a viernes', '2026-11-25T18:00:00.000Z'), '«8 a 5» se lee como 8:00 a 17:00.');
  assert(!abierto('de 8 a 5, lunes a viernes', '2026-11-25T23:00:00.000Z'), 'A las 18:00 ya no atiende.');
}

function sinHorarioValido(): void {
  for (const horario of [undefined, '', '   ', 'Consultar en el local', 'precio 25000']) {
    const estado = evaluarHorario(horario, enBogota('2026-11-25T15:00:00.000Z'));
    assert(!estado.disponible, `«${horario ?? ''}» no es un horario válido.`);
    assert(etiquetaHorario(estado) === 'Horario no disponible', 'El letrero avisa que no hay horario.');
  }
}

function reloj(): void {
  const marca = relojBogota(new Date('2026-11-29T17:00:00.000Z'));
  assert(marca.dia === 0 && marca.minutos === 12 * 60, 'America/Bogota es UTC-5: domingo 12:00.');
}

jornadaCompleta();
soloEntreSemana();
siempreAbierto();
dobleJornada();
cruzaMedianoche();
diaCerrado();
horarioColoquial();
sinHorarioValido();
reloj();
