import type { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../styles/theme';

export interface CategoriaVisual {
  emoji: string;
  color: string;
}

export interface CategoriaStickerVisual {
  icono: keyof typeof MaterialCommunityIcons.glyphMap;
  fondo: string;
  borde: string;
  texto: string;
}


const MAPA_CATEGORIAS: Record<string, CategoriaVisual> = {
  restaurante: { emoji: '🍴', color: colors.azulMarca },
  hotel: { emoji: '🛏️', color: colors.violeta },
  'atractivo turístico': { emoji: '📍', color: colors.verdeBorde },
  cafetería: { emoji: '☕', color: colors.marron },
  bar: { emoji: '🍺', color: colors.ambar },
};

const DEFAULT_VISUAL: CategoriaVisual = { emoji: '📍', color: colors.azulMarca };

export const DESTACADO_VISUAL: CategoriaVisual = { emoji: '⭐', color: colors.oro };

export function getCategoriaVisual(nombreCategoria?: string): CategoriaVisual {
  if (!nombreCategoria) return DEFAULT_VISUAL;
  return MAPA_CATEGORIAS[nombreCategoria.trim().toLowerCase()] ?? DEFAULT_VISUAL;
}

const STICKERS: Record<string, CategoriaStickerVisual> = {
  cafeteria: { icono: 'coffee-outline', fondo: colors.doradoSuave, borde: colors.dorado, texto: colors.doradoTexto },
  restaurante: { icono: 'silverware-fork-knife', fondo: colors.fondoRestaurante, borde: colors.bordeRestaurante, texto: colors.textoRestaurante },
  hotel: { icono: 'bed-outline', fondo: colors.azulSuave, borde: colors.bordeHotel, texto: colors.azul },
  alojamiento: { icono: 'bed-outline', fondo: colors.azulSuave, borde: colors.bordeHotel, texto: colors.azul },
  hospedaje: { icono: 'bed-outline', fondo: colors.azulSuave, borde: colors.bordeHotel, texto: colors.azul },
  'atractivo turistico': { icono: 'terrain', fondo: colors.verdeSuave, borde: colors.bordeTurismo, texto: colors.verde },
  turismo: { icono: 'terrain', fondo: colors.verdeSuave, borde: colors.bordeTurismo, texto: colors.verde },
  bar: { icono: 'beer-outline', fondo: colors.beige, borde: colors.borde, texto: colors.azulOscuro },
};

const STICKER_GENERICO: CategoriaStickerVisual = {
  icono: 'tag-outline',
  fondo: colors.crema,
  borde: colors.borde,
  texto: colors.azulOscuro,
};

function claveCategoria(nombre: string): string {
  return nombre
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function getCategoriaSticker(nombreCategoria?: string): CategoriaStickerVisual {
  if (!nombreCategoria) return STICKER_GENERICO;
  return STICKERS[claveCategoria(nombreCategoria)] ?? STICKER_GENERICO;
}