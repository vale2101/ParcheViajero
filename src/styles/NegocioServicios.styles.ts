import { StyleSheet } from 'react-native';
import { borderWidths, colors as c, fontSizes, fontWeights, radius, sombra, spacing } from './theme';

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.transparente },
  list: { padding: spacing.section, gap: spacing.inset, paddingBottom: spacing.block },

  headerBlock: { gap: spacing.md, marginBottom: spacing.sm },
  titleWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { fontSize: fontSizes.tituloGrande, fontWeight: fontWeights.extrabold, color: c.azulOscuro },
  subtitle: { fontSize: fontSizes.base, color: c.textoSec, marginTop: -4 },

  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    borderRadius: radius.card,
    borderWidth: borderWidths.thin,
    borderColor: c.borde,
    backgroundColor: c.superficie,
    padding: spacing.inset,
    ...sombra,
  },
  polaroidWrap: { paddingTop: spacing.tight },
  cardBody: { flex: 1, minWidth: 0, gap: spacing.sm },
  cardTitle: { fontSize: fontSizes.lead, fontWeight: fontWeights.extrabold, color: c.azulOscuro },

  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.tight,
    borderRadius: radius.pill,
    borderWidth: borderWidths.medium,
    paddingHorizontal: spacing.base,
    paddingVertical: 5,
  },
  badgeText: { fontSize: fontSizes.sm, fontWeight: fontWeights.bold },

  infoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  infoText: { flex: 1, fontSize: fontSizes.base, color: c.texto },

  rejectBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: borderWidths.medium,
    borderColor: c.rojoBorde,
    backgroundColor: c.rojoSuave,
    padding: spacing.base,
  },
  rejectTitle: { fontSize: fontSizes.sm, fontWeight: fontWeights.bold, color: c.rojo },
  rejectText: { fontSize: fontSizes.md, color: c.texto, marginTop: spacing.xxs },
  detailHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.xxs,
    marginTop: spacing.xxs,
  },
  detailHintText: { fontSize: fontSizes.md, fontWeight: fontWeights.bold, color: c.azul },

  centerBox: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.block },
  centerText: { fontSize: fontSizes.base, color: c.textoSec, textAlign: 'center' },

  errorCard: {
    alignItems: 'center',
    gap: spacing.base,
    borderRadius: radius.lg,
    borderWidth: borderWidths.thick,
    borderColor: c.rojoBorde,
    backgroundColor: c.superficie,
    padding: spacing.lg,
  },
  errorText: { fontSize: fontSizes.base, color: c.rojo, textAlign: 'center' },

  emptyBox: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xl,
    borderRadius: radius.card,
    borderWidth: borderWidths.thin,
    borderColor: c.borde,
    backgroundColor: c.superficie,
    paddingHorizontal: spacing.lg,
    ...sombra,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: c.doradoSuave,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontSize: fontSizes.xxl, fontWeight: fontWeights.extrabold, color: c.azulOscuro },
});
