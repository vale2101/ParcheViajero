export const spacing = {
  xxs: 2,
  xs: 4,
  tight: 6,
  sm: 8,
  base: 10,
  md: 12,
  inset: 14,
  lg: 16,
  relaxed: 18,
  section: 20,
  panel: 22,
  xl: 24,
  wide: 28,
  xxl: 32,
  block: 40,
  screen: 48,
} as const;

export type SpacingToken = (typeof spacing)[keyof typeof spacing];
