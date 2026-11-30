import { StyleSheet } from 'react-native';
import { borderWidths, colors as c, fontSizes, fontWeights, radius, spacing } from './theme';

export const styles = StyleSheet.create({
  contenedor: { marginBottom: spacing.xs },
  anillo: {
    width: 124,
    height: 124,
    borderRadius: 62,
    borderWidth: borderWidths.heavy,
    borderColor: c.dorado,
    padding: 5,
    backgroundColor: c.crema,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 56,
    backgroundColor: c.azulOscuro,
    overflow: 'hidden',
  },
  imagen: { width: '100%', height: '100%' },
  inicial: { fontSize: fontSizes.avatar, fontWeight: fontWeights.extrabold, color: c.dorado },
  camara: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 32,
    height: 32,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.azulOscuro,
    borderWidth: borderWidths.thick,
    borderColor: c.crema,
  },
});
