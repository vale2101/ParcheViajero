import { StyleSheet } from 'react-native';
import { borderWidths, fontSizes, fontWeights, radius, rotations, sombra, spacing } from './theme';

export const styles = StyleSheet.create({
  sticker: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    maxWidth: '100%',
    gap: 5,
    marginVertical: spacing.xxs,
    paddingLeft: 7,
    paddingRight: 9,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: borderWidths.thin,
    transform: [{ rotate: rotations.sticker }],
    ...sombra,
  },
  texto: {
    flexShrink: 1,
    minWidth: 0,
    fontSize: fontSizes.sm,
    lineHeight: 16,
    fontWeight: fontWeights.bold,
  },
});
