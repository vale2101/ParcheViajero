import { borderWidths, colors, fontSizes, fontWeights, radius, spacing } from './theme';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: { gap: spacing.tight },
  label: { fontSize: fontSizes.base, fontWeight: fontWeights.semibold, color: colors.azulMarca },
  input: {
    borderRadius: radius.md,
    borderWidth: borderWidths.thick,
    backgroundColor: colors.superficieCalida,
    padding: spacing.inset,
    justifyContent: 'center',
  },
  inputIdle: { borderColor: colors.bordeCalido },
  inputError: { borderColor: colors.rojoBorde },
  valueText: { fontSize: fontSizes.xl, color: colors.textoNeutral },
  placeholderText: { fontSize: fontSizes.xl, color: colors.placeholderGris },
  errorText: { fontSize: fontSizes.sm, fontWeight: fontWeights.medium, color: colors.corazon },
  backdrop: {
    flex: 1,
    backgroundColor: colors.veloMedio,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.superficieCalida,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.section,
    maxHeight: '60%',
    zIndex: 1,
  },
  sheetTitle: {
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.bold,
    color: colors.azulMarca,
    marginBottom: spacing.md,
  },
  option: {
    paddingVertical: spacing.inset,
    borderBottomWidth: 1,
    borderBottomColor: colors.bordeCalido,
  },
  optionText: { fontSize: fontSizes.lg, color: colors.textoNeutral },
  optionTextActive: { color: colors.azulMarca, fontWeight: fontWeights.bold },
});
