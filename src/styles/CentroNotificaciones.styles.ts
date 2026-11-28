import { StyleSheet } from 'react-native';
import { colors, radius, sombra, spacing } from './theme';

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
    borderWidth: 1,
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
    paddingVertical: 2,
  },
  chipTexto: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.azulOscuro,
  },
  punto: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.dorado,
  },
  titulo: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.azulOscuro,
  },
  tituloNuevo: {
    fontWeight: '800',
  },
  mensaje: {
    fontSize: 14,
    color: colors.texto,
    lineHeight: 20,
  },
  fecha: {
    fontSize: 12,
    color: colors.textoSec,
  },
  pie: {
    marginTop: spacing.xs,
    fontSize: 13,
    fontWeight: '700',
    color: colors.azul,
  },
});
