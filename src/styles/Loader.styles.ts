import { borderWidths, colors, fontSizes, fontWeights, radius, spacing } from './theme';
import { StyleSheet } from 'react-native';


export const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: colors.cremaPapel,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.lg,
    overflow: 'visible',
  },
  pantallaApaisada: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xxl,
    gap: spacing.section,
  },
  bloque: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.inset,
    paddingVertical: spacing.block,
    paddingHorizontal: spacing.lg,
  },
  textos: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.tight,
    maxWidth: '100%',
    flexShrink: 1,
    minWidth: 0,
  },
  compacto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.base,
    alignSelf: 'center',
    backgroundColor: colors.cremaPapel,
    borderRadius: radius.pill,
    borderWidth: borderWidths.thick,
    borderColor: colors.bordeCalido,
    paddingHorizontal: spacing.inset,
    paddingVertical: spacing.sm,
  },
  marca: {
    fontWeight: fontWeights.extrabold,
    fontSize: fontSizes.display,
    color: colors.azulMarca,
    textAlign: 'center',
    width: '100%',
  },
  texto: {
    fontSize: fontSizes.base,
    fontWeight: fontWeights.semibold,
    color: colors.textoMuted,
    textAlign: 'center',
    width: '100%',
  },
  textoCompacto: {
    fontSize: fontSizes.md,
    fontWeight: fontWeights.semibold,
    color: colors.azulMarca,
  },
  anilloCaja: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  anillo: {
    position: 'absolute',
    borderStyle: 'solid',
  },
  nucleo: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.superficieCalida,
    borderWidth: borderWidths.thick,
    borderColor: colors.bordeCalido,
  },
  logo: {
    width: '72%',
    height: '72%',
  },
});
