export const radius = {
  hair: 1,
  xs: 2,
  foto: 3,
  dot: 4,
  polaroid: 5,
  letrero: 6,
  sm: 8,
  banner: 10,
  md: 12,
  control: 14,
  lg: 16,
  card: 18,
  pill: 20,
  xl: 24,
} as const;

export const borderWidths = {
  thin: 1,
  medium: 1.5,
  thick: 2,
  heavy: 3,
} as const;

export type RadiusToken = (typeof radius)[keyof typeof radius];
export type BorderWidthToken = (typeof borderWidths)[keyof typeof borderWidths];
