import { StyleSheet } from 'react-native';
import { colors, fontSizes, fontWeights, radius } from './theme';

export const styles = StyleSheet.create({
  boton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 16,
    height: 16,
    borderRadius: radius.sm,
    paddingHorizontal: 3,
    backgroundColor: colors.dorado,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTexto: {
    fontSize: fontSizes.badge,
    fontWeight: fontWeights.extrabold,
    color: colors.texto,
  },
});
