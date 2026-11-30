const amplia = '14deg';

export const rotations = {
  recto: '0deg',
  sello: '2deg',
  sticker: '-2deg',
  postalAlterna: '2.5deg',
  leve: '-3deg',
  servicio: '-4deg',
  mini: '-5deg',
  cintaAlterna: '7deg',
  stickerAdmin: '8deg',
  cinta: '-8deg',
  polaroid: '-7deg',
  ampliaNegativa: '-14deg',
  amplia,
  cintaAdmin: amplia,
  gesto: amplia,
  selloPasar: '-18deg',
  selloFavorito: '18deg',
  vuelta: '360deg',
} as const;

export type RotationToken = (typeof rotations)[keyof typeof rotations];
