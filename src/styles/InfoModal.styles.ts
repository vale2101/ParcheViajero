import { colors, fontSizes, fontWeights, radius, shadows, spacing } from './theme';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.veloFuerte,
  },
  container: {
    position: 'absolute',
    left: '10%',
    right: '10%',
    backgroundColor: colors.blanco,
    borderRadius: radius.lg,
    padding: spacing.section,
    ...shadows.hoja
  },
  content: {
    marginBottom: spacing.section,
  },
  title: {
    fontSize: fontSizes.titulo,
    fontWeight: fontWeights.bold,
    color: colors.azulTitulo,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  text: {
    fontSize: fontSizes.xl,
    lineHeight: 24,
    color: colors.textoCuerpo,
    textAlign: 'center',
  },
  closeButton: {
    alignSelf: 'center',
    backgroundColor: colors.azulMarca,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.base,
    borderRadius: radius.sm,
  },
  closeText: {
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.semibold,
    color: colors.blanco,
  },
});