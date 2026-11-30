import { borderWidths, colors, fontSizes, fontWeights, radius, spacing } from './theme';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: radius.md,
    borderWidth: borderWidths.thick,
    borderColor: colors.bordeCalido,
    overflow: 'hidden',
  },
  option: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    backgroundColor: colors.superficieCalida,
  },
  optionActive: {
    backgroundColor: colors.azulMarca,
  },
  text: {
    fontSize: fontSizes.base,
    fontWeight: fontWeights.semibold,
    color: colors.azulMarca,
  },
  textActive: {
    color: colors.oro,
  },
});
