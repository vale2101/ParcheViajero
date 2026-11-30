import { StyleSheet } from 'react-native';
import { borderWidths, colors as c, fontSizes, fontWeights, radius, sombra, spacing } from './theme';

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: c.transparente,
  },

  mapWrapper: {
    flex: 1,
    position: 'relative',
  },

  loadingBadge: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
  },

  loadingText: {
    fontSize: fontSizes.md,
    fontWeight: fontWeights.semibold,
    color: c.azul,
  },

  errorBanner: {
    position: 'absolute',
    top: 12,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    backgroundColor: c.superficie,
    borderWidth: borderWidths.thin,
    borderColor: c.rojoBorde,
    borderRadius: radius.lg,
    padding: spacing.md,
    ...sombra,
  },

  errorText: {
    flex: 1,
    fontSize: fontSizes.md,
    color: c.rojo,
  },

  retryText: {
    fontSize: fontSizes.md,
    fontWeight: fontWeights.bold,
    color: c.azul,
  },

  warningBanner: {
    position: 'absolute',
    top: 12,
    left: 16,
    right: 16,
    backgroundColor: c.doradoSuave,
    borderWidth: borderWidths.thin,
    borderColor: c.dorado,
    borderRadius: radius.lg,
    padding: spacing.base,
    ...sombra,
  },

  warningText: {
    fontSize: fontSizes.sm,
    color: c.texto,
    textAlign: 'center',
  },

  emptyCard: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: '30%',
    gap: spacing.md,
    backgroundColor: c.superficie,
    borderRadius: radius.pill,
    borderWidth: borderWidths.thin,
    borderColor: c.borde,
    padding: spacing.xl,
    ...sombra,
  },

  emptyTitle: {
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.extrabold,
    color: c.azulOscuro,
    textAlign: 'center',
  },

  emptyText: {
    fontSize: fontSizes.base,
    color: c.textoSec,
    textAlign: 'center',
  },

  infoCard: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    gap: spacing.xs,
    backgroundColor: c.superficie,
    borderRadius: radius.card,
    borderWidth: borderWidths.thin,
    borderColor: c.borde,
    padding: spacing.lg,
    ...sombra,
  },

  infoTitle: {
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.extrabold,
    color: c.azulOscuro,
  },

  infoText: {
    fontSize: fontSizes.md,
    color: c.textoSec,
  },
});

export default styles;
