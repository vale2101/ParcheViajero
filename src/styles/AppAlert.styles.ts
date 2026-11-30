import { borderWidths, colors, fontSizes, fontWeights, radius, spacing } from './theme';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.velo,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    backgroundColor: colors.cremaPapel,
    borderRadius: radius.xl,
    borderWidth: borderWidths.thick,
    borderColor: colors.bordeCalido,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    fontSize: fontSizes.xxl,
    fontWeight: fontWeights.bold,
    color: colors.azulTitulo,
    textAlign: 'center',
  },
  text: {
    fontSize: fontSizes.base,
    color: colors.textoNeutral,
    lineHeight: 21,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.base,
    width: '100%',
    marginTop: spacing.sm,
  },
  actionBtn: {
    flex: 1,
  },
  confirmBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    padding: spacing.lg,
    minHeight: 52,
  },
  confirmPeligro: {
    backgroundColor: colors.corazon,
  },
  confirmExito: {
    backgroundColor: colors.verde,
  },
  confirmText: {
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.semibold,
    color: colors.blanco,
  },
});
