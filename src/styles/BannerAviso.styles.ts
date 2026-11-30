import { StyleSheet } from 'react-native';
import { borderWidths, colors, fontSizes, fontWeights, radius, shadows, spacing } from './theme';

export const styles = StyleSheet.create({
  capa: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 40,
  },
  tarjeta: {
    backgroundColor: colors.crema,
    borderRadius: radius.lg,
    borderWidth: borderWidths.thin,
    borderColor: colors.borde,
    borderLeftWidth: 4,
    borderLeftColor: colors.dorado,
    paddingHorizontal: spacing.inset,
    paddingTop: spacing.md,
    paddingBottom: spacing.inset,
    ...shadows.aviso
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.base,
    paddingRight: spacing.wide,
  },
  marca: {
    width: 36,
    height: 36,
    borderRadius: radius.banner,
    backgroundColor: colors.azul,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nombre: {
    flex: 1,
    fontSize: fontSizes.lg,
    fontWeight: fontWeights.extrabold,
    color: colors.azulOscuro,
  },
  cerrar: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulo: {
    marginTop: spacing.base,
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.extrabold,
    color: colors.texto,
  },
  mensaje: {
    marginTop: spacing.xs,
    fontSize: fontSizes.base,
    lineHeight: 20,
    color: colors.textoSec,
  },
  accion: {
    marginTop: spacing.sm,
    fontSize: fontSizes.base,
    fontWeight: fontWeights.bold,
    color: colors.azul,
  },
});
