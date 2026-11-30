import { StyleSheet } from 'react-native';
import { borderWidths, colors, fontSizes, fontWeights, radius, sombra, spacing } from './theme';

export const styles = StyleSheet.create({
  screen: { flex: 1 },
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  volver: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cuerpo: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
    width: '100%',
  },
  tarjeta: {
    backgroundColor: colors.superficie,
    borderRadius: radius.lg,
    borderWidth: borderWidths.thin,
    borderColor: colors.borde,
    padding: spacing.lg,
    gap: spacing.sm,
    ...sombra,
  },
  tarjetaNueva: {
    backgroundColor: colors.crema,
    borderColor: colors.dorado,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  chip: {
    backgroundColor: colors.azulSuave,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  chipTexto: {
    fontSize: fontSizes.caption,
    fontWeight: fontWeights.extrabold,
    color: colors.azulOscuro,
  },
  punto: {
    width: 8,
    height: 8,
    borderRadius: radius.dot,
    backgroundColor: colors.dorado,
  },
  titulo: {
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.bold,
    color: colors.azulOscuro,
  },
  tituloNuevo: {
    fontWeight: fontWeights.extrabold,
  },
  mensaje: {
    fontSize: fontSizes.base,
    color: colors.texto,
    lineHeight: 20,
  },
  fecha: {
    fontSize: fontSizes.sm,
    color: colors.textoSec,
  },
  pie: {
    marginTop: spacing.xs,
    fontSize: fontSizes.md,
    fontWeight: fontWeights.bold,
    color: colors.azul,
  },
});
