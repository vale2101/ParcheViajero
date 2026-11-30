import { StyleSheet } from 'react-native';
import { borderWidths, colors, fontSizes, fontWeights, opacity, radius, sombra, spacing } from './theme';

export const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  primary: {
    backgroundColor: colors.azulOscuro,
    ...sombra,
  },
  secondary: {
    backgroundColor: colors.superficie,
    borderWidth: borderWidths.thick,
    borderColor: colors.dorado,
  },
  outline: {
    backgroundColor: colors.transparente,
    borderWidth: borderWidths.medium,
    borderColor: colors.azul,
  },
  disabled: {
    opacity: opacity.media,
  },
  pressed: {
    opacity: opacity.intensa,
  },
  text: {
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.semibold,
  },
  textPrimary: {
    color: colors.dorado,
  },
  textSecondary: {
    color: colors.azulOscuro,
  },
  textOutline: {
    color: colors.azul,
  },
});
