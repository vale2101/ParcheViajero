import { StyleSheet } from 'react-native';
import { borderWidths, colors as c, fontSizes, fontWeights, radius, sombra, spacing } from './theme';

export const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: borderWidths.thin,
    borderColor: c.borde,
    backgroundColor: c.superficie,
    padding: spacing.md,
    gap: spacing.tight,
    overflow: 'hidden',
    ...sombra,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  autor: { flex: 1, fontSize: fontSizes.base, fontWeight: fontWeights.bold, color: c.azulOscuro },
  fecha: { fontSize: fontSizes.sm, color: c.textoSec },
  comentario: { fontSize: fontSizes.base, color: c.texto, lineHeight: 20 },
  verMas: { fontSize: fontSizes.md, fontWeight: fontWeights.bold, color: c.azul, marginTop: spacing.xxs },
});
