import type { ViewStyle } from 'react-native';
import { colors } from './colors';

export const elevation = {
  ninguna: 0,
  reposo: 2,
  media: 3,
  polaroid: 4,
  postal: 5,
  aviso: 6,
  alta: 8,
  modal: 10,
} as const;

export const sombra = {
  shadowColor: colors.sombraTinta,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.08,
  shadowRadius: 6,
  elevation: elevation.reposo,
} as const satisfies ViewStyle;

export const shadows = {
  suave: sombra,
  polaroid: {
    shadowColor: colors.sombraTinta,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 5,
    elevation: elevation.polaroid,
  },
  postal: {
    shadowColor: colors.sombraTinta,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: elevation.postal,
  },
  modal: {
    shadowColor: colors.negro,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: elevation.modal,
  },
  cristal: {
    shadowColor: colors.negro,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: elevation.media,
  },
  flotante: {
    shadowColor: colors.negro,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: elevation.polaroid,
  },
  hoja: {
    shadowColor: colors.negro,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: elevation.alta,
  },
  cinta: {
    shadowColor: colors.doradoTexto,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.28,
    shadowRadius: 2,
    elevation: elevation.media,
  },
  aviso: {
    shadowColor: colors.sombraTinta,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: elevation.aviso,
  },
  ninguna: {
    shadowOpacity: 0,
    elevation: elevation.ninguna,
  },
} as const satisfies Record<string, ViewStyle>;

export type ElevationToken = (typeof elevation)[keyof typeof elevation];
