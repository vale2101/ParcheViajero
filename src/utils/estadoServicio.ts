import { colors } from '../styles/theme';
import type { Ionicons } from '@expo/vector-icons';
import type { EstadoAprobacion } from '../api/servicio';

export interface EstadoVisual {
  texto: string;
  icono: keyof typeof Ionicons.glyphMap;
  fg: string;
  bg: string;
  borde: string;
}

export const ESTADOS: Record<EstadoAprobacion, EstadoVisual> = {
  pendiente: {
    texto: 'Pendiente de aprobación',
    icono: 'time-outline',
    fg: colors.marron,
    bg: colors.pendienteFondo,
    borde: colors.oro,
  },
  aprobado: {
    texto: 'Aprobado',
    icono: 'checkmark-circle',
    fg: colors.verde,
    bg: colors.verdeSuave,
    borde: colors.verdeBorde,
  },
  rechazado: {
    texto: 'Rechazado',
    icono: 'close-circle',
    fg: colors.rojo,
    bg: colors.rojoSuave,
    borde: colors.rojoBorde,
  },
};

export function getEstadoVisual(estado?: EstadoAprobacion): EstadoVisual {
  return ESTADOS[estado ?? 'pendiente'];
}