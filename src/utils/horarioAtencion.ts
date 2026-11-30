const OFFSET_BOGOTA_MS = 5 * 60 * 60 * 1000;
const MINUTOS_DIA = 24 * 60;
const TODOS_LOS_DIAS = [0, 1, 2, 3, 4, 5, 6];

const DIA_ALT =
  'domingos|domingo|dom|lunes|lun|martes|mar|miercoles|mie|jueves|jue|viernes|vie|sabados|sabado|sab';

const MAPA_DIAS: Record<string, number> = {
  dom: 0,
  domingo: 0,
  domingos: 0,
  lun: 1,
  lunes: 1,
  mar: 2,
  martes: 2,
  mie: 3,
  miercoles: 3,
  jue: 4,
  jueves: 4,
  vie: 5,
  viernes: 5,
  sab: 6,
  sabado: 6,
  sabados: 6,
};

interface Franja {
  dias: Set<number>;
  inicio: number;
  fin: number;
}

export type EstadoHorario =
  | { disponible: false }
  | { disponible: true; abierto: boolean };

export function relojBogota(fecha: Date): { dia: number; minutos: number } {
  const bogota = new Date(fecha.getTime() - OFFSET_BOGOTA_MS);
  return {
    dia: bogota.getUTCDay(),
    minutos: bogota.getUTCHours() * 60 + bogota.getUTCMinutes(),
  };
}

export function evaluarHorario(horario: string | undefined, ahora = new Date()): EstadoHorario {
  const franjas = interpretarHorario(horario);
  if (!franjas) return { disponible: false };
  const { dia, minutos } = relojBogota(ahora);
  return { disponible: true, abierto: franjas.some((franja) => cubre(franja, dia, minutos)) };
}

export function etiquetaHorario(estado: EstadoHorario): 'ABIERTO' | 'CERRADO' | 'Horario no disponible' {
  if (!estado.disponible) return 'Horario no disponible';
  return estado.abierto ? 'ABIERTO' : 'CERRADO';
}

export function milisegundosHastaProximoMinuto(ahora = Date.now()): number {
  return 60_000 - (ahora % 60_000) + 250;
}

function interpretarHorario(horario: string | undefined): Franja[] | null {
  const texto = normalizar(horario);
  if (!texto) return null;

  const { limpio, cerrados } = extraerCerrados(texto);
  const es24 = /\b24\s*h(?:oras|rs)?\b|\btodo el dia\b|\bsiempre abierto\b/.test(limpio);
  const sinUnidad = limpio.replace(/(\d{1,2}(?::\d{2})?)\s*h(?:oras|rs)\b/g, '$1');
  const rangos = buscarRangos(sinUnidad);

  let franjas: Franja[] = [];
  if (rangos.length > 0) {
    let cursor = 0;
    let ultimos: number[] | null = null;
    for (let i = 0; i < rangos.length; i += 1) {
      const rango = rangos[i]!;
      const siguiente = rangos[i + 1]?.indice ?? sinUnidad.length;
      const antes = extraerDias(sinUnidad.slice(cursor, rango.indice));
      const despues = extraerDias(sinUnidad.slice(rango.indice + rango.largo, siguiente));
      const mencionados = antes.length > 0 ? antes : despues;
      const dias = mencionados.length > 0 ? mencionados : (ultimos ?? TODOS_LOS_DIAS);
      if (mencionados.length > 0) ultimos = mencionados;
      cursor = antes.length === 0 && despues.length > 0 ? siguiente : rango.indice + rango.largo;
      franjas.push({ dias: new Set(dias), inicio: rango.inicio, fin: rango.fin });
    }
  } else if (es24) {
    const dias = extraerDias(limpio);
    franjas = [{ dias: new Set(dias.length > 0 ? dias : TODOS_LOS_DIAS), inicio: 0, fin: MINUTOS_DIA }];
  }

  if (cerrados.length > 0) {
    for (const franja of franjas) {
      for (const dia of cerrados) franja.dias.delete(dia);
    }
  }

  franjas = franjas.filter((franja) => franja.dias.size > 0);
  return franjas.length > 0 ? franjas : null;
}

function cubre(franja: Franja, dia: number, minutos: number): boolean {
  if (franja.fin <= MINUTOS_DIA) {
    return franja.dias.has(dia) && minutos >= franja.inicio && minutos < franja.fin;
  }
  if (franja.dias.has(dia) && minutos >= franja.inicio) return true;
  const ayer = (dia + 6) % 7;
  return franja.dias.has(ayer) && minutos < franja.fin - MINUTOS_DIA;
}

function normalizar(horario: string | undefined): string {
  if (!horario) return '';
  return horario
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(\d{1,2}(?::\d{2})?)\s*a\s*\.?\s*m\b\.?/g, '$1am')
    .replace(/\b(\d{1,2}(?::\d{2})?)\s*p\s*\.?\s*m\b\.?/g, '$1pm')
    .replace(/\ba\s*\.\s*m\s*\.?\b/g, 'am')
    .replace(/\bp\s*\.\s*m\s*\.?\b/g, 'pm')
    .replace(/\s+/g, ' ')
    .trim();
}

function extraerCerrados(texto: string): { limpio: string; cerrados: number[] } {
  const re = new RegExp(
    `\\bcerrad[oa]s?(?:\\s+(?:el|los|las|la))?\\s+((?:${DIA_ALT})(?:\\s*(?:,|y|e|a|al|-|–)\\s*(?:${DIA_ALT}))*)`,
    'gi',
  );
  const cerrados: number[] = [];
  const limpio = texto.replace(re, (_coincidencia, lista: string) => {
    cerrados.push(...extraerDias(lista));
    return ' ';
  });
  return { limpio, cerrados: [...new Set(cerrados)] };
}

function extraerDias(fragmento: string): number[] {
  const encontrados: number[] = [];
  const usados = new Array(fragmento.length).fill(false);
  const rangoRe = new RegExp(`\\b(${DIA_ALT})\\b\\s*(?:a|al|-|–)\\s*\\b(${DIA_ALT})\\b`, 'gi');
  for (const coincidencia of fragmento.matchAll(rangoRe)) {
    const desde = MAPA_DIAS[coincidencia[1]!];
    const hasta = MAPA_DIAS[coincidencia[2]!];
    const inicio = coincidencia.index ?? 0;
    for (let i = inicio; i < inicio + coincidencia[0].length; i += 1) usados[i] = true;
    let dia = desde;
    for (let n = 0; n < 7; n += 1) {
      encontrados.push(dia!);
      if (dia === hasta) break;
      dia = (dia! + 1) % 7;
    }
  }

  const suelto = new RegExp(`\\b(${DIA_ALT})\\b`, 'gi');
  for (const coincidencia of fragmento.matchAll(suelto)) {
    const inicio = coincidencia.index ?? 0;
    if (usados[inicio]) continue;
    encontrados.push(MAPA_DIAS[coincidencia[1]!]!);
  }

  return [...new Set(encontrados)];
}

interface RangoHorario {
  inicio: number;
  fin: number;
  indice: number;
  largo: number;
}

function buscarRangos(texto: string): RangoHorario[] {
  const time = String.raw`(\d{1,2})(?::(\d{2}))?\s*(am|pm)?`;
  const re = new RegExp(String.raw`\b${time}\s*(?:-|–|a|hasta)\s*${time}\b`, 'gi');
  const rangos: RangoHorario[] = [];

  for (const coincidencia of texto.matchAll(re)) {
    const ampm1 = coincidencia[3]?.toLowerCase();
    const ampm2 = coincidencia[6]?.toLowerCase();
    let inicio = aMinutos(coincidencia[1]!, coincidencia[2], ampm1);
    let fin = aMinutos(coincidencia[4]!, coincidencia[5], ampm2);
    if (inicio === null || fin === null || inicio === fin) continue;

    if (!ampm1 && !ampm2 && fin < inicio && inicio < 12 * 60 && fin <= 12 * 60) {
      fin += 12 * 60;
    }
    if (fin <= inicio) fin += MINUTOS_DIA;
    if (fin <= inicio) continue;

    rangos.push({
      inicio,
      fin,
      indice: coincidencia.index ?? 0,
      largo: coincidencia[0].length,
    });
  }

  return rangos;
}

function aMinutos(horaTexto: string, minutosTexto: string | undefined, ampm: string | undefined): number | null {
  let hora = Number(horaTexto);
  const minutos = minutosTexto ? Number(minutosTexto) : 0;
  if (!Number.isInteger(hora) || !Number.isInteger(minutos) || minutos > 59) return null;

  if (ampm) {
    const tarde = ampm.startsWith('p');
    if (hora < 1 || hora > 12) return null;
    if (hora === 12) hora = tarde ? 12 : 0;
    else if (tarde) hora += 12;
  } else if (hora === 24 && minutos === 0) {
    return MINUTOS_DIA;
  } else if (hora > 23) {
    return null;
  }

  return hora * 60 + minutos;
}
