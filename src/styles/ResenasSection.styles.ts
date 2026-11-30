import { borderWidths, colors, fontSizes, fontWeights, radius, spacing } from './theme';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: {
    gap: spacing.base,
  },

  sectionTitle: {
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.bold,
    color: colors.azulMarca,
  },

  input: {
    borderRadius: radius.md,
    borderWidth: borderWidths.thick,
    borderColor: colors.bordeCalido,
    backgroundColor: colors.superficieCalida,
    padding: spacing.inset,
    fontSize: fontSizes.lg,
    color: colors.textoNeutral,
  },

  resultsList: {
    maxHeight: 240,
  },

  placeholder: {
    color: colors.placeholderGris,
    fontSize: fontSizes.md,
    textAlign: 'center',
    marginVertical: spacing.md,
  },

  resultCard: {
    borderRadius: radius.md,
    borderWidth: borderWidths.thick,
    borderColor: colors.bordeCalido,
    backgroundColor: colors.superficieCalida,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },

  resultName: {
    fontSize: fontSizes.lg,
    fontWeight: fontWeights.semibold,
    color: colors.azulMarca,
  },

  resultSubtitle: {
    fontSize: fontSizes.sm,
    color: colors.placeholderGris,
    marginTop: spacing.xxs,
  },
});
