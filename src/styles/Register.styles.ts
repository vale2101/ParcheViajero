import { borderWidths, colors, fontSizes, fontWeights, radius, shadows, spacing } from './theme';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.transparente,
  },
  center: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 384,
    gap: spacing.section,
    borderRadius: radius.xl,
    backgroundColor: colors.cristal,
    borderWidth: borderWidths.thin,
    borderColor: colors.bordeCristal,
    padding: spacing.xxl,
    overflow: 'hidden',
    ...shadows.cristal
  },
  header: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  logo: {
    width: '100%',
    height: 120,
  },
  title: {
    fontSize: fontSizes.tituloGrande,
    fontWeight: fontWeights.bold,
    color: colors.azulTitulo,
    textAlign: 'center',
  },
  toggle: {
    flexDirection: 'row',
    borderRadius: radius.md,
    borderWidth: borderWidths.medium,
    borderColor: colors.bordeDorado,
    overflow: 'hidden',
  },
  toggleOption: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    backgroundColor: colors.cristalSuave,
  },
  toggleOptionActive: {
    backgroundColor: colors.tinta,
  },
  toggleText: {
    fontSize: fontSizes.base,
    fontWeight: fontWeights.semibold,
    color: colors.azulTitulo,
  },
  toggleTextActive: {
    color: colors.oroBrillo,
  },
  intro: {
    color: colors.textoSuave,
    textAlign: 'center',
  },
  errorBox: {
    borderRadius: radius.md,
    backgroundColor: colors.cristalFuerte,
    borderWidth: borderWidths.thick,
    borderColor: colors.rojoBorde,
    padding: spacing.md,
    textAlign: 'center',
    fontSize: fontSizes.base,
    color: colors.corazon,
  },
  link: {
    textAlign: 'center',
    fontWeight: fontWeights.bold,
    color: colors.azul,
    textDecorationLine: 'underline',
    textShadowColor: colors.sombraTexto,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
  botonCrear: {
    backgroundColor: colors.tinta,
    borderWidth: borderWidths.medium,
    borderColor: colors.bordeDorado,
    ...shadows.ninguna
  },
});
