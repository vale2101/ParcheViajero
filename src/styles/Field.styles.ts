
import { borderWidths, colors, fontSizes, fontWeights, radius, spacing } from './theme';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: {
    gap: spacing.tight,
  },
  label: {
    fontSize: fontSizes.base,
    fontWeight: fontWeights.semibold,
    color: colors.azulMarca,
  },
  input: {
    borderRadius: radius.md,
    borderWidth: borderWidths.thick,
    backgroundColor: colors.superficieCalida,
    padding: spacing.inset,
    fontSize: fontSizes.xl,
    color: colors.textoNeutral,
  },
  inputIdle: {
    borderColor: colors.bordeCalido,
  },
  inputFocused: {
    borderColor: colors.oro,
  },
  inputError: {
    borderColor: colors.rojoBorde,
  },
  errorText: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.medium,
    color: colors.corazon,
  },
});
