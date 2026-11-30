import { colors } from './colors';

export const fontSizes = {
  badge: 9,
  micro: 10,
  caption: 11,
  sm: 12,
  md: 13,
  base: 14,
  lg: 15,
  xl: 16,
  lead: 17,
  xxl: 18,
  subtitulo: 19,
  titulo: 20,
  display: 22,
  tituloGrande: 24,
  hero: 26,
  destacado: 28,
  avatar: 44,
} as const;

export const fontWeights = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
} as const;

export const fontFamilies = {
  fredokaBold: 'Fredoka_700Bold',
} as const;

export const typography = {
  titulo: { fontSize: fontSizes.display, fontWeight: fontWeights.extrabold, color: colors.azulOscuro },
  subtitulo: { fontSize: fontSizes.xl, fontWeight: fontWeights.bold, color: colors.azulOscuro },
  cuerpo: { fontSize: fontSizes.base, fontWeight: fontWeights.regular, color: colors.texto },
  caption: { fontSize: fontSizes.sm, fontWeight: fontWeights.medium, color: colors.textoSec },
} as const;

export type FontSizeToken = (typeof fontSizes)[keyof typeof fontSizes];
export type FontWeightToken = (typeof fontWeights)[keyof typeof fontWeights];
