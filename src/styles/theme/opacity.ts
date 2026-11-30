export const opacity = {
  muyDebil: 0.14,
  debil: 0.42,
  baja: 0.45,
  media: 0.5,
  mediaAlta: 0.55,
  cargando: 0.6,
  atenuada: 0.7,
  presion: 0.75,
  elevada: 0.78,
  alta: 0.8,
  intensa: 0.85,
  casiSolida: 0.9,
  solidoSuave: 0.92,
} as const;

export type OpacityToken = (typeof opacity)[keyof typeof opacity];
